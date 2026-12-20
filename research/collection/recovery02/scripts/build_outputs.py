#!/usr/bin/env python3
"""Build per-card exports from decoded APK C update tables and 52-page OCR."""
import csv, json, os, re, hashlib, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COLL = os.path.dirname(ROOT)
SLOTS = os.path.join(COLL, 'Ninja-Skills', 'slots.csv')
OCR_SLOTS = os.path.join(COLL, 'ocr_slots_names.json')
OCR_RAW = os.path.join(COLL, 'ocr_pages_raw.json')

def load(p):
    with open(p, encoding='utf-8') as f:
        return json.load(f)

hero = load(os.path.join(ROOT, 'decoded/EN/hero.json'))
skill = load(os.path.join(ROOT, 'decoded/EN/skill.json'))
skill_desc = load(os.path.join(ROOT, 'decoded/EN/skill_desc.json'))
item = load(os.path.join(ROOT, 'decoded/EN/item.json'))
config = load(os.path.join(ROOT, 'decoded/EN/config.json'))
exp = load(os.path.join(ROOT, 'decoded/EN/exp.json'))

def pidnum(v):
    try:
        return int(str(v.get('pid', '0')))
    except Exception:
        return None

def norm(s):
    return re.sub(r'[^a-z0-9]', '', (s or '').strip().lower())

# ARM64 filter: star 1..5, isColl == 1, atoi(pid) == 0.
groups = {'normal_1': [], 'normal_2': [], 'normal_3': [], 'normal_4': [],
          'normal_5': [], 'event': [], 'commemorative': []}
for star in range(1, 6):
    for k, v in hero.items():
        if v.get('star') != star or v.get('isColl') != 1 or pidnum(v) != 0:
            continue
        mark = v.get('mark', 0)
        style = v.get('style', 0)
        if mark >= 1:
            g = 'commemorative'
        elif style >= 10 or style == -1:
            g = 'event'
        else:
            g = f'normal_{star}'
        groups[g].append((k, v))

slots = list(csv.DictReader(open(SLOTS, encoding='utf-8-sig')))
ocr_rows = load(OCR_SLOTS)
assert len(slots) == 436 and len(ocr_rows) == 436

group_map = {'5 commemorative': 'commemorative', '5 event': 'event', '5': 'normal_5',
             '4': 'normal_4', '3': 'normal_3', '2': 'normal_2', '1': 'normal_1'}
tab_map = {'1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '5 event': 6, '5 commemorative': 7}
label_map = {'1': '1-star normal', '2': '2-star normal', '3': '3-star normal',
             '4': '4-star normal', '5': '5-star normal',
             '5 event': '5-star event/special tab', '5 commemorative': '5-star commemorative tab'}

def skill_info(sid):
    sid = int(sid or 0)
    if sid == 0 or str(sid) not in skill:
        return None
    s = skill[str(sid)]
    t = s.get('type')
    tpl = skill_desc[t] if isinstance(t, int) and 0 <= t < len(skill_desc) else None
    return {
        'id': sid,
        'name': s.get('name'),
        'type': t,
        'level': s.get('level'),
        'position': s.get('position'),
        'passive': s.get('passive'),
        'anime': s.get('anime'),
        'effect': s.get('effect'),
        'x': s.get('x'), 'y': s.get('y'), 'z': s.get('z'),
        'cycle': s.get('cycle'),
        'description': s.get('description'),
        'effect_template': tpl,
    }

cards = []
# pair each group's slots with the hero list in exact client order
for gkey in group_map:
    rs = [r for r in ocr_rows if r['Group'] == gkey]
    entries = groups[group_map[gkey]]
    assert len(rs) == len(entries), (gkey, len(rs), len(entries))
    for r, (hid, v) in zip(rs, entries):
        ocr_name = r.get('ocr_name', '').strip()
        manual = (r['Page'] == 'images/g02.png' and r['Position 1-9'] == '5') or \
                 (r['Page'] == 'images/h01.png' and r['Position 1-9'] == '2')
        s1 = skill_info(v.get('skill1'))
        s2 = skill_info(v.get('skill2'))
        ui = v.get('updateItems')
        silver = item_id = item_qty = None
        if isinstance(ui, list) and len(ui) > 2 and isinstance(ui[2], list) and len(ui[2]) >= 2:
            silver = ui[0]
            item_id = ui[2][0]
            item_qty = ui[2][1]
        uid = int(v.get('updateId') or 0)
        target = hero.get(str(uid)) if uid else None
        cards.append({
            'slot_seq': len(cards) + 1,
            'tab': tab_map[gkey],
            'group': gkey,
            'group_label': label_map[gkey],
            'page': r['Page'],
            'position_1_9': int(r['Position 1-9']),
            'state': r['State'],
            'owned': r['State'] == 'visible',
            'card_art_key': r.get('Card') or None,
            'ocr_name': ocr_name,
            'ocr_score': r.get('ocr_score'),
            'ocr_method': 'manual_visual' if manual else 'rapidocr',
            'ocr_name_matches_hero': norm(ocr_name) == norm(v.get('name')),
            'hero_id': int(hid),
            'name_raw': v.get('name'),
            'name': (v.get('name') or '').strip(),
            'star': v.get('star'),
            'style': v.get('style'),
            'mark': v.get('mark'),
            'godCondition': v.get('godCondition'),
            'isColl': v.get('isColl'),
            'pid': v.get('pid'),
            'group_field': v.get('group'),
            'gender': v.get('gender'),
            'atk': v.get('atk'),
            'def': v.get('def'),
            'atkGrowth': v.get('atkGrowth'),
            'defGrowth': v.get('defGrowth'),
            'tough': v.get('tough'),
            'toughGrowth': v.get('toughGrowth'),
            'toughMax': v.get('toughMax'),
            'skill1': s1,
            'skill2': s2,
            'skill0_bonds': v.get('skill0'),
            'updatedSkills': v.get('updatedSkills'),
            'updateId': uid,
            'evolution_target_exists': bool(uid and str(uid) in hero),
            'evolution_target_name': (target.get('name') or '').strip() if target else None,
            'update_silver': silver,
            'update_item_id': item_id,
            'update_item_name': (item.get(str(item_id), {}) or {}).get('name') if item_id else None,
            'update_item_qty': item_qty,
            'splitDrop': v.get('splitDrop'),
            'splitCost': v.get('splitCost'),
            'description': v.get('description'),
            'drop': v.get('drop'),
            'freeRate': v.get('freeRate'),
            'magicStuff': v.get('magicStuff'),
            'magicEffect': v.get('magicEffect'),
            'dropSource': v.get('dropSource'),
            'exp': v.get('exp'),
            '_index': v.get('_index'),
            'mirror': v.get('mirror'),
        })

assert len(cards) == 436

# 1) full JSON per card
shutil.copy2(OCR_RAW, os.path.join(ROOT, 'ocr/ocr_pages_raw.json'))
with open(os.path.join(ROOT, 'data/hero_collection_436.json'), 'w', encoding='utf-8') as f:
    json.dump(cards, f, ensure_ascii=False, indent=1)

# 2) flat CSV per card
flat_cols = [
    'slot_seq', 'tab', 'group', 'group_label', 'page', 'position_1_9', 'state', 'owned',
    'card_art_key', 'ocr_name', 'ocr_score', 'ocr_method', 'ocr_name_matches_hero',
    'hero_id', 'name', 'star', 'style', 'mark', 'godCondition', 'isColl', 'pid',
    'atk', 'def', 'atkGrowth', 'defGrowth', 'tough', 'toughGrowth', 'toughMax',
    'skill1_id', 'skill1_name', 'skill1_type', 'skill1_level', 'skill1_x', 'skill1_y', 'skill1_z',
    'skill2_id', 'skill2_name', 'skill2_type', 'skill2_level', 'skill2_x', 'skill2_y', 'skill2_z',
    'updateId', 'evolution_target_name', 'update_silver', 'update_item_id', 'update_item_name',
    'update_item_qty', 'splitDrop', 'splitCost', 'description'
]
def flat_row(c):
    r = {k: c.get(k) for k in flat_cols}
    for n in (1, 2):
        s = c.get(f'skill{n}')
        r[f'skill{n}_id'] = s['id'] if s else None
        r[f'skill{n}_name'] = s['name'] if s else None
        r[f'skill{n}_type'] = s['type'] if s else None
        r[f'skill{n}_level'] = s['level'] if s else None
        r[f'skill{n}_x'] = s['x'] if s else None
        r[f'skill{n}_y'] = s['y'] if s else None
        r[f'skill{n}_z'] = s['z'] if s else None
    for k in ('splitDrop', 'updatedSkills', 'skill0_bonds'):
        pass
    r['splitDrop'] = json.dumps(c.get('splitDrop'), ensure_ascii=False)
    return r
with open(os.path.join(ROOT, 'data/hero_collection_436.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, fieldnames=flat_cols, extrasaction='ignore')
    w.writeheader()
    for c in cards:
        w.writerow(flat_row(c))

# 3) all 948 raw hero records
coll_ids = {str(c['hero_id']) for c in cards}
all_cols = ['hero_id', 'name', 'star', 'isColl', 'pid', 'mark', 'style', 'godCondition',
            'atk', 'def', 'atkGrowth', 'defGrowth', 'tough', 'toughGrowth', 'toughMax',
            'skill1', 'skill2', 'updateId', 'updateItems', 'splitDrop', 'splitCost',
            'is_collection_entry', 'collection_group']
coll_group_by_id = {str(c['hero_id']): c['group'] for c in cards}
with open(os.path.join(ROOT, 'data/hero_all_948.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, fieldnames=all_cols, extrasaction='ignore')
    w.writeheader()
    for k, v in hero.items():
        w.writerow({
            'hero_id': k, 'name': (v.get('name') or '').strip(), 'star': v.get('star'),
            'isColl': v.get('isColl'), 'pid': v.get('pid'), 'mark': v.get('mark'),
            'style': v.get('style'), 'godCondition': v.get('godCondition'),
            'atk': v.get('atk'), 'def': v.get('def'), 'atkGrowth': v.get('atkGrowth'),
            'defGrowth': v.get('defGrowth'), 'tough': v.get('tough'),
            'toughGrowth': v.get('toughGrowth'), 'toughMax': v.get('toughMax'),
            'skill1': v.get('skill1'), 'skill2': v.get('skill2'),
            'updateId': v.get('updateId'),
            'updateItems': json.dumps(v.get('updateItems'), ensure_ascii=False),
            'splitDrop': json.dumps(v.get('splitDrop'), ensure_ascii=False),
            'splitCost': v.get('splitCost'),
            'is_collection_entry': k in coll_ids,
            'collection_group': coll_group_by_id.get(k),
        })

# 4) OCR per-slot CSV
ocr_cols = ['slot_seq', 'group', 'page', 'position_1_9', 'state', 'ocr_name', 'ocr_score',
            'ocr_method', 'hero_id', 'hero_name', 'name_matches_hero']
with open(os.path.join(ROOT, 'ocr/ocr_slots_436.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, fieldnames=ocr_cols)
    w.writeheader()
    for c in cards:
        w.writerow({
            'slot_seq': c['slot_seq'], 'group': c['group'], 'page': c['page'],
            'position_1_9': c['position_1_9'], 'state': c['state'],
            'ocr_name': c['ocr_name'], 'ocr_score': c['ocr_score'], 'ocr_method': c['ocr_method'],
            'hero_id': c['hero_id'], 'hero_name': c['name'],
            'name_matches_hero': c['ocr_name_matches_hero'],
        })

# 5) OCR page summary
page_rows = []
ocr_raw = load(OCR_RAW)
for pg, items in ocr_raw.items():
    rs = [r for r in ocr_rows if r['Page'] == pg]
    # count name boxes in the three grid rows (exclude tab labels/headers)
    names = [c for c in cards if c['page'] == pg]
    page_rows.append({
        'page': pg, 'group': rs[0]['Group'] if rs else '',
        'card_slots': len(rs), 'ocr_text_items': len(items),
        'ocr_name_slots': sum(1 for c in names if c['ocr_name']),
        'slot_positions': ';'.join(r['Position 1-9'] for r in rs),
    })
with open(os.path.join(ROOT, 'ocr/ocr_page_summary.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, fieldnames=list(page_rows[0].keys()))
    w.writeheader(); w.writerows(page_rows)

# 6) skills referenced by collection and items
ref_skills = {}
for c in cards:
    for n in (1, 2):
        s = c.get(f'skill{n}')
        if s and str(s['id']) not in ref_skills:
            ref_skills[str(s['id'])] = s
with open(os.path.join(ROOT, 'data/skills_referenced_by_collection.json'), 'w', encoding='utf-8') as f:
    json.dump(ref_skills, f, ensure_ascii=False, indent=1)
ref_items = {str(i): item[str(i)] for i in sorted({str(c['update_item_id']) for c in cards if c['update_item_id']})}
with open(os.path.join(ROOT, 'data/items_referenced_by_collection.json'), 'w', encoding='utf-8') as f:
    json.dump(ref_items, f, ensure_ascii=False, indent=1)
with open(os.path.join(ROOT, 'data/skill_desc_161.json'), 'w', encoding='utf-8') as f:
    json.dump(skill_desc, f, ensure_ascii=False, indent=1)
# config subset relevant to progression/potential
cfg_keys = ['growth', 'skill', 'cardlevel', 'randomSkill', 'starStepLimtLevel', 'bodySkill',
            'rebirth', 'potentialActivation', 'potentialInheritCfg', 'potentialBreakCfg',
            'train', 'slotlevel', 'cardMax']
with open(os.path.join(ROOT, 'data/config_relevant_subset.json'), 'w', encoding='utf-8') as f:
    json.dump({k: config[k] for k in cfg_keys if k in config}, f, ensure_ascii=False, indent=1)
with open(os.path.join(ROOT, 'data/exp_60.json'), 'w', encoding='utf-8') as f:
    json.dump(exp, f, ensure_ascii=False, indent=1)

# 7) hashes + copy key raw pulls
raw_dir = os.path.join(ROOT, 'evidence/device_pull_EN/staticEnc')
os.makedirs(raw_dir, exist_ok=True)
key_files = ['hero.enc', 'skill.enc', 'skill_desc.enc', 'config.enc', 'exp.enc', 'item.enc', 'user.enc']
def sha256(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()
manifest = []
for name in key_files:
    src = os.path.join(ROOT, 'device_pull/EN/staticEnc', name)
    dst = os.path.join(raw_dir, name)
    shutil.copy2(src, dst)
    manifest.append({'file': f'localization_EN/staticEnc/{name}', 'bytes': os.path.getsize(src), 'sha256': sha256(src)})
shutil.copy2(os.path.join(ROOT, 'device_pull/resource_cache.lst'), os.path.join(ROOT, 'evidence/device_pull_EN/resource_cache.lst'))
manifest.append({'file': 'resource_cache.lst', 'bytes': os.path.getsize(os.path.join(ROOT, 'device_pull/resource_cache.lst')),
                 'sha256': sha256(os.path.join(ROOT, 'device_pull/resource_cache.lst'))})
with open(os.path.join(ROOT, 'evidence/device_pull_manifest.json'), 'w', encoding='utf-8') as f:
    json.dump(manifest, f, ensure_ascii=False, indent=1)

# summary stats
from collections import Counter
print('cards', len(cards))
print('groups', Counter(c['group'] for c in cards))
print('owned', Counter(c['owned'] for c in cards))
print('ocr matches', sum(1 for c in cards if c['ocr_name_matches_hero']), '/', len(cards))
print('manual visual', sum(1 for c in cards if c['ocr_method'] == 'manual_visual'))
print('evolution targets', sum(1 for c in cards if c['updateId']), '/', len(cards))
print('ref skills', len(ref_skills), 'ref items', list(ref_items))
print('ocr pages', len(page_rows), 'page card slots sum', sum(r['card_slots'] for r in page_rows))
