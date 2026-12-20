import json, re, collections as C,hashlib
from pathlib import Path
e=Path('evidence')
a=Path('work/A-resolved/resource/json')
b=Path('work/B/assets')
def load(p):return json.loads(p.read_text('utf-8-sig'))
def store(n,x):(e/n).write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
with (e/'tables.tsv').open('w') as f:
 for p in sorted(a.glob('*.json'))+sorted(b.rglob('*.json')):
  try:
   o=load(p);v=next(iter(o.values()),None) if isinstance(o,dict) else None
   print(p,type(o).__name__,len(o),','.join(v.keys())[:600] if isinstance(v,dict) else '-',sep='\t',file=f)
  except Exception as err:print(p,'ERR',err,sep='\t',file=f)
t=load(a/'battleSample.json')
store('A-sample.json',t)
acts=C.Counter();flags=[]
with (e/'A-events.tsv').open('w') as f:
 for r,line in t['bce'].items():
  v=line.split(';')
  if v[0] in ['1','2']: flags.append((r,v.pop(0)))
  for j,item in enumerate(v,1):
   typ=item.split('_')[0];acts[typ]+=1
   print(r,j,item,len(item.split('_')),sep='\t',file=f)
stats={'a':len(t['a'].split(';')),'d':len(t['d'].split(';')),'rounds':len(t['bce']),'flags':flags,'events':acts,'total':sum(acts.values())}
g=load(a/'GroupSkill_En.json')
stats['gstype_per_record']=C.Counter(s['gstype'] for row in g.values() for s in row['gskills'].values())
store('A-stats.json',stats)
store('A-examples.json',{n:{k:load(a/(n+'.json')).get(k) for k in keys} for n,keys in {'NinjiaInfo_En':['1','108','21'],'GroupSkill_En':['108'],'EquipmentInfo_En':['62'],'NinjiaSkillInfo_En':['108'],'Animation_En':['50001','40001','60005','50019'],'Beast_En':['1','9']}.items()})
s=load(a/'StringResources_En.json')
store('A-text.json',{k:v for k,v in s.items() if re.match('STRATEGY_(3_|6_|7_|12_)|TEXT_SYNTHETIC',k) or re.search('restrain|trigger|group skill|ninjutsu|immun',str(v),re.I)})
p=b/'metafile/gamebase.json'
line=next(l for l in p.read_text().splitlines() if '"heroStyleBaseOn"' in l)
rows=json.loads(line.split(':',1)[1].strip().rstrip(','))
pairs={}
for x,y,z in rows:pairs.setdefault((x,y),[]).append(z)
store('B-style.json',{'source':str(p),'rows':rows,'repeats':[[x,y,v] for (x,y),v in pairs.items() if len(v)>1],'count':len(rows)})
print(stats,len(rows),[x for x in pairs.items() if len(x[1])>1])
with (e/'B-keys.tsv').open('w') as f:
 files=sorted(b.rglob('*.json'))
 for k in ['heroSlots','atkGrowth','rebirthBasisCoefficient','starStepEffect','suitEffectInfo','heroStyleBaseOn','monsterStyle']:
  hits=[str(p) for p in files if k.encode() in p.read_bytes()]
  print(k,len(files),len(hits),*hits,sep='\t',file=f)
