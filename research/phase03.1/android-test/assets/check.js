// Loaded only by the separately signed instrumentation package.
(() => {
    const report = window.battleCheck = {status: 'running', step: 'setup', runs: [], pssKiB: []}
    if (window.addEventListener) {
        const originalPaint = paint
        paint = now => {
            try { originalPaint(now) }
            catch (e) { report.jsError = e.stack || String(e) }
        }
        window.addEventListener('error', event => {
            report.jsError = event.error?.stack || event.message
        })
        window.addEventListener('unhandledrejection', event => {
            report.jsError = String(event.reason)
        })
    }
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
    const assert = (ok, msg) => { if (!ok) throw Error(msg) }
    async function until(test, limit, label) {
        const stop = performance.now() + limit
        while (!test()) {
            assert(!report.jsError, report.jsError)
            assert(!$('error').textContent, $('error').textContent)
            assert(performance.now() < stop, label)
            await sleep(100)
        }
    }
    const click = id => {
        assert(!$(id).disabled, 'Disabled: ' + id)
        $(id).click()
    }
    const pss = label => {
        assert(window.hostPssKiB > 0, 'No Activity PSS sample')
        report.pssKiB.push({label, value: window.hostPssKiB})
    }
    async function run(seed, power, events, draws) {
        report.step = 'load ' + seed
        click('reset')
        $('seed').value = seed
        click('go')
        await until(() => player && player.time > 0, 12000, 'No animation')
        const entry = {seed, fps: [], restarts: 0}
        report.runs.push(entry)
        const original = JSON.stringify(log)
        const end = log.events[log.events.length - 1].after
        Object.assign(entry, {power: end.d[0].power, winner: log.result.winner, rounds: log.result.rounds,
            events: log.events.length, draws: log.draws.length, images: Object.keys(images).length})
        assert(log.seed === seed && log.policy.mode === 'strict' && entry.winner === 'd' &&
            entry.rounds === 5 && entry.events === events && entry.draws === draws &&
            !end.a.length && end.d.length === 1 && end.d[0].instance === 102 && entry.power === power,
            'Battle result mismatch')
        assert(requiredImages(player.data).every(k => images[k].naturalWidth > 0), 'Missing image')
        assert(player.events.some(e => e.before.d.some(c => c.template === 114)), 'Missing stand')
        if (seed === 42) assert(player.events.some(e => e.fx === '40009_play'), 'Missing beast 9')
        report.step = 'play ' + seed
        if (seed === 106) {
            click('pause')
            const pausedAt = player.time
            await sleep(350)
            assert(player.paused && player.time === pausedAt, 'Pause')
            click('pause')
        }
        // Record each new sampling window once, even if the rounded FPS repeats.
        let seen = -1
        await until(() => {
            const fps = parseFloat($('metrics').textContent)
            if (fps > 0 && sampleStart !== seen) {
                entry.fps.push(fps)
                seen = sampleStart
            }
            return $('pause').disabled
        }, 35000, 'Playback did not finish')
        assert(entry.fps.length && $('title').textContent === 'Defense wins', 'Missing FPS or result')
        pss('end ' + seed)
        report.step = 'controls ' + seed
        click('logbtn')
        assert($('details').open && $('events').children.length === events, 'Journal')
        click('logbtn')
        for (let i = 0; i < 3; i++) {
            click('restart')
            click('speed')
            assert(player.speed === [2, 4, 1][i], 'Speed')
            await until(() => !$('pause').disabled && player.time > 0, 3000, 'Restart')
            if (cv.getBoundingClientRect) {
                assert(cv.getBoundingClientRect().top >= 0, 'Clipped canvas after restart')
            }
            await sleep(900)
            click('skip')
            await until(() => $('pause').disabled, 3000, 'Skip')
            assert($('title').textContent === 'Defense wins' && original === JSON.stringify(log), 'Replay changed')
            entry.restarts++
        }
        pss('restarts ' + seed)
        click('back')
        assert(!player && !$('setup').hidden, 'Back')
    }
    async function check() {
        await until(() => window.hostPssKiB > 0, 6000, 'PSS unavailable')
        pss('setup')
        report.unlock=[]
        const levelInput=document.querySelector('.unit input[type=number]')
        const summary=document.querySelector('.unit summary')
        for(const level of [1,29,30,60]){
            levelInput.value=level
            levelInput.dispatchEvent(new Event('input',{bubbles:true}))
            const locked=summary.textContent.includes('Khóa')
            const ninja={instance:1,template:21,level,gear:[60]}
            const match=new Battle.BattleSimulator(A,{seed:1,script:[0,0],
                a:{members:[ninja]},d:{members:[{instance:2,template:1,level:1}]}}).run()
            const used=match.events.some(e=>e.kind==='skill'&&e.id===50116)
            assert(locked===(level<30)&&used===!locked&&match.draws.length===(locked?1:2),'Unlock '+level)
            report.unlock.push({level,locked,used,draws:match.draws.length})
        }
        await run(106, 532, 22, 19)
        await run(42, 44, 24, 20)
        report.step = 'done'
        report.status = 'ok'
    }
    check().catch(e => {
        report.error = String(e)
        report.hidden = !!document.hidden
        report.lastFrame = last
        report.status = 'failed'
    })
})()
