import test from 'node:test';
import assert from 'node:assert/strict';
import {createEngine, BattleSimulator,loadDatabase} from '../engine/index.mjs';
const loaded=loadDatabase();
for(const debt of [false,true]) test('elimination before ordinary action: '+(debt?'deferred debt':'initial KO'),()=>{
 const {engine}=createEngine({...loaded,mode:'EXPERIMENTAL',script:[0,0,0]});
 const r=new BattleSimulator(engine).run({allies:[{id:'a',power:100,skills:[21003]}],enemies:[{id:'b',power:debt?100:0,nextTurnDebtPct:debt?100:null}]});
 console.log(JSON.stringify({debt,outcome:r.outcome,power:r.finalState.allies[0].power,rng:r.rngLog,events:r.events}));
 assert.equal(r.outcome,'allies_win');
 assert.equal(r.rngLog.length,0);
 assert.equal(r.finalState.allies[0].power,100);
 assert.equal(r.summary.actionsApplied,0);
 assert.equal(r.events.filter(x=>x.kind==='battle.end').length,1);
});
