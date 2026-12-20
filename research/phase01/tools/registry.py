"""Normalize only explicit APK A fields and text. No simulator defaults."""
import json,re,hashlib
from collections import Counter
from replay import ROOT,SRC,E

def read(name):
    return json.loads((SRC/(name+'.json')).read_text('utf-8-sig'))
def write(p,d):p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def source(table,path):
    return f'evidence/A/{table}.json#/'+path
def base(kind,table,path,skill,owner,name,raw):
    return dict(key=kind+'/'+path,kind=kind,skill_id=skill,character_id=owner,name=name,
        activation_probability=None,activation_condition=None,trigger=None,target=None,
        effect=None,effect_value=None,duration=None,stacking_rule=None,
        evidence=source(table,path),verification_status='VERIFIED_DATA',raw=raw)
def parse(r,text):
    m=re.search(r'(\d+(?:\.\d+)?)%\s*(?:chance|的幾率|(?=to copy))',text,re.I)
    if m:r['activation_probability']=float(m[1])
    effect=text[m.end():] if m else text
    if m:r['activation_condition']=text[:m.start()].strip() or None
    # Values are literal magnitudes, in occurrence order, not signed battle deltas.
    nums=re.findall(r'\d+(?:\.\d+)?%',effect)
    if nums:r['effect_value']={'printed_percentages':nums}
    r['effect']=effect.strip() or None
    x=text.lower()
    if 'failed in battle' in x:r['trigger']='failed in battle'
    elif 'before the user died' in x:r['trigger']='before the user died'
    elif 'if defeats other ninjas' in x:r['trigger']='if defeats other ninjas'
    elif 'if opponent releases ninjutsu' in x:r['trigger']='opponent releases ninjutsu'
    elif 'in battle' in x:r['trigger']='in battle'
    if 'till the opponent dies' in x:r['duration']='till the opponent dies'
    elif 'in one round' in x:r['duration']='in one round'
    if 'revive all dead' in x or '復活我方全部陣亡忍者' in x:r['target']='all dead teammates'
    elif 'revive one of dead' in x or '復活我方任意壹名陣亡忍者' in x:r['target']='one dead teammate'
    elif "copy opponent's ninjutsu" in x:r['target']="opponent's released ninjutsu"
    elif "one of dead ninja of user's own side" in x:r['target']='user'
    elif 'recover part of initial' in x:r['target']='user'
    elif 'reduce part of the opponent' in x:r['target']='user and opponent' if 'increase' in x else 'opponent'
    elif 'the user has a chance to increase' in x:r['target']='user'
    elif 'seize' in x and 'opponent' in x:r['target']='opponent and user'
    elif 'immune from' in x:r['target']='user'
    elif 'copy' in x and 'user' in x:r['target']='user'
    elif 'reduce opponent' in x and 'increase' in x:r['target']='user and opponent'
    elif 'reduce opponent' in x or 'inflict opponent' in x or 'opponent cannot' in x:r['target']='opponent'
    elif re.search(r"increase (?:the )?user|the user increases|recover(?:s)? atk/def",x):r['target']='user'
    if ('if opponent' in x or 'if defeats other ninjas' in x) and not m:r['activation_condition']=text.split(',')[0]
    if 'if the opponent' in x:r['activation_condition']=text[text.lower().index('if the opponent'):].split(',')[0]
    if r['activation_condition'] and r['activation_condition'].lower() in ('in battle has a','in battle has an','in battle the user has a'):r['activation_condition']=None
    elif r['activation_condition']:r['activation_condition']=re.sub(r',? (?:the user )?has (?:an?|the)$','',r['activation_condition'],flags=re.I)
    if r['activation_condition'] and 'copy ninjutsu' in r['activation_condition'].lower():r['activation_condition']=None
    if r['activation_condition']=='S-Ranked Technique, In battle':r['activation_condition']=None
    if r['activation_condition']:r['activation_condition']=re.sub(', the user$', '', r['activation_condition'])
    if 'next round' in x:r['secondary_trigger']='next round'

def build():
    out=[]
    n='NinjiaSkillInfo_En'
    for owner,row in read(n).items():
        for sid,skill in row.items():
            if sid=='nname':continue
            r=base('ninja',n,owner+'/'+sid,sid,owner,skill['sname'],skill)
            r['character_name']=row['nname'];parse(r,skill['seffect']);out.append(r)
    n='NinjiaMagicSkillInfo_En'
    for sid,row in read(n).items():
        r=base('magic',n,sid,sid,None,row['msname'],row)
        parse(r,row['msexplain'])
        clause=row['msexplain'].split(' increase ')
        if len(clause)==2:r.update(activation_condition=clause[0],effect='increase '+clause[1])
        out.append(r)
    n='Beast_En'
    for bid,row in read(n).items():
        for key,text in row.items():
            if not key.startswith('blevel_'):continue
            r=base('beast',n,bid+'/'+key,None,None,row['bname'],text)
            r.update(beast_id=bid,level=int(key.split('_')[1]),beast_info=row['binfo'],nature=row['btype'])
            parse(r,text)
            r['activation_condition']=None
            # Store the passive description separately from the active text.
            r['passive']=re.split(r'has a[n]? \d+%',text,flags=re.I)[0].strip() if r['activation_probability'] is not None else None
            if r['passive']==text:r['passive']=None
            m=re.search(r'trigger\s*"([^"]+)"',text,re.I)
            if m:r['name']=m[1]
            r['beast_name']=row['bname']
            r['animation_key']=str(40000+int(bid));r['animation_evidence']='evidence/js.tsv 1371270'
            r['target']=None
            active=(r['effect'] or '').lower()
            if 'sustains the ninja' in active or 'protects the ninja' in active:r['target']='the ninja'
            elif 'current against the ninja' in active:r['target']='current opposing ninja'
            elif 'revive a dead' in active:r['target']='a dead ninja'
            elif 'opponent' in active and 'seize' in active:r['target']='opponent and user'
            elif 'opponent' in active:r['target']='opponent'
            elif 'current ninji' in active or 'current ninja' in active:r['target']='current ninja'
            if 'in ninja death' in active:r['trigger']='in ninja death'
            if 'the next round' in active:r['secondary_trigger']='next round'
            out.append(r)
    n='GroupSkill_En'
    for owner,row in read(n).items():
        for sid,s in row['gskills'].items():
            r=base('group',n,owner+'/'+sid,sid,owner,s['gsname'],s)
            r['evidence']=source(n,owner+'/gskills/'+sid)
            r.update(character_name=row['nname'],activation_condition={k:v for k,v in s.items()
                if k=='gstype' or (k.startswith(('gsnid','gsbeast','gsequipid')) and v!='0')},
                effect=s['gsinfo'],effect_value=dict(gsattadd=s['gsattadd'],gsdefadd=s['gsdefadd']),
                target='owner',stacking_rule='sum active gsattadd and gsdefadd separately in GroupSkillUtil',
                code_evidence='evidence/js.tsv 12159,22043,22206,29562,30992')
            out.append(r)
    text=read('StringResources_En')
    refs={k:v for k,v in text.items() if re.search('skill|ninjutsu|trigger|reviv|combination|restrai|immun|tails|beast|nature type',k+' '+v,re.I)}
    tables=['NinjiaSkillInfo_En','NinjiaMagicSkillInfo_En','Beast_En','GroupSkill_En','StringResources_En']
    return dict(apk='A',version='1.0.6',null_semantics='VERIFIED_DATA covers the quoted record. Normalized text labels are extraction aids. null = UNKNOWN or not supplied. Percentage chance is quoted in percent, not a sampled rate.',
       sources={n:hashlib.sha256((SRC/(n+'.json')).read_bytes()).hexdigest() for n in tables},
       records=out,strings=text,skill_text_keys=list(refs))
def schema():
    typ={'type':['string','null']}
    basic={k:typ for k in ['skill_id','character_id','name','trigger','target','effect','duration','stacking_rule']}
    basic.update(key={'type':'string'},kind={'enum':['ninja','magic','beast','group']},
      activation_probability={'type':['number','null'],'minimum':0,'maximum':100},
      activation_condition={'type':['object','string','null']},effect_value={'type':['object','null']},
      verification_status={'const':'VERIFIED_DATA'},evidence={'type':'string','pattern':'^evidence/A/'},
      raw={'type':['object','string']})
    req=list(basic)
    basic.update({k:typ for k in ['passive','beast_id','beast_info','beast_name','character_name','nature','secondary_trigger','animation_key','animation_evidence','code_evidence']})
    basic['level']={'type':'integer','minimum':1}
    props=dict(apk={'const':'A'},version={'const':'1.0.6'},null_semantics={'type':'string'},
        sources={'type':'object','additionalProperties':{'type':'string','pattern':'^[0-9a-f]{64}$'}},
        strings={'type':'object','additionalProperties':{'type':'string'}},
        skill_text_keys={'type':'array','uniqueItems':True,'items':{'type':'string'}},
        records={'type':'array','items':dict(type='object',properties=basic,required=req,additionalProperties=False)})
    return {'$schema':'https://json-schema.org/draft/2020-12/schema','type':'object','properties':props,'required':list(props),'additionalProperties':False}
if __name__=='__main__':
    x=build();s=schema()
    import jsonschema
    jsonschema.validate(x,s)
    write(ROOT/'SKILL_SCHEMA.json',s);write(ROOT/'SKILL_REGISTRY.json',x)
    summary=dict(strings=len(x['strings']),indexed_keys=len(x['skill_text_keys']),records=len(x['records']))
    for kind in ('ninja','magic','beast','group'):
        items=[r for r in x['records'] if r['kind']==kind]
        summary[kind]=dict(records=len(items),unique_skill_ids=len({r['skill_id'] for r in items if r['skill_id']}),
            probabilities=sum(r['activation_probability']!=None for r in items))
    write(E/'registry_stats.json',summary);print(summary)
