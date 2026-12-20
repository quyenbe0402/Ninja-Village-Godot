#!/usr/bin/env python3
import json, re, collections
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
D = ROOT / 'data'
def load(lang, name): return json.loads((D / f'decoded_{lang}' / f'{name}.json').read_text(encoding='utf-8'))
sk = {l: load(l, 'skill') for l in ('EN', 'VN', 'ID')}
hd = {l: load(l, 'hero') for l in ('EN', 'VN', 'ID')}
sd = {l: load(l, 'skill_desc') for l in ('EN', 'VN', 'ID')}
bsd = {l: load(l, 'base_skill_desc') for l in ('EN', 'VN', 'ID')}
def toks(t): return re.findall(r'\{@(\d+)', t)
def norm(t): return [re.sub(r'\{@(\d+)\|[^}]*\}', r'{@\1}', x) for x in re.split(r'(\{@\d+\|[^}]*\})', t)]
out = {}
for l in ('VN', 'ID'):
    # skill table non-text diffs
    diff = []
    for k in sk['EN']:
        a, b = sk['EN'][k], sk[l][k]
        keys = set(a) | set(b)
        d = {f: [a.get(f), b.get(f)] for f in keys if f not in ('name', 'description', 'anime') and a.get(f) != b.get(f)}
        if d:
            diff.append({'skillId': int(k), 'fields': d})
    # text diffs count
    text_diff = sum(1 for k in sk['EN'] if sk['EN'][k].get('name') != sk[l][k].get('name') or sk['EN'][k].get('description') != sk[l][k].get('description'))
    # hero structural non-text differences excluding localized labels/names/descriptions
    text_fields = ('name', 'desc', 'description', 'tips', 'skill0', 'skillName', 'story', 'voice', 'getWay', 'source')
    hdiff = collections.Counter()
    for k in hd['EN']:
        a, b = hd['EN'][k], hd[l][k]
        for f in set(a) | set(b):
            if a.get(f) != b.get(f) and f not in text_fields:
                hdiff[f] += 1
    # skill0 differences: compare condition/bonus only, ignore labels
    s0_struct = 0; s0_label = 0
    for k in hd['EN']:
        ea, eb = hd['EN'][k].get('skill0', []), hd[l][k].get('skill0', [])
        if ea != eb:
            same_struct = len(ea) == len(eb) and all(x[1:] == y[1:] for x, y in zip(ea, eb))
            if same_struct: s0_label += 1
            else: s0_struct += 1
    # placeholder comparisons
    ph_index_diff = [t for t in range(len(sd['EN'])) if set(toks(sd['EN'][t])) != set(toks(sd[l][t]))]
    exact_diff = [t for t in range(len(sd['EN'])) if sd['EN'][t] != sd[l][t]]
    placeholder_exact_same = sum(1 for t in range(len(sd['EN'])) if toks(sd['EN'][t]) == toks(sd[l][t]))
    index_same = sum(1 for t in range(len(sd['EN'])) if set(toks(sd['EN'][t])) == set(toks(sd[l][t])))
    # malformed tokens count (no closing brace before another brace/ or token with ％ inside style)
    malformed = []
    for t in range(len(sd[l])):
        s = sd[l][t]
        if re.search(r'\{@\d+\|[^}]*％[^}]*\}', s) or len(re.findall(r'\{@', s)) != len(re.findall(r'[\d]％|\}％|\}', s)):
            pass
    out[l] = {
        'key_sets_match_skill': set(sk['EN']) == set(sk[l]), 'key_sets_match_hero': set(hd['EN']) == set(hd[l]),
        'skill_rows': len(sk[l]), 'skill_text_diff_rows': text_diff,
        'skill_nontext_diff_count': len(diff), 'skill_nontext_diff_examples': diff[:12],
        'hero_nontext_diff_field_counts': dict(hdiff),
        'bond_skill0_label_only_diff_heroes': s0_label, 'bond_skill0_structural_diff_heroes': s0_struct,
        'skill_desc_rows': len(sd[l]), 'placeholder_token_sequence_same': placeholder_exact_same,
        'placeholder_index_set_same': index_same, 'placeholder_index_mismatch_types': ph_index_diff,
        'skill_desc_exact_diff_rows': len(exact_diff),
        'base_skill_desc_rows': len(bsd[l]),
    }
# malformed specific VN examples
out['VN_malformed_examples'] = {
    'type38': sd['VN'][38], 'type52': sd['VN'][52], 'type44': sd['VN'][44], 'type46': sd['VN'][46], 'type51': sd['VN'][51], 'type91': sd['VN'][91]
}
# skill 25707
out['skill_25707'] = {l: sk[l].get('25707') for l in ('EN', 'VN', 'ID')}
(ROOT / 'work' / 'localization_stats.json').write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({k: v for k, v in out.items() if k != 'VN_malformed_examples'}, ensure_ascii=False, indent=2))
