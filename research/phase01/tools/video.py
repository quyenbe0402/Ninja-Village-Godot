from pathlib import Path
import subprocess as sp,hashlib,shutil
from PIL import Image,ImageDraw,ImageOps
V=sorted(Path('../../00-nguon').glob('*.mp4'))
W=Path('work')
E=Path('evidence/video')
def require_sources():
 import csv
 with (E/'sources.tsv').open() as f: expected=list(csv.DictReader(f,delimiter='\t'))
 if len(V)!=8 or [v.name for v in V]!=[r['file'] for r in expected]:
  raise SystemExit('Expected the eight original MP4 files in ../../00-nguon')
 for v,r in zip(V,expected):
  with v.open('rb') as f:
   if hashlib.file_digest(f,'sha256').hexdigest()!=r['sha256']:raise SystemExit('Changed input: '+v.name)
def extract():
 require_sources()
 with (E/'sources.tsv').open('w') as out:
  print('id','file','sha256','size','fps','duration','sample_hz',sep='\t',file=out)
  for v,p in enumerate(V,1):
   meta=sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height,r_frame_rate:format=duration','-of','csv=p=0',str(p)]).decode().strip().replace('\n',',').split(',')
   hz=1 if v in (2,3,4,5,6) else .2
   with p.open('rb') as s:print(v,p.name,hashlib.file_digest(s,'sha256').hexdigest(),meta[0]+'x'+meta[1],*meta[2:],hz,sep='\t',file=out,flush=True)
   d=W/f'V{v}';d.mkdir(exist_ok=True,parents=True)
   sp.run(['ffmpeg','-v','error','-y','-i',str(p),'-vf',f'fps={hz}:round=up','-start_number','0','-q:v','2',str(d/'%04d.jpg')],check=True)
   thumb(v)
   if v==8:detail_uwp(p)
def detail_uwp(p):
 (W/"U").mkdir(exist_ok=True)
 sp.run(["ffmpeg","-v","error","-y","-ss","205","-t","29","-i",str(p),"-vf","fps=1:round=up","-start_number","205","-q:v","2",str(W/"U/%04d.jpg")],check=True)
def thumb(v):
 imgs=sorted((W/f'V{v}').glob('*.jpg'))
 a=Image.new('RGB',(8*120,2*155));t=ImageDraw.Draw(a)
 for j in range(16):
  i=int((j+.5)*len(imgs)/16);im=Image.open(imgs[i]);im.thumbnail((118,135));x=j%8*120;y=j//8*155;a.paste(im,(x,y));t.text((x,y+136),f'V{v} {i*(5 if v in (1,7,8) else 1)}s')
 a.save(E/f'V{v}.jpg',quality=90)
if __name__=='__main__':extract()
