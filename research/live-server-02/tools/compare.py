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

from collections import Counter
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
mapping=dict(zip('ninja gear skill beast ninjaXP playerXP beastXP fight commerce'.split(),'NinjiaInfo_En EquipmentInfo_En NinjiaSkillInfo_En Beast_En NinjiaExperience PlayerExperience BeastExperience FightBuildingInfo_En CommercialBuildingInfo_En'.split()))
output={'A_sha256':sha(apk.filename),'matches':{},'inputs':{}}
assert output['A_sha256']==A['A']['sha256']
for k,n in mapping.items():
 data=table(n)
 output['matches'][k]=dict(table=n,count=len(data),equal=data==cat[k],sha256=A[n]['sha256'])
for n in ['GameConfig','Task_En','UltimateTrials','StringResources_En','PlayerLevelBuildLock']:
 table(n)
 output['inputs'][n]=A[n]['sha256']
for f in ['phase03.1/src/catalog.json','phase03.1/SKILL_IMPLEMENTATION_COVERAGE.json','live-server/tools/capture.py','live-server/evidence/static-paths.json','live-server/RECOVERED_DATA_INVENTORY.json']:
 output['inputs'][f]=sha(f)
t=table('Task_En')['task']
output.update(tasks=len(t),unique_scid=len(set(x['scid'] for x in t)),trials_groups=len(table('UltimateTrials')),build_lock=len(table('PlayerLevelBuildLock')),config=table('GameConfig'),playerXP={k:cat['playerXP'][k] for k in ['1','30','60','120']},ninjaXP={k:[v['level_1'],v['level_60']] for k,v in cat['ninjaXP'].items()},beastXP=cat['beastXP'])
output['coverage']=dict(Counter(x['status'] for x in json.load(open('phase03.1/SKILL_IMPLEMENTATION_COVERAGE.json'))['rows']))
output["scid_680"]=[dict(row=i,scpid1=x["scpid1"],scpid2=x["scpid2"],sciid=x["sciid"]) for i,x in enumerate(t,1) if x["scid"]=="680"]
print(json.dumps(output,indent=2))
