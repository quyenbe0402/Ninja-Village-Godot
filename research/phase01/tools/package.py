"""Build an offline review bundle, omitting working files and full games."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED,ZipInfo
import hashlib,re
root=Path(__file__).resolve().parents[1]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
    files=list(root.glob('*.md'))+[root/n for n in ['SKILL_REGISTRY.json','SKILL_SCHEMA.json','VIDEO_EVIDENCE.tsv']]
    files+=[p for d in ('tools','tests','evidence') for p in (root/d).rglob('*') if p.is_file() and '__pycache__' not in p.parts]
    for p in root.glob('*.md'):
        for ref in re.findall(r'\]\(([^)]+)\)',p.read_text()):
            assert root/ref in files,(p.name,ref)
    manifest=root/'MANIFEST.sha256'
    manifest.write_text(''.join(f'{sha(p)}  {p.relative_to(root)}\n' for p in sorted(files)))
    files.append(manifest)
    target=root/'Phase-01-review.zip'
    with ZipFile(target,'w') as z:
        for p in sorted(files):
            assert p.suffix not in ('.apk','.zip','.pyc')
            entry=ZipInfo('research/phase01/'+p.relative_to(root).as_posix(),(2026,12,16,0,0,0))
            entry.external_attr=0o100644<<16
            z.writestr(entry,p.read_bytes(),compress_type=ZIP_DEFLATED,compresslevel=6)
    with ZipFile(target) as z:
        assert z.testzip() is None
        assert len(set(z.namelist()))==len(files)
    print(len(files),target.stat().st_size,sha(target))
    target.with_suffix('.zip.sha256').write_text(f'{sha(target)}  {target.name}\n')
if __name__=='__main__':build()
