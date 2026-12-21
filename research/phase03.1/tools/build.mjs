import fs from 'node:fs'
import {compile} from './compile-skills.mjs'
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p))
const data=json('src/catalog.json')
compile(data)
