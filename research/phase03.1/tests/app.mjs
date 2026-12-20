// In-process DOM adapter checks. The same scripts ship in the Android archive.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'
const text=p=>fs.readFileSync(p,'utf8')
const data=JSON.parse(text('example.json'))
const html=text('app/index.html')
function load(){
    let draws=0,played=0,timer=0
    const handlers={},frames=new Map(),images=new Set()
    const ctx={fillRect(){},fillText(){},save(){},restore(){},scale(x,y){assert.equal(Math.abs(x),1);assert.equal(y,1)},translate(){},
        drawImage(im,sx,sy,w,h,...pos){
            assert(im&&images.has(im))
            assert(sx>=0&&sy>=0&&sx+w<=im.width&&sy+h<=im.height)
            assert(pos.every(Number.isFinite));draws++
        }}
    class Tag{
        children=[];style={}
        constructor(tag){this.tag=tag}
        setAttribute(k,v){this[k]=v}
        appendChild(t){this.children.push(t)}
        replaceChildren(){this.children=[]}
        scrollIntoView(){}
        getContext(){return ctx}
    }
    const nodes=Object.fromEntries([...html.matchAll(/id="(.*?)"/g)].map(m=>[m[1],new Tag('control')]))
    const doc={getElementById:k=>nodes[k],createElement:k=>new Tag(k),querySelector:()=>new Tag('canvas'),
        addEventListener:(name,fn)=>handlers[name]=fn}
    const env=vm.createContext({document:doc,window:{scrollTo(){}},
        Audio:class{play(){played++;return Promise.resolve()}pause(){}},
        Image:class{set src(url){
            const f=fs.readFileSync('app/'+url)
            this.width=f.readUInt32BE(16);this.height=f.readUInt32BE(20);images.add(this);this.onload()
        }},
        cancelAnimationFrame:k=>frames.delete(k),requestAnimationFrame:fn=>{frames.set(++timer,fn);return timer}})
    for(const m of html.matchAll(/<script src="(.*?)"/g))vm.runInContext(text('app/'+m[1]),env)
    function tick(ms){
        for(const [k,fn] of [...frames.entries()]){frames.delete(k);fn(ms)}
    }
    return {nodes,doc,handlers,frames,eval:s=>vm.runInContext(s,env),tick,stat:()=>({played,draws})}
}
test('setup, exact Node parity, Skip, Restart and replay controls',async()=>{
    const a=load(),n=a.nodes
    assert.deepEqual(JSON.parse(a.eval('JSON.stringify(context())')),data)
    await n.go.onclick();assert.equal(n.error.textContent,'');assert(n.setup.hidden)
    assert.deepEqual(JSON.parse(a.eval('JSON.stringify(log)')),JSON.parse(text('evidence/generated.json')))
    a.tick(1);a.tick(701);assert(a.stat().draws>0);assert(a.stat().played>=2)
    n.pause.onclick();a.tick(710);assert.equal(a.frames.size,0)
    n.pause.onclick();n.speed.onclick();a.tick(740);assert.equal(a.eval('player.speed'),2)
    n.skip.onclick();a.tick(750);assert.equal(n.title.textContent,'Defense wins')
    n.logbtn.onclick();assert(n.details.open);assert(n.events.children.length>10)
    n.restart.onclick();a.tick(760);assert.equal(a.eval('player.time'),0)
    a.doc.hidden=true;a.handlers.visibilitychange();assert.equal(a.frames.size,0)
    a.doc.hidden=false;a.handlers.visibilitychange();a.tick(60000);assert.equal(a.eval('player.time'),0)
    n.back.onclick();assert(n.play.hidden);assert.equal(a.frames.size,0)
})
test('edit teams, seed, gear, nature, experimental switch, validation, unsupported',async()=>{
    const a=load(),n=a.nodes
    n.seed.value=-2;await n.go.onclick();assert.match(n.error.textContent,/seed/)
    n.reset.onclick();n.mode.value='experimental';n.mode.onchange();n.altar.checked=true
    n.teams.children[0].children[0].children[1].onclick()
    n.seed.value='99'
    a.eval('draft.d.list[0]=card(69);draft.a.list[0].level=40;draft.a.list[0].nature=6;draft.a.list[0].slots=[60,2]')
    await n.go.onclick();assert.equal(n.error.textContent,'')
    assert(a.eval('log.seed===99 && log.policy.altar && log.events[0].before.a.length===4'))
    assert(a.eval('log.events[0].before.a[0].nature===6 && log.stats[0].stats.atk.gear===213'))
    assert.match(n.issues.textContent,/unsupported skill 69\/50035/)
})
test('page cropping, draw queue, controls and frame rate independence across 12 runtime battles',async()=>{
    const a=load(),n=a.nodes
    for(const seed of [1,11,42,106,150,777,12,49,57,181,2,333]){
        n.seed.value=seed;await n.go.onclick();assert.equal(n.error.textContent,'')
        const before=a.eval('JSON.stringify(log)')
        for(let ms=1;ms<90000&&a.frames.size>0;ms+=seed%2?31:68)a.tick(ms)
        assert.equal(a.frames.size,0);assert.equal(a.eval('JSON.stringify(log)'),before)
        n.back.onclick()
    }
})
test('Naruto second slot status updates at 1, 29, 30, 60 without losing gear',async()=>{
    const app=load(),n=app.nodes
    const row=n.teams.children[0].children[1]
    const input=row.children[2].children[0],detail=row.children.at(-1)
    app.eval('draft.a.list[0].slots=[60,0]')
    for(const level of [1,29,30,60]){
        input.value=String(level);input.oninput()
        const label=detail.children[0].textContent
        assert.equal(label.includes('Khóa · mở ở cấp 30'),level<30)
        const second=detail.children.at(-1).children[1]
        assert.equal(second.className,level<30?'locked':'open')
        assert.match(second.textContent,level<30?/Khóa/:/25%/)
        assert.equal(app.eval('context().a.members[0].gear[0]'),60)
    }
})
