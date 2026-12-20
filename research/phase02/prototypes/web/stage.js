// The same clock and drawing list run in Canvas, GJS and the Godot bake.
function Player(data) {
    this.data=data; this.speed=1;this.paused=false;this.select(0);
}
Player.prototype.select=function(mode) {
    this.mode=mode;this.events=this.data.timelines[mode];this.time=0;
    this.duration=this.events.reduce((s,e)=>s+e.seconds,0);this.paused=false;
};
Player.prototype.click=function(x,y) {
    if(y<1160||y>1264||x<16||x>704)return;
    if(x<204)this.select(1-this.mode);
    else if(x<380){
        if(this.time>=this.duration)this.select(this.mode);
        else this.paused=!this.paused;
    } else if(x<532)this.speed=this.speed===1?2:this.speed===2?4:1;
    else this.time=this.duration;
};
Player.prototype.step=function(dt){
    if(!this.paused)this.time=Math.min(this.duration,this.time+dt*this.speed);
};
Player.prototype.draw=function(controls=true){
    const {sheets,sprites}=this.data, out=[];
    const box=(x,y,w,h,color,a=1)=>out.push(['b',x,y,w,h,color,a]);
    const text=(v,x,y,size,color='#fff4cd',a=1)=>out.push(['t',String(v),x,y,size,color,a]);
    function image(key,x,y,w,h,a=1,mirror=false,sx=0,sy=0,sw=0,sh=0){
        if(key&&a>0)out.push(['i',key,x,y,w,h,Math.min(a,1),+mirror,sx,sy,sw,sh]);
    }
    function clip(key,t,x,y,width,loop=false,flip=false,alpha=1){
        const m=sheets[key];
        if(!m||t<0||(!loop&&t>=m.duration))return;
        const f=Math.min(m.count-1,Math.floor((t%m.duration)*m.fps+1e-7));
        const scale=width/m.w, dx=(m.pivot[0]+m.anchor[0])*scale;
        image(key,x-(flip?width-dx:dx),y-(m.pivot[1]+m.anchor[1])*scale,width,m.h*scale,
            alpha,flip,f%m.cols*m.w,Math.floor(f/m.cols)*m.h,m.w,m.h);
    }
    let t=this.time,i=0;
    while(i<this.events.length-1&&t+1e-8>=this.events[i].seconds)t-=this.events[i++].seconds;
    const e=this.events[i],p=t/e.seconds,end=this.time>=this.duration-1e-7;
    const hit=e.opcode===4?.42:.30, change=p>=.81||end, active=change?e.after:e.before;
    const gold='#ffca69',ice='#87ecff',ink='#0b101d',white='#fff7e1';
    image('bg',0,0,720,1280);
    box(0,0,720,1280,'#080b16',.15);
    box(0,0,720,83,ink,.94);
    text(this.mode?'SANDBOX':'REPLAY',92,51,23,gold);
    text('ROUND  '+String(e.round).padStart(2,'0')+'  /  '+this.events[this.events.length-1].round,360,51,27);
    text(String(i+1).padStart(2,'0')+'  /  '+this.events.length,630,51,22,ice);
    box(0,83,720,4,'#4b3840');box(0,83,720*this.time/this.duration,4,gold);
    function reserve(s){
        const a=s==='a', y=a?1016:108, col=a?gold:ice;
        const n=(change?e.remaining:e.counts)[s];
        box(22,y,676,106,ink,.8);
        box(a?22:693,y,5,106,col);
        const center=a?154:560;
        text((a?'ATK':'DEF')+'    '+n+' LEFT',center,y+47,26,col);
        text('NEXT IN LINE',center,y+78,16,white,.76);
        for(let k=1;k<4;k++){
            const c=active[s][k],x=a?676-99*k:48+99*(k-1);
            if(!c)continue;
            box(x,y+10,86,86,col);box(x+3,y+13,80,80,ink);
            image(sprites[c.template].head,x+4,y+14,78,78);
        }
    }
    reserve('a');reserve('d');
    const pos={a:[182,687],d:[538,456]};
    const attack=e.opcode===4?Math.sin(Math.PI*Math.min(1,Math.max(0,(p-.07)/.65))):0;
    const fighter=(s)=>{
        const a=s==='a',side=a?1:-1,col=a?gold:ice,c=active[s][0];
        if(!c)return;
        const def=sprites[c.template],idx=a?0:1;
        const replacement=change&&e.before[s][0].instance!==c.instance;
        const opacity=replacement?Math.min(1,(p-.81)*9):1;
        const [x,y]=pos[s], dx=side*attack*80-(replacement?side*65*(1-opacity):0);
        const dy=-side*attack*48+Math.sin(this.time*3+idx)*5;
        if(c.template===114)clip('tsunade_stand',this.time,x+dx,y+dy,238,true,!a,opacity);
        else if(def.body)image(def.body,x-151+dx,y-151+dy,302,302,opacity,!a);
        else text('#'+c.template,x,y,34,col);
        if(replacement)clip('cloud_play',(p-.81)*2,x,y,242,false,false,1-opacity);
        const cy=y+153;
        box(x-153,cy,306,113,ink,.92);box(x-153,cy,306,4,col);
        text(def.name,x,cy+38,def.name.length>17?20:24,white);
        image('compare_'+(c.nature||def.element),x-141,cy+49,54,54);
        text(a?'ATK':'DEF',x-49,cy+84,21,col);
        const power=change||p<hit?c.power:e.applied[idx];
        text(power,x+55,cy+89,String(power).length>6?15:36,col);
        if(!change&&p>hit&&e.delta[idx]){
            const delta=e.delta[idx],q=(p-hit)/(.81-hit);
            const val=(delta>0?'+':'')+delta;
            const yy=y-85-q*38;
            box(x-79,yy-42,158,57,ink,Math.min(.8,3*(1-q)));
            text(val,x,yy,38,delta>0?'#87ffbd':'#ff987b',Math.min(1,4*(1-q)));
        }
    }
    fighter('d');fighter('a');
    if(!end){
        let dest=e.delta[0]?'a':e.delta[1]?'d':e.side;
        let [x,y]=pos[dest];
        if(e.opcode===4||e.fx==='40009_play'){x=360;y=579}
        if(e.opcode===3){
            for(const s of ['a','d'])clip(e.fx,t-.08,...pos[s],190,false,false,.82);
            image('compare_'+e.before.a[0].nature,282,535,68,68);
            image('compare_'+e.before.d[0].nature,370,535,68,68);
        }else clip(e.fx,t-(e.opcode===4?.22:.06),x,y,
            e.opcode===7?154:e.fx==='40009_play'?760:e.opcode===4?340:276,false,false,.9);
    }
    const label=end?(e.remaining.a?'Attack wins':e.remaining.d?'Defense wins':'Result unknown'):e.title;
    const titleSize=Math.min(30,Math.floor(1000/Math.max(1,label.length)));
    box(68,236,584,64,ink,.88);
    box(68,236,4,64,gold);box(648,236,4,64,gold);
    text(label,360,278,titleSize,end?'#a4f8b6':white);
    if(controls){
        box(0,1140,720,140,ink,.95);
        [[22,175,this.mode?'Replay':'Sandbox'],[209,160,end?'Restart':this.paused?'Play':'Pause'],[381,141,this.speed+'x'],[534,164,'Skip']].forEach(([x,w,v],k)=>{
            box(x,1162,w,88,k===3?gold:'#273247');text(v,x+w/2,1215,25,k===3?ink:white);
        });
    }
    return {out,id:i,cue:e.opcode===4&&p>=hit&&!end,round:e.round};
};
