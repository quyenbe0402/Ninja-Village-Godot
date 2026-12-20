"""Offline trace reader for APK A, BattleScreen. Never generates a fight."""
from pathlib import Path
import csv,json,hashlib,argparse
from dataclasses import dataclass,asdict
ROOT=Path(__file__).resolve().parents[1]
E=ROOT/'evidence'
SRC=E/'A'
SAMPLE=SRC/'battleSample.json'
JS={1:1008952,2:1003590,3:1000526,4:999225,5:999028,6:996528,7:996345,9:994761}

@dataclass
class Card:
    instance:int
    template:int
    level:int
    nature:int
    power:int
    is_super:int
    grade:int

def roster(raw):
    cards=[Card(*map(int,s.split('_'))) for s in raw.split(';')]
    if len({c.instance for c in cards})!=len(cards):raise ValueError('duplicate instance')
    return cards

def rounds(data):
    course=data['bce']
    for n in range(1,len(course)+1):
        tokens=course[f'r{n}'].split(';')
        count=int(tokens.pop(0)) if tokens[0] in ('1','2') else 0
        yield n,count,tokens

def predict_contact(atk,defense):
    """Hypothesis under test. No access to the log, round or result."""
    return min(atk,defense)

def snapshot(teams):
    return {s:[asdict(c) for c in team] for s,team in teams.items()}

def run(data, *, blind=False):
    teams={s:roster(data[s]) for s in 'ad'}
    known={s:{c.instance:c for c in t} for s,t in teams.items()}
    trace=[];checks=[];active3=set()
    for n,pending,events in rounds(data):
        immune=set()
        for seq,token in enumerate(events,1):
            if not all(teams.values()):raise ValueError('event after elimination')
            fields=token.split('_')
            op,side=map(int,fields[:2])
            if side not in (0,1) or op not in JS:raise ValueError(token)
            src,dst=('a','d') if side else ('d','a')
            atk,defense=teams['a'][0],teams['d'][0]
            before=snapshot(teams)
            old=pending;flags=[];delta=(0,0);resolve=False
            if op==4:
                prediction=predict_contact(atk.power,defense.power)
                if blind:
                    delta=(-prediction,-prediction)
                else:
                    delta=tuple(map(int,fields[2:4]))
                    x,y=(-delta[0],-delta[1])
                    verdict='PASS' if prediction==x==y else 'FAIL'
                    checks.append(dict(round=n,attacker=atk.power,defender=defense.power,
                        predicted=prediction,actual=x if x==y else f'{x}/{y}',
                        difference=prediction-x if x==y else f'{prediction-x}/{prediction-y}',
                        evidence=f'bce.r{n}[{seq}] {token}',verdict=verdict))
                resolve=not pending
                if pending:flags.append('defer_death')
            elif op==1:
                beast=int(fields[2])
                if not 1<=beast<=10:raise ValueError(token)
                flags.append(f'beast:{beast}')
                if beast==1:immune.add(src)
                if beast in (4,5,8,9,10) or (beast==3 and src in active3):
                    delta=tuple(map(int,fields[3:5]))
                if beast==3:active3.symmetric_difference_update({src})
                resolve=beast==10
            elif op in (2,9):
                if op==9:flags.append('suffix:'+fields[5])
                if dst in immune or fields[-1]=='1':flags.append('immune')
                else:delta=tuple(map(int,fields[3:5]))
            elif op==3:delta=tuple(map(int,fields[2:4]))
            elif op==5:delta=(int(fields[2]),0) if side else (0,int(fields[3]))
            elif op==6:
                if not pending:raise ValueError('opcode 6 without header')
                pending-=1;resolve=not pending
                delta=tuple(map(int,fields[3:5]));flags.append('after_death')
            elif op==7:
                for item in reversed(fields[2].split('#')):
                    instance,power=map(int,item.split('|'))
                    card=known[src][instance]
                    if card in teams[src] or power<=0:raise ValueError('invalid revive '+item)
                    card.power=power;teams[src].insert(1,card);flags.append('revive:'+item)
            atk.power=max(0,atk.power+delta[0]);defense.power=max(0,defense.power+delta[1])
            powers=(atk.power,defense.power)
            if resolve:
                for s in 'ad':
                    if teams[s][0].power==0:
                        gone=teams[s].pop(0)
                        flags.append(f'{s}:out:{gone.instance}')
            trace.append(dict(round=n,seq=seq,token=token,opcode=op,js=JS[op],
               before=before,delta=delta,applied=powers,after=snapshot(teams),
               pending_before=old,pending_after=pending,immune=sorted(immune),
               active3=sorted(active3),flags=flags))
        if pending:raise ValueError('incomplete after-death sequence')
    # Only compare fr after deriving the roster outcome.
    result={ (True,False):1, (False,True):2 }.get(tuple(bool(teams[k]) for k in 'ad'))
    return dict(outcome=result,fr=data.get('fr'),match=result==int(data['fr']) if result and 'fr' in data else None,
                survivors=snapshot(teams),events=trace,contacts=checks)

def tsv(path,rows):
    with path.open('w',newline='',encoding='utf8') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]),delimiter='\t',lineterminator='\n')
        w.writeheader();w.writerows(rows)
def save(r,out):
    out.mkdir(exist_ok=True,parents=True)
    (out/'trace.json').write_text(json.dumps(r,indent=2)+'\n')
    lines=[]
    for t in r['events']:
        row={k:t[k] for k in ['round','seq','token','js']}
        for i,s in enumerate('ad'):
            old=t['before'][s][0];new=t['after'][s]
            row.update({s+'_id':old['instance'],s+'_template':old['template'],s+'_before':old['power'],
               s+'_delta':t['delta'][i],s+'_after':t['applied'][i],s+'_next_id':new[0]['instance'] if new else '-',
               s+'_next':new[0]['power'] if new else '-'})
        row['flags']=','.join(t['flags']);lines.append(row)
    tsv(out/'events.tsv',lines);tsv(out/'contacts.tsv',r['contacts'])
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('sample',type=Path,nargs='?',default=SAMPLE)
    p.add_argument('--out',type=Path,default=E);args=p.parse_args()
    r=run(json.loads(args.sample.read_text('utf-8-sig')));save(r,args.out)
    print(len(r['events']),r['survivors'],r['outcome'],r['fr'],r['match'])
