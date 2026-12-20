import subprocess,json,re,bisect,sys,struct
BIN='lib/arm64-v8a/libgame.so'
syms=[]
out=subprocess.check_output(['nm','-n','-D','--defined-only',BIN],text=True,errors='ignore')
for line in out.splitlines():
    p=line.split()
    if len(p)>=3:
        try: a=int(p[0],16)
        except: continue
        syms.append((a,' '.join(p[2:])))
addrs=[s[0] for s in syms]
def sym(a):
    i=bisect.bisect_right(addrs,a)-1
    if i>=0 and addrs[i]==a: return syms[i][1]
    return None
data=open(BIN,'rb').read()
def cstr(addr):
    if not (0xd7a000<=addr<0x1100000): return None
    end=data.find(b'\0',addr,addr+300)
    if end<0 or end==addr: return None
    try: s=data[addr:end].decode('utf-8')
    except: return None
    if len(s)>160 or not all(32<=ord(c)<127 for c in s): return None
    return s
def adrp_target(addr,w):
    immlo=(w>>29)&3
    immhi=(w>>5)&0x7ffff
    imm=(immhi<<14)|(immlo<<12)
    if imm & (1<<32): imm-=1<<33
    return (addr & ~0xfff)+imm
def dump(start,count,label=None):
    o=subprocess.check_output(['r2','-q','-e','scr.color=0','-c',f's {start}; pdj {count}',BIN],stderr=subprocess.DEVNULL)
    ins=json.loads(o)
    regs={}
    if label: print('### '+label)
    for x in ins:
        d=x['disasm']; addr=x['addr']; extra=''
        w=struct.unpack_from('<I',data,addr)[0]
        m=re.match(r'adrp (\w+),',d)
        if m:
            tgt=adrp_target(addr,w)
            regs[m.group(1)]=tgt
            s=cstr(tgt)
            extra=f' ; adrp={tgt:#x}' + (f' "{s}"' if s is not None else '')
        m=re.match(r'add (\w+), (\w+), (0x[0-9a-f]+|-0x[0-9a-f]+|\d+)',d)
        if m:
            if m.group(2) in regs:
                tgt=(regs[m.group(2)]+int(m.group(3),0)) & ((1<<64)-1)
                s=cstr(tgt)
                if s is not None:
                    extra=f' -> "{s}"'
                elif 0xd7a000<=tgt<0x1100000:
                    extra=f' -> 0x{tgt:x}'
            # rd may become pointer; if rd==rn keep
        if re.match(r'ldr (\w+), \[(\w+),',d):
            pass
        m=re.match(r'(?:bl|b) (0x[0-9a-f]+)',d)
        if m:
            t=int(m.group(1),16)
            s=sym(t)
            if s: extra=f' -> {s}'
        print(f'{addr:08x} {d}{extra}')
if __name__=='__main__':
    dump(int(sys.argv[1],0),int(sys.argv[2]),sys.argv[3] if len(sys.argv)>3 else None)
