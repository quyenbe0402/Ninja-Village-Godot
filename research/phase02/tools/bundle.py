"""Extract APK A atlas entries and validate the recorded trace without a player."""
from dbmv import ROOT, A, OUT, read, SRC, Image
import shutil, json

def make():
    OUT.mkdir(parents=True, exist_ok=True)
    sample=read(A.parent/'battleSample.json')
    trace=read(A.parent/'trace.json')
    names=read(A/'NinjiaInfo_En.json')
    config=read(A/'Animation_En.json')
    sheets=read(ROOT/'evidence/sheets.json')
    sample_tokens=[]
    for i in range(len(sample['bce'])):
        t=sample['bce']['r'+str(i+1)].split(';')
        sample_tokens.extend(t[1:] if t[0] in ('1','2') else t)
    assert sample_tokens==[t['token'] for t in trace['events']]
    ids={int(card['template']) for event in trace['events']
         for field in ('before','after') for side in ('a','d')
         for card in event[field][side]}
    sprites={}
    img=SRC/'Image'
    def atlas(folder,basename,keys):
        tiles=read(img/folder/(basename+'.json'))['frames']
        im=Image.open(img/folder/(basename+'.png')).convert('RGBA')
        for k in keys:
            if k not in tiles:continue
            r=tiles[k];x,y,w,h=[r[a] for a in ('x','y','w','h')]
            im.crop((x,y,x+w,y+h)).save(OUT/(k+'.png'))
    atlas('battle','battleUI',['compare_'+str(n) for n in range(1,7)])
    atlas('ninjia','ninjiaHeadUI',['n_'+str(n) for n in ids])
    Image.open(img/'battle/battle_bg.jpg').convert('RGB').save(OUT/'bg.png')
    for i in sorted(ids):
        path=img/'ninjia'/f'n_{i}.png'
        data=names.get(str(i),{})
        if path.exists():shutil.copyfile(path,OUT/f'body{i}.png')
        sprites[i]=dict(name=data.get('nname'),element=int(data['ntype']) if 'ntype' in data else None,
                        body=f'body{i}' if path.exists() else '',head=f'n_{i}' if (OUT/f'n_{i}.png').exists() else '')
    for k,d in sheets.items():
        src=config.get(k.split('_')[0],{})
        d['anchor']=[int(src.get('width',d['w']))/2,int(src.get('height',d['h']))/2]
        if k.startswith("tsunade_"):d["anchor"]=[d["w"]/2-d["pivot"][0],d["h"]/2-d["pivot"][1]]
    shutil.copyfile(SRC/'Audio/sound/es_15.mp3',OUT/'hit.mp3')
    return dict(sprites=sprites,sheets=sheets)

if __name__=='__main__':
    print(json.dumps(make(),ensure_ascii=False))
