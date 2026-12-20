"""Only the approved offline A tables. No client code or replay input."""
from pathlib import Path
import hashlib,json,shutil,math
from PIL import Image
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1]
src=root.parents[1]/'02-du-lieu/resource'
out=root/'app/assets'
p2=root.parent/'phase02'
def read(p):return json.loads(p.read_text('utf-8-sig'))
def write(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
files={'ninja':'NinjiaInfo_En','gear':'EquipmentInfo_En','skill':'NinjiaSkillInfo_En','magic':'NinjiaMagicSkillInfo_En','bond':'GroupSkill_En','beast':'Beast_En','ninjaXP':'NinjiaExperience','playerXP':'PlayerExperience','beastXP':'BeastExperience','fight':'FightBuildingInfo_En','commerce':'CommercialBuildingInfo_En'}
counts=[211,94,199,12,183,10,5,120,10,6,9]
required=['nid nname ntype nstar nattack ndefense nattackgrowing ndefensegrowing nskill1 nskill2 nvillage nsex','eid ename etype eattack edefense estar','nname','msname msexplain','nname gskills','bid bname btype blevel_1 blevel_10','star level_1 level_60','','','bid bname blevel_1','bid bname blevel_1']
schema={'$schema':'https://json-schema.org/draft/2020-12/schema','type':'object','properties':{},'additionalProperties':False}
data={}; origins={}
for (key,name),n,req in zip(files.items(),counts,required):
    f=src/'json'/(name+'.json'); data[key]=read(f)
    origins[key]={'file':str(f.relative_to(src)),'sha256':sha(f),'rows':len(data[key])}
    row={'type':'object','required':req.split()} if req else {'type':'string','pattern':'^[0-9]+$'}
    schema['properties'][key]={'type':'object','minProperties':n,'maxProperties':n,'propertyNames':{'pattern':'^[0-9]+$'},'additionalProperties':row}
for key,field in [('ninja','nid'),('gear','eid'),('beast','bid'),('fight','bid'),('commerce','bid')]:
    for k,v in data[key].items():assert v[field]==k,(key,k)
for rec in data['ninja'].values():
    for key in ['nattack','ndefense','nattackgrowing','ndefensegrowing']:assert 0<=float(rec[key])<10000
for rec in data['skill'].values():
    for k,v in rec.items():
        if k.isdigit():assert v['sname'] and 'seffect' in v
f=src/'json/StringResources_En.json'
data['elements']={k:v for k,v in read(f).items() if k=='STRATEGY_3_4_1' or k.startswith('TEXT_BEAST_ALTER_LEVEL_')}
origins['elements']={'file':'json/'+f.name,'sha256':sha(f),'keys':list(data['elements'])}
schema['properties']['elements']={'type':'object','required':['STRATEGY_3_4_1']}
schema['required']=list(data)
Draft202012Validator(schema).validate(data)
write(root/'src/catalog.schema.json',schema)
write(root/'evidence/provenance.json',{'source':'A 1.0.6','tables':origins})
write(root/'src/catalog.json',data)
print({k:len(v) for k,v in data.items()})
# Repage the already decoded Phase 02 sheets. Preserve each source tick exactly.
p=p2/'prototypes/assets'
for k in ['bg.png','hit.mp3']+['compare_%d.png'%i for i in range(1,7)]:shutil.copyfile(p/k,out/k)
sprites={}
for k,row in data['ninja'].items():
    f=src/'assets/Image/ninjia'/('n_'+k+'.png')
    name='n_'+k if f.is_file() else ''
    if name:shutil.copyfile(f,out/f.name)
    sprites[k]=dict(name=row['nname'],element=int(row['ntype']),head=name,body=name)
sheets=read(p2/'evidence/sheets.json')
config=read(src/'json/Animation_En.json')
del sheets['tsunade_play']
for key,m in sheets.items():
    orig=Image.open(p/m['file']);w,h=m['w'],m['h']
    spec=config.get(key.split('_')[0],{})
    m['anchor']=[int(spec.get('width',w))/2,int(spec.get('height',h))/2]
    if key=='tsunade_stand':m['anchor']=[w/2-m['pivot'][0],h/2-m['pivot'][1]]
    cols=2048//w;rows=2048//h;size=cols*rows;pages=[]
    for j,start in enumerate(range(0,m['count'],size)):
        n=min(size,m['count']-start)
        page=Image.new('RGBA',(min(n,cols)*w,math.ceil(n/cols)*h))
        for i in range(n):
            x=(i+start)%m['cols']*w;y=(i+start)//m['cols']*h
            tile=orig.crop((x,y,x+w,y+h));page.paste(tile,(i%cols*w,i//cols*h))
        tag=key+'_'+str(j);page.save(out/(tag+'.png'),compress_level=3)
        pages.append(tag)
    m.update(cols=cols,perPage=size,pages=pages)
    del m['file']
write(root/'app/atlas.json',dict(sprites=sprites,sheets=sheets))
print(len(sheets),'clips',sum(len(m['pages']) for m in sheets.values()),'pages')
