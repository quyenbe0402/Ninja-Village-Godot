import fs from 'node:fs'
import {SkillRegistry} from '../src/rules.ts'
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p))
const data=json('src/catalog.json')
const rows=SkillRegistry.coverage(data),summary={}
for(const r of rows)summary[r.status]=(summary[r.status]||0)+1
fs.writeFileSync('SKILL_IMPLEMENTATION_COVERAGE.json',JSON.stringify({summary,rows},null,2)+'\n')
console.log(summary)
