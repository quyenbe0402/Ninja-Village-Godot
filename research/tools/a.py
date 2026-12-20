import json,zipfile,pathlib as P,hashlib,shutil
a=P.Path('work/A/assets/egret-game')
with zipfile.ZipFile(next(a.glob('game_code*.zip'))) as z:
 assert z.testzip()==None
 z.extractall('work/A-code')
m=json.loads(P.Path('work/A-code/all.manifest').read_text())
idx={p.stem:p for p in (a/'resource').glob('*/*')}
with open('evidence/A-map.tsv','w') as out:
 for path,v in m.items():
  p=idx[str(v['v'])+'_'+str(v['s'])]
  dst=P.Path('work/A-resolved')/path
  assert dst.resolve().is_relative_to(P.Path('work/A-resolved').resolve()) and p.stat().st_size==v['s']
  dst.parent.mkdir(exist_ok=True,parents=True);shutil.copyfile(p,dst)
  print(path,p,hashlib.sha256(p.read_bytes()).hexdigest(),sep='\t',file=out)
for p in P.Path('work/A-code').glob('*.*'):print(p,hashlib.sha256(p.read_bytes()).hexdigest())
