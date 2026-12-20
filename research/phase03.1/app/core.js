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
// STRATEGY_3_7_2..4. Slot identity is preserved even if a catalog slot is empty.
function skillSlots(t              ,level       ){
    const stars=Number(t.nstar)
    return [Number(t.nskill1),Number(t.nskill2)].map((id,index)=>{
        const required=stars===4||stars===5 ? (index===0?1:30) :
            stars===3&&index===0 ? 1 : null
        const state=required===null?'unknown':level>=required?'open':'locked'
        return {id,slot:index+1,required,state}
    }).filter(row=>row.id>0)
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

// Generated by tools/compile-skills.mjs. One row per reviewed owner/skill pair.
                                    
const compiledRules       =[
    {"owner":15,"id":50024,"chance":9,"effect":"residual","percent":60,"trigger":"before","remaining":35},
    {"owner":15,"id":50109,"chance":18,"effect":"copyPower","percent":16,"trigger":"before"},
    {"owner":16,"id":50110,"chance":20,"effect":"gearBoost","percent":40,"trigger":"before"},
    {"owner":17,"id":50111,"chance":25,"effect":"increase","percent":25,"trigger":"before"},
    {"owner":18,"id":50112,"chance":16,"effect":"reduce","percent":16,"trigger":"before"},
    {"owner":19,"id":50113,"chance":33,"effect":"immune","percent":0,"trigger":"reaction"},
    {"owner":19,"id":50114,"chance":16,"effect":"reduce","percent":19,"trigger":"before"},
    {"owner":20,"id":50115,"chance":16,"effect":"reduce","percent":18,"trigger":"before"},
    {"owner":21,"id":50032,"chance":9,"effect":"residual","percent":65,"trigger":"before","remaining":40},
    {"owner":21,"id":50116,"chance":25,"effect":"gearBoost","percent":52,"trigger":"before"},
    {"owner":22,"id":50012,"chance":100,"effect":"duplicate","percent":28,"trigger":"before"},
    {"owner":22,"id":50055,"chance":22,"effect":"restore","percent":20,"trigger":"victory"},
    {"owner":23,"id":50055,"chance":22,"effect":"restore","percent":20,"trigger":"victory"},
    {"owner":24,"id":50117,"chance":16,"effect":"transfer","percent":52,"trigger":"before"},
    {"owner":25,"id":50118,"chance":22,"effect":"immune","percent":0,"trigger":"reaction"},
    {"owner":26,"id":50115,"chance":16,"effect":"gearLoss","percent":18,"trigger":"before"},
    {"owner":27,"id":50119,"chance":15,"effect":"reduce","percent":16,"trigger":"before"},
    {"owner":28,"id":50120,"chance":19,"effect":"gearBoost","percent":38,"trigger":"before"},
    {"owner":30,"id":50122,"chance":16,"effect":"dual","percent":7,"trigger":"before"},
    {"owner":31,"id":50123,"chance":15,"effect":"reduce","percent":16,"trigger":"before"},
    {"owner":32,"id":50124,"chance":19,"effect":"dual","percent":9,"trigger":"before"},
    {"owner":33,"id":50125,"chance":17,"effect":"dual","percent":8,"trigger":"before"},
    {"owner":34,"id":50135,"chance":17,"effect":"increase","percent":16,"trigger":"before"},
    {"owner":35,"id":50126,"chance":17,"effect":"increase","percent":5,"trigger":"before"},
    {"owner":36,"id":50115,"chance":16,"effect":"reduce","percent":19,"trigger":"before"},
    {"owner":37,"id":50127,"chance":7,"effect":"residual","percent":40,"trigger":"before","remaining":30},
    {"owner":38,"id":50128,"chance":15,"effect":"reduce","percent":16,"trigger":"before"},
    {"owner":39,"id":50129,"chance":16,"effect":"gearLoss","percent":32,"trigger":"before"},
    {"owner":40,"id":50130,"chance":13,"effect":"increase","percent":11,"trigger":"before"},
    {"owner":41,"id":50131,"chance":16,"effect":"gearBoost","percent":32,"trigger":"before"},
    {"owner":42,"id":50115,"chance":16,"effect":"reduce","percent":18,"trigger":"before"},
    {"owner":44,"id":50121,"chance":22,"effect":"restore","percent":20,"trigger":"victory"},
    {"owner":45,"id":50133,"chance":17,"effect":"dual","percent":8,"trigger":"before"},
    {"owner":46,"id":50134,"chance":15,"effect":"reduce","percent":19,"trigger":"before"},
    {"owner":47,"id":50135,"chance":17,"effect":"increase","percent":16,"trigger":"before"},
    {"owner":48,"id":50136,"chance":15,"effect":"copyPower","percent":16,"trigger":"before"},
    {"owner":49,"id":50137,"chance":17,"effect":"increase","percent":8,"trigger":"before"},
    {"owner":51,"id":50138,"chance":9,"effect":"increase","percent":55,"trigger":"before"},
    {"owner":52,"id":50139,"chance":17,"effect":"dual","percent":8,"trigger":"before"},
    {"owner":53,"id":50140,"chance":20,"effect":"gearLoss","percent":40,"trigger":"before"},
    {"owner":54,"id":50126,"chance":15,"effect":"reduce","percent":16,"trigger":"before"},
    {"owner":55,"id":50141,"chance":18,"effect":"increase","percent":14,"trigger":"before"},
    {"owner":57,"id":50143,"chance":17,"effect":"increase","percent":16,"trigger":"before"},
    {"owner":58,"id":50144,"chance":16,"effect":"increase","percent":15,"trigger":"before"},
    {"owner":59,"id":50145,"chance":13,"effect":"increase","percent":11,"trigger":"before"},
    {"owner":61,"id":50147,"chance":17,"effect":"increase","percent":17,"trigger":"before"},
    {"owner":62,"id":50148,"chance":17,"effect":"dual","percent":9,"trigger":"before"},
    {"owner":69,"id":50034,"chance":22,"effect":"increase","percent":20,"trigger":"before"},
    {"owner":70,"id":50036,"chance":23,"effect":"dual","percent":10,"trigger":"before"},
    {"owner":70,"id":50037,"chance":26,"effect":"gearBoost","percent":54,"trigger":"before"},
    {"owner":71,"id":50038,"chance":18,"effect":"transfer","percent":63,"trigger":"before"},
    {"owner":71,"id":50039,"chance":22,"effect":"reduce","percent":20,"trigger":"before"},
    {"owner":72,"id":50040,"chance":9,"effect":"residual","percent":55,"trigger":"before","remaining":35},
    {"owner":72,"id":50041,"chance":21,"effect":"increase","percent":21,"trigger":"before"},
    {"owner":73,"id":50042,"chance":18,"effect":"reduce","percent":23,"trigger":"before"},
    {"owner":73,"id":50043,"chance":20,"effect":"gearLoss","percent":40,"trigger":"before"},
    {"owner":74,"id":50044,"chance":20,"effect":"reduce","percent":25,"trigger":"before"},
    {"owner":74,"id":50045,"chance":30,"effect":"immune","percent":0,"trigger":"reaction"},
    {"owner":75,"id":50046,"chance":19,"effect":"reduce","percent":24,"trigger":"before"},
    {"owner":75,"id":50047,"chance":18,"effect":"transfer","percent":60,"trigger":"before"},
    {"owner":76,"id":50048,"chance":23,"effect":"dual","percent":10,"trigger":"before"},
    {"owner":76,"id":50049,"chance":22,"effect":"copyPower","percent":18,"trigger":"before"},
    {"owner":77,"id":50050,"chance":19,"effect":"increase","percent":25,"trigger":"before"},
    {"owner":77,"id":50051,"chance":17,"effect":"reduce","percent":19,"trigger":"before"},
    {"owner":78,"id":50052,"chance":25,"effect":"gearBoost","percent":50,"trigger":"before"},
    {"owner":78,"id":50053,"chance":24,"effect":"dual","percent":11,"trigger":"before"},
    {"owner":79,"id":50054,"chance":20,"effect":"gearBoost","percent":40,"trigger":"before"},
    {"owner":79,"id":50055,"chance":22,"effect":"restore","percent":20,"trigger":"victory"},
    {"owner":80,"id":50056,"chance":24,"effect":"dual","percent":9,"trigger":"before"},
    {"owner":80,"id":50057,"chance":16,"effect":"reduce","percent":18,"trigger":"before"},
    {"owner":81,"id":50058,"chance":9,"effect":"residual","percent":55,"trigger":"before","remaining":35},
    {"owner":81,"id":50059,"chance":20,"effect":"copyPower","percent":18,"trigger":"before"},
    {"owner":82,"id":50060,"chance":22,"effect":"dual","percent":11,"trigger":"before"},
    {"owner":82,"id":50061,"chance":22,"effect":"increase","percent":21,"trigger":"before"},
    {"owner":83,"id":50010,"chance":10,"effect":"revive","percent":90,"trigger":"revival"},
    {"owner":83,"id":50062,"chance":17,"effect":"increase","percent":15,"trigger":"before"},
    {"owner":84,"id":50063,"chance":17,"effect":"dual","percent":9,"trigger":"before"},
    {"owner":84,"id":50064,"chance":15,"effect":"reduce","percent":18,"trigger":"before"},
    {"owner":85,"id":50065,"chance":9,"effect":"residual","percent":55,"trigger":"before","remaining":35},
    {"owner":85,"id":50066,"chance":17,"effect":"increase","percent":15,"trigger":"before"},
    {"owner":86,"id":50068,"chance":26,"effect":"gearBoost","percent":52,"trigger":"before"},
    {"owner":87,"id":50069,"chance":24,"effect":"dual","percent":15,"trigger":"before"},
    {"owner":87,"id":50070,"chance":28,"effect":"restore","percent":20,"trigger":"victory"},
    {"owner":88,"id":50071,"chance":28,"effect":"restore","percent":25,"trigger":"victory"},
    {"owner":88,"id":50072,"chance":25,"effect":"gearLoss","percent":50,"trigger":"before"},
    {"owner":89,"id":50012,"chance":100,"effect":"duplicate","percent":28,"trigger":"before"},
    {"owner":89,"id":50055,"chance":28,"effect":"restore","percent":25,"trigger":"victory"},
    {"owner":90,"id":50074,"chance":24,"effect":"dual","percent":10,"trigger":"before"},
    {"owner":90,"id":50075,"chance":18,"effect":"copyPower","percent":15,"trigger":"before"},
    {"owner":91,"id":50077,"chance":28,"effect":"immune","percent":0,"trigger":"reaction"},
    {"owner":92,"id":50078,"chance":23,"effect":"dual","percent":10,"trigger":"before"},
    {"owner":92,"id":50079,"chance":33,"effect":"immune","percent":0,"trigger":"reaction"},
    {"owner":93,"id":50074,"chance":24,"effect":"dual","percent":10,"trigger":"before"},
    {"owner":93,"id":50080,"chance":24,"effect":"copyPower","percent":20,"trigger":"before"},
    {"owner":94,"id":50081,"chance":26,"effect":"gearBoost","percent":52,"trigger":"before"},
    {"owner":94,"id":50082,"chance":20,"effect":"increase","percent":20,"trigger":"before"},
    {"owner":95,"id":50083,"chance":17,"effect":"dual","percent":9,"trigger":"before"},
    {"owner":95,"id":50084,"chance":13,"effect":"transfer","percent":50,"trigger":"before"},
    {"owner":96,"id":50085,"chance":17,"effect":"increase","percent":15,"trigger":"before"},
    {"owner":96,"id":50086,"chance":26,"effect":"gearBoost","percent":52,"trigger":"before"},
    {"owner":97,"id":50087,"chance":100,"effect":"duplicate","percent":22,"trigger":"before"},
    {"owner":97,"id":50088,"chance":16,"effect":"reduce","percent":18,"trigger":"before"},
    {"owner":98,"id":50089,"chance":7,"effect":"residual","percent":40,"trigger":"before","remaining":30},
    {"owner":98,"id":50090,"chance":16,"effect":"increase","percent":17,"trigger":"before"},
    {"owner":99,"id":50091,"chance":30,"effect":"immune","percent":0,"trigger":"reaction"},
    {"owner":99,"id":50092,"chance":18,"effect":"reduce","percent":21,"trigger":"before"},
    {"owner":100,"id":50093,"chance":23,"effect":"increase","percent":21,"trigger":"before"},
    {"owner":100,"id":50094,"chance":23,"effect":"dual","percent":11,"trigger":"before"},
    {"owner":101,"id":50055,"chance":22,"effect":"restore","percent":20,"trigger":"victory"},
    {"owner":101,"id":50095,"chance":19,"effect":"dual","percent":9,"trigger":"before"},
    {"owner":102,"id":50096,"chance":27,"effect":"gearBoost","percent":54,"trigger":"before"},
    {"owner":102,"id":50097,"chance":18,"effect":"copyPower","percent":15,"trigger":"before"},
    {"owner":103,"id":50098,"chance":18,"effect":"reduce","percent":26,"trigger":"before"},
    {"owner":103,"id":50099,"chance":28,"effect":"gearBoost","percent":54,"trigger":"before"},
    {"owner":104,"id":50100,"chance":9,"effect":"residual","percent":55,"trigger":"before","remaining":35},
    {"owner":104,"id":50101,"chance":18,"effect":"reduce","percent":22,"trigger":"before"},
    {"owner":105,"id":50102,"chance":100,"effect":"duplicate","percent":28,"trigger":"before"},
    {"owner":105,"id":50103,"chance":27,"effect":"gearBoost","percent":54,"trigger":"before"},
    {"owner":106,"id":50104,"chance":22,"effect":"dual","percent":9,"trigger":"before"},
    {"owner":106,"id":50105,"chance":25,"effect":"gearBoost","percent":50,"trigger":"before"},
    {"owner":107,"id":50106,"chance":20,"effect":"gearLoss","percent":40,"trigger":"before"},
    {"owner":107,"id":50107,"chance":19,"effect":"copyPower","percent":18,"trigger":"before"},
    {"owner":108,"id":50001,"chance":30,"effect":"reduce","percent":36,"trigger":"before"},
    {"owner":108,"id":50002,"chance":35,"effect":"increase","percent":30,"trigger":"before"},
    {"owner":109,"id":50004,"chance":15,"effect":"residual","percent":85,"trigger":"before","remaining":50},
    {"owner":109,"id":50122,"chance":32,"effect":"dual","percent":15,"trigger":"before"},
    {"owner":110,"id":50004,"chance":11,"effect":"residual","percent":70,"trigger":"before","remaining":42},
    {"owner":111,"id":50006,"chance":25,"effect":"reduce","percent":28,"trigger":"before"},
    {"owner":111,"id":50007,"chance":32,"effect":"gearLoss","percent":64,"trigger":"before"},
    {"owner":112,"id":50009,"chance":29,"effect":"copyPower","percent":25,"trigger":"before"},
    {"owner":113,"id":50010,"chance":13,"effect":"revive","percent":120,"trigger":"revival"},
    {"owner":113,"id":50011,"chance":25,"effect":"transfer","percent":75,"trigger":"before"},
    {"owner":114,"id":50012,"chance":100,"effect":"duplicate","percent":40,"trigger":"before"},
    {"owner":114,"id":50013,"chance":35,"effect":"restore","percent":25,"trigger":"victory"},
    {"owner":115,"id":50014,"chance":13,"effect":"residual","percent":70,"trigger":"before","remaining":42},
    {"owner":116,"id":50015,"chance":27,"effect":"dual","percent":12,"trigger":"before"},
    {"owner":116,"id":50016,"chance":28,"effect":"transfer","percent":80,"trigger":"before"},
    {"owner":117,"id":50018,"chance":30,"effect":"dual","percent":13,"trigger":"before"},
    {"owner":118,"id":50015,"chance":28,"effect":"dual","percent":13,"trigger":"before"},
    {"owner":118,"id":50019,"chance":9,"effect":"revenge","percent":80,"trigger":"defeat","experimental":true},
    {"owner":119,"id":50020,"chance":30,"effect":"gearLoss","percent":60,"trigger":"before"},
    {"owner":119,"id":50021,"chance":25,"effect":"transfer","percent":65,"trigger":"before"},
    {"owner":120,"id":50022,"chance":100,"effect":"duplicate","percent":34,"trigger":"before"},
    {"owner":120,"id":50023,"chance":34,"effect":"immune","percent":0,"trigger":"reaction"},
    {"owner":121,"id":50025,"chance":30,"effect":"transfer","percent":90,"trigger":"before"},
    {"owner":122,"id":50026,"chance":12,"effect":"residual","percent":70,"trigger":"before","remaining":42},
    {"owner":122,"id":50027,"chance":34,"effect":"immune","percent":0,"trigger":"reaction"},
    {"owner":123,"id":50028,"chance":35,"effect":"increase","percent":30,"trigger":"before"},
    {"owner":123,"id":50029,"chance":40,"effect":"gearBoost","percent":80,"trigger":"before"},
    {"owner":124,"id":50016,"chance":30,"effect":"transfer","percent":100,"trigger":"before"},
    {"owner":125,"id":50030,"chance":40,"effect":"immune","percent":0,"trigger":"reaction"},
    {"owner":125,"id":50031,"chance":30,"effect":"transfer","percent":100,"trigger":"before"},
    {"owner":126,"id":50032,"chance":15,"effect":"residual","percent":90,"trigger":"before","remaining":50},
    {"owner":126,"id":50033,"chance":30,"effect":"reduce","percent":36,"trigger":"before"},
    {"owner":127,"id":50152,"chance":40,"effect":"gearBoost","percent":50,"trigger":"before"},
    {"owner":127,"id":50153,"chance":15,"effect":"residual","percent":90,"trigger":"before","remaining":50},
    {"owner":128,"id":50153,"chance":15,"effect":"residual","percent":90,"trigger":"before","remaining":50},
    {"owner":128,"id":50154,"chance":40,"effect":"gearBoost","percent":50,"trigger":"before"},
    {"owner":129,"id":50025,"chance":30,"effect":"transfer","percent":100,"trigger":"before"},
    {"owner":129,"id":50155,"chance":15,"effect":"residual","percent":90,"trigger":"before","remaining":50},
    {"owner":130,"id":50013,"chance":30,"effect":"restore","percent":36,"trigger":"victory"},
    {"owner":130,"id":60013,"chance":30,"effect":"reduce","percent":36,"trigger":"before"},
    {"owner":131,"id":60011,"chance":30,"effect":"transfer","percent":100,"trigger":"before"},
    {"owner":132,"id":50006,"chance":30,"effect":"reduce","percent":36,"trigger":"before"},
    {"owner":132,"id":50007,"chance":40,"effect":"gearLoss","percent":80,"trigger":"before"},
    {"owner":133,"id":50024,"chance":15,"effect":"residual","percent":90,"trigger":"before","remaining":50},
    {"owner":134,"id":60019,"chance":35,"effect":"dual","percent":18,"trigger":"before"},
    {"owner":134,"id":60020,"chance":35,"effect":"increase","percent":33,"trigger":"before"},
    {"owner":135,"id":50031,"chance":30,"effect":"transfer","percent":100,"trigger":"before"},
    {"owner":135,"id":60018,"chance":35,"effect":"dual","percent":15,"trigger":"before"},
    {"owner":136,"id":60040,"chance":30,"effect":"transfer","percent":100,"trigger":"before"},
    {"owner":137,"id":60042,"chance":30,"effect":"transfer","percent":100,"trigger":"before"},
    {"owner":137,"id":60043,"chance":35,"effect":"increase","percent":18,"trigger":"before"},
    {"owner":138,"id":50016,"chance":30,"effect":"transfer","percent":100,"trigger":"before"},
    {"owner":138,"id":60044,"chance":20,"effect":"revive","percent":100,"trigger":"revival"},
    {"owner":139,"id":50016,"chance":30,"effect":"transfer","percent":100,"trigger":"before"},
    {"owner":139,"id":60062,"chance":30,"effect":"reduce","percent":36,"trigger":"before"},
    {"owner":140,"id":50123,"chance":30,"effect":"reduce","percent":36,"trigger":"before"},
    {"owner":141,"id":60047,"chance":30,"effect":"transfer","percent":100,"trigger":"before"},
    {"owner":142,"id":60048,"chance":30,"effect":"reduce","percent":38,"trigger":"before"},
    {"owner":143,"id":60044,"chance":20,"effect":"revive","percent":100,"trigger":"revival"},
    {"owner":143,"id":60048,"chance":30,"effect":"reduce","percent":38,"trigger":"before"},
    {"owner":144,"id":60044,"chance":20,"effect":"revive","percent":100,"trigger":"revival"},
    {"owner":145,"id":60050,"chance":35,"effect":"dual","percent":19,"trigger":"before"},
    {"owner":146,"id":50024,"chance":19,"effect":"residual","percent":90,"trigger":"before","remaining":60},
    {"owner":146,"id":50025,"chance":30,"effect":"transfer","percent":100,"trigger":"before"},
    {"owner":147,"id":60053,"chance":30,"effect":"reduce","percent":38,"trigger":"before"},
    {"owner":147,"id":60054,"chance":30,"effect":"restore","percent":36,"trigger":"victory"},
    {"owner":148,"id":60047,"chance":30,"effect":"transfer","percent":100,"trigger":"before"},
    {"owner":148,"id":60063,"chance":35,"effect":"dual","percent":18,"trigger":"before"},
    {"owner":149,"id":60065,"chance":33,"effect":"copyPower","percent":32,"trigger":"before"},
    {"owner":150,"id":60001,"chance":36,"effect":"immune","percent":0,"trigger":"reaction"},
    {"owner":150,"id":60002,"chance":25,"effect":"reduce","percent":30,"trigger":"before"},
    {"owner":151,"id":60003,"chance":30,"effect":"restore","percent":35,"trigger":"victory"},
    {"owner":151,"id":60004,"chance":100,"effect":"duplicate","percent":36,"trigger":"before"},
    {"owner":152,"id":60005,"chance":25,"effect":"reduce","percent":30,"trigger":"before"},
    {"owner":152,"id":60006,"chance":33,"effect":"gearLoss","percent":60,"trigger":"before"},
    {"owner":153,"id":60007,"chance":25,"effect":"transfer","percent":83,"trigger":"before"},
    {"owner":153,"id":60008,"chance":30,"effect":"increase","percent":25,"trigger":"before"},
    {"owner":154,"id":60009,"chance":15,"effect":"revive","percent":120,"trigger":"revival"},
    {"owner":155,"id":60016,"chance":15,"effect":"revive","percent":120,"trigger":"revival"},
    {"owner":156,"id":50009,"chance":30,"effect":"copyPower","percent":25,"trigger":"before"},
    {"owner":156,"id":60017,"chance":28,"effect":"transfer","percent":95,"trigger":"before"},
    {"owner":157,"id":50024,"chance":15,"effect":"residual","percent":90,"trigger":"before","remaining":50},
    {"owner":157,"id":60014,"chance":32,"effect":"dual","percent":14,"trigger":"before"},
    {"owner":158,"id":50015,"chance":30,"effect":"dual","percent":12,"trigger":"before"},
    {"owner":158,"id":50136,"chance":25,"effect":"copyPower","percent":21,"trigger":"before"},
    {"owner":159,"id":50002,"chance":35,"effect":"increase","percent":30,"trigger":"before"},
    {"owner":159,"id":60018,"chance":29,"effect":"dual","percent":12,"trigger":"before"},
    {"owner":160,"id":60021,"chance":35,"effect":"dual","percent":15,"trigger":"before"},
    {"owner":161,"id":50010,"chance":15,"effect":"revive","percent":120,"trigger":"revival"},
    {"owner":162,"id":60026,"chance":35,"effect":"increase","percent":30,"trigger":"before"},
    {"owner":163,"id":60027,"chance":30,"effect":"reduce","percent":36,"trigger":"before"},
    {"owner":164,"id":50065,"chance":15,"effect":"residual","percent":90,"trigger":"before","remaining":50},
    {"owner":165,"id":60029,"chance":13,"effect":"revive","percent":120,"trigger":"revival"},
    {"owner":165,"id":60030,"chance":40,"effect":"gearBoost","percent":80,"trigger":"before"},
    {"owner":166,"id":60031,"chance":25,"effect":"reduce","percent":30,"trigger":"before"},
    {"owner":166,"id":60032,"chance":35,"effect":"increase","percent":30,"trigger":"before"},
    {"owner":167,"id":60033,"chance":15,"effect":"residual","percent":75,"trigger":"before","remaining":50},
    {"owner":167,"id":60034,"chance":22,"effect":"reduce","percent":28,"trigger":"before"},
    {"owner":168,"id":60033,"chance":15,"effect":"residual","percent":75,"trigger":"before","remaining":50},
    {"owner":168,"id":60035,"chance":32,"effect":"gearBoost","percent":64,"trigger":"before"},
    {"owner":169,"id":60036,"chance":33,"effect":"dual","percent":14,"trigger":"before"},
    {"owner":169,"id":60037,"chance":13,"effect":"residual","percent":75,"trigger":"before","remaining":50},
    {"owner":170,"id":60038,"chance":13,"effect":"residual","percent":75,"trigger":"before","remaining":50},
    {"owner":170,"id":60039,"chance":32,"effect":"gearBoost","percent":64,"trigger":"before"},
    {"owner":171,"id":60056,"chance":33,"effect":"copyPower","percent":28,"trigger":"before"},
    {"owner":171,"id":60057,"chance":38,"effect":"gearLoss","percent":75,"trigger":"before"},
    {"owner":172,"id":60058,"chance":26,"effect":"gearLoss","percent":53,"trigger":"before"},
    {"owner":172,"id":60059,"chance":23,"effect":"restore","percent":28,"trigger":"victory"},
    {"owner":173,"id":60060,"chance":38,"effect":"gearBoost","percent":75,"trigger":"before"},
    {"owner":173,"id":60061,"chance":28,"effect":"increase","percent":24,"trigger":"before"},
    {"owner":174,"id":60066,"chance":19,"effect":"reduce","percent":23,"trigger":"before"},
    {"owner":174,"id":60067,"chance":32,"effect":"gearBoost","percent":64,"trigger":"before"},
    {"owner":175,"id":60068,"chance":23,"effect":"reduce","percent":28,"trigger":"before"},
    {"owner":175,"id":60069,"chance":28,"effect":"gearBoost","percent":55,"trigger":"before"},
    {"owner":176,"id":60070,"chance":32,"effect":"gearLoss","percent":64,"trigger":"before"},
    {"owner":176,"id":60071,"chance":26,"effect":"gearBoost","percent":53,"trigger":"before"},
    {"owner":200,"id":60054,"chance":25,"effect":"restore","percent":36,"trigger":"victory"},
    {"owner":201,"id":60027,"chance":30,"effect":"reduce","percent":36,"trigger":"before"},
    {"owner":202,"id":60073,"chance":30,"effect":"restore","percent":36,"trigger":"victory"},
    {"owner":203,"id":50028,"chance":35,"effect":"increase","percent":30,"trigger":"before"},
    {"owner":203,"id":60027,"chance":30,"effect":"reduce","percent":36,"trigger":"before"},
    {"owner":204,"id":50012,"chance":100,"effect":"duplicate","percent":45,"trigger":"before"},
    {"owner":204,"id":50013,"chance":30,"effect":"restore","percent":36,"trigger":"victory"},
    {"owner":205,"id":50024,"chance":19,"effect":"residual","percent":90,"trigger":"before","remaining":60},
    {"owner":205,"id":60044,"chance":20,"effect":"revive","percent":100,"trigger":"revival"},
    {"owner":206,"id":50016,"chance":28,"effect":"transfer","percent":80,"trigger":"before"},
    {"owner":207,"id":60074,"chance":30,"effect":"copyPower","percent":38,"trigger":"before"},
    {"owner":207,"id":60075,"chance":30,"effect":"reduce","percent":39,"trigger":"before"},
    {"owner":208,"id":50024,"chance":19,"effect":"residual","percent":90,"trigger":"before","remaining":60},
    {"owner":208,"id":60076,"chance":100,"effect":"duplicate","percent":40,"trigger":"before"},
    {"owner":209,"id":60080,"chance":30,"effect":"reduce","percent":40,"trigger":"before"},
    {"owner":301,"id":50032,"chance":16,"effect":"residual","percent":80,"trigger":"before","remaining":50},
    {"owner":301,"id":60077,"chance":34,"effect":"gearBoost","percent":68,"trigger":"before"},
    {"owner":302,"id":50024,"chance":16,"effect":"residual","percent":80,"trigger":"before","remaining":50},
    {"owner":302,"id":50109,"chance":28,"effect":"copyPower","percent":26,"trigger":"before"},
    {"owner":303,"id":50012,"chance":100,"effect":"duplicate","percent":36,"trigger":"before"},
    {"owner":303,"id":50013,"chance":35,"effect":"restore","percent":25,"trigger":"victory"},
    {"owner":304,"id":50114,"chance":24,"effect":"reduce","percent":28,"trigger":"before"},
    {"owner":304,"id":60078,"chance":36,"effect":"immune","percent":0,"trigger":"reaction"}
]


                                            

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

                                                                                                                                                        
                                                                    
                       
                                                                                     
                                            
 

const definitions       =compiledRules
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

return {check,integer,clone,sides,other,StatCalculator,skillSlots,NinjaInstance,Formation,ElementSystem,compiledRules,RandomProvider,definitions,SkillRegistry,BeastSystem,SkillExecutor,EventQueue,BattleState,BattleReplay,BattleSimulator};})();
