import json,sys
sys.path.insert(0,'work/lib')
import numpy as np
from PIL import Image
from pathlib import Path
rows=[]
for tag,count,y,group in [('c',23,188,'5 commemorative'),('e',6,193,'5 event'),('f',8,184,'5'),('g',7,220,'4'),('h',6,191,'3'),('j',1,179,'2'),('k',1,220,'1')]:
 for p in range(1,count+1):
  f=f'images/{tag}{p:02d}.png'
  im=np.array(Image.open(f).resize((340,718))).astype(int)
  for i in range(9):
   cx,cy=[92,185,279][i%3],y+(i//3)*103
   r,g,b=im[cy-18:cy+18,cx-18:cx+18].transpose(2,0,1)
   score=((r>220)&(g>180)&(b<95)).sum()
   if (b>175).sum()>1150:continue
   if score<45: print(f,i+1,score)
   rows.append([group,f,i+1,int(score)])
print(len(rows),sorted(a[-1] for a in rows)[:14])
json.dump(rows,open('work/slots.json','w'))
