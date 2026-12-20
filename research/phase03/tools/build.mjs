import fs from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {SkillRegistry} from '../src/rules.ts'
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p))
const data=json('src/catalog.json'),atlas=json('app/atlas.json')
const names=[],parts=[]
for(const file of ['stats','rules','core']){
    const js=stripTypeScriptTypes(read('src/'+file+'.ts')).replace(/^import .*$/gm,'')
    names.push(...Array.from(js.matchAll(/^export (?:class|function|const) (\w+)/gm),m=>m[1]))
    parts.push(js.replace(/^export /gm,''))
}
fs.writeFileSync('app/core.js','var Battle=(()=>{"use strict";\n'+parts.join('\n')+'\nreturn {'+names.join(',')+'};})();\n')
fs.writeFileSync('app/data.js','var A='+JSON.stringify(data)+';\nvar ART='+JSON.stringify(atlas)+';\n')
const rows=SkillRegistry.coverage(data),summary={}
for(const r of rows)summary[r.status]=(summary[r.status]||0)+1
fs.writeFileSync('SKILL_IMPLEMENTATION_COVERAGE.json',JSON.stringify({summary,rows},null,2)+'\n')
console.log(summary)
