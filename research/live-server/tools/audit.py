# Run from research/live-server with the Phase 00 tree present
import sys,hashlib,json,zipfile,re,collections as co
from pathlib import Path as P
def sha(b):return hashlib.sha256(b).hexdigest()
def save(n,v):P(n).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def decode(b):return json.loads(b.decode('utf-8-sig'))
paths=[next(P('../../00-nguon').glob('Ninja*.apk')),P('../../00-nguon/com.dygame.hzyz.apk'),P(sys.argv[1])]
db=[];data={};targets='heroSlots skill0 atkGrowth defGrowth rebirthBasisCoefficient starStepEffect suitEffectInfo heroExp itemExp'.split()
def add(k,n,path,b,method,status='VERIFIED_DATA',fields=None):
 db.append(dict(source=k,version={'A':'1.0.6/7','B':'8.1/13','C':'8.1/13','P':'03.1','R':'00'}[k],filename=path.split('/')[-1],path=path,logical=n,sha256=sha(b),bytes=len(b),method=method,fields=fields,status=status,applicability_A='baseline' if k=='A' else 'comparison only',uncertainty='static only, no runtime confirmation'))
mapping={a:b[7:] for a,b,c in [l.split('\t') for l in P('../evidence/A-map.tsv').read_text().splitlines()] if a.startswith('resource/json/') and a.endswith('.json')}
for k,p in zip('ABC',paths):
 add(k,k,'~/Bản tải về/'+p.name if k=='C' else str(p),p.read_bytes(),'local APK',fields=['ZIP'])
 z=zipfile.ZipFile(p); data[k]={}
 names=mapping if k=='A' else {n:n for n in z.namelist() if n.startswith('assets/') and n.endswith('.json')}
 for n,path in names.items():
  b=z.read(path)
  try:j=decode(b)
  except ValueError as ex:j=None;print(n,ex)
  data[k][P(n).name if k=='A' else n]=j
  add(k,n,path,b,'ZIP',fields=dict(root=type(j).__name__,count=len(j) if j else 0,keys=list(j) if isinstance(j,dict) and len(j)<35 else [],literalHits=[x for x in targets if x.encode() in b]))
  if k=='C':
   out=P('raw/C')/n;out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(b)
 if k=='A':continue
 lib='lib/arm64-v8a/libgame.so';b=z.read(lib)
 add(k,lib,lib,b,'ZIP + ELF','VERIFIED_CODE',{x:b.find(x.encode()+b'\0') for x in targets})
 print(k,len(names),[d['fields']['literalHits'] for d in db if d['source']==k and d['method']=='ZIP' and d['fields']['literalHits']])
 if k=='B':continue
 m='assets/resource_internal.lst';mm=decode(z.read(m));add(k,m,m,z.read(m),'ZIP, original build paths omitted',fields=['md5','size','build path'])
 checks={}
 for name,(md,size,*_) in mm.items():
  v=z.read('assets/'+name);checks[name]=[md,size,hashlib.md5(v).hexdigest()==md,len(v)==size]
 print('manifest',len(checks),sum(all(x[2:]) for x in checks.values()))
 save('evidence/manifest-check.json',checks)
 files=sorted(set(re.findall(r'staticEnc/\w+\.\w+',P('evidence/refs.txt').read_text())))
 print('static',len(files),[x for x in files if any(n.endswith('/'+x) for n in z.namelist())])
 save('evidence/static-paths.json',files)
 print('ccz',co.Counter(z.open(n).read(6).hex() for n in z.namelist() if n.endswith('.ccz')))
for k,path in [('P','phase03.1/SKILL_IMPLEMENTATION_COVERAGE.json'),('R','DATA_SCHEMA.md'),('R','APK_INVENTORY.md'),('R','decompiled/4fb8d0_ReturnBaseData_getCurrentLevelMaxHeroSlots.c')]:
 p=P('..')/path;add(k,path,str(p),p.read_bytes(),'local phase',fields=['rows.status','owner','id','unlock'] if k=='P' else ['A/B baseline'])
save('RECOVERED_DATA_INVENTORY.json',db)
a,b,c=data.values()
g=b['assets/metafile/gamebase.json'];q=c['assets/localization_EN/metafile/gamebase.json']
print('gamebase',len(g),len(q),[x for x in g if x in q and g[x]==q[x]],q['heroExp_itemExp'])
save('evidence/gamebase-diff.json',{x:{l:'missing' if x not in d else 'same' if d[x]==q.get(x) else 'different' for l,d in [('B',g),('VN',c['assets/localization_VN/metafile/gamebase.json']),('ID',c['assets/localization_ID/metafile/gamebase.json'])]} for x in sorted(g.keys()|q.keys())})
rows=decode(P('../phase03.1/SKILL_IMPLEMENTATION_COVERAGE.json').read_bytes())['rows']
out=[]
for r in rows:
 if r['status']!='unsupported':continue
 i=str(r['id']);o=str(r['owner']);j=a['NinjiaSkillInfo_En.json'][o][i]
 out.append({**{x:r[x] for x in ['owner','id','group','source','reason','unlock']},'A_name_match':j['sname']==r['name'],'A_description_match':r['description'] in j.values(),'C_numeric_candidates':[n for n,d in c.items() if re.search(r'(?<!\d)'+i+r'(?!\d)',json.dumps(d))],'status':'UNKNOWN'})
print(len(out),sum(x['A_name_match'] for x in out),sum(x['A_description_match'] for x in out),sum(bool(x['C_numeric_candidates']) for x in out),co.Counter(x['reason'] for x in out))
save('evidence/skills85.json',out)
print({n:len(a[n+'.json']) for n in ['NinjiaInfo_En','EquipmentInfo_En','NinjiaExperience','PlayerExperience','UltimateTrials','Task_En','Beast_En']})
