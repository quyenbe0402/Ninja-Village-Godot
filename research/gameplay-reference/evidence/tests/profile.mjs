// Phase 04 adapter. The caller supplies a validated slot policy; no C level table.
import {Formation} from '../../../phase03.1/src/stats.ts'
export function validateSquad(db,profile,order,limit){
 if(!Number.isSafeInteger(limit)||limit<1||!Array.isArray(order)||!order.length||order.length>limit)throw Error('formation limit')
 const gearIds=new Set()
 const members=order.map(id=>{
   const u=profile.roster.get(id)
   if(!u)throw Error('not owned')
   const gear=(u.equipped??[]).map(key=>{
     if(!profile.inventory.has(key)||gearIds.has(key))throw Error('gear ownership')
     gearIds.add(key)
     return profile.inventory.get(key)
   })
   return {instance:id,template:u.template,level:u.level,gear,skills:u.skills}
 })
 const team={members}
 new Formation(db,team,'a',new Set())
 return team
}
export function addXP(current,gain,table,max){
 let {level,xp}=current
 if(![level,xp,gain,max].every(Number.isSafeInteger)||level<1||level>max||xp<0||gain<0||!Number.isSafeInteger(xp+gain))throw Error('invalid XP')
 xp+=gain
 while(level<max){
   const cost=Number(table[level])
   if(!Number.isSafeInteger(cost)||cost<=0)throw Error('missing threshold')
   if(xp<cost)break
   xp-=cost;level++
 }
 return level===max?{level,xp:0,unallocated:xp}:{level,xp,unallocated:0}
}
