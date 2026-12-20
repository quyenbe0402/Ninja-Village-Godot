import glob,zipfile,hashlib,os,pathlib as P,collections,json
def digest(f):
 with open(f,'rb') as s:return hashlib.file_digest(s,'sha256').hexdigest()
for k,p in zip('AB',sorted(glob.glob('00-nguon/*.apk'))):
 root=P.Path('research/work')/k
 with zipfile.ZipFile(p) as z:
  assert all(not P.Path(x).is_absolute() and '..' not in P.Path(x).parts for x in z.namelist())
  bad=z.testzip();assert bad is None
  z.extractall(root)
  with open(f'research/evidence/{k}-files.tsv','w') as out:
   print('path','size','crc32','sha256',sep='\t',file=out)
   for x in z.filelist:
    if not x.is_dir():print(x.filename,x.file_size,'%08x'%x.CRC,digest(root/x.filename),sep='\t',file=out)
  print(k,p,os.stat(p).st_size,digest(p),len(z.filelist),len(set(z.namelist())),sum(x.file_size for x in z.filelist),'CRC OK')
