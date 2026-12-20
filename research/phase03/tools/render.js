const GLib=imports.gi.GLib,C=imports.cairo,now=()=>GLib.get_monotonic_time()/1000;
const start=now();
function src(name){return new TextDecoder().decode(GLib.file_get_contents('app/'+name+'.js')[1])}
const context=JSON.parse(new TextDecoder().decode(GLib.file_get_contents('example.json')[1]));
const [player,log]=Function('input',['data','core','stage','adapter'].map(src).join('\n')+
    ';const log=new Battle.BattleSimulator(A,input).run();return [new Player(presentation(log,ART)),log]')(context);
const expected=JSON.parse(new TextDecoder().decode(GLib.file_get_contents('evidence/generated.json')[1]));
if(JSON.stringify(log)!==JSON.stringify(expected))throw Error('GJS and Node differ');
const img={},canvas=new C.ImageSurface(C.Format.ARGB32,720,1140),g=new C.Context(canvas);
function color(hex,a){
    const n=parseInt(hex.slice(1),16);
    g.setSourceRGBA((n>>16)/255,((n>>8)&255)/255,(n&255)/255,a);
}
function paint(commands){
    for(const [kind,...d] of commands){
        if(kind==='i'){
            const [key,x,y,w,h,a,flip,sx,sy,sw,sh]=d;
            const im=img[key]||(img[key]=C.ImageSurface.createFromPNG('app/assets/'+key+'.png'));
            g.save();g.translate(x+(flip?w:0),y);g.scale((flip?-1:1)*w/(sw||im.getWidth()),h/(sh||im.getHeight()));
            g.rectangle(0,0,sw||im.getWidth(),sh||im.getHeight());g.clip();g.setSourceSurface(im,-sx,-sy);
            g.paintWithAlpha(a);g.restore();
        }else{
            color(d[4],d[5]);
            if(kind==='b'){g.rectangle(...d.slice(0,4));g.fill()}
            else{g.selectFontFace('DejaVu Sans',0,1);g.setFontSize(d[3]);
                const m=g.textExtents(d[0]);g.moveTo(d[1]-m.width/2-m.xBearing,d[2]);g.showText(d[0])}
        }
    }
}
let n=0,last=-1;
for(let tick=0;tick<Math.ceil(player.duration*24)+24;tick++){
    player.time=Math.min(tick/24,player.duration);
    const packet=player.draw();
    paint(packet.out);
    if(ARGV.length)canvas.writeToPNG(ARGV[0]+'/'+String(n).padStart(5,'0')+'.png');
    if(packet.id!==last){
        last=packet.id;
        const t=player.time;player.time+=player.events[last].seconds*.42;
        paint(player.draw().out);
        canvas.writeToPNG('evidence/step-'+String(last+1).padStart(2,'0')+'.png');
        player.time=t;
    }
    n++;
}
canvas.writeToPNG('evidence/result.png');
print(JSON.stringify({frames:n,rendered:player.events.length,draws:log.draws.length,result:log.result,engine:'GJS/Cairo',sameLogAsNode:true}));
