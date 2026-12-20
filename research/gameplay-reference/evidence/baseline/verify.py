"""Run from research/ using the original local workspace. Read-only inputs."""
import zipfile,json,re,hashlib,pathlib
from pathlib import Path
inv=json.load(open('live-server/RECOVERED_DATA_INVENTORY.json'))
A={r['logical'].split('/')[-1].removesuffix('.json'):r for r in inv if r['source']=='A'}
apk=zipfile.ZipFile(Path('live-server')/A['A']['path'])
def table(k):
 row=A[k];b=apk.read(row['path'])
 assert hashlib.sha256(b).hexdigest()==row['sha256']
 return json.loads(b)
cat=json.load(open('phase03.1/src/catalog.json'))
# Invoked from research/. Only local source A and previously reviewed evidence are read.
from decimal import Decimal as D
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def write(name,data):
    print(name,hashlib.sha256((json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest())
    if '--write' in __import__('sys').argv:
        (Path(__file__).resolve().parent/name).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
m={'ninja':'NinjiaInfo_En','playerXP':'PlayerExperience','beast':'Beast_En','ninjaXP':'NinjiaExperience','beastXP':'BeastExperience','commerce':'CommercialBuildingInfo_En','gear':'EquipmentInfo_En'}
for k,n in m.items(): assert table(n)==cat[k]
cfg=table('GameConfig')
texts=table('StringResources_En')
items=[*m.values(),'StringResources_En','GameConfig']
a={n:{k:A[n][k] for k in ('sha256','path')} for n in items}
assert sha(apk.filename)==A['A']['sha256']
sources={'A_apk_sha256':sha(apk.filename),'A_json':a,'local':{p:sha(p) for p in ['phase03.1/src/stats.ts','phase03.1/src/catalog.json','phase03.1/SKILL_IMPLEMENTATION_COVERAGE.json','gameplay-runtime/MANIFEST.sha256','collection/Ninja-Skills/skills.json']}}
write('sources.json',sources)
keys='TEXT_TRAINING_MAGIC_EXPLAIN_ MSG_BATCH_TRAINING_GOLD_CONFRIME MSG_TRAINING_MAGIC_4 MSG_NINJIA_UPGRADE_1 TEXT_NORMAL_TRAINING TEXT_SPECIAL_TRAINING STRATEGY_6_ STRATEGY_12_ STRATEGY_13_ STRATEGY_3_7 STRATEGY_3_6 STRATEGY_8_1_ TEXT_NEW_PLAYER_GUIDE_STEP_27 MSG_BEAST_UPGRADE_HOME MSG_BEAST_UPGRADE_VIP'.split()
guide={k:v for k,v in texts.items() if any(k.startswith(p) for p in keys)}
write('A_rules.json',dict(guide=guide,player_xp={str(k):cat['playerXP'][str(k)] for k in range(1,11)},config=cfg,buildings={i:cat['commerce'][i] for i in ('2','3')}))
summary=[]
for k,v in cat['beast'].items():
    for l in range(1,11):
        s=v[f'blevel_{l}']
        vals=re.findall(r'(\d+)%',s)
        t=re.search(r'(?i)has a (\d+)% chance',s)
        assert t and int(t[1])==int(vals[1])
        summary.append(dict(id=k,name=v['bname'],level=l,passive_percent=int(vals[0]),trigger_percent=int(t[1]),other_percent=list(map(int,vals[2:]))))
assert len(summary)==100
write('A_beasts.json',dict(xp=cat['beastXP'],percentages=summary))
n=cat['ninja']['303']
r=[]
for xp in (810,1620,2430):
    balance=xp;level=1
    while balance>=int(cat['ninjaXP']['5'][f'level_{level}']):
        balance-=int(cat['ninjaXP']['5'][f'level_{level}']);level+=1
    r.append([xp,level,balance,int(cat['ninjaXP']['5'][f'level_{level}'])])
assert r==[[810,13,64,144],[1620,17,144,262],[2430,20,35,424]]
ui={k:int(n[k])+int(D(n[k+'growing'])*19) for k in ('nattack','ndefense')}
assert ui=={'nattack':515,'ndefense':627}
write('A_sakura.json',dict(stats={k:n[k] for k in ('nid','nstar','nattack','ndefense','nattackgrowing','ndefensegrowing','npotential','npotentialgrowing')},columns=['xp','level','remainder','next'],xp=r,ui_proxy_lv20=ui))
