"""Bind the existing A trace to its source tokens, then attach display metadata."""
from dbmv import ROOT,A,OUT,read,save,SRC,sha,Image
from combat import simulate
import sys,shutil,json
P=ROOT/'prototypes'
def make():
    sample=read(A.parent/'battleSample.json')
    trace=read(A.parent/'trace.json')
    names=read(A/'NinjiaInfo_En.json')
    skills=read(A/'NinjiaSkillInfo_En.json')
    beasts=read(A/'Beast_En.json')
    config=read(A/'Animation_En.json')
    sheets=read(ROOT/'evidence/sheets.json')
    sandbox=simulate(read(Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'teams.json'))
    if not sandbox['events']:raise ValueError('Visual demo needs at least one unit on both sides')
    save(ROOT/'evidence/sandbox.json',sandbox)
    sample_tokens=[]
    for i in range(len(sample['bce'])):
        t=sample['bce']['r'+str(i+1)].split(';')
        sample_tokens.extend(t[1:] if t[0] in ('1','2') else t)
    assert sample_tokens==[t['token'] for t in trace['events']]
    for t in trace['events']:
        t['counts']={s:len(t['before'][s]) for s in 'ad'}
        t['remaining']={s:len(t['after'][s]) for s in 'ad'}
    ids={114,21,15,22,119,116}
    def event(t):
        op=t['opcode'];fields=t.get('token','4_1').split('_')
        side='a' if fields[1]=='1' else 'd'
        caster=t['before'][side][0]
        key=fields[2] if op in (1,2,6) else ''
        title={4:'Clash',3:'Element clash',7:'Revival'}.get(op,'')
        if op==1:title=beasts[key]['bname']
        if op in (2,6):title=skills[str(caster['template'])][key]['sname']
        fx={1:'4000'+key,2:key,3:'fire',4:'fight',6:key,7:'40002'}[op]
        if fx+'_play' not in sheets:fx='skill_release'
        obj={k:t[k] for k in ['round','opcode','delta','applied','counts','remaining']}
        for field in ['before','after']:
            obj[field]={}
            for s in 'ad':
                cards=t[field][s][:4]
                ids.update(c['template'] for c in cards)
                obj[field][s]=cards
        obj.update(title=title,fx=fx+'_play',side=side,seconds=max(1.4,sheets[fx+'_play']['duration']+.35))
        return obj
    timelines=[[event(t) for t in source['events']] for source in [trace,sandbox]]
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
        sprites[i]=dict(name=data.get('nname',f'Unit {i}'),element=int(data.get('ntype',1)),
                        body=f'body{i}' if path.exists() else '',head=f'n_{i}' if (OUT/f'n_{i}.png').exists() else '')
    for k,d in sheets.items():
        src=config.get(k.split('_')[0],{})
        d['anchor']=[int(src.get('width',d['w']))/2,int(src.get('height',d['h']))/2]
        if k.startswith("tsunade_"):d["anchor"]=[d["w"]/2-d["pivot"][0],d["h"]/2-d["pivot"][1]]
    shutil.copyfile(SRC/'Audio/sound/es_15.mp3',OUT/'hit.mp3')
    bundle=dict(timelines=timelines,sprites=sprites,sheets=sheets)
    (P/'web/data.js').write_text('var DATA='+json.dumps(bundle,ensure_ascii=False,separators=(',',':'))+';\n')
    print([(len(t),sum(e['seconds'] for e in t)) for t in timelines],sprites)
if __name__=='__main__':make()
