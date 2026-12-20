import struct
b=open('work/B/lib/arm64-v8a/libgame.so','rb').read()
with open('evidence/jumps.tsv','w') as f:
 for branch,p,typ,start,count in [(0x773f00,0xd7df48,'h',6,13),(0x50c664,0xd65e08,'h',0,10),(0x50a760,0xd65de0,'b',1,5),(0x50a79c,0xd65de8,'h',0,10)]:
  for j,v in enumerate(struct.unpack_from('<'+str(count)+typ,b,p)):print('%x'%branch,j+start,'%x'%(branch+4+4*v),hex(p),v,sep='\t',file=f)
with open('evidence/constants.tsv','w') as f:
 for p,t in [(0x52a554,'f'),(0x4fb6e0,'d'),(0x50b3e8,'d')]:
  print(hex(p),t,b[p:p+struct.calcsize(t)].hex(),struct.unpack_from('<'+t,b,p)[0],sep='\t',file=f)
