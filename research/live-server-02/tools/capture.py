"""Optional, run separately in a network-enabled environment. No APK or login."""
import datetime,hashlib,json,subprocess,tempfile,pathlib,os
os.umask(0o077)
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
root=pathlib.Path(tempfile.mkdtemp(prefix='capture-',dir=pathlib.Path(__file__).resolve().parents[2]))
for name,url in [('hwMagicConfig.json','https://hyhw-online-config.oss-ap-southeast-1.aliyuncs.com/hwMagicConfig.json')]:
 d=root/(name+'.meta');d.mkdir()
 info=dict(start=now(),url=url,method='GET')
 r=subprocess.run(['curl','-q','-sS','--proto','=https','--max-time','20','--max-filesize','2097152','-D',str(d/'headers'),'-o',str(root/name),'-w','%{http_code}',url],capture_output=True,text=True)
 info.update(end=now(),status=r.stdout,exit=r.returncode)
 if r.returncode==0 and (root/name).is_file():
  b=(root/name).read_bytes()
  info.update(bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),headers_sha256=hashlib.sha256((d/'headers').read_bytes()).hexdigest())
  if name.endswith('.json'):
   try:
    j=json.loads(b.decode('utf-8-sig'));info.update(root_type=type(j).__name__,count=len(j) if isinstance(j,(dict,list)) else None)
   except ValueError:info['valid_json']=False
 (d/'receipt.json').write_text(json.dumps(info,indent=2))
print('Private capture:',root,'curl exit',r.returncode,'status',r.stdout)
if r.returncode or r.stdout!='200' or 'sha256' not in info:
 raise SystemExit('STOP. Check private receipt. Do not send raw headers or body.')
import sys
subprocess.run([sys.executable,'-B',str(pathlib.Path(__file__).with_name('inspect_config.py')),str(root)],check=True)
