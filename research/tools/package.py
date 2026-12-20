import hashlib,zipfile,re
from pathlib import Path
paths=set(Path('.').glob('*.md'))
for d in ['evidence','tools','decompiled']:
 paths.update(p for p in Path(d).rglob('*') if p.is_file() and '__pycache__' not in str(p))
for p in Path('.').glob('*.md'):
 paths.update(Path(l) for l in re.findall(r'\]\(([^)]+)\)',p.read_text()) if Path(l).is_file())
assert not any(p.suffix.lower() in ['.mp4','.apk','.so','.dex'] for p in paths)
manifest=''.join(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+str(p)+'\n' for p in sorted(paths))
archive=Path('Phase-00-review.zip')
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=7) as z:
 for p in sorted(paths):z.write(p)
 z.writestr('SHA256SUMS',manifest)
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 for l in z.read('SHA256SUMS').decode().splitlines():
  h,name=l.split('  ',1)
  assert hashlib.sha256(z.read(name)).hexdigest()==h
 print(len(paths),'files validated, plus SHA256SUMS')
digest=hashlib.sha256(archive.read_bytes()).hexdigest()+'  '+archive.name
Path(str(archive)+'.sha256').write_text(digest+'\n')
print(digest)
