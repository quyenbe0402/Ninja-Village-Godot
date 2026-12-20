"""Compare human transcriptions only AFTER reading both displayed values."""
from video import E,W,Image,ImageDraw
from replay import tsv,ROOT
from collections import Counter
import shutil
rows=[];folder=E/'frames';folder.mkdir(exist_ok=True)
for line in (ROOT/'tools/cases.tsv').read_text().splitlines():
    parts=line.split()
    v,t,u,l,r,a,b=map(int,parts[:7])
    kind,note=parts[7:] if len(parts)>7 else ('contact','two_powers_to_one_zero')
    name=f'V{v}_{t}-{u}'
    pred=min(l,r) if kind=='contact' else None
    verdict=('MATCH' if (l-pred,r-pred)==(a,b) else 'MISMATCH') if pred is not None else 'NOT_TESTED'
    paths=[]
    for i in range(t,u+1):
        f=W/('U' if v==8 else f'V{v}')/f'{i:04d}.jpg';dst=folder/f'V{v}-{i}.jpg'
        shutil.copyfile(f,dst);paths.append(str(dst))
    rows.append(dict(case=name,video='V'+str(v),start_s=t,end_s=u,category=kind,ATK_before=l,DEF_before=r,
       ATK_after=a,DEF_after=b,change_ATK=a-l,change_DEF=b-r,predicted_min=pred,verdict=verdict,
       status='OBSERVED',notes=note,evidence='|'.join(paths)))
for v,t in [(2,53),(2,54),(2,57),(2,219),(3,55),(3,60),(3,61),(3,68),(3,174),(3,178),(3,281),(3,284),(3,285),(5,38),(5,43),(5,46),(5,174),(4,87),(4,88)]:
    shutil.copyfile(W/f'V{v}/{t:04d}.jpg',folder/f'V{v}-{t}.jpg')
tsv(ROOT/'VIDEO_EVIDENCE.tsv',rows)
print(Counter((r['video'],r['verdict']) for r in rows))
print([r['case'] for r in rows if r['verdict']=='MISMATCH'])
