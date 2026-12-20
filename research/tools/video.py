from pathlib import Path
import subprocess as sp,hashlib
out=Path('evidence/frames');out.mkdir(exist_ok=True)
def frame(p,t,name,w):sp.run(['ffmpeg','-loglevel','error','-y','-ss',str(t),'-i',str(p),'-frames:v','1','-vf',f'scale={w}:-2','-q:v','2',str(out/name)],check=True)
for i,p in enumerate(sorted(Path('../00-nguon').glob('*.mp4')),1):
 d=float(sp.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(p)]))
 ts=[int(d*(j+0.5)/8) for j in range(8)]
 with p.open('rb') as s:print('V'+str(i),p.name,d,hashlib.file_digest(s,'sha256').hexdigest(),','.join(map(str,ts)),sep='\t',flush=True)
 for t in ts:frame(p,t,f'V{i}-{t:04d}.jpg',144)
 if 'COME BACK' in p.name:
  for t in [60,61,62,63,64,65,66,67,68,69,70]:frame(p,t,f'zoom-{t}.jpg',360)
from PIL import Image
for pattern,k,m,w,h,name in [('V*jpg',8,8,112,160,'contact'),('zoom*jpg',4,3,185,300,'zoom')]:
 sheet=Image.new('RGB',(w*k,h*m))
 for j,p in enumerate(sorted(out.glob(pattern))):
  im=Image.open(p);im.thumbnail((w,h));sheet.paste(im,(j%k*w,j//k*h))
 sheet.save('evidence/'+name+'.jpg',quality=93)
