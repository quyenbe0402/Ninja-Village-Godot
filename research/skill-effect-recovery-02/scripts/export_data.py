#!/usr/bin/env python3
"""Read-only analysis/export for APK C 8.1 skill-effect recovery."""
import json, re, struct, collections
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
D = ROOT / 'data'

def load(lang, name):
    return json.loads((D / f'decoded_{lang}' / f'{name}.json').read_text(encoding='utf-8'))

H = load('EN', 'hero')
S = load('EN', 'skill')
SD = load('EN', 'skill_desc')
BSD = load('EN', 'base_skill_desc')
RSD = load('EN', 'randomskill_desc')
C = load('EN', 'config')
VN = load('VN', 'skill_desc')
VN_BSD = load('VN', 'base_skill_desc')
IDS = load('ID', 'skill_desc')

forms = {k: v for k, v in H.items() if v.get('isColl') == 1}
roots = {k: v for k, v in forms.items() if str(v.get('pid')) == '0'}
evolved = {k: v for k, v in forms.items() if k not in roots}
direct = sorted({v[f] for v in forms.values() for f in ('skill1', 'skill2') if v.get(f)})
direct_set = set(direct)
used_types = sorted({S[str(i)]['type'] for i in direct})

edges = []
for k, v in forms.items():
    uid = int(str(v.get('updateId', '0') or 0))
    if uid > 0:
        ui = str(uid)
        edges.append({'from': k, 'to': ui, 'updateId': uid, 'targetInForms': ui in forms,
                      'targetInHero': ui in H, 'updateItems': v.get('updateItems', [0, 0, None]),
                      'name': v.get('name', ''), 'star': v.get('star')})

upd_total = 0
upd_ids = set()
upd_tuple = []
upd_dec = 0
upd_sum = []
for k, v in forms.items():
    arr = v.get('updatedSkills', [])
    ssum = 0.0
    for pair in arr:
        sid, val = pair[0], pair[1]
        upd_total += 1
        upd_ids.add(int(sid))
        ssum += float(val)
        if isinstance(val, float) and not val.is_integer():
            upd_dec += 1
        upd_tuple.append([k, int(sid), val])
    upd_sum.append(ssum)

dec_direct = []
for i in direct:
    s = S[str(i)]
    for f in ('x', 'y', 'z'):
        val = s.get(f)
        if isinstance(val, (int, float)) and not float(val).is_integer():
            dec_direct.append({'skillId': i, 'field': f, 'value': val, 'type': s['type'], 'name': s['name']})
dec_ids = sorted({d['skillId'] for d in dec_direct})

so = (ROOT / 'work' / 'libgame.so').read_bytes()
vals = struct.unpack_from('<161h', so, 0xd97c88)
TARGET_MAP = {
    0x8589f4: ['x', 'y'], 0x858ad8: ['x', 'y', 'y'], 0x858a3c: [], 0x858b28: ['x', 'y', 'z'],
    0x858b58: ['x', 'y', 'z', 'y'], 0x858bac: ['y', 'z'], 0x858bf8: [], 0x858c3c: ['x', 'z'],
    0x858c54: ['y'], 0x858a90: ['x']}
param_map = {}
for t in range(161):
    tgt = 0x8589f4 + vals[t] * 4
    args = TARGET_MAP.get(tgt, [])
    ph = sorted({int(x) for x in re.findall(r'\{@(\d+)', SD[t])})
    param_map[str(t)] = {
        'type': t, 'branch_va': f'0x{tgt:x}', 'display_args': args, 'placeholders': ph,
        'placeholder_count_matches': (len(ph) <= len(args)) if tgt in TARGET_MAP else False,
        'template_en': SD[t], 'template_vn': VN[t],
        'direct_skill_count': sum(1 for i in direct if S[str(i)]['type'] == t),
        'evidence': ['VERIFIED_CODE: ScreenSkillIntroduce::getSkill 0x858804 jump table 0xd97c88',
                     'VERIFIED_DATA: skill_desc.enc[type]']
    }

TYPE_META = {
    0: ('during_battle', 'self', 'chance x% to increase own BP by y%'),
    1: ('during_battle', 'self', 'chance x% to increase own BP by y% of current enemy BP'),
    2: ('during_battle', 'self', 'chance x% to increase own BP by y% of Weapon+Armor stat'),
    3: ('during_battle', 'self', 'chance x% to increase own BP by y% of a dead ally BP'),
    4: ('during_battle', 'self', 'if enemy team has duplicate Ninja, increase own BP by y%'),
    5: ('during_battle', 'self+enemy', 'chance x% to increase own BP by y%; next turn reduce own BP by z% of remainder'),
    7: ('during_battle', 'current_enemy', 'chance x% to decrease current enemy BP by y%'),
    10: ('on_death', 'current_enemy', 'if this Ninja dies, chance x% to deal damage capped at y% of initial BP'),
    13: ('during_battle', 'self+current_enemy', 'chance x% to increase own BP by y% and decrease current enemy BP by y%'),
    14: ('during_battle', 'self+current_enemy', 'if enemy BP higher, chance x% to add y% of difference to self'),
    15: ('passive', 'current_enemy', 'chance x% to copy current enemy activated Ninjutsu'),
    16: ('reaction', 'enemy_skill', 'if current enemy activates Ninjutsu, chance x% to negate other Ninjutsus'),
    19: ('during_battle', 'all_dead_allies', 'chance x% to revive all dead allies at y% initial BP; chance decreases with revive count'),
    20: ('during_battle', 'one_dead_ally', 'chance x% to revive one dead ally at y% initial BP'),
    21: ('on_victory', 'self', 'after winning, chance x% to recover self by y% initial BP'),
    22: ('during_battle', 'current_enemy', 'chance x% to decrease current enemy BP by y% of Weapon+Armor stat'),
    30: ('on_death', 'enemy_team', 'if this Ninja dies, enemy Ninja cannot activate Ninjutsu'),
    31: ('during_battle', 'enemy', 'chance x% to poison enemy; poisoned cannot be revived'),
    32: ('after_battle', 'self', 'heal by y% of damage dealt BP (display uses y; x=0)'),
    33: ('during_battle', 'current_enemy', 'chance x% to reduce enemy BP to 1 or y% initial BP when enemy BP lower'),
    34: ('during_battle', 'enemy', 'chance x% to prevent enemy Ninja from using Ninjutsu'),
    35: ('during_battle', 'current_enemy', 'chance x% to reduce enemy BP to 1'),
    37: ('during_battle', 'self', 'if current enemy is male, increase own BP by y% (display uses y; x=0)'),
    38: ('during_battle', 'current_enemy', 'chance x% to seal enemy; if own BP higher, inflict z% of difference (display uses x,z; y=100 not displayed)'),
    41: ('during_battle', 'allies+enemies', 'chance x% to increase ally BP by y% initial and seal enemy; if higher only seal'),
    42: ('passive', 'ally_naruto', 'if commemorative Susanoo Sasuke dies before Naruto, chance x% for Naruto berserk: immune Ninjutsu and reduce enemy BP to 1'),
}
type_matrix = []
for t in used_types:
    skills = [S[str(i)] for i in direct if S[str(i)]['type'] == t]
    trig, target, summary = TYPE_META.get(t, ('UNKNOWN', 'UNKNOWN', 'UNKNOWN'))
    examples = []
    for i in direct:
        if S[str(i)]['type'] == t:
            s = S[str(i)]
            examples.append({'skillId': i, 'name': s['name'], 'level': s['level'], 'position': s['position'],
                             'passive': s['passive'], 'effect': s['effect'], 'cycle': s['cycle'],
                             'x': s['x'], 'y': s['y'], 'z': s['z'],
                             'heroes': [k for k in forms if forms[k].get('skill1') == i or forms[k].get('skill2') == i][:3]})
            if len(examples) >= 3:
                break
    tgt = 0x8589f4 + vals[t] * 4
    type_matrix.append({
        'type': t, 'template_en': SD[t], 'template_vn': VN[t],
        'direct_skill_count': len(skills),
        'direct_skill_ids': [i for i in direct if S[str(i)]['type'] == t],
        'params': {'x': {'min': min(s['x'] for s in skills), 'max': max(s['x'] for s in skills)},
                   'y': {'min': min(s['y'] for s in skills), 'max': max(s['y'] for s in skills)},
                   'z': {'min': min(s['z'] for s in skills), 'max': max(s['z'] for s in skills)}},
        'fields': {'level': sorted({s['level'] for s in skills}),
                   'position': sorted({str(s['position']) for s in skills}),
                   'passive': sorted({s['passive'] for s in skills}),
                   'cycle': sorted({str(s['cycle']) for s in skills}),
                   'effect_values': sorted({json.dumps(s['effect']) for s in skills})},
        'display_argument_mapping': TARGET_MAP.get(tgt, []),
        'display_branch_va': f'0x{tgt:x}',
        'mechanism': {
            'trigger': {'value': trig, 'status': 'INFERRED', 'source': 'skill_desc[type] text; client battle execution not found'},
            'activation_probability': {'value': 'display @1 / description', 'status': 'INFERRED'},
            'target_selection': {'value': target, 'status': 'INFERRED'},
            'effect_formula': {'value': summary, 'status': 'INFERRED'},
            'duration': {'value': 'UNKNOWN', 'status': 'UNKNOWN'},
            'cooldown': {'value': 'UNKNOWN', 'status': 'UNKNOWN'},
            'stack_rules': {'value': 'UNKNOWN', 'status': 'UNKNOWN'},
            'execution_priority': {'value': 'UNKNOWN', 'status': 'UNKNOWN'},
            'activation_conditions': {'value': 'see template text', 'status': 'INFERRED'},
            'death_handling': {'value': 'on_death only where template states', 'status': 'INFERRED'},
            'revival_handling': {'value': 'see template; type 31 poison prevents revival', 'status': 'INFERRED'},
            'immunity': {'value': 'type 42 text only; general rules UNKNOWN', 'status': 'UNKNOWN'},
            'counter_interaction': {'value': 'types 15/16/34/41/42 mention ninjutsu; exact rules UNKNOWN', 'status': 'UNKNOWN'},
            'rounding_rules': {'value': 'display casts real to int (trunc toward zero) 0x5299dc; battle rounding UNKNOWN', 'status': 'VERIFIED_CODE(display)/UNKNOWN(battle)'},
            'rng_behavior': {'value': 'UNKNOWN; no client battle RNG identified', 'status': 'UNKNOWN'},
            'x_y_z_meaning': {'value': TARGET_MAP.get(tgt, []), 'status': 'VERIFIED_CODE(display only)'},
            'cycle': {'value': 'direct skills use 0/omitted; semantics UNKNOWN', 'status': 'VERIFIED_DATA'},
            'passive': {'value': 'raw field; read by skillFightState 0x75e844; rule UNKNOWN', 'status': 'INFERRED'},
            'position': {'value': 'raw field; read by skillFightState 0x75e844; rule UNKNOWN', 'status': 'INFERRED'},
            'effect': {'value': 'raw array [4]; semantics UNKNOWN', 'status': 'UNKNOWN'},
        },
        'examples': examples,
        'evidence': ['VERIFIED_DATA: skill.enc + skill_desc.enc',
                     'VERIFIED_CODE: ScreenSkillIntroduce::getSkill 0x858804 (display only)',
                     'UNKNOWN: battle execution absent from examined client paths']
    })

bonds = []
bond_counts = collections.Counter()
bond_bonus = collections.defaultdict(collections.Counter)
bond_examples = collections.defaultdict(list)
for k, v in forms.items():
    for b in v.get('skill0', []):
        if not (isinstance(b, list) and len(b) >= 3):
            continue
        label, cond, bonus = b[0], b[1], b[2]
        if isinstance(cond, list) and cond:
            t = cond[0]
            bond_counts[t] += 1
            bond_bonus[t][tuple(bonus)] += 1
            if len(bond_examples[t]) < 6 and cond not in [x[2] for x in bond_examples[t]]:
                bond_examples[t].append((k, label, cond, bonus))
        bonds.append({'heroId': k, 'slot': label, 'condition': cond, 'bonus': bonus})
bond_report = {
    'total_bond_entries': len(bonds),
    'condition_type_counts': {str(k): v for k, v in sorted(bond_counts.items())},
    'by_type': {str(t): {'count': bond_counts[t], 'field0': t,
                         'example_entries': [{'heroId': k, 'slot': lab, 'condition': c, 'bonus': b} for k, lab, c, b in bond_examples[t]],
                         'common_bonus_vectors': [{'bonus': list(b), 'count': n} for b, n in bond_bonus[t].most_common(8)]}
                for t in sorted(bond_counts)},
    'code_evidence': {
        'entry': 'ReturnBaseData::performHeroSkillOnSquad 0x50aa50',
        'activation_checks': ['ReturnBaseData::isArmedHeroSkillActivated 0x50da94',
                              'ReturnBaseData::isTeamHeroSkillActivated 0x50dc58',
                              'ReturnBaseData::isHeroSkillActivated 0x50c9ec'],
        'description': ['skill0 is array of [slotLabel,[condType,args...],[b0,b1,b2,b3]]',
                        'performHeroSkillOnSquad divides each non-zero bonus by 100.0 and adds to NJHero offsets +0xe0/+0xe8',
                        'switch branches observed for condition types 0..9; exact field offset semantics need further confirmation'],
        'classification': 'VERIFIED_CODE for tuple structure, switch dispatch, /100.0 addition; INFERRED for exact per-type conditions and team propagation; UNKNOWN for priority with gear/rebirth/Potential'
    }
}

pm = {'source': ['APK C 8.1 libgame.so ScreenSkillIntroduce::getSkill 0x858804',
                 'jump table at 0xd97c88 (161 signed halfwords relative to 0x8589f4)',
                 'skill_desc.enc (161 entries)'],
      'client_display_behavior': {
          'argument_fetch': 'getCardJsonByInt(7, skillId, field) at 0x5299dc; JSON real cast to int (trunc toward zero) then CCString format "%i"',
          'font_size_replace': 'BSStringReplace replaces "9" with "14" in template before labelTTFWithText',
          'branch_semantics': {hex(k): v for k, v in TARGET_MAP.items()}},
      'types': param_map, 'direct_decimal_skill_ids': dec_ids, 'direct_decimal_fields': dec_direct}

DB = {'schema': 'skill-effect-recovery-01/C81',
      'source': 'APK C 8.1 com.pn.web staticEnc (AVD cache) + libgame.so ARM64',
      'counts': {'hero_total_raw': len(H), 'card_forms_isColl_1': len(forms), 'root_cards_pid_0': len(roots),
                 'evolved_forms': len(evolved), 'evolution_steps_updateId_gt_0': len(edges),
                 'direct_skill_ids': len(direct), 'skill_records_total': len(S),
                 'skill_desc_templates': len(SD), 'base_skill_desc_templates': len(BSD),
                 'updatedSkills_tuples': upd_total, 'updatedSkills_unique_ids': len(upd_ids),
                 'direct_types': len(used_types), 'direct_decimal_skill_ids': len(dec_ids),
                 'bond_entries': len(bonds)},
      'forms': [{'heroId': k, 'root': str(v.get('pid')) == '0', 'star': v.get('star'), 'pid': v.get('pid'),
                 'name': v.get('name'), 'level1': {'atk': v.get('atk'), 'def': v.get('def'), 'tough': v.get('tough')},
                 'growth': {'atk': v.get('atkGrowth'), 'def': v.get('defGrowth'), 'tough': v.get('toughGrowth'), 'toughMax': v.get('toughMax')},
                 'skill1': v.get('skill1'), 'skill2': v.get('skill2'), 'skill0': v.get('skill0'),
                 'updateId': v.get('updateId'), 'updateItems': v.get('updateItems'),
                 'updatedSkills': v.get('updatedSkills', []), 'isColl': v.get('isColl'), 'style': v.get('style'),
                 'group': v.get('group'), 'mark': v.get('mark'), 'gender': v.get('gender')} for k, v in forms.items()],
      'skills': {k: {'id': int(k), **v, 'inDirectCollection': int(k) in direct_set} for k, v in S.items()},
      'skill_desc': {'en': SD, 'vn': VN, 'id': IDS}, 'base_skill_desc': {'en': BSD, 'vn': VN_BSD},
      'randomskill_desc': RSD, 'config': {k: C[k] for k in sorted(C)},
      'evolutionSteps': edges, 'updatedSkillsTuples': upd_tuple}

(D / 'hero_forms_873.json').write_text(json.dumps([{'heroId': k, **forms[k]} for k in forms], ensure_ascii=False), encoding='utf-8')
(ROOT / 'SKILL_DATABASE_C81.json').write_text(json.dumps(DB, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
(ROOT / 'SKILL_PARAMETER_MAPPING.json').write_text(json.dumps(pm, ensure_ascii=False, indent=2), encoding='utf-8')
(ROOT / 'SKILL_TYPE_26_MATRIX.json').write_text(json.dumps({'schema': 'skill-effect-recovery-01/types', 'direct_types': used_types, 'types': type_matrix}, ensure_ascii=False, indent=2), encoding='utf-8')
(ROOT / 'BOND_DATA.json').write_text(json.dumps({'report': bond_report, 'entries': bonds}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
(ROOT / 'data' / 'skill_types_26_summary.json').write_text(json.dumps({'direct_types': used_types, 'matrix': type_matrix}, ensure_ascii=False, indent=2), encoding='utf-8')
(ROOT / 'data' / 'decimal_params.json').write_text(json.dumps({'count_ids': len(dec_ids), 'ids': dec_ids, 'fields': dec_direct, 'client_behavior': 'getCardJsonByInt 0x5299dc casts JSON real to int (trunc toward zero); getSkill formats with "%i"'}, ensure_ascii=False, indent=2), encoding='utf-8')
(ROOT / 'data' / 'evolution_steps_437.json').write_text(json.dumps(edges, ensure_ascii=False, indent=2), encoding='utf-8')
(ROOT / 'data' / 'updated_skills_summary.json').write_text(json.dumps({'tuple_count': upd_total, 'unique_ids': len(upd_ids), 'unique_id_list': sorted(upd_ids), 'decimal_probability_tuples': upd_dec, 'sum_min': min(upd_sum), 'sum_max': max(upd_sum), 'sum_avg': sum(upd_sum) / len(upd_sum)}, ensure_ascii=False, indent=2), encoding='utf-8')

stats = {'forms': len(forms), 'roots': len(roots), 'evolved': len(evolved), 'edges': len(edges),
         'direct': len(direct), 'used_types': used_types, 'upd_total': upd_total,
         'upd_ids': len(upd_ids), 'upd_dec': upd_dec, 'dec_ids': dec_ids,
         'bond_counts': {str(k): v for k, v in sorted(bond_counts.items())},
         'edges_target_ok': all(e['targetInForms'] for e in edges),
         'sk_missing': [i for i in direct if str(i) not in S],
         'upd_missing': [i for i in sorted(upd_ids) if str(i) not in S]}
(ROOT / 'work' / 'stats.json').write_text(json.dumps(stats, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(stats, ensure_ascii=False)[:2000])
