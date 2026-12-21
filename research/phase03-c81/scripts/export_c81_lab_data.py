"""Export only C 8.1 equipment and localized labels. Run with --check for CI."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT.parent / 'skill-effect-recovery-02' / 'data'
OUT = ROOT / 'godot' / 'data'


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def project():
    db = read(ROOT / 'SKILL_DATABASE_C81.json')
    items = read(SRC / 'decoded_EN/item.json')
    heroes = read(SRC / 'decoded_VN/hero.json')
    skills = read(SRC / 'decoded_VN/skill.json')
    equipment = {eid: {k: row[k] for k in ('name', 'star', 'type', 'para1', 'para2')}
                 for eid, row in items.items() if row['isColl'] == 1 and row['type'] in (0, 1)}
    if len(equipment) != 312 or any(int(eid) < 40000 for eid in equipment):
        raise ValueError('Unexpected C 8.1 equipment table')
    labels = {'heroes': {}, 'skills': {}}
    for form in db['forms']:
        key = str(form['heroId'])
        vn = heroes[key]
        if any(int(vn[f]) != int(form[f]) for f in ('star', 'skill1', 'skill2', 'updateId')):
            raise ValueError('Incompatible hero row ' + key)
        labels['heroes'][key] = vn['name']
    for key, row in db['skills'].items():
        if row['inDirectCollection']:
            vn = skills[key]
            if any(row[f] != vn[f] for f in ('type', 'x', 'y', 'z')):
                raise ValueError('Incompatible direct skill ' + key)
            labels['skills'][key] = vn['name']
    if len(labels['heroes']) != 873 or len(labels['skills']) != 498:
        raise ValueError('Incomplete C 8.1 labels')
    return {'EQUIPMENT_C81.json': equipment, 'LABELS_VI_C81.json': labels}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for filename, data in project().items():
        encoded = (json.dumps(data, ensure_ascii=False, sort_keys=True, indent=2) + '\n').encode()
        target = OUT / filename
        if args.check:
            if target.read_bytes() != encoded:
                raise ValueError(f'{filename} differs from C 8.1 data')
        else:
            target.write_bytes(encoded)
        print(filename, 'OK')


if __name__ == '__main__':
    main()
