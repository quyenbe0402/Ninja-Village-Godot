from pathlib import Path
from PIL import Image
import hashlib,json
root=Path(__file__).resolve().parents[1]
prior=root.parent/'phase02'
old=json.loads((prior/'evidence/sheets.json').read_text())
atlas=json.loads((root/'app/atlas.json').read_text())
result={}
for k,m in atlas['sheets'].items():
    reference=Image.open(prior/'prototypes/assets'/old[k]['file'])
    w,h=m['w'],m['h']
    digest=hashlib.sha256()
    for frame in range(m['count']):
        if frame%m['perPage']==0:
            sheet=Image.open(root/'app/assets'/(m['pages'][frame//m['perPage']]+'.png'))
        def rgba(im,f,cols):
            x=f%cols*w;y=f//cols*h
            return im.crop((x,y,x+w,y+h)).tobytes()
        expected=rgba(reference,frame,old[k]['cols'])
        got=rgba(sheet,frame%m['perPage'],m['cols'])
        if got!=expected:raise ValueError((k,frame))
        digest.update(got)
    result[k]={'matching_frames':m['count'],'rgba_sha256':digest.hexdigest()}
(root/'evidence/texture-check.json').write_text(json.dumps(result,indent=2)+'\n')
print(sum(v['matching_frames'] for v in result.values()),'ticks match')
