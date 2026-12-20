// Sample both timelines at 120 Hz (LCM of 24 and 30). One independent JSON line per tick.
const fs=require('fs'),load=k=>fs.readFileSync('prototypes/web/'+k+'.js','utf8');
const player=Function(load('data')+load('stage')+';return new Player(DATA)')();
const bench=fs.openSync('evidence/bench.tsv','w');
const write=(fd,v)=>fs.writeSync(fd,v+'\n');
for(const mode of [0,1]){
    player.select(mode);
    const f=fs.openSync('prototypes/movie'+mode+'.jsonl','w');
    const ticks=Math.round(120*player.duration);
    write(f,JSON.stringify(ticks));
    const cues=new Set();
    for(let j=0;j<=ticks;j++){
        player.time=j/120;
        const packet=player.draw(false);
        for(const op of packet.out){
            if(!op.every(x=>typeof x==='string'||Number.isFinite(x)))throw Error('bad draw');
        }
        if(packet.cue)cues.add(packet.id);
        write(f,JSON.stringify(packet,(_,x)=>typeof x==='number'?Math.round(x*1000)/1000:x));
    }
    if(cues.size!==player.events.filter(e=>e.opcode===4).length)throw Error('missing cue');
    fs.closeSync(f);
    for(let j=0;j<120;j++){
        player.time=player.duration*j/120;
        for(const op of player.draw().out)write(bench,op.join('\t'));
        write(bench,'-');
    }
    console.log({mode,ticks,cues:[...cues]});
}
fs.closeSync(bench);
