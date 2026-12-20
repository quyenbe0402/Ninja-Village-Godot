"""Hand-authored proof of execution. Never infer executable rules from prose."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
LABELS=['VERIFIED_DATA','VERIFIED_CODE','INFERRED','INFERRED_VALIDATED','OBSERVED','UNKNOWN','REMAKE_DECISION']
def contract():
    properties={
        'trigger':{'enum':['before_contact']},
        'condition':{'enum':['both_alive']},
        'probability':{'type':'integer','minimum':0,'maximum':100},
        'target':{'enum':['opponent']},
        'effect':{'type':'object','required':['op','percent'],'additionalProperties':False,
            'properties':{'op':{'const':'reduce_current_floor'},'percent':{'type':'integer','minimum':0,'maximum':100}}},
        'duration':{'const':'instant'},'stacking':{'const':'once_per_key_per_round'},
        'priority':{'type':'integer'},'evidence':{'type':'array','minItems':1,'items':{'type':'string','minLength':1}}}
    fields={'key':{'type':'string','pattern':'^ninja/[0-9]+/[0-9]+$'}}
    for k,spec in properties.items():
        fields[k]={'type':'object','additionalProperties':False,'required':['value','label','source'],
        'properties':{'value':spec,'label':{'enum':LABELS},'source':{'type':'string','minLength':1}}}
    return {'$schema':'https://json-schema.org/draft/2020-12/schema','type':'array','minItems':1,
            'items':{'type':'object','additionalProperties':False,'properties':fields,'required':list(fields)}}

def author():
    registry=json.loads((ROOT/'evidence/ORIGINAL_RESEARCH_REGISTRY.json').read_text())
    selected=[];defs=[]
    def field(value,label='REMAKE_DECISION',source='Phase02 test policy'):
        return dict(value=value,label=label,source=source)
    for key,chance,rate,ref in [('ninja/77/50051',17,19,'r6.1'),('ninja/152/60005',25,30,'r2.2')]:
        row=next(x for x in registry['records'] if x['key']==key)
        selected.append(row)
        src=row['evidence']+'/seffect'
        defs.append(dict(key=key,trigger=field('before_contact'),condition=field('both_alive'),
            probability=field(chance,'VERIFIED_DATA',src+' (printed only)'),
            target=field('opponent','VERIFIED_DATA',src),
            effect=field(dict(op='reduce_current_floor',percent=rate),'INFERRED',src+' + '+ref),
            duration=field('instant'),stacking=field('once_per_key_per_round'),priority=field(10),
            evidence=field([src,'battleSample.json#/bce/'+ref.split('.')[0]+' (step '+ref.split('.')[1]+')'],'VERIFIED_DATA','A 1.0.6')))
    for path,data in [('EXECUTABLE_SKILL_SCHEMA.json',contract()),('executable.json',defs),('evidence/original_rows.json',selected)]:
        (ROOT/path).write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')

def execute(defs,owner,opponent,rolls,trigger='before_contact'):
    """One round. Rolls in [0,99] are supplied by the caller. No hidden RNG."""
    from jsonschema import Draft202012Validator
    Draft202012Validator(contract()).validate(defs)
    seen=set();events=[];power=opponent['power']
    for d in sorted(defs,key=lambda d:(d['priority']['value'],d['key'])):
        key=d['key']
        v={k:x['value'] for k,x in d.items() if k!='key'}
        if int(key.split('/')[1])!=owner['template'] or key in seen or trigger!=v['trigger']:continue
        if min(owner['power'],power)<=0:continue
        seen.add(key)
        roll=rolls[key]
        if type(roll)!=int or not 0<=roll<100:raise ValueError('roll')
        if roll>=v['probability']:continue
        amount=power*v['effect']['percent']//100
        power-=amount
        events.append(dict(key=key,target=opponent['instance'],delta=-amount,power=power))
    return events
if __name__=='__main__':author()
