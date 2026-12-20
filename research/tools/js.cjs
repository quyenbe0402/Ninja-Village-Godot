const fs=require('fs'),acorn=require('internal/deps/acorn/acorn/dist/acorn'),src=fs.readFileSync('work/A-code/main.min.js','utf8'),ast=acorn.parse(src,{ecmaVersion:'latest'}),rows=[];
const cut=n=>src.slice(n.start,n.end);
function walk(node,scope=''){
 if(!node||typeof node!=='object')return;
 if(node.type==='VariableDeclarator'&&node.id)scope=cut(node.id);
 if(node.type==='AssignmentExpression'&&node.right.type==='FunctionExpression'){
 const name=scope+'::'+cut(node.left);
 rows.push([node.start,node.end,name,cut(node).replace(/[\t\r\n]/g,' ')]);
 }
 for(const k in node)if(typeof node[k]==='object')walk(node[k],scope);
}
walk(ast);fs.writeFileSync('work/js.tsv',rows.map(r=>r.join('\t')).join('\n'));
fs.writeFileSync('evidence/A-methods.tsv',rows.map(r=>r.slice(0,3).join('\t')).join('\n'));
fs.writeFileSync('evidence/A-battle.tsv',rows.filter(r=>/GroupSkillUtil|calculateFight|NinjiaUpgradeWindow|^StringUtil.*addPlayer|battle|^fight|buff|nattack|nattackgrowth|ndefense|groupSkill|\.bce\b|\.atkGrowth|eattack|ActivationSkill/i.test(r[2]+' '+r[3])).map(r=>r.join('\t')).join('\n'));
let hits=[];
for(const re of [/_battleCourse=/g,/_fightResult=parseInt/g,/\.bce\b/g,/\.nattackgrowing/g,/\.eattackgrowing/g,/\.ndefensegrowing/g,/\.edefensegrowing/g,/new BattleScreen\(i,n\)/g,/\.getServerData\(\),i=JSON\.parse\(t\),n=0;n=this.taskInfo/g]){
 for (const m of src.matchAll(re)){let a=m.index-75,b=m.index+160;hits.push([m.index,a,b,src.slice(a,b)].join('\t'))}
}
fs.writeFileSync('evidence/A-context.tsv',hits.join('\n')+'\n')
