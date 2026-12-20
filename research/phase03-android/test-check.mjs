// Reuse the Phase 03 DOM fixture without changing the reviewed test files.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {test} from 'node:test'
process.chdir(fileURLToPath(new URL('../phase03/', import.meta.url)))
const text = path => fs.readFileSync(path === 'app/ui.js' ? '../phase03-android/runtime/ui.js' : path, 'utf8')
const html = text('app/index.html')
const fixture = text('tests/app.mjs').split("test('setup,")[0]
const load = vm.runInNewContext('(' + fixture.slice(fixture.indexOf('function load()')) + ')',
    {vm,assert,text,html,fs})
async function simulate(change = '') {
    const app = load()
    app.eval(`
        let now = 0, tasks = []
        const performance = {now: () => now}
        const setTimeout = (fn, ms) => tasks.push({fn, at: now + ms})
        window.hostPssKiB = 36000
        ctx.scale = (x,y) => {
            if ((x !== 1 && x !== -1) || y !== 1) throw Error('Invalid Canvas scale')
        }
        Object.defineProperty(Image.prototype, 'naturalWidth', {configurable:true,get(){return this.width}})
        for (const id of ['reset','go','pause','logbtn','skip','restart','speed','back'])
            $(id).click = () => $(id).onclick()
        ${change}
    `)
    app.eval(text('../phase03-android/assets/check.js'))
    const report = app.eval('window.battleCheck')
    for (let ms=20; ms<=90000 && report.status==='running'; ms+=20) {
        app.tick(ms)
        app.eval('now+=20; while(tasks.length && tasks[0].at<=now)tasks.shift().fn()')
        await new Promise(resolve => setImmediate(resolve))
    }
    return JSON.parse(JSON.stringify(report))
}
test('both seeds, controls and six restarts with simulated clock', async () => {
    const report = await simulate()
    assert.equal(report.status, 'ok', JSON.stringify(report))
    assert.deepEqual(report.runs.map(r => [r.seed, r.power, r.restarts]), [[106,532,3],[42,44,3]])
    assert.equal(report.pssKiB.length,5)
})
test('reject a missing image', async () => {
    const report = await simulate("Object.defineProperty(Image.prototype,'naturalWidth',{get(){return 0}})")
    assert.equal(report.status,'failed')
    assert.match(report.error,/Missing image/)
})
test('reject a broken replay control', async () => {
    const report = await simulate("$('speed').click=()=>{}")
    assert.equal(report.status,'failed')
    assert.match(report.error,/Speed/)
})
