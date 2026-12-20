import fs from 'node:fs'
import db from '../src/catalog.json' with {type:'json'}
import {BattleSimulator,BattleReplay} from '../src/core.ts'
const context=JSON.parse(fs.readFileSync(process.argv[2]||'example.json','utf8'))
const log=new BattleSimulator(db,context).run()
BattleReplay.replay(log.events)
console.log(JSON.stringify(log,null,2))
