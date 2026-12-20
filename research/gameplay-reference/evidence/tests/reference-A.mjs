import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Formation} from '../../phase03.1/src/stats.ts'
const db=JSON.parse(fs.readFileSync(new URL('../../phase03.1/src/catalog.json',import.meta.url)))
function advance(amount,level,steps){
 while(amount>=+steps[level] && +steps[level]>0) amount-=+steps[level++]
 return [level,amount,+steps[level]]
}
const ninja=Object.fromEntries(Array.from({length:60},(_,i)=>[i+1,db.ninjaXP[5]['level_'+(i+1)]]))
for(const [gain,...expect] of [[810,13,64,144],[1620,17,144,262],[2430,20,35,424]])
 assert.deepEqual(advance(gain,1,ninja),expect)
for(const [level,xp,next,rest] of [[6,384,256,144],[7,322,272,66],[8,290,288,18],[9,314,304,26]])
 assert.deepEqual(advance(xp,level,db.playerXP),[level+1,rest,next])
console.log('PASS 3 ninja XP and 4 player XP fixtures')
const owned=new Map([[101,303],[102,303]])
function team(ids,level=20,gear=[],skills=undefined){
 const members=ids.map(instance=>{assert(owned.has(instance),'not owned');return {instance,template:owned.get(instance),gear,level,skills}})
 return new Formation(db,{members},'d',new Set()).live
}
assert.throws(()=>team([103]),/not owned/)
assert.throws(()=>team([101,101]),/duplicate instance/)
assert.equal(team([101,102]).length,2)
assert.throws(()=>team([101],61),/level/)
const base=team([101])[0]
assert.deepEqual([base.stats.atk.ui,base.stats.def.ui],[515,627])
assert.equal(team([101],20,[26])[0].power-base.power,150)
assert.throws(()=>team([101],20,[26,26]),/equipment type/)
assert.throws(()=>team([101],29,[],[50013]),/skill locked/)
assert.deepEqual(team([101],30)[0].skills,[50012,50013])
console.log('PASS 9 ownership fixture, formation, proxy, equipment and skill assertions')
import {validateSquad,addXP} from '../profile.mjs'
const p={roster:new Map([[101,{template:303,level:20,equipped:[701]}],[102,{template:303,level:1}]]),inventory:new Map([[701,26]])}
assert.deepEqual(validateSquad(db,p,[102,101],2).members.map(x=>x.gear),[[],[26]])
assert.throws(()=>validateSquad(db,p,[101,102],1),/limit/)
assert.throws(()=>validateSquad(db,p,[103],1),/owned/)
p.roster.get(102).equipped=[701]
assert.throws(()=>validateSquad(db,p,[101,102],2),/gear ownership/)
assert.throws(()=>addXP({level:1,xp:0},-1,ninja,60))
for(const gain of [810,1620,2430]){
 const [level,xp]=advance(gain,1,ninja)
 assert.deepEqual(addXP({level:1,xp:0},gain,ninja,60),{level,xp,unallocated:0})
}
assert.deepEqual(addXP({level:6,xp:48},336,db.playerXP,120),{level:7,xp:144,unallocated:0})
console.log('PASS 9 Phase 04 adapter assertions')
