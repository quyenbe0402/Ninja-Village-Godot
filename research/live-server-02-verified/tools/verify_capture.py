"""Read-only local verifier for the specific owner capture. No network."""
from inspect_config import NAME, inspect, digest, pathlib, json, sys
from collections import Counter
from urllib.parse import urlsplit
p=pathlib.Path(sys.argv[1])
r=inspect(p)
body=(p/NAME).read_bytes()
if digest(body)!='1cd4427b6ab0d8fa4bb7520c3328a089e86c5544c3b183be7eb0435c95d0dbbf' or r['headers_sha256']!='b811db2bb63ae730ccde3fb6bcd470d9e6640cf3634dbb8da168a2734caf47c5' or r['json_check']!='pass' or r['length_match']!=True:
    raise SystemExit('Capture mismatch')
j=json.loads(body)
def shape(x):
    if isinstance(x,dict):return {k:shape(v) for k,v in sorted(x.items())}
    return type(x).__name__
goods=Counter(json.dumps(shape(v)) for v in j['goodsInfo'].values())
def leaves(x):
    if isinstance(x,dict):
        for v in x.values():yield from leaves(v)
    else:yield x
values=list(leaves(j))
urls=[urlsplit(x) for x in values if isinstance(x,str) and x.startswith(('http://','https://'))]
out={k:r[k] for k in ('url','start','end','status','sha256','headers_sha256','bytes','Content-Type','Content-Length','ETag','Last-Modified','json_check','length_match')}
out.update(receipt_sha256=digest((p/(NAME+'.meta')/'receipt.json').read_bytes()),root_fields=len(j),types={k:type(v).__name__ for k,v in j.items()},leaf_types=Counter(map(lambda v:type(v).__name__,values)),public_values={k:v for k,v in j.items() if k.endswith('-status') or k in ['isSnowy','curVersion','showFcm','languages']},goods_shapes=[dict(count=n,fields=json.loads(k)) for k,n in goods.items()],url_schemes=Counter(u.scheme for u in urls),resource_host_matches=sum(u.hostname=='hyhw-design.oss-ap-southeast-1.aliyuncs.com' for u in urls),resource_literal_counts={k:json.dumps(j).count(k) for k in ('resource_remote.ver','resource_remote.lst','staticEnc','.enc')})
print(json.dumps(out,indent=2))
