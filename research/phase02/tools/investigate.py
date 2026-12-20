"""Fixed hypotheses from A text. Actual deltas are read only for scoring."""
from dbmv import A,ROOT,read,save
import csv
from fractions import Fraction
from math import floor,ceil
# Round, seq, skill, printed percent, target, direction.
CASES=[(4,3,50114,19,'a',-1),(5,1,50006,28,'a',-1),(10,2,50065,55,'d',1),(12,1,50034,20,'d',1),
       (2,2,60005,30,'a',-1),(6,1,50051,19,'d',-1),(11,1,60034,28,'d',-1)]
# Passive descriptions (beast,level) from ab and db, no implicit value for unknown levels.
PASSIVE={(1,4):20,(5,2):10,(2,2):10,(4,3):15,(2,3):15}
ALTAR={2:2,4:2,1:3,5:3}
def run():
    table=read(A/'NinjiaSkillInfo_En.json')
    info=read(A/'NinjiaInfo_En.json')
    strings=read(A/'StringResources_En.json')
    beasts=read(A/'Beast_En.json')
    sample=read(A.parent/'battleSample.json')
    trace=read(A.parent/'trace.json')['events']
    magic=read(A/'NinjiaMagicSkillInfo_En.json')
    sources=dict(altar={k:v for k,v in strings.items() if k.startswith('TEXT_BEAST_ALTER_LEVEL_')},magic=magic,other={k:strings[k] for k in ['TEXT_GEM_INTR_3_1','STRATEGY_3_2_1','STRATEGY_3_7_1','TEXT_EQUIPMENT_ADD_PRO_3']},passives={},cases=[])
    rows=[]
    for r,seq,skill,pct,target,sign in CASES:
        ev=next(x for x in trace if (x['round'],x['seq'])==(r,seq))
        op,side,key,*_=map(int,ev['token'].split('_'))
        assert op==2 and key==skill
        src='a' if side else 'd'
        caster=ev['before'][src][0]
        record=table[str(caster['template'])][str(key)]
        assert str(pct)+'%' in record['seffect']
        element=int(info[str(caster['template'])]['ntype'])
        match=[]
        for pair in sample[src+'b'].split(';'):
            b,l=map(int,pair.split('_'))
            if (b,l) in PASSIVE and int(beasts[str(b)]['btype'])==element:
                desc=beasts[str(b)]['blevel_'+str(l)]
                assert f'{PASSIVE[b,l]}%' in desc and '20%' in strings[f'TEXT_BEAST_ALTER_LEVEL_{ALTAR[b]}_EFFECT']
                sources['passives'][pair]=desc
                match.append((b,l))
        assert len(match)<=1
        bonus=sum(PASSIVE[x] for x in match)
        victim=ev['before'][target][0]
        initial=next(x['power'] for x in trace[0]['before'][target] if x['instance']==victim['instance'])
        sources['cases'].append(dict(skill=skill,caster=caster,template_type=element,matching=match,description=record['seffect'],rank=record['slevel'],target=victim,initial=initial,token=ev['token']))
        for basis,power in [('current',victim['power']),('initial',initial)]:
            base=Fraction(power*pct,100)
            adj=Fraction(bonus*120,10000)
            trial=dict(base=base,passive=base*(1+Fraction(bonus,100)),altar=base*(1+adj),
                early_floor=floor(base)*(1+adj),add_points=base+power*adj,
                magic_alone=base*Fraction(110,100),magic_plus_passive=base*(1+Fraction(10+bonus,100)),
                magic_times_passive=base*Fraction(110,100)*(1+Fraction(bonus,100)))
            for model,q in trial.items():
                for mode,rounder in [('floor',floor),('half_up',lambda x:floor(x+Fraction(1,2))),('ceil',ceil)]:
                    value=sign*rounder(q)
                    actual=ev['delta']['ad'.index(target)]
                    rows.append(dict(skill=key,case='control' if r in (2,6,11) else 'discrepancy',basis=basis,power=power,base_pct=pct,beast_pct=bonus,model=model,rounding=mode,predicted=value,actual=actual,match=int(value==actual)))
    save(ROOT/'evidence/hypotheses.json',sources)
    with (ROOT/'evidence/trials.tsv').open('w') as f:
        w=csv.DictWriter(f,rows[0],delimiter='\t');w.writeheader();w.writerows(rows)
    for model in trial:
        print(model,[[sum(x['match'] for x in rows if (x['basis'],x['model'],x['rounding'])==(basis,model,mode)) for mode in ['floor','half_up','ceil']] for basis in ['current','initial']])
if __name__=='__main__':run()
