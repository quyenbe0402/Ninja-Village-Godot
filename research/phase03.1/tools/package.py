"""Build and test the exact extracted review bundle, without the workspace."""
from pathlib import Path
import hashlib,zipfile,tempfile,subprocess,sys,re
root=Path(__file__).resolve().parents[1]
archive=root/'Phase-03.1-review.zip'
manifest=root/'MANIFEST.sha256'
def digest(path):
    with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
for p in root.glob('*.md'):
    for link in re.findall(r'\]\(([^)]+)\)',p.read_text()):
        if not (root/link).is_file():raise ValueError((p.name,link))
files=[]
for path in sorted(root.rglob('*')):
    if not path.is_file() or path==manifest or path.name.startswith('Phase-03.1-review.zip'):continue
    if '__pycache__' in path.parts:continue
    if path.is_symlink() or path.suffix in ('.key','.p12','.jks','.keystore','.pem'):raise ValueError(path)
    files.append(path)
manifest.write_text(''.join(f'{digest(p)}  {p.relative_to(root)}\n' for p in files))
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=5,strict_timestamps=False) as z:
    for p in files+[manifest]:z.write(p,p.relative_to(root))
with tempfile.TemporaryDirectory() as tmp:
    with zipfile.ZipFile(archive) as z:z.extractall(tmp)
    def run(*args):subprocess.run(args,cwd=tmp,check=True)
    run('sha256sum','-c','MANIFEST.sha256','--quiet')
    run('sha256sum','-c','BattleLab-Phase03.1-debug.apk.sha256')
    run('tsc','--noEmit','--strict','--target','ES2022','--module','nodenext','--allowImportingTsExtensions',
        *[str(p.relative_to(root)) for p in sorted((root/'src').glob('*.ts'))])
    run('node','tests/core.mjs')
    run('node','tests/hardening.mjs')
    run('node','tests/app.mjs')
    run(sys.executable,'-B','tests/verify.py')
    actual=subprocess.check_output(['node','tools/run.mjs','example.json'],cwd=tmp)
    if actual!=(Path(tmp)/'evidence/generated.json').read_bytes():raise ValueError('unexpected trace')
    run('node','tools/build.mjs')
    run('node','tools/audit.mjs')
    run('sha256sum','-c','MANIFEST.sha256','--quiet')
checksum=archive.with_suffix('.zip.sha256')
checksum.write_text(f'{digest(archive)}  {archive.name}\n')
print(len(files),'manifest entries,',archive.stat().st_size,'bytes')
print(checksum.read_text())
