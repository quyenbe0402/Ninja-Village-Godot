import test from 'node:test';
import assert from 'node:assert/strict';
import {createEngine, loadDatabase, resolveTargets, DeterministicRNG} from '../engine/index.mjs';
const src=loadDatabase(), skills=Object.values(src.db.skills);
const make=(mode='EXPERIMENTAL')=>createEngine({...src,mode,script:Array(7000).fill(0)});
const ctx=()=>({self:{id:'a',power:1000,initialPower:1000,alive:true},enemy:{id:'e',power:1000,initialPower:1000,alive:true}});
const id=t=>skills.find(s=>s.inDirectCollection&&s.type===t).id;

test('R01: STRICT rejects and logs all 6477 without mutation or RNG',()=>{
 const {engine,log,rng}=make('STRICT'), c=ctx();
 for (const s of skills) assert.equal(engine.executeSkill(s.id,c).status,'UNSUPPORTED');
 assert.equal(log.events.length,6477);assert.deepEqual(c,ctx());assert.equal(rng.log.length,0);
});
test('R02: experimental boundary across the 5979 non-direct records',()=>{
 const {engine,rng}=make();let leaks=0;
 for(const s of skills.filter(s=>!s.inDirectCollection)){
   const a=engine.executeSkill(s.id,ctx());
   if(a.status!=='UNSUPPORTED')leaks++;
 }
 assert.equal(leaks,0);assert.equal(rng.log.length,0);
});
test('R03: object input cannot promote a non-direct ID',()=>{
 const {engine}=make(), c=ctx();
 const r=engine.executeSkill({...src.db.skills['21174'],inDirectCollection:true},c);
 assert.equal(r.status,'UNSUPPORTED');assert.deepEqual(c,ctx());
});
test('R04: Tsunade is never a fallback Naruto target',()=>{
 for(const ref of [10106,15106]){
  assert.equal(src.db.forms.find(f=>Number(f.heroId)===ref).name.trim(),'Tsunade');
  const t={id:ref,power:500,alive:true}, n={id:'n',isNaruto:true,power:500,alive:true};
  assert.deepEqual(resolveTargets('ally_naruto',{allies:[t,n]}),[n]);
 }
});
test('R05: type 42 does not grant Tsunade berserk or change enemy BP',()=>{
 const {engine}=make(), c=ctx();
 c.allies=[{id:10106,power:100,alive:true}]; c.sasukeDead=true;
 const r=engine.executeSkill(21410,c);
 assert.equal(c.enemy.power,1000);assert.equal(r.executed,false);assert.equal(c.allies[0].statuses,undefined);
});
test('R06: historical buff counts do not change after poison is reapplied',()=>{
 const {engine,log}=make(),u=ctx().self;
 engine.buffs.apply(u,'poison');engine.buffs.apply(u,'poison');
 assert.deepEqual([log.events[0].after.count,log.events[1].before.count,log.events[1].after.count],[1,1,2]);
});
test('R07: expiry cannot rewrite duration in log',()=>{
 const {engine,log}=make(),u=ctx().self;
 engine.buffs.apply(u,'seal',{duration:1});engine.buffs.tick(u);
 assert.equal(log.events[0].after.duration,1);
});
test('R08: enemy fallback is usable for a team flag',()=>{
 const {engine}=make(),c=ctx(); c.phase='on_death'; c.self.alive=false;c.self.power=0;
 engine.executeSkill(id(30),c);assert.ok(engine.buffs.has(c.enemy,'ninjutsuDisabled'));
});
test('R09: invalid replay process is not accepted as an array',()=>{
 const {engine}=make('STRICT');
 const r=engine.ingestReplayRecord({process:null,heros_skill_Times:{},attacker_status:[],defender_status:[]});
 assert.notEqual(r.status,'SERVER_REPLAY_DATA_ONLY');
});
test('R10: Vietnamese type 38 must retain both percentage signs',()=>{
 const {description}=make();
 assert.match(description.resolve(21408,{lang:'vi'}).text,/35[%％].*300[%％]/s);
});
test('R11: explicit wrong phase must not execute a during-battle action',()=>{
 const {engine,rng}=make(),c=ctx();c.phase='after_battle';
 const r=engine.executeSkill(21031,c);
 assert.equal(r.executed,false);assert.equal(c.self.power,1000);assert.equal(rng.log.length,0);
});
test('R12: an absent skill is logged with no mutation',()=>{
 const {engine,log}=make(); const r=engine.executeSkill(999999,ctx());
 assert.equal(r.status,'MISSING_SKILL');assert.equal(log.events.length,1);
});
test('R13: all 63 type 13 plans expose unresolved y versus z',()=>{
 const {engine}=make(); const ss=skills.filter(s=>s.inDirectCollection&&s.type===13);
 assert.equal(ss.length,63);
 for(const s of ss){assert.ok(s.y>0&&s.z===0);
 const r=engine.executeSkill(s.id,ctx());assert.ok(r.ambiguity.length>0);}
});
test('R14: all 498 direct IDs can be resolved without promoting any to STRICT',()=>{
 const {engine}=make();const direct=skills.filter(s=>s.inDirectCollection);
 assert.equal(direct.length,498);
 for(const s of direct){const c=ctx();c.phase=engine.triggers.triggerOf(s.type);
 const r=engine.executeSkill(s.id,c);assert.equal(r.status,'EXPERIMENTAL_ONLY');
 assert.equal(r.type,s.type);assert.ok(Number.isFinite(c.self.power)&&Number.isFinite(c.enemy.power));}
});
test('R15: registry rejects a form with a broken skill reference',()=>{
 const copy=structuredClone(src.db);copy.forms[0].skill1=999999;
 assert.equal(createEngine({...src,db:copy}).registry.validate().ok,false);
});
test('R16: a scripted draw also enforces 32-bit generator limits',()=>{
 assert.throws(()=>new DeterministicRNG(1,[0]).draw(2**32+1));
});
