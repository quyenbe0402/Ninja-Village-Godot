"""Two isolated offline artifact readers. No game code or APK execution."""
from PIL import Image,ImageChops
import json,struct,math,plistlib,re,hashlib,xml.etree.ElementTree as ET
from pathlib import Path
from replay import E
P=E/'animation'
def draw(layers,output,fps):
    bounds=[]
    for layer in layers:
        for im,(a,b,c,d,x,y) in layer:
            for u,v in [(0,0),(im.width,0),(0,im.height),im.size]:
                bounds.append((a*u+c*v+x,b*u+d*v+y))
    xx,yy=zip(*bounds);x0=math.floor(min(xx))-4;y0=math.floor(min(yy))-4
    size=(math.ceil(max(xx))-x0+4,math.ceil(max(yy))-y0+4)
    assert max(size)<1500
    frames=[]
    for layer in layers:
        frame=Image.new('RGBA',size)
        for im,(a,b,c,d,x,y) in layer:
            x-=x0;y-=y0;det=a*d-b*c
            inv=tuple(k/det for k in [d,-c,c*y-d*x,-b,a,b*x-a*y])
            frame.alpha_composite(im.transform(size,Image.Transform.AFFINE,inv,resample=Image.Resampling.BILINEAR))
        frames.append(frame)
    times=[round(1000*(i+1)/fps)-round(1000*i/fps) for i in range(len(frames))]
    frames[0].save(output,save_all=True,append_images=frames[1:],duration=times,loop=0,blend=0,disposal=0,compress_level=4)
    sheet=Image.new('RGB',(900,220),'#192239')
    for j in range(5):
        im=frames[int((len(frames)-1)*j/4)].copy();im.thumbnail((180,220))
        sheet.paste(im,(j*180+(180-im.width)//2,(220-im.height)//2),im)
    sheet.save(output.with_suffix('.jpg'),quality=95)
    with Image.open(output) as check:
        count=check.n_frames;distinct=set();duration=0
        for i in range(count):
            check.seek(i);duration+=check.info['duration'];distinct.add(hashlib.sha256(check.convert('RGBA').tobytes()).hexdigest())
        assert len(distinct)>1 and abs(duration-sum(times))<=1
    print(output.parent.name,output.name,'source_ticks',len(layers),'encoded',count,'distinct',len(distinct),'size',size,'ms',duration,flush=True)
def A(name='tsunade'):
    root=P/'A'
    data=(root/f'{name}_ske.dbmv').read_bytes()
    assert data[:5]==b'MOVIE'
    end=10+struct.unpack_from('<H',data,8)[0]
    h=json.loads(data[10:end]);base=(end+3)//4*4
    (root/f'{name}_header.json').write_text(json.dumps(h,ensure_ascii=False,indent=2))
    pos=h['position']
    def read(i,n,m,typ):
        a,s,w=pos[3*i:3*i+3];assert n>=0 and (n+1)*m*w<=s
        return struct.unpack_from('<'+str(m)+typ,data,base+a+n*m*w)
    atlas=Image.open(root/f'{name}_tex.png').convert('RGBA');textures=[]
    for item in h['display']:
        assert not item['rotated']
        x,y,w,hg=read(2,item['regionIndex'],4,'f')
        textures.append(atlas.crop((x,y,x+w,y+hg)))
    movie=h['movie'][0];assert not movie['isNested']
    for clip in movie['clip']:
        size=2*len(movie['slot']);layers=[]
        for t in range(round(clip['duration']*movie['frameRate'])):
            idx=math.floor(t/movie['frameRate']*clip['cacheTimeToFrameScale'])
            assert size*2*(idx+1)<=clip['s']
            row=struct.unpack_from('<'+str(size)+'h',data,base+pos[0]+clip['p']+idx*size*2)
            layer=[]
            for display,transform in zip(row[::2],row[1::2]):
                if display<0:continue
                index,color=read(1,display,2,'h')
                if index<0:continue
                tile=textures[index]
                if color>=0:
                    alpha,*rest=read(4,color,8,'h')
                    assert rest==[100,100,100,0,0,0,0]
                    if alpha==0:continue
                    tile=tile.copy();tile.putalpha(tile.getchannel('A').point(lambda a:round(a*alpha/100)))
                layer.append((tile,read(3,transform,6,'f')))
            layers.append(layer)
        draw(layers,root/((name+'_' if name!='tsunade' else '')+clip['name']+'.png'),movie['frameRate'])
def B():
    root=P/'B';s=ET.parse(root/'100A.xml').getroot()
    textures={};atlas=Image.open(root/'100A.png').convert('RGBA')
    for key,v in plistlib.loads((root/'100A.plist').read_bytes())['frames'].items():
        x,y,w,h=map(int,re.findall(r'\d+',v['frame']))
        if v['rotated']:w,h=h,w
        tile=atlas.crop((x,y,x+w,y+h))
        if v['rotated']:tile=tile.transpose(Image.Transpose.ROTATE_90)
        left,top,tw,th=map(int,re.findall(r'\d+',v['sourceColorRect']))
        assert (tw,th)==tile.size
        canvas=Image.new('RGBA',tuple(map(int,re.findall(r'\d+',v['sourceSize']))))
        canvas.paste(tile,(left,top))
        textures[key[:-4]]=canvas
    bones={b.get('name'):b.find('d').get('name') for b in s.findall('./armatures/armature/b')}
    mov=s.find('./animations/animation/mov');layers=[]
    pivot={r.get('name'):(float(r.get('pX')),float(r.get('pY'))) for r in s.iter('SubTexture')}
    for tick in range(int(mov.get('dr'))):
        layer=[]
        for bone in mov.findall('b'):
            t=tick
            for f in bone:
                if t<int(f.get('dr')):break
                t-=int(f.get('dr'))
            else:continue
            if f.get('dI')=='-1':continue
            assert f.get('dI')=='0' and f.get('alpha')=='100'
            name=bones[bone.get('name')];im=textures[name]
            x,y,sx,sy,kx,ky=[float(f.get(k)) for k in ('x','y','cX','cY','kX','kY')]
            kx=math.radians(kx);ky=math.radians(ky);px,py=pivot[name]
            a=sx*math.cos(ky);b=sx*math.sin(ky);c=-sy*math.sin(kx);d=sy*math.cos(kx)
            layer.append((int(f.get('z')),im,(a,b,c,d,x-a*px-c*py,y-b*px-d*py)))
        layers.append([(im,m) for _,im,m in sorted(layer,key=lambda v:v[0])])
    draw(layers,root/'play.png',float(s.get('frameRate')))
if __name__=='__main__':A();A('50055');A('50116');B()
