import assert from 'node:assert/strict'
import fs from 'node:fs'
const db=JSON.parse(fs.readFileSync(new URL('../../../phase03.1/src/catalog.json',import.meta.url)))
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
import {addXP} from './profile.mjs'
assert.throws(()=>addXP({level:1,xp:0},-1,ninja,60))
for(const gain of [810,1620,2430]){
 const [level,xp]=advance(gain,1,ninja)
 assert.deepEqual(addXP({level:1,xp:0},gain,ninja,60),{level,xp,unallocated:0})
}
assert.deepEqual(addXP({level:6,xp:48},336,db.playerXP,120),{level:7,xp:144,unallocated:0})
console.log('PASS table-based XP checks')
