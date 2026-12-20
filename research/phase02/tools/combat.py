"""Independent deterministic contact sandbox. No dependency on any replay file."""
import argparse,json
from collections import deque
from itertools import islice
from pathlib import Path

def simulate(teams):
    seen=set()
    def validate(card):
        for key in ('instance','template','power'):
            n=card[key]
            if type(n)!=int or not 0<n<2**53:raise ValueError(key)
        if card['instance'] in seen:raise ValueError('duplicate instance')
        seen.add(card['instance'])
        return {k:card[k] for k in ('instance','template','power')}
    queues={s:deque(map(validate,teams[s])) for s in 'ad'}
    def state():return {s:[dict(c) for c in islice(q,4)] for s,q in queues.items()}
    def counts():return {s:len(q) for s,q in queues.items()}
    events=[]
    while all(queues.values()):
        before=state();start=counts()
        loss=min(queues[s][0]['power'] for s in 'ad')
        out=[];applied=[]
        for s,q in queues.items():
            q[0]['power']-=loss
            applied.append(q[0]['power'])
            if q[0]['power']==0:out.append(q.popleft()['instance'])
        events.append(dict(round=len(events)+1,opcode=4,before=before,after=state(),
                           counts=start,remaining=counts(),delta=[-loss,-loss],applied=applied,
                           eliminated=out,rule='INFERRED_VALIDATED',
                           simultaneous='REMAKE_DECISION' if len(out)==2 else None))
    winner=next((s for s,q in queues.items() if q),None)
    return dict(events=events,winner=winner,status='UNKNOWN' if winner is None else 'REMAKE_DECISION',
                survivors={s:list(q) for s,q in queues.items()})

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('input',type=Path)
    p.add_argument('-o',type=Path)
    args=p.parse_args()
    result=json.dumps(simulate(json.loads(args.input.read_text())),indent=2)
    if args.o:args.o.write_text(result+'\n')
    else:print(result)
