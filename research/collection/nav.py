from PIL import Image,ImageDraw
import subprocess as sp, time,sys
assert sp.check_output(['adb','emu','avd','name']).split()[0]==b'NinjaC81_ARM'
def run(*args):return sp.check_output(['adb',*map(str,args)])
def snap(n):
 d=run('exec-out','screencap')
 assert len(d) in (720*1520*4+12,720*1520*4+16)
 im=Image.frombytes('RGBA',(720,1520),d[-720*1520*4:]).convert('RGB')
 ImageDraw.Draw(im).rectangle((0,114,719,177),fill='black')
 im.save('images/'+n+'.png',compress_level=1)
 return im.resize((340,718))
def tap(x,y):run('shell','input','tap',round(x*720/340),round(y*720/340));time.sleep(.37)
if __name__=='__main__':
 for a in sys.argv[1:]:
  if a.startswith('t:'):tap(*map(int,a[2:].split(',')))
  elif a.startswith('s:'):
   x,y,z=map(int,a[2:].split(','));run('shell','input','swipe',x,y,z if False else x,z,850);time.sleep(.6)
  else:snap(a).save('work/'+a+'.png')
