// Swap the sandbox track in a review copy, without A or Phase 01 on disk.
const fs=require('fs');
const path='prototypes/web/data.js';
const data=JSON.parse(fs.readFileSync(path,'utf8').trim().slice(9,-1));
const battle=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
if(!battle.events.length)throw Error('Need two nonempty teams to visualize.');
data.timelines[1]=battle.events.map(e=>{
    for(const s of ['a','d'])for(const card of e.before[s]){
        if(!data.sprites[card.template])data.sprites[card.template]={
            name:'Unit '+card.template,element:1,head:'',body:''};
    }
    return {...e,side:'a',fx:'fight_play',title:'Clash',seconds:1.4};
});
fs.writeFileSync(process.argv[3]||path,'var DATA='+JSON.stringify(data)+';\n');
