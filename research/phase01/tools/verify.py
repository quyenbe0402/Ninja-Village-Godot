"""Counterfactuals and limited, stated hypotheses. No network, random or server."""
from copy import deepcopy
from collections import Counter
from replay import run,tsv,E,ROOT,SAMPLE
from registry import read,write
import json,re

def erase(data):
    censored=deepcopy(data)
    censored.pop('fr',None)
    for k,v in censored['bce'].items():
        censored['bce'][k]=';'.join('_'.join(e.split('_')[:2]) if e.startswith('4_') else e for e in v.split(';'))
    return censored

def control(data):
    logged=run(data)
    blind=run(erase(data),blind=True)
    rows=[]
    for l,b in zip(logged['events'],blind['events'],strict=True):
        assert all(l[k]==b[k] for k in ['before','after','applied','flags','delta'])
        if b['opcode']==4:
            rows.append(dict(round=b['round'],input=b['token'],before_A=b['before']['a'][0]['power'],before_D=b['before']['d'][0]['power'],
                prediction=-b['delta'][0],after_A=b['applied'][0],after_D=b['applied'][1],matches=True))
    bad=deepcopy(data);bad['bce']['r14']=bad['bce']['r14'].replace('-916','-915')
    failed=run(bad)
    assert failed['contacts'][-1]['verdict']=='FAIL'
    return dict(erased_events=rows,states_compared=len(blind['events']),survivors=blind['survivors'],outcome=blind['outcome'],
        negative_control='synthetic last damage 915',last_test=failed['contacts'][-1],negative_survivors=failed['survivors'])

def skills(data,events):
    ninja=read('NinjiaSkillInfo_En');beasts=read('Beast_En')
    levels={s:dict(pair.split('_') for pair in data[s+'b'].split(';')) for s in 'ad'}
    kage=set();rows=[]
    for e in events:
        op=e['opcode'];parts=e['token'].split('_');side=parts[1];src='a' if side=='1' else 'd'
        cards=[e['before'][s][0] for s in 'ad']
        a,d=[c['power'] for c in cards]
        predicted=None
        if op==1:
            bid=parts[2];lvl=levels[src][bid];ref=f'Beast_En/{bid}/blevel_{lvl}'
            if bid=='7':kage.add(cards['ad'.index(src)]['instance'])
            if bid!='9':continue
            desc=beasts[bid]['blevel_'+lvl]
            pct=int(re.search(r'seizes (\d+)%',desc)[1])
            change=(abs(a-d)*pct//100)*(1 if src=='a' else -1)
            predicted=(change,-change);rule=f'{pct}% gap'
        elif op==3:
            ref='StringResources_En/STRATEGY_3_4_1'
            index='ad'.index(src);c=cards[index]
            boost=30 if c['nature']==6 or c['instance'] in kage else 15
            if c['instance'] in kage:ref+=' + Beast_En/7/blevel_2 (carry hypothesis)'
            assert not any(c['is_super'] for c in cards)
            rates=(boost,-15) if src=='a' else (-15,boost)
            predicted=tuple((v*abs(r)//100)*(1 if r>=0 else -1) for v,r in zip((a,d),rates))
            rule=f'{rates[0]}%,{rates[1]}%'
        elif op in (2,6):
            sid=parts[2];index='ad'.index(src);owner=str(cards[index]['template'])
            ref=f'NinjiaSkillInfo_En/{owner}/{sid}'
            skill=ninja[owner][sid];desc=skill['seffect']
            if sid in ('60005','50114','50006','50051','50065','60034','50034'):
                pct=int(re.search(r'ATK/DEF by (\d+)%',desc)[1])
                reduce='reduce opponent' in desc
                which=(1-index) if reduce else index
                p=[0,0];p[which]=(cards[which]['power']*pct//100)*(-1 if reduce else 1)
                predicted=tuple(p);rule=f'base {pct}%'
            else:rule='missing equipment, selected dead unit or cap basis'
        else:continue
        actual=e['delta']
        rows.append(dict(round=e['round'],seq=e['seq'],opcode=op,A=a,D=d,rule=rule,
          predicted=predicted,actual=actual,verdict=('PASS' if predicted==actual else 'FAIL') if predicted else 'UNKNOWN',evidence=ref))
    return rows
if __name__=='__main__':
    data=json.loads(SAMPLE.read_text('utf-8-sig'));r=run(data)
    write(E/'control.json',control(data))
    rows=skills(data,r['events']);tsv(E/'effects.tsv',rows)
    print(Counter(x['opcode'] for x in r['events']))
    print(Counter((x['opcode'],x['verdict']) for x in rows))
