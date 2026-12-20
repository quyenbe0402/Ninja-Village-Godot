"""Local-only analysis. Never publish a capture directory or its private report."""
import hashlib, json, os, pathlib, re, sys
from email.parser import BytesHeaderParser
from urllib.parse import urlsplit

URL = 'https://hyhw-online-config.oss-ap-southeast-1.aliyuncs.com/hwMagicConfig.json'
NAME = 'hwMagicConfig.json'
def digest(b):
    return hashlib.sha256(b).hexdigest()

def reject(_):
    raise ValueError('invalid constant')

def unique(pairs):
    d = dict(pairs)
    if len(pairs) != len(d):
        raise ValueError('duplicate key')
    return d

def inspect(root):
    meta = root/(NAME+'.meta')
    r = json.loads((meta/'receipt.json').read_bytes())
    if (r['method'],r['url'],r['exit'],r['status']) != ('GET',URL,0,'200'):
        raise ValueError('transport')
    b = (root/NAME).read_bytes()
    headers = (meta/'headers').read_bytes()
    if len(b)!=r['bytes'] or len(b)>2097152 or digest(b)!=r['sha256'] or digest(headers)!=r['headers_sha256']:
        raise ValueError('receipt')
    blocks = re.split(rb'\r?\n\r?\n',headers)
    last = [part for part in blocks if part.startswith(b'HTTP/')][-1]
    status, fields = last.split(b'\n',1)
    if status.split()[1]!=b'200':
        raise ValueError('headers')
    h = BytesHeaderParser().parsebytes(fields)
    result = {k:r[k] for k in ('start','end','url','status','bytes','sha256','headers_sha256')}
    for key in ('Content-Type','Content-Length','Last-Modified','ETag','Content-Encoding'):
        result[key]=h.get(key)
    n = result['Content-Length']
    result['length_match'] = None if n is None else (len(h.get_all('Content-Length'))==1 and n.isdecimal() and int(n)==len(b))
    if result['length_match'] is False:
        raise ValueError('length')
    try:
        j=json.loads(b.decode('utf-8-sig'),parse_constant=reject,object_pairs_hook=unique)
    except (ValueError, RecursionError):
        result['json_check']='failed_strict_or_ambiguous'
        return result
    result.update(json_check='pass',root_type=type(j).__name__)
    lang = j.get('languages') if isinstance(j,dict) else None
    result['languages_type']=type(lang).__name__
    result['languages_count']=len(lang) if isinstance(lang,(list,dict)) else None
    result['versions']=[]
    result['resource_fields']=[]
    result['filePrefix']=[]
    result['url_fields']=[]
    def walk(obj,path):
        if isinstance(obj,list):
            for idx,elem in enumerate(obj):
                walk(elem,path+[idx])
        if isinstance(obj,dict):
            for k,v in obj.items():
                p=path+[k]
                if re.search('secret|key|pass|token|auth|sign|credential|cookie|account|session',k,re.I):
                    continue
                t={'path':p,'type':type(v).__name__}
                if re.search('version|^ver$',k,re.I):
                    result['versions'].append(dict(t,value=v if isinstance(v,(str,int,float)) else None))
                if re.search('resource|update|cdn|patch|^res|^filePrefix$',k,re.I):
                    result['resource_fields'].append(t)
                if k=='filePrefix':
                    result['filePrefix'].append(dict(t,value=v if isinstance(v,str) else None))
                walk(v,p)
        if isinstance(obj,str) and obj.startswith(('https://','http://')):
            try:
                u=urlsplit(obj)
                if u.hostname and not (u.username or u.password or u.query or u.fragment):
                    result['url_fields'].append({'path':path,'origin':u.scheme+'://'+u.hostname,'manifest_name':u.path.split('/')[-1] if u.path.endswith(('/resource_remote.lst','/resource_remote.ver')) else None})
            except ValueError:
                pass
    walk(j,[])
    status=j.get('8-1-status') if isinstance(j,dict) else None
    result['8-1-status']=status if status in ('public','test') else 'missing_or_other'
    result['public_branch']=status=='public'
    result['indexed_prefixes']={k:isinstance(x,dict) and isinstance(x.get('filePrefix'),str) and bool(x['filePrefix']) for k,x in lang.items() if re.fullmatch('[0-9]+',k)} if isinstance(lang,dict) else None
    result['default_1_prefix_present']=(result['indexed_prefixes'] or {}).get('1',False)
    return result

if __name__=='__main__':
    os.umask(0o077)
    root=pathlib.Path(sys.argv[1]).resolve()
    try:
        result=inspect(root)
    except (ValueError,KeyError,IndexError,OSError,TypeError,RecursionError):
        raise SystemExit('STOP. Check local capture, receipt and headers.')
    target=root/'inspection.private.json'
    target.write_text(json.dumps(result,indent=2)+'\n')
    print('JSON:',result['json_check'],'bytes:',result['bytes'],'SHA-256:',result['sha256'])
    print('Keep files private. No follow-up requests made.')
    if result['json_check']!='pass':
        raise SystemExit(1)
