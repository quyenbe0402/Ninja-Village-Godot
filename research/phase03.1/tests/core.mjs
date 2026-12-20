import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import db from '../src/catalog.json' with {type:'json'}
import {Formation,ElementSystem,StatCalculator} from '../src/stats.ts'
import {definitions,RandomProvider,SkillRegistry,SkillExecutor,BeastSystem} from '../src/rules.ts'
import {BattleSimulator,BattleReplay} from '../src/core.ts'
const eq=assert.deepEqual,run=input=>new BattleSimulator(db,input).run()
const unit=(instance,template,power,skills=[])=>({instance,template,level:skills.some(id=>id===+db.ninja[template].nskill2)?30:1,nature:0,base:{atk:power,def:power},skills})
const team=(...members)=>({members})
const duel=(a,d,more={})=>({a:team(a),d:team(d),seed:4,...more})
const simple=(a=80,d=50)=>duel(unit(1,1,a),unit(2,1,d))
const get=(r,kind)=>r.events.filter(e=>e.kind===kind)
const by=(r,k)=>r.events.find(e=>e.id===k)
const example=JSON.parse(fs.readFileSync('example.json'))
test('A tables and all owner keys',()=>{
    eq(Object.keys(db.ninja).length,211);eq(Object.keys(db.gear).length,94)
    const rows=SkillRegistry.coverage(db)
    eq(rows.length,346)
    eq(rows.filter(r=>r.status!=='unsupported').length,definitions.length)
    for(const [k,v] of Object.entries(db.ninja)){
        eq([+v.nskill1,+v.nskill2].filter(Boolean).sort(),Object.keys(db.skill[k]??{}).map(Number).filter(Boolean).sort())
    }
    eq(Object.keys(db.magic).length,12)
    eq(Object.keys(db.ninjaXP[1]).length,61)
    eq(Object.keys(db.beastXP).length,10)
    eq(Object.keys(db.playerXP).length,120)
    eq(Object.keys(db.fight).length,6);eq(Object.keys(db.commerce).length,9)
})
test('every bond branch and template',()=>{
    let count=0
    for(const [k,row] of Object.entries(db.bond))for(const [id,r] of Object.entries(row.gskills)){
        const u=unit(1,+k,100)
        assert.equal(typeof StatCalculator.matches(db,team(u),u,+id,r),'boolean')
        count++
    }
    eq(count,1367)
    for(const t of Object.keys(db.ninja)){
        const u=unit(1,+t,100)
        new Formation(db,team(u),'a',new Set())
    }
})
test('UI fractional growth and gear before final floor',()=>{
    const c={instance:1,template:1,level:3,gear:[60,2]}
    const stats=StatCalculator.calculate(db,{members:[c],building:{atk:2.5},calling:{atk:5}},c)
    eq(stats.def.ui,81);eq(stats.def.total,146)
    eq(stats.atk.total,329);eq(stats.atk.source,'UI_PROXY')
    eq(StatCalculator.axis(101,7,4,15,5),133)
    eq(StatCalculator.axis(19,2,3,35,8),33)
})
test('group, aliases, beasts and type 4',()=>{
    const c=unit(1,21,100), t=team(c,unit(2,22,50),unit(3,15,60))
    eq(StatCalculator.calculate(db,t,c).atk.total,135)
    t.members[1].template=303;t.beasts=[{id:9,level:1}]
    eq(StatCalculator.calculate(db,t,c).atk.total,165)
    t.members.push(unit(4,114,102));assert(StatCalculator.calculate(db,t,c).bonds.includes(30024))
})
test('same template, different instances and consecutive clashes',()=>{
    const r=run({...simple(100,11),d:team(unit(2,1,11),unit(3,1,12),unit(4,1,13))})
    eq(get(r,'contact').map(e=>e.after.a[0].power),[89,77,64])
    eq(BattleReplay.replay(r.events).survivors.a[0].power,64)
    for(const e of get(r,'contact'))eq(e.delta,[-e.detail.damage,-e.detail.damage])
})
test('empty, tied last pair and simultaneous replacements',()=>{
    eq(run({a:team(),d:team(),seed:0}).result.label,'UNKNOWN')
    eq(run(simple(101,101)).result.winner,null)
    const r=run({a:team(unit(1,1,10),unit(2,1,100)),d:team(unit(3,1,10),unit(4,1,15)),seed:0})
    eq(get(r,'replace')[0].detail.eliminated,[1,3]);eq(r.result.winner,'a')
})
test('invalid formation, equipment, modes, zero power and order',()=>{
    for(const edit of [
        v=>v.d.members[0].instance=1,v=>v.seed=-1,v=>v.a.members[0].level=0,
        v=>v.a.members[0].level=61,v=>v.a.members[0].nature=7,v=>v.a.members[0].gear=[60,60],
        v=>v.a.members[0].gear=[99999],v=>v.a.members[0].skills=[50034],v=>v.mode='server',
        v=>v.a.members[0].base.atk=0,v=>v.pre=['skills','skills'],v=>v.pre=['random'],v=>v.limit=0
    ]){const v=simple();edit(v);assert.throws(()=>run(v))}
})
test('RNG limits, scripted bounds, seed zero and complete audit',()=>{
    const r=new RandomProvider(0,[0,99,99,0])
    eq([r.chance(0,'a'),r.chance(100,'b'),r.chance(99,'c'),r.chance(1,'d')],[false,true,false,true])
    eq(r.log.length,4);assert.throws(()=>r.draw(1,'end'))
    assert.throws(()=>new RandomProvider(0,[1]).draw(1,'bad index'))
    const g=new RandomProvider(0);g.draw(100,'first');eq(g.log[0].raw,1013904223)
    const j=new RandomProvider(0xffffffff)
    for(let i=0;i<100;i++)assert(j.draw(2147483649,'large')<2147483649)
    assert(j.log.some(r=>r.value===null))
})
test('element ring with all tiers and neutral Kage decision',()=>{
    for(const [a,d] of [[4,5],[5,3],[3,1],[1,2],[2,4]]){
        eq(ElementSystem.rates(a,d),[15,-15]);eq(ElementSystem.rates(d,a,true,true),[-5,25])
        eq(ElementSystem.rates(6,d),[30,-15]);eq(ElementSystem.rates(a,6,true),[-5,30])
        eq(ElementSystem.rates(a,a),[0,0])
    }
    eq(ElementSystem.rates(6,6),[0,0]);eq(ElementSystem.rates(4,1),[0,0])
    const v=simple(19,17);v.a.members[0].nature=4;v.d.members[0].nature=5
    eq(get(run(v),'element')[0].delta,[2,-2])
})
test('unknown skills reported, no substitution',()=>{
    const r=run(duel(unit(1,69,40,[50035]),unit(2,1,100)))
    eq(r.issues,['unsupported skill 69/50035']);eq(get(r,'skill'),[]);eq(r.draws,[])
})
test('strict disabled altar and experimental 4 published cases',()=>{
    for(const [p,rate,b,v] of [[1828,19,20,430],[1961,28,10,614],[441,55,10,271],[691,20,10,154]]){
        eq(SkillExecutor.amount(p,rate,b,true),v)
    }
    const x=duel(unit(1,111,400,[50006]),unit(2,1,1961),{script:[0],altar:true,pre:['skills']})
    x.a.beasts=[{id:5,level:2}]
    eq(by(run(x),50006).delta,[0,-603])
    x.mode='experimental';eq(by(run(x),50006).delta,[0,-614])
    x.altar=false;eq(by(run(x),50006).delta,[0,-603])
})
test('control order, first side, post and timeout',()=>{
    const x=duel(unit(1,77,100,[50050]),unit(2,69,100,[50034]),{script:[0,0],first:'d'})
    eq(get(run(x),'skill').map(e=>e.side),['d','a'])
    eq(get(run({...x,pre:[]}), 'skill'),[])
    x.a.members.push(unit(3,1,50));x.d.members.push(unit(4,1,50))
    eq(run({...x,limit:1}).result.reason,'LIMIT')
})
test('reproducibility, shared event contract and no sample dependency',()=>{
    const input=structuredClone(example),a=run(input),b=run({...input,fr:99,bce:{r1:'bad'},damage:Infinity})
    eq(a,b);eq(input,example);eq(BattleReplay.replay(a.events).result,a.result)
    assert.notDeepEqual(a.draws,run({...input,seed:133}).draws)
    const bad=structuredClone(a.events);bad[3].before.d[0].power++
    assert.throws(()=>BattleReplay.replay(bad))
    for(const f of ['core.ts','stats.ts','rules.ts'])assert(!/battleSample|document\.|window\.|Math\.random|Date\.now/.test(fs.readFileSync('src/'+f,'utf8')))
})
test('inactive skill conditions consume no RNG',()=>{
    for(const [owner,id] of [[119,50021],[22,50012],[21,50116],[19,50113],[83,50010]]){
        const r=run(duel(unit(1,owner,100,[id]),unit(2,1,50),{script:[]}))
        eq(r.draws,[])
    }
})
const expected={50051:[0,-57],50050:[25,0],60005:[0,-90],50055:[20,0],50032:[65,0],50116:[110,0],50024:[60,0],50109:[48,0],
    50113:[0,0],50114:[0,-57],50006:[0,-84],50007:[0,-41],50013:[25,0],50020:[0,-39],50021:[130,-130],50034:[20,0],50015:[12,-36],50016:[160,-160],50019:[0,-200]}
const baseline=JSON.parse(fs.readFileSync('evidence/baseline-rules.json'))
for(const r of Object.values(baseline))test('definition '+r.owner+'/'+r.id+' '+r.effect,()=>{
    const a=unit(1,r.owner,100,[r.id]),d=unit(2,1,300)
    const v=duel(a,d,{script:Array(12).fill(0),limit:3})
    if(r.effect==='revive'){
        v.a.members.unshift(unit(3,1,10));a.base.atk=550
        const e=by(run(v),r.id)
        eq(e.kind,'revive');eq(e.detail.instance,3);eq(e.detail.restored,r.percent/10)
        eq(e.after.a[1].instance,3);return
    }
    if(r.effect==='duplicate')v.d.members.push(unit(3,1,100))
    if(r.effect==='gearBoost')a.gear=[60]
    if(r.effect==='gearLoss')d.gear=[2]
    if(r.effect==='restore')d.base.def=45
    if(r.effect==='immune'){d.template=77;d.level=30;d.skills=[50051]}
    if(r.effect==='revenge'){eq(by(run(v),r.id),undefined);v.mode='experimental'}
    const battle=run(v),e=by(battle,r.id)
    assert(e,'missing event')
    eq(e.delta,r.effect==='duplicate'?[r.percent,0]:expected[r.id])
    if(r.effect==='immune'){eq(get(battle,'blocked').length,1);assert(e.after.a[0].immune)}
    if(r.effect==='residual'){
        d.base.def=50;v.d.members.push(unit(4,1,200))
        const left=get(run(v),'residual')[0].after.a[0].power
        eq(left,Math.floor((100+r.percent-50)*r.remaining/100))
    }
})
test('beast 1 immunity, 7 Kage and 10 instant elimination',()=>{
    const v=duel(unit(1,1,50),unit(2,77,100,[50051]),{script:[0,0]})
    v.a.beasts=[{id:1,level:1}]
    eq(get(run(v),'blocked').length,1)
    v.a.beasts=[{id:7,level:1}];v.d.members[0].nature=4
    eq(get(run(v),'element')[0].detail.rates,[30,-15])
    v.a.beasts=[{id:10,level:1}]
    const r=run(v);eq(get(r,'contact').length,0);eq(r.result.winner,'a')
})
test('beasts 2, 3, 4, 5, 9 and unsupported reports',()=>{
    const v=duel(unit(1,1,100),unit(2,1,300),{script:[0,0,0,0]})
    for(const [id,delta] of [[3,[0,-64]],[4,[29,0]],[5,[19,0]],[9,[64,-64]]]){
        v.a.beasts=[{id,level:1}];eq(by(run(v),id).delta,delta)
    }
    v.a.beasts=[{id:6,level:1},{id:8,level:1}]
    eq(run(v).issues.length,4)
    v.a.beasts=[{id:2,level:1}];v.a.members.push(unit(3,1,500))
    const r=run(v);eq(by(r,2).detail.restored,100)
    eq(by(r,2).after.a[1].instance,1)
})
test('all supported beast levels agree with printed percentages',()=>{
    for(const id of [1,2,3,4,5,7,9,10])for(let level=1;level<=10;level++){
        const p=[...db.beast[id]['blevel_'+level].matchAll(/(\d+)%/g)].map(m=>+m[1])
        const r=BeastSystem.active(id,level);eq(r.chance,p[1])
        if(r.rate)eq(r.rate,p[2]);if(r.residual)eq(r.residual,p[3])
    }
})
test('seeded stress, no negative or duplicated survivor, contact invariant',()=>{
    const templates=[21,22,15,114,19,69,119,111,77,152,113,116,118]
    for(let seed=0;seed<180;seed++){
        const side=k=>({members:Array.from({length:1+(seed+k)%7},(_,i)=>({
            template:templates[(seed*7+i+k)%templates.length],instance:k+i,level:1+(seed+i)%60,
            nature:(seed+k+i)%7,super:i%2===1})),beasts:[{id:1+(seed+k)%10,level:1+seed%10}]})
        const input={a:side(10),d:side(101),seed,mode:seed%2?'experimental':'strict',altar:true}
        const r=run(input);eq(BattleReplay.replay(r.events).result,r.result)
        for(const e of get(r,'contact'))eq(e.detail.damage,Math.min(e.before.a[0].power,e.before.d[0].power))
    }
})
test('Node and web bundle identical events and draws',()=>{
    const c=vm.createContext({})
    for(const f of ['data','core','stage','adapter'])vm.runInContext(fs.readFileSync('app/'+f+'.js','utf8'),c)
    c.input=example
    const js=vm.runInContext('new Battle.BattleSimulator(A,input).run()',c)
    eq(JSON.stringify(js),JSON.stringify(run(example)))
})
