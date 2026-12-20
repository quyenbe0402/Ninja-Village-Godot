import re,sys,pathlib as p
b=p.Path(sys.argv[1]).read_bytes()
for f in sorted(p.Path(sys.argv[2]).glob('*.c')):
 print(f.stem,end=' ')
 for x in dict.fromkeys(re.findall('UNK_([0-9a-f]{8})',f.read_text())):
  v=int(x,16)-0x100000;s=b[v:v+130].split(b'\0')[0]
  if b'pass=' not in s and s.isascii() and s.decode().isprintable(): print(s.decode(),end=' | ')
 print()
