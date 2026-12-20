from nav import *
import PIL.ImageChops as ch, PIL.ImageStat as st
ref=Image.open('work/c03.png').crop((211,494,277,506))
def pages(prefix,start=1):
 for i in range(start,60):
  n=prefix+str(i).zfill(2)
  im=snap(n);im.save('work/'+n+'.png')
  def err(y):return sum(st.Stat(ch.difference(ref,im.crop((211,y-6,277,y+6)))).mean)
  y=min(range(151,540),key=err)
  print(n,y,err(y),flush=True)
  if err(y)>70:break
  tap(244,y)
if __name__=='__main__':pages(sys.argv[1],int(sys.argv[2]))
