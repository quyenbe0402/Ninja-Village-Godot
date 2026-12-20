"""Export focused excerpts from the approved Phase 00 workspace. No APK execution."""
import re,shutil,hashlib
from pathlib import Path
from replay import E,ROOT,tsv
base=ROOT.parent
prior=base/'evidence'
work=base/'work'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def export():
    rows=[];hits=[];selected={618010,619813,635189,635675,1286295,1287436,1371270,1519988,1540673,1851218,1864393}
    for line in (work/'js.tsv').read_text().splitlines():
        lo,hi,name,body=line.split('\t',3)
        owner=name.split('::')[0]
        if owner not in ('BattleScreen','GroupSkillUtil','NinjiaPanelInBattle','NinjiaPlatformInBattle','BattleLoader') and int(lo) not in selected:continue
        rows.append(dict(start=lo,end=hi,method=name,body=body))
        def count(pattern):return len(re.findall(pattern,body,re.I))
        hits.append(dict(start=lo,method=name,random_calls=count(r'\b(?:Math\.random|getRandom\w*|random\w*)\('),
            bce_reads_or_writes=count(r'\.bce\b'),bce_assign=count(r'\.bce\s*=(?!=)'),course_assign=count(r'_battleCourse\s*=(?!=)'),result_reads_or_writes=count(r'\.fr\b')))
    tsv(E/'js.tsv',rows);tsv(E/'scan.tsv',hits)
    shutil.copyfile(prior/'A-context.tsv',E/'context.tsv')
    db=work/'A-code/libs/modules/dragonBones/dragonBones.min.js'
    raw=db.read_text()
    tsv(E/'dragon.tsv',[dict(start=i,end=j,code=raw[i:j]) for i,j in [(187650,188560),(197460,198310),(201680,202470)]])
    native=E/'B';native.mkdir(exist_ok=True)
    shutil.copy(next((base/'decompiled').glob('774848_*.c')),native)
    for tab in ['calls.tsv','literals.tsv']:
        (native/tab).write_text(''.join(l for l in (prior/tab).read_text().splitlines(True) if l.split('\t')[0].removeprefix('0x') in ['774848','76d0b4']))
    inventory=[]
    for loc,file in [('A','A-map.tsv'),('B','B-files.tsv')]:
        lines=[l.split('\t') for l in (prior/file).read_text().splitlines()]
        assets=list((E/'A').glob('*.json')) if loc=='A' else []
        pat=['*_ske.dbmv','*_tex.png'] if loc=='A' else ['100A.*']
        for part in pat:assets.extend((E/'animation'/loc).glob(part))
        for p in sorted(assets):
            h=sha(p)
            source=next(v for v in lines if v[-1]==h and Path(v[0]).name==p.name)
            inventory.append(dict(apk=loc,path=p.relative_to(ROOT),original=source[0],mapping=source[1] if loc=='A' else source[2],sha256=h))
    tsv(E/'sources.tsv',inventory)
    (E/'js_hashes.txt').write_text(''.join(sha(p)+'  '+str(p.relative_to(base))+'\n' for p in [work/'A-code/main.min.js',db,work/'js.tsv']))
    print(len(rows),len(inventory),'assets')
if __name__=='__main__':export()
