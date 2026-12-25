const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// Exercise the shipped loop with a deterministic animation clock.
const source = fs.readFileSync(path.join(__dirname, "../html_pages/index.js"), "utf8");
const loop = source.slice(source.indexOf("function enableSmoothLoop("),
    source.indexOf("enableSmoothLoop(UserWrapper.GameStarter)"));
for (const androidApp of [true,false]) for (const hz of [15, 20, 24, 30, 60, 90, 120, 144]) {
    if (!androidApp && hz < 30) continue;
    let callback, ticks = 0, draws = 0;
    const runner = {
        intervalReal: 1000 / 60,
        getPaused() { return this.paused; },
        pause() { this.paused = true; },
        runAllGames() { ticks++; if (!this.skipIntermediateDraw) draws++; }
    };
    vm.runInNewContext(loop + "enableSmoothLoop({ GamesRunner: runner });", {
        runner, androidApp, performance: { now: () => 0 },
        window: {
            GameGraphics: {mode:'Cinematic 2.5D'},
            requestAnimationFrame(fn) { callback = fn; return 1; },
            cancelAnimationFrame() { callback = null; }
        }
    });
    ticks = draws = 0;
    for (let frame = 1; frame <= hz * 10; frame++) {
        const jitter = androidApp && hz === 120 && frame > 1 ? (frame % 4 < 2 ? 1 : -1) : 0;
        callback(frame * 1000 / hz + jitter);
        if (androidApp && hz === 120) assert.equal(draws, Math.floor(frame / 2));
    }
    assert.equal(ticks, 600);
    assert.equal(draws, Math.min(hz, 60) * 10);
    if (androidApp && hz === 60) {
        for (let frame = 1; frame <= 30; frame++) {
            callback(10000 + frame * 1000 / 60 + (frame % 2 ? -2 : 2));
            assert.equal(draws, 600 + frame);
        }
        ticks -= 30;
    }
    callback(11000);
    assert.equal(ticks, androidApp ? 604 : 602);
    runner.pause();
    assert.equal(callback, null);
    console.log((androidApp?'Android ':'Desktop ') + hz + " Hz passed");
}
