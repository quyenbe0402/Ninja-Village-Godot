const fs=require('fs'),assert=require('assert/strict'),vm=require('vm');
const js=name=>fs.readFileSync('prototypes/web/'+name+'.js','utf8');
const {p,d}=Function(js('data')+js('stage')+';return {p:new Player(DATA),d:DATA}')();
const raw=JSON.parse(fs.readFileSync('evidence/battleSample.json','utf8').replace(/^\uFEFF/,''));
const tokens=Object.values(raw.bce).flatMap(x=>x.split(';').filter(t=>t.includes('_')));
const r=p.events;
assert.equal(tokens.length,39);
let cues=0;
for(let i=0;i<r.length;i++){
    const e=r[i],fields=tokens[i].split('_').map(Number);
    assert.equal(e.opcode,fields[0]);
    if(i)assert.deepEqual(e.before,r[i-1].after);
    if([1,2,3,4,6].includes(e.opcode)){
        const j=[3,4].includes(e.opcode)?2:3;
        assert.deepEqual(fields.slice(j,j+2),e.delta);
    }
    if(e.opcode===4)cues++;
    for(let q=0;q<25;q++){
        p.time+=e.seconds/50;
        const packet=p.draw();
        assert.equal(packet.id,i);
        for(const [k,...row] of packet.out){
            assert(row.every(x=>typeof x==='string'||Number.isFinite(x)));
            if(k==='i')assert(fs.existsSync('prototypes/assets/'+row[0]+'.png'));
        }
        p.time+=e.seconds/50;
    }
}
assert.equal(cues,14);
assert.equal(r[10].after.a[1].instance,109358);
assert.equal(r[13].after.a[0].power,0);
assert.equal(r[14].after.a[0].instance,109358);
assert.equal(r[38].after.a[0].power,9);
p.select(0);p.click(261,1200);p.step(1);assert.equal(p.time,0);
p.click(261,1200);p.click(450,1200);p.step(1);assert.equal(p.time,2);
p.click(450,1200);assert.equal(p.speed,4);p.click(450,1200);assert.equal(p.speed,1);
p.click(610,1200);assert.equal(p.time,p.duration);assert.equal(p.draw().id,38);
p.click(250,1200);assert.equal(p.time,0);
p.click(100,1200);assert.equal(p.mode,1);assert.equal(p.events.length,4);
assert.equal(p.events[3].after.a[0].power,120);
console.log('PASS pure JS: 39 tokens, continuity, revive, deferred removal, 14 cues, final power, controls, sandbox.');
// Small DOM contract check. No claims about browser rendering.
let callback,listener,draws=0;
const ctx={fillText(){},fillRect(){},save(){},restore(){},translate(){},scale(){},drawImage(){draws++}};
const canvas={getContext:()=>ctx,addEventListener:(k,f)=>listener=f,getBoundingClientRect:()=>({left:0,top:0,width:360,height:640})};
const context={document:{querySelector:()=>canvas,addEventListener(){}},requestAnimationFrame:f=>callback=f,
    Image:class{set src(path){assert(fs.existsSync('prototypes/web/'+path));this.onload()}},
    Audio:class{play(){return Promise.resolve()}pause(){}}};
vm.runInNewContext(js('data')+'\n'+js('stage')+'\n'+js('canvas'),context);
setImmediate(()=>{
    callback(1);callback(105);assert(draws>0);
    listener({clientX:40,clientY:600});callback(200);
    assert.equal(vm.runInNewContext('player.mode',context),1);
    console.log('PASS mocked canvas adapter: assets, frame scheduling, pointer scaling.');
});
