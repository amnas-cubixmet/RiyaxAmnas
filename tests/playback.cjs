// Optional Playwright check. The website build does not include test code.
const assert = require('node:assert/strict');

async function check(browser, url, reducedMotion) {
  const page = await browser.newPage({
    viewport: {width: 375, height: 667}, isMobile: true, hasTouch: true, reducedMotion
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', res => { if (res.status() >= 400) errors.push(res.url()); });
  await page.addInitScript(() => {
    window.cues = [];
    window.printsSeen = new Set();
    window.filmSound = 0;
    window.lowestMusic = 1;
    window.pauses = 0;
    document.addEventListener('pause', event => {
      if (event.target.tagName === 'AUDIO') window.pauses++;
    }, true);
    new MutationObserver(() => {
      const scene = document.querySelector('#cinema')?.dataset.scene;
      if (scene && scene !== window.cues.at(-1)?.[0]) window.cues.push([scene, performance.now()]);
      if (scene === 'photos') {
        window.printsSeen.add(document.querySelector('[data-slot="front"] img').src);
      }
    }).observe(document, {subtree: true, attributes: true, attributeFilter: ['data-scene', 'data-slot']});

    // Probe the music and film gains without connecting a second output.
    const audio = (window.AudioContext || window.webkitAudioContext).prototype;
    const gain = audio.createGain;
    const buses = [];
    audio.createGain = function () {
      const node = gain.call(this);
      buses.push(node);
      if (buses.length === 3) {
        const monitor = this.createAnalyser();
        const sample = new Float32Array(monitor.fftSize);
        node.connect(monitor);
        setInterval(() => {
          monitor.getFloatTimeDomainData(sample);
          window.filmSound = Math.max(window.filmSound, ...sample);
          window.filmLevel = node.gain.value;
          window.musicLevel = buses[1].gain.value;
          window.lowestMusic = Math.min(window.lowestMusic, buses[1].gain.value);
        }, 80);
      }
      return node;
    };
  });
  try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    const start = page.getByRole('button', {name: 'Touch to Begin'});
    await start.waitFor();
    assert.ok(await page.evaluate(() => {
      window.song = document.querySelector('audio');
      document.addEventListener('click', () => { window.tapped = performance.now(); }, {capture: true, once: true});
      return song.paused && song.loop && !song.controls && document.getAnimations().length > 0;
    }));
    await start.tap();
    await page.waitForFunction(() => !song.paused && song.currentTime > 0, null, {timeout: 8000});
    await page.waitForFunction(() => document.querySelector('#bloom .ready'));
    await page.waitForFunction(() => window.filmSound > .01, null, {timeout: 90000});
    const result = await page.evaluate(() => ({
      cues, count: printsSeen.size, lowestMusic, pauses,
      elapsed: cues[0][1] - tapped,
      persistent: song === document.querySelector('audio') && !song.paused && song.currentTime > 30,
      inline: document.querySelector('.playing video').playsInline,
      controls: document.querySelectorAll('button:not(#film-sound), [controls]').length,
      overflow: document.documentElement.scrollWidth > innerWidth
    }));
    assert.deepEqual(errors, []);
    assert.deepEqual(result.cues.map(([name]) => name), [
      'bloom', 'names', 'walk', 'wish', 'future', 'preview', 'finale', 'photos', 'videos'
    ]);
    assert.ok(result.elapsed >= 0 && result.elapsed < 500);
    assert.ok(Math.abs(result.cues[1][1] - result.cues[0][1] - 10000) < 500);
    assert.equal(result.count, 3);
    assert.ok(result.persistent && result.inline && result.lowestMusic < .2 && !result.pauses);
    assert.ok(!result.controls && !result.overflow);
    const speaker = page.getByRole('button', { name: 'Video sound' });
    await speaker.waitFor();
    assert.equal(await speaker.getAttribute('aria-pressed'), 'true');
    const tapSpeaker = async () => {
      const box = await speaker.boundingBox();
      assert.ok(box && box.width >= 44 && box.height >= 44);
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    };
    const before = await page.evaluate(() => song.currentTime);
    await tapSpeaker();
    await page.waitForFunction(() => window.filmLevel < .001 && window.musicLevel > .35, null, {timeout: 4000});
    assert.equal(await speaker.getAttribute('aria-pressed'), 'false');
    await tapSpeaker();
    await page.waitForFunction(() => window.filmLevel > .5, null, {timeout: 4000});
    assert.ok(await page.evaluate(t => !window.pauses && !song.paused && song.currentTime > t, before));
    console.log('Playback passed', reducedMotion);
  } finally {
    await page.close();
  }
}

module.exports = check;
if (require.main === module) {
  const [engine = 'chromium', motion = 'no-preference', url = 'http://localhost:8000/'] = process.argv.slice(2);
  require('playwright')[engine].launch().then(async browser => {
    try { await check(browser, url, motion); }
    finally { await browser.close(); }
  }).catch(error => { console.error(error); process.exitCode = 1; });
}
