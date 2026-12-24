"""Read-only inventory of the owner's APKs and recovered C catalogue. Write TSV to stdout."""
import csv
import hashlib
import json
import plistlib
import sys
from collections import defaultdict
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
SOURCES = {
    'A': (ROOT / '00-nguon/Ninja+Coming-Strategy+Card+Ninja+Games_1.0.6_APKPure.apk',
          '14770eab8c6c65d3e884e552377377298098e82ca20cd6046071ea13f96c2dab'),
    'B': (ROOT / '00-nguon/com.dygame.hzyz.apk',
          '9b9a2565e06a9275b28437bd57e92a7eb67d718cde3251f4a16706cfbe186ede'),
    'C': (Path.home() / 'Bản tải về/com.pn.web-8.1.apk',
          '34ecc9fc70b5e9ef615f3df67ebe72457796ab1b22db457566bff4b30983d85b'),
}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def inventory(apk):
    pairs, frames = {}, defaultdict(list)
    with ZipFile(apk) as z:
        for name in sorted(z.namelist()):
            if not name.startswith('assets/TP/') or not name.endswith('.plist'):
                continue
            raw = z.read(name)
            sheet = plistlib.loads(raw)
            texture = 'assets/TP/' + sheet['metadata']['textureFileName']
            if name in pairs:
                raise ValueError(f'Duplicate plist {name}')
            pairs[name] = (texture, digest(raw), digest(z.read(texture)))
            for key in sheet['frames']:
                frames[key].append(name)
    return pairs, frames


def verify_cache():
    base = ROOT / 'research/collection/recovery02/device_pull'
    manifest = json.loads((base / 'resource_cache.lst').read_bytes())
    version = manifest.pop('version')
    for name, (checksum, size, _) in manifest.items():
        path = (base / name.removeprefix('localization_')).resolve()
        if not path.is_relative_to(base.resolve()):
            raise ValueError(name)
        data = path.read_bytes()
        # Match the legacy manifest's checksum and size, without asserting authenticity.
        if len(data) != size or hashlib.md5(data, usedforsecurity=False).hexdigest() != checksum:
            raise ValueError(f'Cache mismatch {name}')
    print(f'C cache version={version} matched={len(manifest)}', file=sys.stderr)


def main():
    for label, (path, expected) in SOURCES.items():
        with path.open('rb') as source:
            if hashlib.file_digest(source, 'sha256').hexdigest() != expected:
                raise ValueError(f'Unexpected APK {label}')
    verify_cache()
    b, _ = inventory(SOURCES['B'][0])
    c, frames = inventory(SOURCES['C'][0])
    common = b.keys() & c.keys()
    print(f'B={len(b)} C={len(c)} common={len(common)} identical={sum(c[k] == b[k] for k in common)}',
          file=sys.stderr)
    print(f'C frame entries={sum(map(len, frames.values()))} distinct={len(frames)}', file=sys.stderr)
    db = json.loads((ROOT / 'research/phase03-c81/SKILL_DATABASE_C81.json').read_bytes())
    out = csv.writer(sys.stdout, delimiter='\t', lineterminator='\n')
    out.writerow(['C_form_id', 'root', 'candidate_frame', 'exact_name_count', 'plist',
                  'texture', 'plist_sha256', 'texture_sha256'])
    for root in (True, False):
        forms = [f for f in db['forms'] if f['root'] is root]
        hits = unique = 0
        for form in forms:
            key = str(form['heroId']) + '_big.png'
            matches = frames.get(key, [])
            hits += bool(matches)
            unique += len(matches) == 1
            for name in matches or ['']:
                out.writerow([form['heroId'], root, key, len(matches), name,
                              *c.get(name, ('', '', ''))])
        print(f'C root={root} forms={len(forms)} matches={hits} unique={unique}', file=sys.stderr)


if __name__ == '__main__':
    main()
