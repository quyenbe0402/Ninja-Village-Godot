// Run from phase02 with gjs. File reads only, no display server.
const GLib=imports.gi.GLib,C=imports.cairo,now=()=>GLib.get_monotonic_time()/1000;
const start=now();
function src(name){return new TextDecoder().decode(GLib.file_get_contents('prototypes/web/'+name+'.js')[1])}
const player=Function(src('data')+src('stage')+';return new Player(DATA)')();
const img={},canvas=new C.ImageSurface(C.Format.ARGB32,720,1280),g=new C.Context(canvas);
function color(hex,a){
    const n=parseInt(hex.slice(1),16);
    g.setSourceRGBA((n>>16)/255,((n>>8)&255)/255,(n&255)/255,a);
}
function paint(commands){
    for(const [kind,...d] of commands){
        if(kind==='i'){
            const [key,x,y,w,h,a,flip,sx,sy,sw,sh]=d;
            const im=img[key]||(img[key]=C.ImageSurface.createFromPNG('prototypes/assets/'+key+'.png'));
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
if(ARGV[0]==='video'){
    let n=0;
    for(const mode of [0,1]){
        player.select(mode);
        let played=-1;
        for(let j=0;j<Math.ceil(player.duration*24)+24;j++){
            player.time=Math.min(player.duration,j/24);
            const packet=player.draw();
            if(packet.cue&&played!==packet.id){print(n);played=packet.id}
            paint(packet.out);
            canvas.writeToPNG(ARGV[1]+'/'+String(n++).padStart(5,'0')+'.png');
        }
    }
}else if(ARGV[0]==='shots'){
    paint(player.draw().out);canvas.writeToPNG('evidence/gjs0.png');
    for(const mode of [0,1]){
        player.select(mode);
        for(let i=0;i<player.events.length;i++){
            const e=player.events[i];player.time+=e.seconds*.48;
            paint(player.draw().out);canvas.writeToPNG('evidence/frames/'+mode+'_'+String(i+1).padStart(2,'0')+'.png');
            player.time+=e.seconds*.52;
        }
        player.time=player.duration;paint(player.draw().out);canvas.writeToPNG('evidence/end'+mode+'.png');
    }
}else{
    paint(player.draw().out);
    const first=now()-start;
    function sweep(){
        for(let mode=0;mode<2;mode++){
            player.select(mode);
            for(let j=0;j<120;j++){
                player.time=player.duration*j/120;paint(player.draw().out);
            }
        }
    }
    sweep();let runs=[];
    for(let j=0;j<3;j++){const a=now();sweep();runs.push(240000/(now()-a))}
    print(JSON.stringify({runtime:'GJS/Cairo',first_ms:first,fps:runs,images:Object.keys(img).length}));
}
