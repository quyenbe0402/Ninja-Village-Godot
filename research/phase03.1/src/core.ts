import {check,integer,clone,sides,other,Formation,ElementSystem,skillSlots} from './stats.ts'
import type {Side,Team,Catalog,NinjaInstance} from './stats.ts'
import {RandomProvider,SkillRegistry,BeastSystem,SkillExecutor} from './rules.ts'
import type {Trigger,Rule} from './rules.ts'

type Pre='beasts'|'skills'|'elements'
type Post='defeat'|'victory'|'revival'
export interface BattleContext {
    a:Team; d:Team; seed:number; script?:number[]; mode?:'strict'|'experimental'; altar?:boolean
    pre?:Pre[]; post?:Post[]; first?:Side; limit?:number; passives?:boolean
}
type Fighter={instance:number;template:number;power:number;initial:number;nature:number;super:boolean;immune:boolean}
type Snapshot=Record<Side,Fighter[]>
type EventKind='init'|'select'|'skill'|'blocked'|'beast'|'element'|'contact'|'revive'|'replace'|'residual'|'complete'
export type BattleEvent={
    seq:number;round:number;kind:EventKind;side:Side;title:string;id:number;actor:number
    before:Snapshot;after:Snapshot;delta:[number,number];detail:Record<string,unknown>
}
export class EventQueue {
    events:BattleEvent[]=[]
    add(e:Omit<BattleEvent,'seq'>){
        this.events.push({...e,seq:this.events.length})
    }
}
export class BattleState {
    teams:Record<Side,Formation>
    round=0
    constructor(db:Catalog,input:BattleContext){
        const ids=new Set<number>()
        this.teams={a:new Formation(db,input.a,'a',ids),d:new Formation(db,input.d,'d',ids)}
    }
    snapshot():Snapshot{
        const view=(s:Side)=>this.teams[s].live.map(c=>({
            instance:c.instance,template:c.template,power:c.power,initial:c.initial,
            nature:c.kage?6:c.nature,super:c.super,immune:c.immune
        }))
        return {a:view('a'),d:view('d')}
    }
}
export class BattleReplay {
    static replay(events:BattleEvent[]){
        check(events.length>=2&&events[0].kind==='init'&&events[events.length-1].kind==='complete','incomplete log')
        let last=events[0].before
        for(const [i,e] of events.entries()){
            check(i===e.seq&&JSON.stringify(last)===JSON.stringify(e.before),'discontinuous event '+i)
            const ids=new Set<number>()
            for(const s of sides)for(const c of e.after[s]){
                integer(c.power,0,Number.MAX_SAFE_INTEGER,'event power')
                check(!ids.has(c.instance),'duplicate instance in replay')
                ids.add(c.instance)
            }
            last=e.after
        }
        return {survivors:clone(last),result:clone(events[events.length-1].detail)}
    }
}
function order<T extends string>(v:T[]|undefined,all:T[]){
    const list=v??all
    check(Array.isArray(list)&&new Set(list).size===list.length&&list.every(k=>all.includes(k)),'phase order')
    return list
}
export class BattleSimulator {
    db:Catalog; input:BattleContext; state:BattleState; rng:RandomProvider
    queue=new EventQueue(); issues=new Set<string>(); pre:Pre[]; post:Post[]; order:Side[]
    limit:number; altar:boolean; attempts=new Set<string>()
    constructor(db:Catalog,input:BattleContext){
        this.db=db
        check(['strict','experimental'].includes(input.mode??'strict'),'mode')
        check(input.first===undefined||sides.includes(input.first),'first')
        check(input.altar===undefined||typeof input.altar==='boolean','altar')
        check(input.passives===undefined||typeof input.passives==='boolean','passives')
        this.input=clone(input)
        this.altar=input.mode==='experimental'&&input.altar===true
        if(input.altar&&!this.altar)this.issues.add('altar disabled in strict')
        this.pre=order(input.pre,['beasts','skills','elements'])
        this.post=order(input.post,['defeat','victory','revival'])
        this.order=input.first==='d'?['d','a']:['a','d']
        this.limit=integer(input.limit??128,1,512,'round limit')
        this.rng=new RandomProvider(input.seed,input.script)
        this.state=new BattleState(db,this.input)
        for(const s of sides){
            for(const c of this.team(s).live){
                for(const slot of skillSlots(db.ninja[c.template],c.level)){
                    if(slot.state==='unknown')this.issues.add('unknown unlock '+c.template+'/'+slot.id)
                }
            }
            for(const c of this.team(s).live)for(const id of c.skills){
                const r=SkillRegistry.get(c.template,id)
                if(!r)this.issues.add('unsupported skill '+c.template+'/'+id)
                else if(r.experimental&&input.mode!=='experimental')this.issues.add('experimental skill disabled '+c.template+'/'+id)
            }
            for(const b of this.team(s).beasts){
                if([6,8].includes(b.id))this.issues.add('unsupported active beast '+b.id)
                if(b.id>5)this.issues.add('unsupported passive beast '+b.id)
            }
        }
    }
    team(s:Side){return this.state.teams[s]}
    front(s:Side){return this.team(s).front}
    ready(){return sides.every(s=>this.front(s)?.power>0)}
    // All visible changes pass through this boundary, including a no-damage immunity.
    event(kind:EventKind,side:Side,title:string,id=0,detail:Record<string,unknown>={},mutate=()=>{}){
        const before=this.state.snapshot()
        const actor=before[side][0]?.instance??0
        mutate()
        const after=this.state.snapshot()
        const change=(s:Side)=>{
            const prev=before[s][0],next=after[s][0]
            return prev&&next&&prev.instance===next.instance?next.power-prev.power:0
        }
        this.queue.add({round:this.state.round,kind,side,title,id,actor,before,after,delta:[change('a'),change('d')],detail})
    }
    effect(kind:EventKind,s:Side,title:string,id:number,own:number,enemy:number,meta:Record<string,unknown>={},extra=()=>{}){
        const a=this.front(s),d=this.front(other(s))
        this.event(kind,s,title,id,meta,()=>{
            a.power=integer(Math.max(0,a.power+own),0,Number.MAX_SAFE_INTEGER,'power')
            d.power=integer(Math.max(0,d.power+enemy),0,Number.MAX_SAFE_INTEGER,'power')
            extra()
        })
    }
    draw(s:Side,p:number,key:string){
        return this.rng.chance(p,[this.state.round,s,this.front(s).instance,key].join('/'))
    }
    rules(s:Side,trigger:Trigger){
        const c=this.front(s)
        return c.skills.map(id=>SkillRegistry.get(c.template,id))
            .filter((r):r is Rule=>!!r&&r.trigger===trigger&&(!r.experimental||this.input.mode==='experimental'))
    }
    skillName(r:Rule){return this.db.skill[r.owner][r.id].sname}
    revive(s:Side,id:number,name:string,pct:number,source:string){
        const team=this.team(s)
        const index=this.rng.draw(team.dead.length,this.state.round+'/'+s+'/revive/'+id)
        const unit=team.dead[index],restored=SkillExecutor.amount(unit.initial,pct)
        if(!restored){this.issues.add('zero restoration skipped');return}
        this.event('revive',s,name,id,{source,instance:unit.instance,restored},()=>{
            team.dead.splice(index,1)
            unit.power=restored;unit.immune=false;unit.kage=false;unit.residual=0
            team.live.splice(1,0,unit)
        })
    }
    react(s:Side){
        if(this.front(s).immune)return true
        for(const r of this.rules(s,'reaction')){
            const key=s+'/'+r.id
            if(this.attempts.has(key))continue
            this.attempts.add(key)
            if(this.draw(s,r.chance,'reaction/'+r.id)){
                this.event('skill',s,this.skillName(r),r.id,{effect:r.effect},()=>{this.front(s).immune=true})
                return true
            }
        }
        return false
    }
    skills(s:Side,trigger:Trigger){
        const src=this.front(s),dst=this.front(other(s))
        for(const r of this.rules(s,trigger)){
            if(trigger==='before'&&!this.ready())break
            if(trigger==='defeat'&&(src.power!==0||dst.power===0))break
            if(trigger==='victory'&&(src.power===0||dst.power!==0))break
            if(trigger==='revival'&&(src.power===0||!this.team(s).dead.length))break
            if(r.effect==='duplicate'&&!this.team(other(s)).duplicates)continue
            if(r.effect==='transfer'&&dst.power<=src.power)continue
            if(r.effect==='gearBoost'&&!src.gearPower||r.effect==='gearLoss'&&!dst.gearPower)continue
            if(!this.draw(s,r.chance,'skill/'+r.id))continue
            const name=this.skillName(r)
            if(trigger==='before'&&this.react(other(s))){
                this.event('blocked',s,name+' · immune',r.id,{effect:r.effect})
                continue
            }
            if(r.effect==='revive'){this.revive(s,r.id,name,r.percent,'skill');continue}
            const eligible=['reduce','increase','dual','duplicate','residual'].includes(r.effect)
            const passive=this.input.passives!==false&&eligible?BeastSystem.passive(this.db,this.team(s).beasts,src.template):0
            const [own,enemy]=SkillExecutor.compute(r,src,dst,passive,this.altar)
            this.effect('skill',s,name,r.id,own,enemy,{effect:r.effect,trigger,passive,altar:this.altar&&passive>0,
                status:r.experimental?'EXPERIMENTAL':'REMAKE_DECISION'},()=>{if(r.remaining)src.residual=r.remaining})
        }
    }
    beasts(s:Side,phase:'before'|'defeat'|'revival'){
        const src=this.front(s),dst=this.front(other(s))
        for(const {id,level} of this.team(s).beasts){
            if((id===2?'revival':id===3?'defeat':'before')!==phase||[6,8].includes(id))continue
            if(phase==='before'&&!this.ready())break
            if(phase==='defeat'&&(src.power>0||dst.power===0))continue
            if(phase==='revival'&&(!src.power||!this.team(s).dead.length))continue
            if(id===9&&dst.power<=src.power)continue
            const {chance,rate,residual}=BeastSystem.active(id,level)
            if(!this.draw(s,chance,'beast/'+id))continue
            const title=this.db.beast[id].bname
            if(id===2){this.revive(s,id,title,100,'beast');continue}
            let own=0,enemy=0
            if(id===3)enemy=-SkillExecutor.amount(dst.power,rate)
            if(id===4||id===5)own=SkillExecutor.amount(src.power,rate)
            if(id===9){own=SkillExecutor.amount(dst.power-src.power,rate);enemy=-own}
            if(id===10)enemy=-dst.power
            this.effect('beast',s,title,id,own,enemy,{level,rate,phase},()=>{
                if(id===1)src.immune=true
                if(id===7)src.kage=true
                if(id===4)src.residual=residual
            })
        }
    }
    elements(){
        const a=this.front('a'),d=this.front('d')
        const x=a.kage?6:a.nature,y=d.kage?6:d.nature
        const [ra,rd]=ElementSystem.rates(x,y,a.super,d.super)
        if(!ra&&!rd){
            if(x===6&&y===6)this.issues.add('Kage vs Kage UNKNOWN: neutral')
            return
        }
        const pct=(v:number,p:number)=>Math.sign(p)*SkillExecutor.amount(v,Math.abs(p))
        this.effect('element','a','Element clash',0,pct(a.power,ra),pct(d.power,rd),{rates:[ra,rd]})
    }
    round(){
        this.state.round++
        this.attempts.clear()
        this.event('select','a','Select active',0,{},()=>{
            for(const s of sides){this.front(s).immune=false;this.front(s).kage=false}
        })
        for(const s of this.order){
            const c=this.front(s)
            if(c.residual)this.effect('residual',s,'Residual power',0,SkillExecutor.amount(c.power,c.residual)-c.power,0,
                {rate:c.residual},()=>{c.residual=0})
        }
        for(const phase of this.pre){
            if(!this.ready())break
            if(phase==='elements')this.elements()
            else for(const s of this.order)if(this.ready()){
                if(phase==='beasts')this.beasts(s,'before')
                else this.skills(s,'before')
            }
        }
        if(this.ready()){
            const damage=Math.min(this.front('a').power,this.front('d').power)
            this.effect('contact','a','Clash',0,-damage,-damage,{damage,rule:'INFERRED_VALIDATED'})
        }
        for(const phase of this.post)for(const s of this.order){
            this.skills(s,phase)
            if(phase!=='victory'&&this.pre.includes('beasts'))this.beasts(s,phase)
        }
        const gone=sides.filter(s=>this.front(s).power===0)
        check(gone.length,'no progress')
        this.event('replace',gone[0],'Replace',0,{eliminated:gone.map(s=>this.front(s).instance)},()=>{
            for(const s of gone){
                const team=this.team(s)
                team.dead.push(team.live.shift()!)
            }
        })
    }
    run(){
        check(!this.queue.events.length,'simulator is single-use')
        const stats=sides.flatMap(s=>this.team(s).live.map(c=>({side:s,instance:c.instance,template:c.template,stats:c.stats})))
        const policy={pre:this.pre,post:this.post,sideOrder:this.order,mode:this.input.mode??'strict',
            altar:this.altar,passives:this.input.passives!==false,limit:this.limit,label:'REMAKE_DECISION'}
        this.event('init','a','Initialize',0,policy)
        while(this.ready()&&this.state.round<this.limit)this.round()
        const a=!!this.front('a'),d=!!this.front('d')
        const result={winner:a===d?null:a?'a':'d',reason:a&&d?'LIMIT':!a&&!d?'BOTH_EMPTY':'LAST_TEAM',
            label:a===d?'UNKNOWN':'REMAKE_DECISION',rounds:this.state.round}
        this.event('complete','a','Complete',0,result)
        return {version:1,seed:this.input.seed,policy,stats,issues:[...this.issues],events:this.queue.events,draws:this.rng.log,result}
    }
}
