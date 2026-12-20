"""A only. Decode MOVIE v1 to local draw lists, then bake selected RGBA sheets."""
import hashlib, json, math, struct
from collections import Counter
from pathlib import Path
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT.parents[1]/'02-du-lieu/resource/assets'
OUT=ROOT/'prototypes/assets'
A=ROOT/'evidence/A'
def read(p): return json.loads(p.read_text('utf-8-sig'))
def save(p,data): p.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def check(ok,reason):
    if not ok:raise ValueError(reason)

def decode(b,h,base,m,c):
    pos=h['position']
    def entry(i,n,k,t):
        at,length,width=pos[i*3:i*3+3]
        check(n>=0 and width==struct.calcsize('<'+t) and (n+1)*width*k<=length,'table bounds')
        return struct.unpack_from('<'+str(k)+t,b,base+at+n*k*width)
    check(not m['isNested'] and c['scale']==1,'nested or scaled')
    check(all(s['blendMode']==0 for s in m['slot']),'blend mode')
    regions=[]
    for d in h['display']:
        check(not d['rotated'] and not d['type'] and d['textureIndex']==0,'display type')
        rect=entry(2,d['regionIndex'],4,'f')
        check(all(v.is_integer() for v in rect),'fractional region')
        regions.append(list(map(int,rect)))
    stride=4*len(m['slot'])
    ticks=round(c['duration']*m['frameRate'])
    frames=[]
    for t in range(ticks):
        row=math.floor(t/m['frameRate']*c['cacheTimeToFrameScale'])
        check((row+1)*stride<=c['s'] and c['p']+c['s']<=pos[1],'frame bounds')
        offset=base+pos[0]+c['p']+row*stride
        layers=[]
        for slot,(dis,mat) in enumerate(struct.iter_unpack('<hh',b[offset:offset+stride])):
            if dis<0:continue
            tex,color=entry(1,dis,2,'h')
            if tex<0:continue
            check(tex<len(regions),'texture bounds')
            alpha=100
            if color>=0:
                alpha,*rgb=entry(4,color,8,'h')
                check(rgb==[100,100,100,0,0,0,0] and 0<=alpha<=100,'color transform')
            if alpha:layers.append([slot,tex,alpha,*entry(3,mat,6,'f')])
        frames.append(layers)
    return dict(fps=m['frameRate'],duration=c['duration'],playTimes=c['playTimes'],regions=regions,frames=frames)

def bake(clip,tex,out):
    tiles=[]
    for x,y,w,h in clip['regions']:
        check(x>=0 and y>=0 and x+w<=tex.width and y+h<=tex.height,'atlas bounds')
        tiles.append(tex.crop((x,y,x+w,y+h)))
    points=[]
    for frame in clip['frames']:
        for _,i,_,a,b,c,d,x,y in frame:
            w,h=tiles[i].size
            points.extend((a*u+c*v+x,b*u+d*v+y) for u,v in [(0,0),(w,0),(0,h),(w,h)])
    check(points,'empty clip')
    X,Y=zip(*points)
    ox,oy=2-math.floor(min(X)),2-math.floor(min(Y))
    W,H=math.ceil(max(X))+ox+2,math.ceil(max(Y))+oy+2
    count=len(clip['frames'])
    cols=min(4096//W,max(1,math.ceil(math.sqrt(count*H/W))))
    check(cols and H*math.ceil(count/cols)<=8192,'sheet exceeds limits')
    sheet=Image.new('RGBA',(W*cols,H*math.ceil(count/cols)))
    for n,frame in enumerate(clip['frames']):
        im=Image.new('RGBA',(W,H))
        for _,i,alpha,a,b,c,d,x,y in frame:
            x+=ox;y+=oy;det=a*d-b*c
            if abs(det)<1e-10:continue
            tile=tiles[i]
            if alpha!=100:
                tile=tile.copy()
                tile.putalpha(tile.getchannel('A').point(lambda z:round(z*alpha/100)))
            inv=[k/det for k in [d,-c,c*y-d*x,-b,a,b*x-a*y]]
            im.alpha_composite(tile.transform((W,H),Image.Transform.AFFINE,inv,resample=Image.Resampling.BILINEAR))
        sheet.paste(im,(n%cols*W,n//cols*H))
    sheet.save(out,compress_level=3)
    return dict(file=out.name,w=W,h=H,cols=cols,pivot=[ox,oy],count=count,fps=clip['fps'],duration=clip['duration'])

SELECT=set('tsunade 50055 50116 50024 50020 50015 50006 50114 50051 fight cloud skill_release 40002 40009 40001 40007 fire'.split())
def build():
    OUT.mkdir(parents=True,exist_ok=True)
    dest=ROOT/'evidence/movies'
    dest.mkdir(parents=True,exist_ok=True)
    catalog=[];sheets={};errors=[];used=set()
    for p in sorted(SRC.rglob('*.dbmv')):
        name=p.name.removesuffix('_ske.dbmv')
        kind=('building' if name.startswith('building') else 'beast' if name.startswith('4') else 'skill' if name.startswith('5') else 'character' if name=='tsunade' else 'fx_ui')
        tex=p.with_name(name+'_tex.png')
        rec=dict(path=str(p.relative_to(SRC)),key=name,category=kind,sha256=sha(p),clips=[])
        catalog.append(rec)
        try:
            b=p.read_bytes()
            check(b[:5]==b'MOVIE','signature')
            end=10+int.from_bytes(b[8:10],'little')
            h=json.loads(b[10:end])
            check(h['version']==1,'version')
            rec['texture_sha256']=sha(tex)
            for m in h['movie']:
                for c in m['clip']:
                    cid=name+'_'+c['name']
                    if cid in used:cid=p.parent.name+'__'+cid
                    check(cid not in used,'duplicate clip key')
                    used.add(cid)
                    meta=dict(name=c['name'],movie=m['name'],seconds=c['duration'],fps=m['frameRate'])
                    rec['clips'].append(meta)
                    data=decode(b,h,(end+3)//4*4,m,c)
                    meta['ticks']=len(data['frames'])
                    meta['file']='evidence/movies/'+cid+'.json'
                    save(ROOT/meta['file'],data)
                    if name in SELECT:
                        sheet=bake(data,Image.open(tex).convert('RGBA'),OUT/(cid+'.png'))
                        sheets[cid]=sheet;meta['sheet']=sheet
            rec['status']='converted'
        except (ValueError,KeyError,IndexError,struct.error,OSError) as ex:
            rec.update(status='unsupported',error=str(ex));errors.append([rec['path'],str(ex)])
    summary=dict(paths=len(catalog),unique=len(set(x['sha256'] for x in catalog)),categories=Counter(x['category'] for x in catalog),clips=sum(len(x['clips']) for x in catalog),sheets=len(sheets),errors=errors)
    save(ROOT/'ASSET_COVERAGE.json',dict(summary=summary,assets=catalog))
    save(ROOT/'evidence/sheets.json',sheets)
    print(json.dumps(summary,indent=2))
if __name__=='__main__':build()
