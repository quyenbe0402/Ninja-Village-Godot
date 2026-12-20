// The renderer receives immutable snapshots. Fold removal into the preceding visual step only.
function presentation(log,art){
    const replay=Battle.BattleReplay.replay(log.events),events=[]
    for(const e of log.events){
        if(['select','init','complete'].includes(e.kind))continue
        const counts=q=>({a:q.a.length,d:q.d.length})
        if(e.kind==='replace'){
            const last=events[events.length-1]
            last.after=e.after;last.remaining=counts(e.after)
            continue
        }
        const op={skill:2,beast:1,contact:4,element:3,revive:7,residual:5,blocked:2}[e.kind]
        let key=e.kind==='beast'?String(40000+e.id):String(e.id)
        if(e.kind==='blocked')key='40001'
        if(e.kind==='revive')key='40002'
        if(e.kind==='contact')key='fight'
        if(e.kind==='element')key='fire'
        const fx=art.sheets[key+'_play']?key+'_play':'skill_release_play'
        events.push({seq:e.seq,round:e.round,side:e.side,title:e.title,opcode:op,before:e.before,after:e.after,
            counts:counts(e.before),remaining:counts(e.after),delta:e.delta,applied:[e.after.a[0].power,e.after.d[0].power],
            fx,seconds:Math.max(1.35,art.sheets[fx].duration+.3)})
    }
    if(!events.length)throw Error('Cần ít nhất một ninja mỗi bên.')
    const winner=replay.result.winner
    return {...art,timelines:[events],outcome:winner==='a'?'Attack wins':winner==='d'?'Defense wins':'Unknown · '+replay.result.reason}
}
function requiredImages(view){
    const keys=new Set(['bg'])
    const clip=k=>view.sheets[k].pages.forEach(page=>keys.add(page))
    clip('cloud_play')
    for(const e of view.timelines[0]){
        clip(e.fx)
        for(const team of [e.before.a,e.before.d,e.after.a,e.after.d])for(const c of team){
            const img=view.sprites[c.template].body
            if(img)keys.add(img)
            if(c.nature)keys.add('compare_'+c.nature)
            if(c.template===114)clip('tsunade_stand')
        }
    }
    return [...keys]
}
