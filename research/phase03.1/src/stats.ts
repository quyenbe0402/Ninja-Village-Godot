export type Side = 'a'|'d'
export type Axis = 'atk'|'def'
export type Pair = Partial<Record<Axis,number>>
export type Catalog = Record<string,Record<string,any>>
export interface NinjaTemplate {
    nid:string; nname:string; nattack:string; ndefense:string; ntype:string; nstar:string
    nattackgrowing:string; ndefensegrowing:string; nvillage:string; nsex:string
    nskill1:string; nskill2:string
}
export interface PickNinja {
    instance:number; template:number; level:number; nature?:number; super?:boolean
    gear?:number[]; skills?:number[]; base?:Pair
}
export interface Beast {id:number; level:number}
export interface Team {members:PickNinja[]; beasts?:Beast[]; building?:Pair; calling?:Pair}
export function check(ok:unknown,why:string): asserts ok { if(!ok)throw new Error(why) }
export function integer(v:number,min:number,max:number,name:string){
    check(Number.isSafeInteger(v)&&v>=min&&v<=max,'Invalid '+name)
    return v
}
export function clone<T>(v:T):T{return JSON.parse(JSON.stringify(v))}
export const sides:Side[]=['a','d']
export function other(s:Side):Side{return s==='a'?'d':'a'}

// A GroupSkillUtil.checkGroupSkillInfo, branches selected by numeric gsid.
const school:Record<number,number[]>={
    30024:[114,1],30033:[116,2],30035:[117,2],30061:[124,2],30054:[122,5],
    30310:[150,7],30359:[161,10],30385:[136,1],30390:[137,6],30393:[138,1],
    30399:[140,2],30405:[141,10],30413:[144,12],30415:[145,12],30432:[172,11],
    30446:[149,12],30454:[202,1],30457:[203,1],30467:[206,1],30468:[207,1],30482:[209,10]
}
const sexes:Record<number,number[]>={30014:[2,2],30158:[2,2],30470:[2,2],30183:[2,3],30319:[1,4],30340:[1,2]}
const stars:Record<number,number[]>={
    30047:[4,3],30173:[4,3],30180:[4,2],30170:[4,5],30318:[5,4],30312:[4,4],
    30314:[4,3],30339:[4,3],30330:[5,5],30461:[5,5],30465:[5,5],30471:[5,5],
    30479:[5,5],30333:[5,3],30379:[4,4]
}
const aliases:Record<number,number>={21:301,15:302,22:303,19:304}
export class StatCalculator {
    static matches(db:Catalog,team:Team,unit:PickNinja,id:number,r:Record<string,string>){
        const members=team.members,gear=unit.gear??[]
        const needs=(key:string,n:number)=>Array.from({length:n},(_,i)=>+r[key+(i+1)]).filter(Boolean)
        switch(+r.gstype){
            case 1:return needs('gsnid',7).every(v=>members.some(c=>c.template===v||c.template===aliases[v]))
            case 2:return needs('gsequipid',2).every(v=>gear.includes(v))&&gear.length>0
            case 3:return needs('gsbeast',2).every(v=>team.beasts?.some(b=>b.id===v))
            case 4:break
            default:throw Error('unsupported bond type '+r.gstype)
        }
        if(school[id]){
            const [who,group]=school[id]
            return members.some(c=>unit.template===who?
                c.template!==who&&+db.ninja[c.template].nvillage===group:c.template===who)
        }
        if(sexes[id]){
            const [sex,count]=sexes[id]
            return members.filter(c=>+db.ninja[c.template].nsex===sex).length>=count
        }
        if(stars[id]){
            const [star,count]=stars[id]
            return members.filter(c=>+db.ninja[c.template].nstar>=star).length>=count
        }
        if(id===30097)return members.filter(c=>c.template===76).length>1
        if(id===30287)return members.some(c=>c.instance!==unit.instance&&c.template===60)
        const threshold=id===30058?3:[30016,30045,30309,30126].includes(id)?4:
            [30341,30354,30397,30460,30464,30469,30476,30477].includes(id)?5:0
        check(threshold,'unsupported bond '+id)
        return gear.length===2&&gear.every(k=>+db.gear[k].estar>=threshold)
    }
    static axis(base:number,build:number,calling:number,group:number,gear:number){
        const first=Math.floor(base*(100+build+calling)/100)
        return Math.floor(first*(100+group)/100+gear)
    }
    static calculate(db:Catalog,team:Team,u:PickNinja){
        const t:NinjaTemplate=db.ninja[u.template]
        const bonds=Object.entries<Record<string,string>>(db.bond[u.template]?.gskills??{})
            .filter(([key,r])=>this.matches(db,team,u,+key,r))
        const value=(k:Axis)=>{
            const atk=k==='atk', b=team.building?.[k]??0, call=team.calling?.[k]??0
            for(const pct of [b,call])check(Number.isFinite(pct)&&pct>=0&&pct<=1000,'bonus')
            const ui=Number(atk?t.nattack:t.ndefense)+Math.floor(Number(atk?t.nattackgrowing:t.ndefensegrowing)*(u.level-1))
            const base=integer(u.base?.[k]??ui,0,1000000,'base')
            const group=bonds.reduce((a,[,r])=>a+Number(atk?r.gsattadd:r.gsdefadd),0)
            const gear=(u.gear??[]).reduce((a,key)=>a+Number(db.gear[key][atk?'eattack':'edefense']),0)
            return {ui,base,source:u.base?.[k]===undefined?'UI_PROXY':'INPUT',b,call,group,gear,
                    total:this.axis(base,b,call,group,gear)}
        }
        return {atk:value('atk'),def:value('def'),bonds:bonds.map(([id])=>+id),
            xpEntry:db.ninjaXP[t.nstar]['level_'+u.level]}
    }
}
// STRATEGY_3_7_2..4. Slot identity is preserved even if a catalog slot is empty.
export function skillSlots(t:NinjaTemplate,level:number){
    const stars=Number(t.nstar)
    return [Number(t.nskill1),Number(t.nskill2)].map((id,index)=>{
        const required=stars===4||stars===5 ? (index===0?1:30) :
            stars===3&&index===0 ? 1 : null
        const state=required===null?'unknown':level>=required?'open':'locked'
        return {id,slot:index+1,required,state}
    }).filter(row=>row.id>0)
}
export class NinjaInstance {
    template:number; instance:number; level:number; nature:number; super:boolean
    initial:number; power:number; gearPower:number; skills:number[]
    stats:ReturnType<typeof StatCalculator.calculate>
    immune=false; kage=false; residual=0
    constructor(db:Catalog,team:Team,u:PickNinja,side:Side){
        const t:NinjaTemplate=db.ninja[u.template]
        this.instance=u.instance;this.template=u.template;this.level=u.level
        this.nature=integer(u.nature??+t.ntype,0,6,'nature')
        check(u.super===undefined||typeof u.super==='boolean','super')
        this.super=u.super??false
        this.stats=StatCalculator.calculate(db,team,u)
        const stat=this.stats[side==='a'?'atk':'def']
        this.power=this.initial=integer(stat.total,1,1e9,'positive battle power for #'+u.template)
        this.gearPower=stat.gear
        const slots=skillSlots(t,integer(u.level,1,60,'level'))
        const unlocked=slots.filter(row=>row.state==='open').map(row=>row.id)
        const selected=u.skills===undefined?unlocked:u.skills
        check(Array.isArray(selected)&&new Set(selected).size===selected.length,'skill list')
        for(const id of selected){
            const row=slots.find(slot=>slot.id===id)
            check(row,'skill owner')
            check(row.state==='open','skill '+row.state+' '+u.template+'/'+id)
        }
        this.skills=[...selected]
    }
}
export class Formation {
    live:NinjaInstance[]; dead:NinjaInstance[]=[]; beasts:Beast[]; duplicates:boolean
    constructor(db:Catalog,team:Team,s:Side,ids:Set<number>){
        check(Array.isArray(team.members)&&team.members.length<=64,'formation size')
        this.beasts=team.beasts??[]
        check(Array.isArray(this.beasts)&&new Set(this.beasts.map(x=>x.id)).size===this.beasts.length,'beast list')
        for(const b of this.beasts){
            integer(b.id,1,10,'beast');integer(b.level,1,10,'beast level')
            check(db.beast[b.id]?.['blevel_'+b.level],'beast row')
        }
        for(const u of team.members){
            integer(u.template,1,9999,'template');check(db.ninja[u.template],'missing template')
            integer(u.instance,1,Number.MAX_SAFE_INTEGER,'instance');check(!ids.has(u.instance),'duplicate instance')
            ids.add(u.instance);integer(u.level,1,60,'level')
            const gear=u.gear??[]
            check(Array.isArray(gear)&&gear.length<=2,'equipment slots')
            const types=gear.map(k=>+db.gear[integer(k,1,9999,'equipment')]?.etype)
            check(types.every(t=>t===1||t===2)&&types.length===new Set(types).size,'equipment type')
        }
        this.duplicates=new Set(team.members.map(x=>x.template)).size<team.members.length
        this.live=team.members.map(u=>new NinjaInstance(db,team,u,s))
    }
    get front(){return this.live[0]}
}
export class ElementSystem {
    static rates(a:number,d:number,superA=false,superD=false):[number,number]{
        integer(a,0,6,'element');integer(d,0,6,'element')
        const beats=[0,2,4,1,5,3]
        if(!a||!d||a===d)return [0,0]
        if(a===6||beats[a]===d&&d!==6)return [a===6?30:superA?25:15,superD?-5:-15]
        if(d===6||beats[d]===a)return [superA?-5:-15,d===6?30:superD?25:15]
        return [0,0]
    }
}
