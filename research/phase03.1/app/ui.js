'use strict'
const $=id=>document.getElementById(id)
function el(tag,parent,text,cls){
    const e=document.createElement(tag)
    if(cls)e.className=cls
    if(text!==undefined)e.textContent=text
    parent.appendChild(e)
    return e
}
function pick(parent,label,items,value,update){
    const input=el('select',el('label',parent,label))
    for(const [id,name,disabled] of items){
        const option=el('option',input,name);option.value=id;option.disabled=!!disabled
    }
    input.value=value;input.onchange=()=>update(Number(input.value))
}
function number(parent,label,obj,key,max,changed=()=>{}){
    const e=el('input',el('label',parent,label));e.type='number';e.min=1;e.max=max;e.value=obj[key]
    e.oninput=()=>{obj[key]=Number(e.value);changed()}
}
const ninja=Object.values(A.ninja).sort((a,b)=>a.nname.localeCompare(b.nname)).map(n=>{
    const off=+n.nattack===0||+n.ndefense===0
    return [+n.nid,n.nname+' #'+n.nid+(off?' · 0 ATK/DEF':''),off]
})
const beasts=[[0,'Không dùng'],...Object.values(A.beast).map(b=>[+b.bid,b.bname+([6,8].includes(+b.bid)?' · chưa hỗ trợ':'')])]
const elements=['Không hệ','Hỏa','Phong','Thủy','Lôi','Thổ','Kage'].map((s,i)=>[i,s])
const equipment=[1,2].map(type=>[[0,'Không dùng'],...Object.values(A.gear).filter(g=>+g.etype===type).map(g=>[+g.eid,g.ename])])
const card=template=>({template,level:30,nature:+A.ninja[template].ntype,super:false,slots:[0,0]})
let draft
function reset(){
    draft={a:{list:[21,22,15].map(card),beast:9,level:2},d:{list:[19,111,114].map(card),beast:1,level:2}}
    $('seed').value=106;$('mode').value='strict';$('altar').disabled=true;$('altar').checked=false
    editor()
}
function editor(){
    $('teams').replaceChildren();$('error').textContent=''
    for(const s of ['a','d']){
        const team=draft[s],a=s==='a',box=el('article',$('teams')),line=el('div',box,undefined,'line')
        el('h2',line,(a?'Công · ATK':'Thủ · DEF')+'  /  '+team.list.length)
        const add=el('button',line,'+ Ninja');add.disabled=team.list.length>=14
        add.onclick=()=>{team.list.push(card(a?119:116));editor()}
        for(const [i,c] of team.list.entries()){
            const row=el('div',box,undefined,'unit'),img=el('img',row)
            img.alt='#'+c.template
            if(ART.sprites[c.template].body)img.src='assets/'+ART.sprites[c.template].body+'.png'
            pick(row,'Vị trí '+(i+1),ninja,c.template,v=>{
                Object.assign(c,card(v),{level:c.level});editor()
            })
            number(row,'Cấp',c,'level',60,updateSkills)
            const remove=el('button',row,'×');remove.disabled=team.list.length===1
            remove.setAttribute('aria-label','Xóa vị trí '+(i+1))
            remove.onclick=()=>{team.list.splice(i,1);editor()}
            const traits=el('div',row,undefined,'traits')
            pick(traits,'Thuộc tính',elements,c.nature,v=>{c.nature=v})
            pick(traits,'Hạng',[[0,'Normal'],[1,'Super']],+c.super,v=>{c.super=!!v})
            const more=el('details',row);more.style.gridColumn='1/-1'
            el('summary',more,'Trang bị và kỹ năng')
            for(let k=0;k<2;k++)pick(more,k?'Giáp':'Vũ khí',equipment[k],c.slots[k],v=>{c.slots[k]=v})
            const t=A.ninja[c.template]
            const info=el('div',more,undefined,'skill-list')
            const summary=more.children[0]
            function updateSkills(){
                info.replaceChildren()
                const notes=[]
                for(const {id,state,required} of Battle.skillSlots(t,c.level)){
                    const r=Battle.SkillRegistry.get(c.template,id)
                    const name=A.skill[c.template][id].sname
                    let status
                    if(state==='unknown')status='Chưa rõ cấp mở · không kích hoạt'
                    else if(state==='locked')status='Khóa · mở ở cấp '+required
                    else status=!r?'Chưa hỗ trợ':r.experimental?'Thử nghiệm':
                        r.effect==='duplicate'?'Khi đối phương trùng ninja':r.chance+'%'
                    if(state!=='open')notes.push(name+' · '+status)
                    el('p',info,name+' · '+status,state)
                }
                summary.textContent=['Trang bị và kỹ năng',...notes].join(' — ')
            }
            updateSkills()
        }
        const b=el('div',box,undefined,'beast')
        pick(b,'Vĩ thú',beasts,team.beast,v=>{team.beast=v})
        number(b,'Cấp',team,'level',10)
    }
}
function context(){
    const input={seed:Number($('seed').value),mode:$('mode').value,altar:$('altar').checked}
    if($('seed').value==='')throw Error('Hãy nhập seed từ 0 đến 4294967295.')
    for(const s of ['a','d']){
        const team=draft[s]
        input[s]={members:team.list.map((c,i)=>({
            instance:(s==='a'?1:100)+i,template:c.template,nature:c.nature,level:c.level,super:c.super,gear:c.slots.filter(Boolean)
        })),beasts:team.beast?[{id:team.beast,level:team.level}]:[]}
    }
    return input
}
const cv=document.querySelector('canvas'),ctx=cv.getContext('2d'),hitSound=new Audio('assets/hit.mp3')
ctx.textAlign='center'
let player=null,log=null,images={},last=0,played=-1,raf=0,current=-1,lines=[]
let sampleStart=0,intervals=0
function metrics(now){
    if(!last||!sampleStart){sampleStart=now;intervals=0;return}
    intervals++
    if(now-sampleStart>=1000){
        const fps=(intervals*1000/(now-sampleStart)).toFixed(1)
        const mem=window.hostPssKiB?(' · PSS host '+(window.hostPssKiB/1024).toFixed(1)+' MiB'):''
        $('metrics').textContent=fps+' FPS'+mem
        sampleStart=now;intervals=0
    }
}
function paint(now){
    if(!player)return
    metrics(now)
    if(last)player.step((now-last)/1000)
    last=now
    const {out,id,cue,seq,end}=player.draw()
    if(cue&&played!==id&&!player.paused){
        played=id;hitSound.currentTime=0;hitSound.play().catch(()=>{})
    }
    for(const [kind,...d] of out){
        if(kind==='b'){
            ctx.globalAlpha=d[5];ctx.fillStyle=d[4];ctx.fillRect(...d.slice(0,4))
        }else if(kind==='t'){
            ctx.globalAlpha=d[5];ctx.fillStyle=d[4];ctx.font='bold '+d[3]+'px sans-serif';ctx.fillText(...d.slice(0,3))
        }else{
            const [key,x,y,w,h,a,flip,sx,sy,sw,sh]=d,im=images[key]
            ctx.save();ctx.globalAlpha=a;ctx.translate(x+(flip?w:0),y);ctx.scale(flip?-1:1,1)
            ctx.drawImage(im,sx,sy,sw||im.width,sh||im.height,0,0,w,h);ctx.restore()
        }
    }
    if(seq!==current||end){
        if(lines[current])lines[current].className=''
        current=end?log.events.length-1:seq;lines[current].className='current'
        $('title').textContent=end?player.data.outcome:log.events[seq].title
        $('sub').textContent='Seed '+log.seed+' · '+log.policy.mode+' · '+log.result.rounds+' vòng · '+log.draws.length+' lần rút'
    }
    $('pause').disabled=end
    if(!end&&!player.paused)raf=requestAnimationFrame(paint)
}
function refresh(){
    cancelAnimationFrame(raf);last=0
    $('pause').textContent=player.paused?'Tiếp':'Dừng'
    $('speed').textContent=player.speed+'×'
    raf=requestAnimationFrame(paint)
}
function journal(){
    $('metrics').textContent=''
    $('events').replaceChildren()
    lines=log.events.map(e=>{
        const who=e.before[e.side][0],name=who?A.ninja[who.template].nname+' #'+who.instance:''
        const info=e.kind==='replace'?e.detail.eliminated.join(', '):e.kind==='complete'?player.data.outcome:
            e.kind==='revive'?'#'+e.detail.instance+' +'+e.detail.restored:
            e.delta.some(Boolean)?e.delta.map((n,i)=>(i?'DEF ':'ATK ')+(n>0?'+':'')+n).join(' · '):''
        return el('li',$('events'),[e.round+' · '+e.title,name,info].filter(Boolean).join(' / '))
    })
    $('raw').textContent=JSON.stringify({draws:log.draws,stats:log.stats,policy:log.policy},null,2)
    $('issues').textContent=log.issues.join('\n')
}
async function start(){
    $('go').disabled=true;$('error').textContent='';$('status').textContent='Đang nạp…'
    try{
        hitSound.muted=true
        hitSound.play().then(()=>{hitSound.pause();hitSound.currentTime=0;hitSound.muted=false}).catch(()=>{hitSound.muted=false})
        log=new Battle.BattleSimulator(A,context()).run()
        const view=presentation(log,ART),assets={}
        await Promise.all(requiredImages(view).map(k=>new Promise((ok,fail)=>{
            const im=assets[k]=new Image()
            im.onload=ok;im.onerror=()=>fail(Error('Không nạp được '+k))
            im.src='assets/'+k+'.png'
        })))
        images=assets;player=new Player(view);played=-1;current=-1
        $('setup').hidden=true;$('play').hidden=false;$('details').open=false
        journal();window.scrollTo(0,0);refresh()
    }catch(e){$('error').textContent=e.message}
    finally{$('go').disabled=false;$('status').textContent='Ngoại tuyến'}
}
$('mode').onchange=()=>{$('altar').disabled=$('mode').value!=='experimental';$('altar').checked=false}
$('reset').onclick=reset;$('go').onclick=start
$('back').onclick=()=>{
    cancelAnimationFrame(raf);hitSound.pause();player=null;images={};log=null
    $('setup').hidden=false;$('play').hidden=true;window.scrollTo(0,0)
}
$('pause').onclick=()=>{player.paused=!player.paused;hitSound.pause();refresh()}
$('skip').onclick=()=>{player.time=player.duration;hitSound.pause();refresh()}
$('speed').onclick=()=>{player.speed=player.speed===4?1:player.speed*2;refresh()}
$('restart').onclick=()=>{
    player.select(0);played=-1;hitSound.pause()
    $('details').open=false
    window.scrollTo(0,0)
    refresh()
}
$('logbtn').onclick=()=>{
    $('details').open=!$('details').open
    if($('details').open)$('details').scrollIntoView()
    else window.scrollTo(0,0)
}
document.addEventListener('visibilitychange',()=>{
    last=0
    if(document.hidden){cancelAnimationFrame(raf);hitSound.pause()}else if(player)refresh()
})
reset()
