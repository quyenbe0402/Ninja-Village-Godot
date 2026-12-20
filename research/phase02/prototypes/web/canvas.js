const cv=document.querySelector('canvas'),ctx=cv.getContext('2d'),player=new Player(DATA);
const imgs={},hitSound=new Audio('../assets/hit.mp3');
let last=0,played=-1,sound=false;
ctx.textAlign='center';ctx.fillStyle='white';ctx.font='bold 26px sans-serif';ctx.fillText('Loading replay…',360,640);
function render(now){
    if(last)player.step((now-last)/1000);
    last=now;
    const {out,id,cue}=player.draw();
    if(sound&&cue&&played!==id&&!player.paused){
        played=id;hitSound.currentTime=0;hitSound.play().catch(()=>{});
    }
    for(const [kind,...d] of out){
        if(kind==='b'){
            ctx.globalAlpha=d[5];ctx.fillStyle=d[4];ctx.fillRect(...d.slice(0,4));
        }else if(kind==='t'){
            ctx.globalAlpha=d[5];ctx.fillStyle=d[4];ctx.font='bold '+d[3]+'px sans-serif';ctx.fillText(...d.slice(0,3));
        }else{
            const [key,x,y,w,h,a,flip,sx,sy,sw,sh]=d,im=imgs[key];
            if(!im)continue;
            ctx.save();ctx.globalAlpha=a;ctx.translate(x+(flip?w:0),y);ctx.scale(flip?-1:1);
            ctx.drawImage(im,sx,sy,sw||im.width,sh||im.height,0,0,w,h);ctx.restore();
        }
    }
    requestAnimationFrame(render);
}
cv.addEventListener('pointerdown',e=>{
    const r=cv.getBoundingClientRect();
    if(!sound){
        sound=true;hitSound.volume=0;
        hitSound.play().then(()=>{hitSound.pause();hitSound.volume=.55;}).catch(()=>{hitSound.volume=.55});
    }
    player.click((e.clientX-r.left)*720/r.width,(e.clientY-r.top)*1280/r.height);
    hitSound.pause();played=-1;
});
document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden)hitSound.pause()});
const keys=new Set(['bg','tsunade_stand','cloud_play']);
for(const e of DATA.timelines.flat())keys.add(e.fx);
for(const s of Object.values(DATA.sprites)){if(s.head)keys.add(s.head);if(s.body)keys.add(s.body)}
for(let i=1;i<=6;i++)keys.add('compare_'+i);
Promise.all([...keys].map(k=>new Promise((ok,fail)=>{
    const im=imgs[k]=new Image();im.onload=ok;im.onerror=()=>fail(k);im.src='../assets/'+k+'.png';
}))).then(()=>requestAnimationFrame(render)).catch(k=>ctx.fillText('Missing '+k,360,700));
