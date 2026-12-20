"""Read-only comparison against three reference APNGs already kept in Phase 01."""
from dbmv import ROOT,read,save
from PIL import Image,ImageChops,ImageStat
def measure():
    result={}
    for key,name in [('tsunade_stand','stand'),('tsunade_play','play'),('50055_play','50055_play'),('50116_play','50116_play')]:
        old=Image.open(ROOT.parent/f'phase01/evidence/animation/A/{name}.png')
        d=read(ROOT/'evidence/sheets.json')[key];w,h=d['w'],d['h']
        assert old.size==(w+4,h+4)
        new=Image.open(ROOT/'prototypes/assets'/d['file'])
        n=0;identical=0;elapsed=0;peak=0;diffpx=0
        for j in range(old.n_frames):
            old.seek(j);elapsed+=old.info['duration']
            ref=old.convert('RGBA').crop((2,2,w+2,h+2))
            while n<d['count'] and (n+.5)*1000/d['fps']<elapsed:
                x=n%d['cols']*w;y=n//d['cols']*h
                im=new.crop((x,y,x+w,y+h))
                delta=ImageChops.difference(im,ref)
                peak=max(peak,max(x[1] for x in delta.getextrema()))
                diffpx+=sum(w*h-ch.histogram()[0] for ch in delta.split())
                identical+=int(im.tobytes()==ref.tobytes());n+=1
        result[key]=dict(identical_rgba=identical,ticks=n,ms=elapsed,peak=peak,different_channels=diffpx,all_channels=w*h*n*4)
    j,g=[Image.open(ROOT/f'evidence/{k}0.png').convert('RGB') for k in ['java','gjs']]
    result['probe']={'rgb_mae':ImageStat.Stat(ImageChops.difference(j,g)).mean,'size':j.size}
    save(ROOT/'evidence/pixel.json',result)
if __name__=='__main__':measure()
