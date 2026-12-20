// Offline compiler. Only reviewed whole sentences are accepted. Never infer a rule from another owner.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {skillSlots} from '../src/stats.ts'
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const shapes=read('tools/descriptions.json'), baseline=read('evidence/baseline-rules.json')
const missing={
    revenge:'Chỉ biết trần sau khi thua. Không có công thức sát thương.',
    reviveAll:'Thiếu hàm giảm xác suất theo số người chết.',
    absorbDead:'Cần quy tắc chọn đồng đội và tiêu thụ trạng thái.',
    unscopedHeal:'Không chỉ rõ thời điểm hồi. Không tự gán điều kiện thắng.',
    copyTechnique:'Sao chép chiêu cần quy tắc tái kích hoạt riêng.',
    healDamage:'Cơ số là sát thương va chạm, không phải điểm đầu trận.',
    silence:'Cần trạng thái cấm thuật và thời hạn theo instance.',
    compareStar:'Điều kiện kép, xác suất thiếu đơn vị và nhánh đặt về 1.',
    flatDamage:'Giá trị 18 không có dấu phần trăm.',
    boundedDamage:'Chỉ biết trần sát thương.',
    setOne:'Đặt về 1 khác giảm theo phần trăm.'
}
const effects={
    increase:['self','both alive','add current × rate'],
    reduce:['opponent','both alive','subtract current × rate'],
    restore:['self','win contact or opponent eliminated','add initial × rate'],
    transfer:['both','opponent stronger','move positive gap × rate, capped by foe power'],
    copyPower:['self','both alive','add opponent current × rate without debiting opponent'],
    gearBoost:['self','own gear power > 0','add own gear contribution × rate'],
    gearLoss:['opponent','opponent gear power > 0','subtract opponent gear contribution × rate'],
    dual:['both','both alive','increase self and reduce opponent on respective current powers'],
    duplicate:['self','opposing starting roster contains duplicate template','add current × rate'],
    residual:['self','both alive','increase current, then retain fraction of surviving power next round'],
    immune:['self','opposing pre-contact skill proc','block opposing pre-contact skills'],
    revive:['random fallen ally','alive with prior casualties','restore initial × rate after active slot'],
    revenge:['opponent','self defeated, opponent alive','use printed cap against opponent initial']
}
const triggers={restore:'victory',immune:'reaction',revive:'revival',revenge:'defeat'}
function fields(rule,source){
    const {effect:g,chance,percent,trigger,remaining}=rule
    const [target,condition,operation]=effects[g]
    const data=(value,locator)=>({value,label:'VERIFIED_DATA',source:source+'/seffect',locator})
    const policy=(value,reason)=>({value,label:'REMAKE_DECISION',reason})
    return {
        chance:g==='duplicate'?policy(100,'Conditional wording without probability. Keep Phase 03 policy.'):data(chance,'percentage 1'),
        percent:g==='immune'?policy(0,'Boolean immunity. Zero is an unused numeric field.'):
            data(percent,g==='duplicate'?'percentage 1':g==='dual'?'percentages 2 and 3, equal':g==='revenge'?'percentage 2, upper bound only':'percentage 2'),
        ...(remaining!==undefined?{remaining:data(remaining,'percentage 3')}:{ }),
        trigger:policy(trigger,'Placement in simulator order, including reaction and post-contact phases.'),
        condition:policy(condition,'Operational predicate checked before RNG. See original sentence.'),
        target:data(target,'subject and recipient in description'),
        effect:policy(g,operation),
        duration:policy(g==='residual'?'now and next round':g==='immune'?'until next round selection':'instant, resulting power persists','Timing and reset boundaries of Battle Core.'),
        stacking:policy(g==='immune'?'single flag, first success':g==='residual'?'last retention wins, immediate gains sequential':
            g==='revive'?'one draw from current dead list, remove chosen ally':'sequential, recalculate on current state','No server stacking evidence.')
    }
}
export function compile(db){
    const rows=[],rules=[],seen=new Set()
    for(const [ownerKey,skills] of Object.entries(db.skill)){
        const owner=+ownerKey, t=db.ninja[owner]
        for(const [key,record] of Object.entries(skills)){
            const id=+key
            if(!id)continue
            const pair=owner+'/'+id,prior=baseline[pair],description=record.seffect
            const signature=description.replace(/\d+%/g,'N%')
            const group=shapes[signature]
            assert(group,'Unreviewed description '+pair)
            const numbers=Array.from(description.matchAll(/(\d+)%/g),m=>Number(m[1]))
            const slot=skillSlots(t,60).find(s=>s.id===id)
            assert(slot&&!seen.has(pair),pair)
            seen.add(pair)
            const source='NinjiaSkillInfo_En.json#/'+pair
            let rule=null,reason=null
            if(group.startsWith('vague'))reason='Thiếu xác suất hoặc lượng hiệu ứng.'
            else if(slot.required===null)reason='Chưa có bằng chứng về cấp mở ô này.'
            else if(missing[group]&&!prior)reason=missing[group]
            else {
                assert(effects[group])
                const chance=group==='duplicate'?100:numbers[0]
                const percent=group==='duplicate'?numbers[0]:group==='immune'?0:numbers[1]
                assert(Number.isInteger(chance)&&chance>=0&&chance<=100&&Number.isInteger(percent))
                if(group==='dual')assert.equal(numbers[1],numbers[2])
                rule={owner,id,chance,effect:group,percent,trigger:triggers[group]??'before'}
                if(group==='residual'){assert.equal(numbers.length,3);rule.remaining=numbers[2]}
                if(group==='revenge'){assert(prior?.experimental);rule.experimental=true}
                if(prior)assert.deepEqual(rule,prior,'Phase 03 drift '+pair)
                rules.push(rule)
            }
            const status=rule?(rule.experimental?'experimental':'supported'):'unsupported'
            const unlock={stars:+t.nstar,slot:slot.slot,level:slot.required,
                source:slot.required===null?null:'StringResources_En.json#/STRATEGY_3_7_'+(+t.nstar-1),
                label:slot.required===null?'UNKNOWN':'VERIFIED_DATA'}
            rows.push({owner,id,ownerName:t.nname,name:record.sname,description,source,group,numbers,
                previous:prior?(prior.experimental?'experimental':'supported'):'unsupported',
                status,unlock,rule,reason,provenance:rule?fields(rule,source):null})
        }
    }
    assert.equal(rows.length,346)
    for(const pair in baseline)assert(rules.some(r=>r.owner+'/'+r.id===pair))
    const summary={supported:0,experimental:0,unsupported:0}
    for(const row of rows)summary[row.status]++
    const text="// Generated by tools/compile-skills.mjs. One row per reviewed owner/skill pair.\n"+
        "import type {Rule} from './rules.ts'\nexport const compiledRules:Rule[]=[\n"+
        rules.map(r=>'    '+JSON.stringify(r)).join(',\n')+'\n]\n'
    fs.writeFileSync('src/definitions.ts',text)
    fs.writeFileSync('SKILL_IMPLEMENTATION_COVERAGE.json',JSON.stringify({summary,rows},null,2)+'\n')
    console.log(summary)
}
