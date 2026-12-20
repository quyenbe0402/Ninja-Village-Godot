// Optional real browser check. Set PLAYWRIGHT_MODULE to the directory containing playwright if installed outside the project.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {BattleSimulator} from '../src/core.ts'
import db from '../src/catalog.json' with {type:'json'}
import example from '../example.json' with {type:'json'}
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({headless:true})
const errors=[]
try{
    const page=await browser.newPage({viewport:{width:405,height:900},hasTouch:true,offline:true})
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('requestfailed',r=>errors.push(r.url()))
    await page.goto(pathToFileURL(resolve('app/index.html')).href)
    console.log('Chromium',browser.version(),'file:// offline')
    const level=page.locator('.unit input[type=number]').first()
    for(const value of [1,29,30,60]){
        await level.fill(String(value))
        const label=await page.locator('.unit summary').first().innerText()
        assert.equal(label.includes('Khóa · mở ở cấp 30'),value<30)
        console.log('level',value,label)
        if(value===29)await page.screenshot({path:'evidence/browser-lock.png'})
    }
    const trials=[0,1,29,30,42,60,106,107,4294967295].map(seed=>({...example,seed}))
    const side=start=>({members:Array.from({length:14},(_,i)=>({instance:start+i,level:i%2?29:30,template:[108,127,129,101,90][i%5]}))})
    trials.push({seed:431,a:side(1),d:side(101)})
    for(const input of trials){
        const expected=new BattleSimulator(db,input).run()
        const json=await page.evaluate(x=>JSON.stringify(new Battle.BattleSimulator(A,x).run()),input)
        assert.equal(json,JSON.stringify(expected))
        console.log(input.seed,expected.result.rounds,expected.draws.length,createHash('sha256').update(json).digest('hex'))
    }
    for(const [seed,power] of [[106,532],[42,44]]){
        await page.locator('#reset').tap()
        await page.locator('#seed').fill(String(seed))
        await page.locator('#go').tap()
        await page.waitForFunction(()=>player&&player.time>0.55)
        await page.locator('#pause').tap()
        const paused=await page.evaluate(()=>player.paused)
        assert(paused&&(await page.locator('canvas').screenshot()).length>10000)
        await page.screenshot({path:'evidence/browser-'+seed+'.png'})
        await page.locator('#speed').tap()
        await page.locator('#speed').tap()
        await page.locator('#pause').tap()
        await page.waitForFunction(()=>document.getElementById('pause').disabled)
        const actual=await page.evaluate(()=>[log.events.at(-1).after.d[0].power,document.getElementById('title').textContent])
        assert.deepEqual(actual,[power,'Defense wins'])
        await page.locator('#logbtn').tap()
        await page.locator('#logbtn').tap()
        await page.locator('#restart').tap()
        await page.waitForFunction(()=>player.time>0&&player.time<player.duration)
        await page.locator('#skip').tap()
        await page.waitForFunction(()=>document.getElementById('pause').disabled)
        await page.locator('#back').tap()
        console.log('Canvas, controls, full playback and restart',seed,actual)
    }
    assert.deepEqual(errors,[])
    console.log('PASS · no page or resource errors')
}finally{await browser.close()}
