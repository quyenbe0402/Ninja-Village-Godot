"""Package an offline review and verify the extracted copy with no external inputs."""
from pathlib import Path
import hashlib,zipfile,tempfile,subprocess,sys,re
root=Path(__file__).resolve().parents[1]
archive=root/'Phase-02-review.zip'
manifest=root/'MANIFEST.sha256'
def digest(path):
    with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
for p in root.glob('*.md'):
    for link in re.findall(r'\]\(([^)]+)\)',p.read_text()):
        if not (root/link).is_file():raise ValueError((p.name,link))
files=[]
for path in sorted(root.rglob('*')):
    if not path.is_file() or path==manifest or path.name.startswith('Phase-02-review.zip'):continue
    if set(path.parts)&{'.godot','__pycache__'} or path.suffix in ('.import','.uid','.pyc'):continue
    if path.is_symlink():raise ValueError(path)
    files.append(path)
manifest.write_text(''.join(f'{digest(p)}  {p.relative_to(root)}\n' for p in files))
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=5,strict_timestamps=False) as z:
    for p in files+[manifest]:z.write(p,p.relative_to(root))
with tempfile.TemporaryDirectory() as tmp:
    with zipfile.ZipFile(archive) as z:z.extractall(tmp)
    def run(*args):subprocess.run(args,cwd=tmp,check=True)
    run('sha256sum','-c','MANIFEST.sha256','--quiet')
    run(sys.executable,'-B','-m','unittest','discover','-s','tests')
    run('node','tests/player.js')
    run(sys.executable,'-B','tools/investigate.py')
    run('sha256sum','-c','MANIFEST.sha256','--quiet')
    run('sha256sum','-c','BattleLab-debug.apk.sha256')
checksum=archive.with_suffix('.zip.sha256')
checksum.write_text(f'{digest(archive)}  {archive.name}\n')
print(len(files),'manifest entries,',archive.stat().st_size,'bytes')
print(checksum.read_text())
