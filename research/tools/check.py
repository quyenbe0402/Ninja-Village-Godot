import re,json,hashlib,zipfile
from pathlib import Path
e=Path('evidence')
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
with (e/'warnings.tsv').open('w') as out:
 for p in sorted(Path('decompiled').glob('*.c')):
  for i,line in enumerate(p.read_text().splitlines(),1):
   if 'WARNING' in line or 'halt_baddata' in line:print(p.name,i,line.strip(),sep='\t',file=out)
with (e/'checks.txt').open('w') as log:
 def ok(*args):print('PASS',*args,file=log,flush=True);print('PASS',*args)
 for tag,apk in zip('AB',sorted(Path('../00-nguon').glob('*.apk'))):
  digest=sha(apk)
  assert digest in (e/'inventory.txt').read_text() and digest in (e/'recheck.sha256').read_text()
  assert '\nVerifies\n' in (e/(tag+'-signature.txt')).read_text()
  rows=(e/(tag+'-files.tsv')).read_text().splitlines()[1:]
  with zipfile.ZipFile(apk) as z:
   assert z.testzip()==None
   assert len(rows)==sum(not p.is_dir() for p in z.infolist())
   for line in rows:
    n,s,c,h=line.split('\t')
    assert h==sha(Path('work')/tag/n)==hashlib.sha256(z.read(n)).hexdigest()
  ok(tag,digest,len(rows),'files match archive, CRC and signature log')
 for l in (e/'A-map.tsv').read_text().splitlines():
  k,p,h=l.split('\t');assert sha(Path(p))==h==sha(Path('work/A-resolved')/k)
 assert len((e/'A-map.tsv').read_text().splitlines())==1009
 ok('1009 resource mappings')
 for abi,n in [('arm64-v8a',30000),('armeabi-v7a',30984)]:
  lines=(e/(abi+'-index.tsv')).read_text().splitlines()[1:]
  assert [int(l.split()[0]) for l in lines]==list(range(n))
  ok(abi,n,'consecutive symbol entries')
 files=sorted(Path('decompiled').glob('*.c'));assert len(files)==144
 priority='getHeroStaticAttackAndDefenseByLevel getEquipmentStaticAttackAndDefenseByLevel calculateAttackAndDefense checkHeroSuitEffect isArmedHeroSkillActivated isDefendBeforeAttack getCurrentLevelMaxHeroSlots getWarsProcessData playWars checkWriteGroupBuff getProcessUseful'.split()
 for name in priority:assert any(p.stem.endswith('_'+name) for p in files)
 for p in files:
  va=p.name.split('_')[0];assert '0x'+va in p.read_text().splitlines()[0]
  assert (e/'asm'/(va+'.txt')).read_text().splitlines()[1].startswith(va.zfill(8))
 for l in ['ghidra-all','refine','bounds','tails']:
  s=(e/(l+'.log')).read_text();assert 'Save succeeded' in s and 'ERROR' not in s and 'FAIL ' not in s
 ok('144 Ghidra pseudo-C and disassembly pairs, 11 priority names, 4 completed Ghidra passes')
 for va,num,ptr,addr,s in [l.split('\t') for l in (e/'literals.tsv').read_text().splitlines()]:
  assert ptr in next(Path('decompiled').glob(va+'_*.c')).read_text().splitlines()[int(num)-1]
  assert int(ptr,16)-0x100000==int(addr,16)
 ok('literal references and base adjustment')
 js=Path('work/A-code/main.min.js').read_text().encode('utf-16-le')
 offsets=set()
 for l in (e/'A-battle.tsv').read_text().split('\n'):
  if not l:continue
  x,y,n,code=l.split('\t',3);offsets.add(int(x));assert re.sub('[\t\r\n]',' ',js[2*int(x):2*int(y)].decode('utf-16-le'))==code
 assert {12159,22043,22206,22370,29562,30992,31115,103752,457044,462298,619813,635675,987643,992788,994089,994761,996345,996528,997947,999028,999225,1000526,1003590,1005203,1008150,1030083,1036166,1371270,2132544}<=offsets
 ok(len(offsets),'JavaScript ranges match original')
 sample=json.loads((e/'A-sample.json').read_text()); assert len(sample['bce'])==14
 events=(e/'A-events.tsv').read_text().splitlines();assert len(events)==39
 for k,line in sample['bce'].items():
  parts=[s.split('\t')[2] for s in events if s.split('\t')[0]==k]
  if k=='r4': parts.insert(0,'1')
  assert ';'.join(parts)==line
 assert sum(int(s.split('_')[4]) for s in sample['a'].split(';'))==9205
 assert sum(int(s.split('_')[4]) for s in sample['d'].split(';'))==11341
 ok('A sample 14 rounds reconstructed from 39 events and r4 flag. Initial sums 9205 / 11341')
 b=json.loads(Path('work/B/assets/metafile/gamebase.json').read_text())
 assert b['heroStyleBaseOn']==json.loads((e/'B-style.json').read_text())['rows']
 assert len(b['heroStyleBaseOn'])==106
 ok('106 style rows match B gamebase')
 docs=sorted(Path('.').glob('*.md'));assert len(docs)==8
 links=[link for d in docs for link in re.findall(r'\]\(([^)]+)\)',d.read_text())]
 missing=[l for l in links if not Path(l).exists()];assert not missing,missing
 ok(len(docs),'reports',len(links),'local links')
