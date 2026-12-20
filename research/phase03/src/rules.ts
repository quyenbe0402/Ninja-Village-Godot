import {check,integer} from './stats.ts'
import type {Catalog,Side} from './stats.ts'

export class RandomProvider {
    state:number; script?:number[]; log:{tag:string;raw:number;limit:number;value:number|null}[]=[]
    constructor(seed:number,script?:number[]){
        this.state=integer(seed,0,0xffffffff,'seed')
        if(script!==undefined)check(Array.isArray(script),'script')
        this.script=script
    }
    draw(limit:number,tag:string){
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
    chance(rate:number,tag:string){return this.draw(100,tag)<integer(rate,0,100,'probability')}
}

export type Effect='reduce'|'increase'|'restore'|'transfer'|'immune'|'copyPower'|'gearBoost'|'gearLoss'|'dual'|'duplicate'|'residual'|'revenge'|'revive'
export type Trigger='before'|'reaction'|'defeat'|'victory'|'revival'
export interface Rule {
    owner:number;id:number;chance:number;effect:Effect;percent:number;trigger:Trigger
    remaining?:number; experimental?:boolean
}
// Selected manually from the owner-specific A descriptions. Distinct owners may share an ID.
export const definitions:Rule[]=[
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
export class SkillRegistry {
    static get(owner:number,id:number){return definitions.find(x=>x.owner===owner&&x.id===id)}
    static coverage(db:Catalog){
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
const amounts:Record<number,number[]>={
    3:[32,40,47,55,62,70,77,85,92,100],4:[29,36,43,49,56,63,70,76,83,90],
    5:[19,24,28,33,37,42,46,51,55,60],9:[32,40,47,55,62,70,77,85,92,100]
}
export class BeastSystem {
    static active(id:number,level:number){
        return {chance:chance[id][level-1],rate:amounts[id]?.[level-1]??0,
            residual:id===4?[23,30,37,45,52,60,67,75,82,90][level-1]:0}
    }
    static passive(db:Catalog,beasts:{id:number;level:number}[],owner:number){
        const match=beasts.find(b=>b.id<=5&&db.beast[b.id].btype===db.ninja[owner].ntype)
        return match?match.level*5:0
    }
}
export class SkillExecutor {
    static amount(power:number,percent:number,passive=0,altar=false){
        // Integer floor without a binary floating-point percent multiplication chain.
        const product=power*percent*(1000+passive*(altar?12:10))
        check(Number.isSafeInteger(product)&&product>=0,'effect out of range')
        return Math.floor(product/100000)
    }
    static compute(rule:Rule,self:{power:number;initial:number;gearPower:number},foe:{power:number;initial:number;gearPower:number},passive:number,altar:boolean):[number,number]{
        const calc=(v:number)=>this.amount(v,rule.percent,passive,altar)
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
