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
import {compiledRules} from './definitions.ts'
export const definitions:Rule[]=compiledRules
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
