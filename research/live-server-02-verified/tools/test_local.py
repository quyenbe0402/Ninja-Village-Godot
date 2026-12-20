"""Synthetic fixtures only, never makes network requests."""
import json, tempfile
from pathlib import Path
from inspect_config import inspect, NAME, URL, digest
with tempfile.TemporaryDirectory() as d:
    root=Path(d)
    m=root/(NAME+'.meta')
    m.mkdir()
    def run(b,n=None):
        h=('HTTP/1.1 200 OK\r\nContent-Length: %d\r\nETag: "dummy"\r\n\r\n'%(len(b) if n is None else n)).encode()
        (m/'headers').write_bytes(h)
        (root/NAME).write_bytes(b)
        (m/'receipt.json').write_text(json.dumps(dict(method='GET',url=URL,exit=0,status='200',bytes=len(b),sha256=digest(b),headers_sha256=digest(h),start='',end='')))
        return inspect(root)
    v=run(b'{"8-1-status":"public","languages":{"1":{"filePrefix":"fixture"}},"version":"0"}')
    assert v['public_branch'] and v['default_1_prefix_present'] and v['versions'][0]['value']=='0'
    assert not run(b'{"languages":[{"filePrefix":"fixture"}]}')['default_1_prefix_present']
    assert not run(b'{"8-1-status":"test"}')['public_branch']
    for b in (b'{',b'{"k":1,"k":2}',b'NaN'):
        assert run(b)['json_check']!='pass'
    try: run(b'{}',9)
    except ValueError: pass
    else: raise AssertionError
    (root/NAME).write_bytes(b'[]')
    try: inspect(root)
    except ValueError: pass
    else: raise AssertionError
print('PASS 8 synthetic checks: public, language array, test, malformed, duplicate, nonfinite, length, mutation')
