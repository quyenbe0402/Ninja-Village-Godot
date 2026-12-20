import {test} from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import db from '../src/catalog.json' with {type:'json'}
import {BattleSimulator,BattleReplay} from '../src/core.ts'
import {Formation,skillSlots} from '../src/stats.ts'
import {definitions,SkillExecutor,SkillRegistry} from '../src/rules.ts'
const read=f=>JSON.parse(fs.readFileSync(f)),eq=assert.deepStrictEqual
const sha=s=>createHash('sha256').update(s).digest('hex')
const coverage=read('SKILL_IMPLEMENTATION_COVERAGE.json'), old=read('evidence/baseline-rules.json')
const pick=(instance,template,power,skills=[],level=30)=>({instance,template,level,nature:0,base:{atk:power,def:power},skills})
const duel=(a,d,extra={})=>({a:{members:[a]},d:{members:[d]},seed:42,...extra})
const run=x=>{const r=new BattleSimulator(db,x).run();eq(BattleReplay.replay(r.events).result,r.result);return r}
const events=(r,k)=>r.events.filter(e=>e.kind===k)
const bundle=vm.createContext({})
for(const file of ['core','data'])vm.runInContext(fs.readFileSync('app/'+file+'.js','utf8'),bundle)
function web(input){
    bundle.payload=JSON.stringify(input)
    return vm.runInContext('JSON.stringify(new Battle.BattleSimulator(A,JSON.parse(payload)).run())',bundle)
}
test('all 211 templates, all slots, all 4 boundaries, API rejection, identical draws',()=>{
    let checks=0,skillTemplates=0,pairs=0
    for(const [key,n] of Object.entries(db.ninja)){
        const ids=[+n.nskill1,+n.nskill2].filter(Boolean)
        if(ids.length)skillTemplates++
        pairs+=ids.length
        for(const level of [1,29,30,60]){
            const u=pick(1,+key,100,[],level)
            delete u.skills
            const a={members:[u]}
            const expected=+n.nstar===3?[+n.nskill1].filter(Boolean):
                [4,5].includes(+n.nstar)?[+n.nskill1,...(level>=30?[+n.nskill2]:[])].filter(Boolean):[]
            const f=()=>new Formation(db,a,'a',new Set()).front
            eq(f().skills,expected)
            const input=duel(u,pick(2,77,400,[50050,50051]))
            const auto=run(input)
            eq(web(input),JSON.stringify(auto))
            u.skills=expected
            eq(run(input),auto)
            for(const id of ids){
                u.skills=[id]
                if(expected.includes(id))eq(f().skills,[id])
                else {
                    for(const mode of ['strict','experimental'])
                        assert.throws(()=>run({...input,mode}),/skill (unknown|locked)/)
                    u.skills=[...expected,id]
                    assert.throws(f,/skill (unknown|locked)/)
                    assert(!auto.draws.some(d=>d.tag.includes('/a/1/')&&d.tag.endsWith('/'+id)))
                }
            }
            checks++
        }
    }
    eq([checks,skillTemplates,pairs],[844,199,346])
    eq(skillSlots({nstar:'4',nskill1:'0',nskill2:'1'},29)[0].state,'locked')
    eq(skillSlots({nstar:'6',nskill1:'1',nskill2:'2'},60).map(s=>s.state),['unknown','unknown'])
})
test('Naruto geared at 1,29,30,60. A locked skill cannot consume a scripted draw',()=>{
    for(const {input} of read('evidence/naruto-before.json')){
        const open=input.a.members[0].level>=30
        const result=run({...input,script:open?[0,0]:[0]})
        const ids=open?[50032,50116]:[50032]
        eq(events(result,'skill').map(e=>e.id),ids)
        eq(result.draws.map(d=>d.tag.split('/').at(-1)),ids.map(String))
        const withEnemy=duel({...input.a.members[0]},pick(11,77,1000,[50050]),{script:open?[0,0,18]:[0,18]})
        const r=run(withEnemy)
        eq(r.draws.at(-1).value,18);eq(r.draws.at(-1).tag,'1/d/11/skill/50050')
        if(!open){
            withEnemy.a.members[0].skills=[50032]
            eq(run(withEnemy),r)
        }
    }
})
test('source A hashes, definitions, previous parameters and all field labels',()=>{
    const strings=read('evidence/StringResources_En.json')
    eq(sha(fs.readFileSync('evidence/StringResources_En.json')),read('evidence/provenance.json').tables.elements.sha256)
    eq(coverage.rows.filter(r=>r.previous==='unsupported').length,323)
    eq(coverage.rows.filter(r=>r.previous==='unsupported'&&r.rule).length,238)
    eq(new Set(coverage.rows.map(r=>r.owner+'/'+r.id)).size,346)
    for(const row of coverage.rows){
        const {id,owner,rule,description,provenance:p,unlock}=row
        eq(description,db.skill[owner][id].seffect)
        eq(rule,SkillRegistry.get(owner,id)??null)
        if(unlock.source)assert(strings[unlock.source.split('/').at(-1)].includes(unlock.stars+'-Star'))
        if(!rule){assert(row.reason);continue}
        if(old[owner+'/'+id])eq(rule,old[owner+'/'+id])
        for(const key of ['chance','percent','trigger','condition','target','effect','duration','stacking']){
            const v=p[key]
            assert(['VERIFIED_DATA','REMAKE_DECISION'].includes(v.label))
            assert(v.label==='VERIFIED_DATA'?v.source&&v.locator:v.reason)
        }
        const nums=[...description.matchAll(/(\d+)%/g)].map(m=>+m[1])
        const printed=rule.effect==='duplicate'?[rule.percent]:rule.effect==='immune'?[rule.chance]:
            rule.effect==='dual'?[rule.chance,rule.percent,rule.percent]:
            [rule.chance,rule.percent,...(rule.remaining?[rule.remaining]:[])]
        eq(nums,printed)
    }
})
// Only activate a particular owner/slot. All formulas use the observed pre-effect snapshot.
for(const r of definitions)test('owner '+r.owner+'/'+r.id+' '+r.effect,()=>{
    const a=pick(1,r.owner,1000,[r.id]), d=pick(2,1,3000)
    const x=duel(a,d,{script:Array(20).fill(0),limit:3,mode:r.experimental?'experimental':'strict'})
    if(r.effect==='revive'){x.a.members.unshift(pick(3,1,100));a.base.atk=5500}
    if(r.effect==='duplicate')x.d.members.push(pick(3,1,100))
    if(r.effect==='gearBoost')a.gear=[60]
    if(r.effect==='gearLoss')d.gear=[2]
    if(r.effect==='restore')d.base.def=45
    if(r.effect==='immune'){d.template=77;d.skills=[50051]}
    const battle=run(x),e=battle.events.find(e=>e.id===r.id&&e.actor===1)
    assert(e,'missing proc')
    eq(web(x),JSON.stringify(battle))
    if(r.effect==='revive'){eq(e.detail.restored,r.percent);eq(e.after.a[1].instance,3)}
    else if(r.effect==='immune'){eq(events(battle,'blocked').length,1);assert(e.after.a[0].immune)}
    else{
        const A=e.before.a[0],D=e.before.d[0],amt=n=>Math.floor(n*r.percent/100)
        const gap=amt(D.power-A.power)
        const expected={
            increase:[amt(A.power),0],reduce:[0,-amt(D.power)],duplicate:[amt(A.power),0],
            dual:[amt(A.power),-amt(D.power)],residual:[amt(A.power),0],
            copyPower:[amt(D.power),0],transfer:[gap,-gap],restore:[amt(A.initial),0],
            gearLoss:[0,-amt(+db.gear[2].edefense)],gearBoost:[amt(+db.gear[60].eattack),0],
            revenge:[0,-Math.min(D.power,amt(D.initial))]
        }
        eq(e.delta,expected[r.effect])
    }
    const draw=battle.draws.find(d=>d.tag.endsWith('/'+r.id))
    assert(draw)
    if(r.chance<100){
        x.script[battle.draws.indexOf(draw)]=r.chance
        const rejected=run(x)
        assert(!rejected.events.some(ev=>ev.round===e.round&&ev.id===r.id&&ev.actor===1))
    }
})
test('simultaneous defeat returns BOTH_EMPTY and no victory proc',()=>{
    const r=run(duel(pick(1,22,50,[50055]),pick(2,1,50),{script:[]}))
    eq(r.result.reason,'BOTH_EMPTY');eq(r.result.winner,null);eq(r.draws,[])
})
test('experimental after-death kills winner and prevents victory heal',()=>{
    const x=duel(pick(1,118,80,[50019]),pick(2,22,100,[50055]),{mode:'experimental',script:[0]})
    const r=run(x);eq(r.result.reason,'BOTH_EMPTY');eq(events(r,'skill').map(e=>e.id),[50019])
    eq(events(r,'replace')[0].detail.eliminated,[1,2])
})
test('two revivals in one phase use distinct fallen instances',()=>{
    const x=duel(pick(1,1,10),pick(4,1,100),{script:[0,0,0,0]})
    x.a.members.push(pick(2,1,10),pick(3,113,200,[50010]));x.a.beasts=[{id:2,level:1}]
    const r=run(x)
    eq(events(r,'revive').map(e=>[e.detail.instance,e.detail.restored]),[[1,12],[2,10]])
    eq(r.events.at(-1).after.a.map(c=>c.instance),[3,2,1])
})
test('beast immunity blocks two procs and skips redundant reaction draw',()=>{
    const x=duel(pick(1,19,100,[50113]),pick(2,77,300,[50050,50051]),{script:[0,0,0]})
    x.a.beasts=[{id:1,level:1}]
    const r=run(x);eq(events(r,'blocked').length,2);eq(r.draws.length,3)
    eq(r.draws.filter(d=>d.tag.includes('reaction')).length,0)
})
test('two residual grants, last retention then new buff; Kage vs Kage',()=>{
    const x=duel(pick(1,21,100,[50032]),pick(2,1,20),{script:[0,0,99,0]})
    x.a.beasts=[{id:4,level:1}];x.d.members.push(pick(3,1,1000))
    const r=run(x)
    eq(events(r,'residual').map(e=>[e.detail.rate,e.after.a[0].power]),[[40,76]])
    eq(events(r,'skill').at(-1).after.a[0].power,125)
    const y=duel({...pick(1,1,100),nature:6},{...pick(2,1,100),nature:6})
    eq(run(y).issues,['Kage vs Kage UNKNOWN: neutral'])
})
test('multiple beasts activate in configured order',()=>{
    const x=duel(pick(1,1,100),pick(2,1,300),{script:[0,0,0]})
    x.a.beasts=[1,4,5].map(id=>({id,level:1}))
    const r=run(x);eq(events(r,'beast').map(e=>e.id),[1,4,5]);eq(events(r,'contact')[0].before.a[0].power,153)
})
test('14v14, repeated IDs by template, 4 seeds and round limit',()=>{
    const side=k=>({members:Array.from({length:14},(_,i)=>({template:[108,127,129,101,90][i%5],instance:k+i,level:i%2?29:30}))})
    for(const seed of [0,42,106,4294967295]){
        const x={a:side(1),d:side(101),seed}
        const r=run(x);eq(run(x),r);eq(web(x),JSON.stringify(r));eq(r.issues,[])
        eq(run({...x,limit:1}).result.reason,'LIMIT')
    }
})
test('power guard rejects unsafe arithmetic instead of silently rounding',()=>{
    assert.throws(()=>SkillExecutor.amount(Number.MAX_SAFE_INTEGER,90),/range/)
    const a=pick(1,108,1000000,[50002]),d=pick(2,1,1)
    const x=duel(a,d,{script:Array(64).fill(0)})
    x.d.members=Array.from({length:64},(_,i)=>pick(2+i,1,1))
    assert.throws(()=>run(x),/effect out of range/)
})
test('byte parity for seed 106, new seeds and old trace hash',()=>{
    const input=read('example.json')
    for(const seed of [0,1,29,30,42,60,106,107,4294967295]){
        const v={...input,seed},r=run(v)
        eq(web(v),JSON.stringify(r))
        if(seed===106)eq(sha(JSON.stringify(r,null,2)+'\n'),'1add6c400faf726f88c834b878e35b35897e7e9275c0073517029dec54d18475')
    }
})
