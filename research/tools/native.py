from pathlib import Path
import collections as C,re,json,struct,capstone as cs
e=Path('evidence')
def symbols(abi):
 syms={}; stats=C.Counter(); classes=C.Counter()
 with (e/(abi+'-index.tsv')).open('w') as out:
  print('num','VA','size','type','bind','section','class_or_scope','name',sep='\t',file=out)
  for l in (e/(abi+'-symbols.txt')).read_text().splitlines():
   t=l.split(None,7)
   if len(t)<7 or not t[0].rstrip(':').isdigit():continue
   num,addr,size,typ,bind,vis,sec=t[:7]; n=t[7] if len(t)>7 else ''
   va=int(addr,16); cls=n.split('(')[0].split('::')[0] if '::' in n.split('(')[0] else '-'
   print(num[:-1],hex(va),size,typ,bind,sec,cls,n,sep='\t',file=out)
   stats[(typ,sec!='UND')]+=1; classes[cls]+=1
   if typ=='FUNC' and va:syms[va]=(n,int(size,0))
 print(abi,sum(stats.values()),stats,'unique functions',len(syms))
 (e/(abi+'-scope.tsv')).write_text(''.join(f'{k}\t{v}\n' for k,v in classes.most_common()))
 return syms
symbols('armeabi-v7a');syms=symbols('arm64-v8a')
b=Path('work/B/lib/arm64-v8a/libgame.so').read_bytes()
def literal(va):
 raw=b[va:va+180].split(b'\0')[0]
 try:s=raw.decode()
 except:return ''
 if s.isprintable() and s:return json.dumps(s,ensure_ascii=False)
 return ''
md=cs.Cs(cs.CS_ARCH_AARCH64,cs.CS_MODE_LITTLE_ENDIAN)
targets={int(x.split()[0],16):x.split()[1] for x in (e/'targets.tsv').read_text().splitlines()}
(e/'asm').mkdir(exist_ok=True)
with (e/'calls.tsv').open('w') as calls:
 for start,n in targets.items():
  sz=syms[start][1];regs={}
  with (e/'asm'/('%x.txt'%start)).open('w') as out:
   print(syms[start],file=out)
   for va,size,m,o in md.disasm_lite(b[start:start+sz],start):
    note='';a=o.split(', ')
    if m in ('bl','b') and o.startswith(('#','0x')):
     dest=int(o.lstrip('#'),0)
     if dest in syms:
      note=syms[dest][0];print(hex(start),n,hex(va),m,hex(dest),note,sep='\t',file=calls)
    print('%08x  %-8s %-29s %s'%(va,m,o,note),file=out)
with (e/'literals.tsv').open('w') as out:
 for p in sorted(Path('decompiled').glob('*.c')):
  for i,l in enumerate(p.read_text().splitlines(),1):
   for x in re.findall(r'(?:UNK_|DAT_|s_\w+_)(00e[0-9a-f]{5})',l):
    v=int(x,16)-0x100000
    if 0xd64270<=v<0xe13200:print(p.name.split('_')[0],i,x,hex(v),literal(v),sep='\t',file=out)
with (e/'incoming.tsv').open('w') as out:
 for start,(n,sz) in sorted(syms.items()):
  if not 0x4a6000<=start<0xd6426c:continue
  for va in range(start,start+sz-3,4):
   x=struct.unpack_from('<I',b,va)[0]
   if (x>>26) not in (5,37):continue
   dest=va+4*((x&0x1ffffff)-(x&0x2000000))
   if dest in targets:print(hex(dest),targets[dest],hex(va),'bl' if x>>31 else 'b',hex(start),n,sep='\t',file=out)
