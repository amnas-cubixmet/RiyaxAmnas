// Optional Playwright check. The website build does not include test code.
const assert = require('node:assert/strict');

async function check(browser, url, reducedMotion, network = 'normal') {
  const page = await browser.newPage({
    viewport: {width: 375, height: 667}, isMobile: true, hasTouch: true, reducedMotion
  });
  const errors = [];
  if (network === 'slow') await page.route('**/assets/**', async route => {
    await new Promise(resolve => setTimeout(resolve, 1800));
    await route.continue();
  });
  if (network === 'fallback') await page.route('**/assets/bloom.mp4', route => route.abort());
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
      if (scene && scene !== 'welcome' && scene !== window.cues.at(-1)?.[0]) window.cues.push([scene, performance.now()]);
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
    if (network === 'slow') assert.equal(await start.isVisible(), false);
    await start.waitFor({timeout: 120000});
    assert.equal(await page.locator('#cinema').getAttribute('data-opening'), 'ready');
    assert.ok(await page.locator('#opening-bud').evaluate(img => img.complete && img.naturalWidth > 0));
    assert.ok(await page.evaluate(() => {
      window.song = document.querySelector('audio');
      document.addEventListener('click', () => { window.tapped = performance.now(); }, {capture: true, once: true});
      return song.paused && song.loop && !song.controls && document.getAnimations().length > 0;
    }));
    await start.tap();
    await page.waitForFunction(() => !song.paused && song.currentTime > 0, null, {timeout: 8000});
    await page.waitForFunction(() => document.querySelector('#cinema').dataset.scene === 'bloom');
    await start.waitFor({state: 'hidden', timeout: 3000});
    await page.waitForFunction(() => document.querySelector('#cinema').dataset.bloomComplete === 'true', null, {timeout: 40000});
    if (network === 'fallback') assert.equal(await page.locator('#cinema').getAttribute('data-bloom-renderer'), 'frames');
    await page.waitForFunction(() => window.filmSound > .01, null, {timeout: 90000});
    const result = await page.evaluate(() => ({
      cues, count: printsSeen.size, lowestMusic, pauses,
      elapsed: cues[0][1] - tapped,
      persistent: song === document.querySelector('audio') && !song.paused && song.currentTime > 30,
      inline: document.querySelector('.playing video').playsInline,
      controls: document.querySelectorAll('button, [controls]').length,
      overflow: document.documentElement.scrollWidth > innerWidth
    }));
    assert.deepEqual(errors, []);
    assert.deepEqual(result.cues.map(([name]) => name), [
      'bloom', 'names', 'walk', 'wish', 'future', 'preview', 'finale', 'photos', 'videos'
    ]);
    assert.ok(result.elapsed >= 0 && result.elapsed < 500);
    assert.ok(result.cues[1][1] - result.cues[0][1] >= 9700);
    assert.equal(result.count, 3);
    assert.ok(result.persistent && result.inline && result.lowestMusic < .2 && !result.pauses);
    assert.ok(!result.controls && !result.overflow);
    await page.waitForFunction(() => window.cues.filter(cue => cue[0] === 'photos').length >= 2,
      null, {timeout: 240000});
    assert.ok(await page.evaluate(() => !song.paused && song.loop && document.querySelectorAll('button,[controls]').length === 0));
    console.log('Playback and memory loop passed', reducedMotion, network);
  } finally {
    await page.close();
  }
}

module.exports = check;
if (require.main === module) {
  const [engine = 'chromium', motion = 'no-preference', url = 'http://localhost:8000/', network = 'normal'] = process.argv.slice(2);
  require('playwright')[engine].launch().then(async browser => {
    try { await check(browser, url, motion, network); }
    finally { await browser.close(); }
  }).catch(error => { console.error(error); process.exitCode = 1; });
}
