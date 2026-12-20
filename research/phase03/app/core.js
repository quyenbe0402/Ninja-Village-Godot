var Battle=(()=>{"use strict";
                          
                              
                                               
                                                       
                                
                                                                                         
                                                                               
                                  
 
                            
                                                                                  
                                                
 
                                                
                                                                                           
function check(ok        ,why       )             { if(!ok)throw new Error(why) }
function integer(v       ,min       ,max       ,name       ){
    check(Number.isSafeInteger(v)&&v>=min&&v<=max,'Invalid '+name)
    return v
}
function clone   (v  )  {return JSON.parse(JSON.stringify(v))}
const sides       =['a','d']
function other(s     )     {return s==='a'?'d':'a'}

// A GroupSkillUtil.checkGroupSkillInfo, branches selected by numeric gsid.
const school                        ={
    30024:[114,1],30033:[116,2],30035:[117,2],30061:[124,2],30054:[122,5],
    30310:[150,7],30359:[161,10],30385:[136,1],30390:[137,6],30393:[138,1],
    30399:[140,2],30405:[141,10],30413:[144,12],30415:[145,12],30432:[172,11],
    30446:[149,12],30454:[202,1],30457:[203,1],30467:[206,1],30468:[207,1],30482:[209,10]
}
const sexes                        ={30014:[2,2],30158:[2,2],30470:[2,2],30183:[2,3],30319:[1,4],30340:[1,2]}
const stars                        ={
    30047:[4,3],30173:[4,3],30180:[4,2],30170:[4,5],30318:[5,4],30312:[4,4],
    30314:[4,3],30339:[4,3],30330:[5,5],30461:[5,5],30465:[5,5],30471:[5,5],
    30479:[5,5],30333:[5,3],30379:[4,4]
}
const aliases                      ={21:301,15:302,22:303,19:304}
class StatCalculator {
    static matches(db        ,team     ,unit          ,id       ,r                      ){
        const members=team.members,gear=unit.gear??[]
        const needs=(key       ,n       )=>Array.from({length:n},(_,i)=>+r[key+(i+1)]).filter(Boolean)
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
    static axis(base       ,build       ,calling       ,group       ,gear       ){
        const first=Math.floor(base*(100+build+calling)/100)
        return Math.floor(first*(100+group)/100+gear)
    }
    static calculate(db        ,team     ,u          ){
        const t              =db.ninja[u.template]
        const bonds=Object.entries                       (db.bond[u.template]?.gskills??{})
            .filter(([key,r])=>this.matches(db,team,u,+key,r))
        const value=(k     )=>{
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
class NinjaInstance {
    template       ; instance       ; level       ; nature       ; super        
    initial       ; power       ; gearPower       ; skills         
    stats                                            
    immune=false; kage=false; residual=0
    constructor(db        ,team     ,u          ,side     ){
        const t              =db.ninja[u.template]
        this.instance=u.instance;this.template=u.template;this.level=u.level
        this.nature=integer(u.nature??+t.ntype,0,6,'nature')
        check(u.super===undefined||typeof u.super==='boolean','super')
        this.super=u.super??false
        this.stats=StatCalculator.calculate(db,team,u)
        const stat=this.stats[side==='a'?'atk':'def']
        this.power=this.initial=integer(stat.total,1,1e9,'positive battle power for #'+u.template)
        this.gearPower=stat.gear
        const own=[+t.nskill1,+t.nskill2].filter(Boolean)
        this.skills=u.skills??own
        check(Array.isArray(this.skills)&&new Set(this.skills).size===this.skills.length&&
              this.skills.every(k=>own.includes(k)),'skill owner')
    }
}
class Formation {
    live                ; dead                =[]; beasts        ; duplicates        
    constructor(db        ,team     ,s     ,ids            ){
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
class ElementSystem {
    static rates(a       ,d       ,superA=false,superD=false)                {
        integer(a,0,6,'element');integer(d,0,6,'element')
        const beats=[0,2,4,1,5,3]
        if(!a||!d||a===d)return [0,0]
        if(a===6||beats[a]===d&&d!==6)return [a===6?30:superA?25:15,superD?-5:-15]
        if(d===6||beats[d]===a)return [superA?-5:-15,d===6?30:superD?25:15]
        return [0,0]
    }
}


                                            

class RandomProvider {
    state       ; script          ; log                                                         =[]
    constructor(seed       ,script          ){
        this.state=integer(seed,0,0xffffffff,'seed')
        if(script!==undefined)check(Array.isArray(script),'script')
        this.script=script
    }
    draw(limit       ,tag       ){
        integer(limit,1,0xffffffff,'roll range')
        if(this.script){
            const raw=integer(this.script[this.log.length],0,limit-1,'scripted draw '+tag)
            this.log.push({tag,raw,limit,value:raw})
            return raw
        }
        const cutoff=2**32-(2**32%limit)
        while(true){
            this.state=(Math.imul(1664525,this.state)+1013904223)>>>0
            const raw=this.state,value=raw>=cutoff?null:Math.floor(raw/(cutoff/limit))
            this.log.push({tag,raw,limit,value})
            if(value!==null)return value
        }
    }
    chance(rate       ,tag       ){return this.draw(100,tag)<integer(rate,0,100,'probability')}
}

                                                                                                                                                        
                                                                    
                       
                                                                                     
                                            
 
// Selected manually from the owner-specific A descriptions. Distinct owners may share an ID.
const definitions       =[
    {owner:77,id:50051,chance:17,effect:'reduce',percent:19,trigger:'before'},
    {owner:77,id:50050,chance:19,effect:'increase',percent:25,trigger:'before'},
    {owner:152,id:60005,chance:25,effect:'reduce',percent:30,trigger:'before'},
    {owner:22,id:50055,chance:22,effect:'restore',percent:20,trigger:'victory'},
    {owner:22,id:50012,chance:100,effect:'duplicate',percent:28,trigger:'before'},
    {owner:21,id:50032,chance:9,effect:'residual',percent:65,remaining:40,trigger:'before'},
    {owner:21,id:50116,chance:25,effect:'gearBoost',percent:52,trigger:'before'},
    {owner:15,id:50024,chance:9,effect:'residual',percent:60,remaining:35,trigger:'before'},
    {owner:15,id:50109,chance:18,effect:'copyPower',percent:16,trigger:'before'},
    {owner:19,id:50113,chance:33,effect:'immune',percent:0,trigger:'reaction'},
    {owner:19,id:50114,chance:16,effect:'reduce',percent:19,trigger:'before'},
    {owner:111,id:50006,chance:25,effect:'reduce',percent:28,trigger:'before'},
    {owner:111,id:50007,chance:32,effect:'gearLoss',percent:64,trigger:'before'},
    {owner:114,id:50012,chance:100,effect:'duplicate',percent:40,trigger:'before'},
    {owner:114,id:50013,chance:35,effect:'restore',percent:25,trigger:'victory'},
    {owner:119,id:50020,chance:30,effect:'gearLoss',percent:60,trigger:'before'},
    {owner:119,id:50021,chance:25,effect:'transfer',percent:65,trigger:'before'},
    {owner:69,id:50034,chance:22,effect:'increase',percent:20,trigger:'before'},
    {owner:116,id:50015,chance:27,effect:'dual',percent:12,trigger:'before'},
    {owner:116,id:50016,chance:28,effect:'transfer',percent:80,trigger:'before'},
    {owner:118,id:50019,chance:9,effect:'revenge',percent:80,trigger:'defeat',experimental:true},
    {owner:113,id:50010,chance:13,effect:'revive',percent:120,trigger:'revival'},
    {owner:83,id:50010,chance:10,effect:'revive',percent:90,trigger:'revival'}
]
class SkillRegistry {
    static get(owner       ,id       ){return definitions.find(x=>x.owner===owner&&x.id===id)}
    static coverage(db        ){
        return Object.entries(db.skill).flatMap(([owner,skills])=>Object.keys(skills).filter(k=>Number(k)>0).map(key=>{
            const rule=this.get(+owner,+key)
            const status=rule?(rule.experimental?'experimental':'supported'):'unsupported'
            return {owner:+owner,id:+key,status,rule:rule??null,source:'NinjiaSkillInfo_En.json#/'+owner+'/'+key,
                name:skills[key].sname,description:skills[key].seffect}
        }))
    }
}

// Each vector is level 1..10, read from Beast_En. Activation ordering is a lab policy.
const chance=[[],[19,24,28,33,37,42,46,51,55,60],[6,8,10,11,12,14,16,17,18,20],
    [19,24,28,33,37,42,46,51,55,60],[8,10,12,14,16,18,19,21,23,25],
    [19,24,28,33,37,42,46,51,55,60],[],[19,24,28,33,37,42,46,51,55,60],[],
    [16,20,24,28,31,35,38,42,46,50],[13,16,19,22,25,28,31,34,37,40]]
const amounts                        ={
    3:[32,40,47,55,62,70,77,85,92,100],4:[29,36,43,49,56,63,70,76,83,90],
    5:[19,24,28,33,37,42,46,51,55,60],9:[32,40,47,55,62,70,77,85,92,100]
}
class BeastSystem {
    static active(id       ,level       ){
        return {chance:chance[id][level-1],rate:amounts[id]?.[level-1]??0,
            residual:id===4?[23,30,37,45,52,60,67,75,82,90][level-1]:0}
    }
    static passive(db        ,beasts                           ,owner       ){
        const match=beasts.find(b=>b.id<=5&&db.beast[b.id].btype===db.ninja[owner].ntype)
        return match?match.level*5:0
    }
}
class SkillExecutor {
    static amount(power       ,percent       ,passive=0,altar=false){
        // Integer floor without a binary floating-point percent multiplication chain.
        const product=power*percent*(1000+passive*(altar?12:10))
        check(Number.isSafeInteger(product)&&product>=0,'effect out of range')
        return Math.floor(product/100000)
    }
    static compute(rule     ,self                                               ,foe                                               ,passive       ,altar        )                {
        const calc=(v       )=>this.amount(v,rule.percent,passive,altar)
        switch(rule.effect){
            case 'reduce':return [0,-calc(foe.power)]
            case 'increase':case 'duplicate':case 'residual':return [calc(self.power),0]
            case 'copyPower':return [calc(foe.power),0]
            case 'gearBoost':return [calc(self.gearPower),0]
            case 'gearLoss':return [0,-calc(foe.gearPower)]
            case 'restore':return [calc(self.initial),0]
            case 'transfer':{
                const n=Math.min(foe.power,calc(Math.max(0,foe.power-self.power)))
                return [n,-n]
            }
            case 'dual':return [calc(self.power),-calc(foe.power)]
            case 'revenge':return [0,-this.amount(foe.initial,rule.percent)]
            default:throw Error('requires lifecycle handler: '+rule.effect)
        }
    }
}


                                                               

                                            

                                     
                                      
                                
                                                                                                
                                                                           
 
                                                                                                                     
                                    
                                                                                                                     
                         
                                                                                        
                                                                                      
 
class EventQueue {
    events              =[]
    add(e                        ){
        this.events.push({...e,seq:this.events.length})
    }
}
class BattleState {
    teams                       
    round=0
    constructor(db        ,input              ){
        const ids=new Set        ()
        this.teams={a:new Formation(db,input.a,'a',ids),d:new Formation(db,input.d,'d',ids)}
    }
    snapshot()         {
        const view=(s     )=>this.teams[s].live.map(c=>({
            instance:c.instance,template:c.template,power:c.power,initial:c.initial,
            nature:c.kage?6:c.nature,super:c.super,immune:c.immune
        }))
        return {a:view('a'),d:view('d')}
    }
}
class BattleReplay {
    static replay(events              ){
        check(events.length>=2&&events[0].kind==='init'&&events[events.length-1].kind==='complete','incomplete log')
        let last=events[0].before
        for(const [i,e] of events.entries()){
            check(i===e.seq&&JSON.stringify(last)===JSON.stringify(e.before),'discontinuous event '+i)
            const ids=new Set        ()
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
function order                  (v              ,all    ){
    const list=v??all
    check(Array.isArray(list)&&new Set(list).size===list.length&&list.every(k=>all.includes(k)),'phase order')
    return list
}
class BattleSimulator {
    db        ; input              ; state            ; rng               
    queue=new EventQueue(); issues=new Set        (); pre      ; post       ; order       
    limit       ; altar        ; attempts=new Set        ()
    constructor(db        ,input              ){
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
    team(s     ){return this.state.teams[s]}
    front(s     ){return this.team(s).front}
    ready(){return sides.every(s=>this.front(s)?.power>0)}
    // All visible changes pass through this boundary, including a no-damage immunity.
    event(kind          ,side     ,title       ,id=0,detail                       ={},mutate=()=>{}){
        const before=this.state.snapshot()
        const actor=before[side][0]?.instance??0
        mutate()
        const after=this.state.snapshot()
        const change=(s     )=>{
            const prev=before[s][0],next=after[s][0]
            return prev&&next&&prev.instance===next.instance?next.power-prev.power:0
        }
        this.queue.add({round:this.state.round,kind,side,title,id,actor,before,after,delta:[change('a'),change('d')],detail})
    }
    effect(kind          ,s     ,title       ,id       ,own       ,enemy       ,meta                       ={},extra=()=>{}){
        const a=this.front(s),d=this.front(other(s))
        this.event(kind,s,title,id,meta,()=>{
            a.power=integer(Math.max(0,a.power+own),0,Number.MAX_SAFE_INTEGER,'power')
            d.power=integer(Math.max(0,d.power+enemy),0,Number.MAX_SAFE_INTEGER,'power')
            extra()
        })
    }
    draw(s     ,p       ,key       ){
        return this.rng.chance(p,[this.state.round,s,this.front(s).instance,key].join('/'))
    }
    rules(s     ,trigger        ){
        const c=this.front(s)
        return c.skills.map(id=>SkillRegistry.get(c.template,id))
            .filter((r)          =>!!r&&r.trigger===trigger&&(!r.experimental||this.input.mode==='experimental'))
    }
    skillName(r     ){return this.db.skill[r.owner][r.id].sname}
    revive(s     ,id       ,name       ,pct       ,source       ){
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
    react(s     ){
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
    skills(s     ,trigger        ){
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
    beasts(s     ,phase                            ){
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
        const pct=(v       ,p       )=>Math.sign(p)*SkillExecutor.amount(v,Math.abs(p))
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
                team.dead.push(team.live.shift() )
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

return {check,integer,clone,sides,other,StatCalculator,NinjaInstance,Formation,ElementSystem,RandomProvider,definitions,SkillRegistry,BeastSystem,SkillExecutor,EventQueue,BattleState,BattleReplay,BattleSimulator};})();
