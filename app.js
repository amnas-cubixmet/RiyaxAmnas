'use strict';

const cinema = document.getElementById('cinema');
const intro = document.getElementById('intro');
const invitation = document.getElementById('invitation');
const bloom = document.getElementById('bloom');
const soundtrack = createSoundtrack(document.getElementById('score'));
const photos = document.getElementById('photos');
const prints = [...photos.querySelectorAll('.print')];
const films = document.getElementById('films');
const clips = [...document.getElementById('reel').content.children];
const score = document.getElementById('score');
const roseVideo = bloom.querySelector('video');
const roseSheet = document.getElementById('rose-frames');
const status = document.getElementById('opening-status');
let opening = null, started = false, resumeBloom = null, pauseBloom = null;

const lightDevice = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4 ||
  navigator.connection?.saveData;
const state = { hiddenAt: document.hidden ? performance.now() : null, suspended: 0,
  active: null, queued: null, pending: null, videoSound: true };
const clock = () => (state.hiddenAt ?? performance.now()) - state.suspended;

// A single pending scene cue counts only time in the foreground.
function schedule(ms, run) {
  clearTimeout(state.pending?.timer);
  const cue = { at: clock() + ms, run };
  state.pending = cue;
  function check() {
    if (state.pending !== cue || state.hiddenAt !== null || document.hidden) return;
    const remaining = cue.at - clock();
    if (remaining > 0) cue.timer = setTimeout(check, Math.ceil(remaining));
    else {
      state.pending = null;
      run();
    }
  }
  cue.check = check;
  check();
}

function addDetails() {
  const ink = document.getElementById('ink').content;
  for (const print of prints) print.querySelector('.caption').append(ink.cloneNode(true));
  if (lightDevice) cinema.classList.add('light');
  const lights = document.getElementById('lights');
  const motes = document.querySelector('.motes');
  const dust = document.createElement('span');
  dust.className = 'dust';
  invitation.append(dust);
  const heartShape = document.getElementById('heart').content;
  const positions = [
    [7, 49], [14, 26], [24, 82], [42, 44], [60, 15], [64, 81],
    [84, 21], [94, 60], [8, 81], [27, 55], [47, 91], [53, 8],
    [70, 31], [56, 67], [90, 86], [95, 41], [34, 11], [18, 66],
    [71, 94], [5, 19], [73, 10], [39, 72], [62, 51], [14, 93],
    [33, 35], [79, 69], [24, 16], [56, 38], [86, 35], [9, 63],
  ];
  positions.slice(0, lightDevice ? 13 : positions.length).forEach(([left, top], i) => {
    const light = document.createElement('i');
    const heart = i < 8;
    if (heart) {
      light.className = 'heart';
      light.append(heartShape.cloneNode(true));
    }
    light.style.left = left + '%';
    light.style.top = top + '%';
    light.style.setProperty('--size', (heart ? 9 + i % 5 : 2 + i % 3) + 'px');
    light.style.setProperty('--period', 9 + i % 8 + 's');
    light.style.setProperty('--delay', -((i * 3.7 + 3) % 13) + 's');
    lights.append(light);

    const mote = light.cloneNode();
    mote.className = '';
    const size = (i + 1) % 7 === 0 ? 92 : (i + 1) % 4 === 0 ? 13 : 2;
    mote.style.setProperty('--size', size + (i % 3) + 'px');
    motes.append(mote);
    dust.append(mote.cloneNode());
  });
  const petals = document.getElementById('petals');
  const shape = document.getElementById('petal').content;
  [6, 89, 24, 78, 96, 15, 67, 33, 3, 85].slice(0, lightDevice ? 4 : 10).forEach((left, i) => {
    const petal = document.createElement('i');
    petal.append(shape.cloneNode(true));
    const id = 'petal-' + i;
    petal.querySelector('radialGradient').id = id;
    petal.querySelector('path').setAttribute('fill', 'url(#' + id + ')');
    petal.style.setProperty('--left', left + '%');
    petal.style.setProperty('--rest', (i * 31 + 7) % 91 + '%');
    petal.style.setProperty('--width', 'clamp(16px, ' + (1.6 + i % 3) + 'vw, ' + (21 + 12 * (i % 3)) + 'px)');
    petal.style.setProperty('--period', (14 + i % 6) + 's');
    petal.style.setProperty('--delay', -((.14 + (i * .39) % .83) * (14 + i % 6)) + 's');
    petals.append(petal);
  });
}

// Keep Malayalam combining marks and conjuncts in the same reveal unit.
// On older engines, reveal intact words rather than breaking a glyph.
function letter(text) {
  const segmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(text.lang || 'en', { granularity: 'grapheme' }) : null;
  const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  const glyphs = [];
  text.setAttribute('aria-label', text.textContent.trim());
  for (const node of nodes) {
    const fragment = document.createDocumentFragment();
    for (const word of node.data.split(/(\s+)/)) {
      if (!word.trim()) { fragment.append(word); continue; }
      const group = document.createElement('span');
      group.className = 'word';
      group.setAttribute('aria-hidden', 'true');
      const parts = segmenter ? Array.from(segmenter.segment(word), p => p.segment) : [word];
      for (const part of parts) {
        const glyph = document.createElement('span');
        glyph.className = 'glyph';
        glyph.textContent = part;
        group.append(glyph);
        glyphs.push(glyph);
      }
      fragment.append(group);
    }
    node.replaceWith(fragment);
  }
  glyphs.forEach((glyph, i) => glyph.style.animationDelay =
    (i * Math.min(98, 1450 / glyphs.length) + (text.classList.contains('promise') ? 1150 : 120)) + 'ms');
}

function lightCue() {
  const veil = document.querySelector('.veil');
  if (!veil.animate) return;
  veil.getAnimations?.().forEach(effect => effect.cancel());
  veil.animate([{ opacity: 1 }, { opacity: .84, offset: .24 }, { opacity: 1 }], {
    duration: 1550, easing: 'ease-in-out'
  });
}

// The invitation is independent of optional media downloads. Mobile Safari
// may withhold media decode events until the first gesture.
function mediaReady(media, level, timeout = 25000) {
  return new Promise((resolve, reject) => {
    const events = ['loadedmetadata', 'loadeddata', 'canplay', 'progress'];
    const poll = setInterval(check, 200);
    const timer = setTimeout(() => finish(new Error('Media readiness timeout')), timeout);
    function finish(error) {
      clearTimeout(timer);
      clearInterval(poll);
      events.forEach(event => media.removeEventListener(event, check));
      media.removeEventListener('error', fail);
      error ? reject(error) : resolve();
    }
    function check() { if (media.readyState >= level) finish(); }
    function fail() { finish(new Error('Media unavailable')); }
    events.forEach(event => media.addEventListener(event, check));
    media.addEventListener('error', fail);
    check();
  });
}
async function decodedImage(image) {
  if (image.decode) {
    try { await image.decode(); } catch { if (!image.naturalWidth) throw new Error('Image unavailable'); }
  } else if (!image.complete) {
    await new Promise((resolve, reject) => {
      image.addEventListener('load', resolve, {once: true});
      image.addEventListener('error', reject, {once: true});
    });
  }
  if (!image.naturalWidth) throw new Error('Image unavailable');
}
let rosePreparation;
function prepareOpening() {
  const drawing = bloom.querySelector('canvas').getContext('2d', {alpha: false});
  opening = {filmOK: false, sheetOK: false, drawing};
  const markReady = () => { cinema.dataset.opening = 'ready'; };
  // Use the native media URL, not a blob URL. iOS may defer native
  // media decoding; the fully decoded image sheet is independent of it.
  roseVideo.preload = 'auto';
  const film = mediaReady(roseVideo, 2).then(() => {
    if (!Number.isFinite(roseVideo.duration) || Math.abs(roseVideo.duration - 10) > .25)
      throw new Error('Invalid rose duration');
    opening.filmOK = true;
    markReady();
  });
  const sheet = decodedImage(roseSheet).then(() => {
    if (!drawing || roseSheet.naturalWidth !== 3200 || roseSheet.naturalHeight !== 2400)
      throw new Error('Invalid frame sheet');
    drawing.drawImage(roseSheet, 0, 0, 400, 400, 0, 0, 400, 400);
    opening.sheetOK = true;
    markReady();
  });
  rosePreparation = Promise.any([film, sheet]);
  rosePreparation.catch(() => {});
  // These assets warm independently, never hiding or locking the invitation.
  Promise.allSettled([
    decodedImage(document.getElementById('opening-bud')),
    decodedImage(document.querySelector('.backdrop')),
    ...Array.from(photos.querySelectorAll('img'), decodedImage),
    document.fonts?.ready
  ]);
  preload(0);
}
async function startOpening() {
  if (started) return;
  started = true;
  invitation.disabled = true;
  soundtrack.start(); // synchronous, within the original user gesture
  if (opening.filmOK || opening.sheetOK) {
    beginBloom();
    return;
  }
  cinema.dataset.opening = 'waiting';
  // Keep the original welcome design visible while a slow connection
  // finishes the rose. No second tap is needed on the successful path.
  status.hidden = false;
  status.textContent = 'Preparing the rose…';
  try {
    await rosePreparation;
    status.hidden = true;
    beginBloom();
  } catch {
    started = false;
    cinema.dataset.opening = 'unavailable';
    status.textContent = 'Rose could not load. Touch to retry.';
    invitation.disabled = false;
    roseVideo.load();
    roseSheet.src = 'assets/rose-frames.webp';
    prepareOpening();
  }
}

// A decoded video is the primary 3D render. If playback fails, the decoded
// frame sheet continues at the actual displayed progress, not wall-clock time.
function beginBloom() {
  cinema.dataset.screen = 'loading';
  cinema.dataset.scene = 'bloom';
  invitation.inert = true;
  invitation.disabled = true;
  setTimeout(() => invitation.remove(), 520);
  const video = roseVideo, canvas = bloom.querySelector('canvas');
  const {drawing, filmOK} = opening;
  let active = true, mode = filmOK ? 'film' : 'frames';
  let elapsed = 0, previous = null, raf = 0, lastProgress = performance.now(), presented = 0;
  function finish() {
    if (!active) return;
    active = false;
    cancelAnimationFrame(raf);
    video.pause();
    pauseBloom = resumeBloom = null;
    cinema.dataset.bloomComplete = 'true';
    cinema.dataset.screen = 'intro';
    setTimeout(() => { bloom.remove(); document.getElementById('petals').remove(); }, 1300);
    showLine(0);
  }
  function draw(index, opacity) {
    drawing.globalAlpha = opacity;
    drawing.drawImage(roseSheet, index % 8 * 400, Math.floor(index / 8) * 400,
      400, 400, 0, 0, 400, 400);
  }
  function fallback() {
    if (!active || mode === 'frames') return;
    if (!opening.sheetOK) {
      // With no decoded backup, resume the same film when possible.
      lastProgress = performance.now();
      video.play().catch(() => {});
      return;
    }
    elapsed = Math.max(0, Math.min(10000, presented * 1000));
    mode = 'frames';
    video.pause();
    video.classList.remove('ready');
    previous = null;
    cinema.dataset.bloomRenderer = 'frames';
  }
  function observe(_, frame) {
    if (!active || mode !== 'film') return;
    presented = frame.mediaTime;
    lastProgress = performance.now();
    video.classList.add('ready');
    video.requestVideoFrameCallback(observe);
  }
  function tick(now) {
    if (!active) return;
    if (document.hidden || state.hiddenAt !== null) { previous = null; return; }
    if (mode === 'film') {
      if (!video.requestVideoFrameCallback && video.currentTime > presented) {
        presented = video.currentTime;
        lastProgress = now;
        video.classList.add('ready');
      }
      if (!video.ended && now - lastProgress > 1800) fallback();
    }
    if (mode === 'frames') {
      elapsed = Math.min(10000, elapsed + (previous === null ? 0 : Math.min(100, now - previous)));
      const frame = Math.min(47, elapsed * 24 / 5000);
      const left = Math.floor(frame);
      draw(left, 1);
      if (left < 47) draw(left + 1, frame - left);
      drawing.globalAlpha = 1;
      canvas.classList.add('ready');
      if (elapsed >= 10000) { finish(); return; }
    }
    previous = now;
    raf = requestAnimationFrame(tick);
  }
  video.addEventListener('ended', () => {
    if (mode !== 'film' || !active) return;
    if (document.hidden) return;
    finish();
  }, {once: true});
  video.addEventListener('error', fallback);
  pauseBloom = () => { cancelAnimationFrame(raf); previous = null; video.pause(); };
  resumeBloom = () => {
    if (!active) return;
    previous = null;
    lastProgress = performance.now();
    if (mode === 'film') {
      if (video.ended) { finish(); return; }
      video.play().catch(fallback);
    }
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  };
  cinema.dataset.bloomRenderer = mode;
  if (mode === 'film') {
    video.currentTime = 0;
    video.muted = true;
    video.requestVideoFrameCallback?.(observe);
    video.play().catch(fallback);
  }
  raf = requestAnimationFrame(tick);
}

const story = [
  ['names', 5200], ['walk', 4500], ['wish', 5200],
  ['future', 4150], ['preview', 8000], ['finale', 5700]
];

function showLine(index) {
  intro.querySelector('.active')?.classList.remove('active');
  if (index === story.length) {
    intro.remove();
    cinema.dataset.screen = 'memories';
    showPhoto(0);
    return;
  }
  const [scene, length] = story[index];
  const duration = soundtrack.onBeat(length);
  cinema.dataset.scene = scene;
  const phrase = intro.querySelector('[data-cue="' + scene + '"]');
  if (phrase) {
    phrase.style.setProperty('--duration', duration + 'ms');
    phrase.classList.add('active');
  } else {
    photos.style.setProperty('--duration', duration + 'ms');
  }
  lightCue();
  schedule(duration, () => showLine(index + 1));
}

function showStage(name) {
  cinema.dataset.scene = name;
  photos.setAttribute('aria-hidden', String(name !== 'photos'));
  films.setAttribute('aria-hidden', String(name !== 'videos'));
}

function showPhoto(index) {
  if (index === 0) {
    retire(state.active);
    state.active = null;
    showStage('photos');
    if (!state.queued) preload(0);
  }
  prints.forEach((print, i) => {
    const slot = (i - index + prints.length) % prints.length;
    print.classList.toggle('leaving', index !== 0 && print.dataset.slot === 'front');
    print.dataset.slot = ['front', 'right', 'left'][slot];
    print.setAttribute('aria-hidden', String(i !== index));
  });
  lightCue();
  const last = index === prints.length - 1;
  schedule(soundtrack.onBeat(5000), () => last ? playNext() : showPhoto(index + 1));
}

// Load just the next clip, keeping the previous still visible until the
// new decoder has produced a frame. No timers guess how long a clip is.
function createClip(index) {
  const frame = document.createElement('div');
  const video = clips[index].cloneNode();
  const clip = { frame, video, index, controller: new AbortController() };
  frame.className = video.height > video.width ? 'frame portrait' : 'frame';
  video.muted = !state.videoSound;
  video.playsInline = true;
  video.disablePictureInPicture = true;
  video.disableRemotePlayback = true;
  video.preload = 'auto';
  frame.append(video, document.getElementById('ink').content.cloneNode(true));
  return clip;
}

function preload(index) {
  if (state.queued) retire(state.queued);
  const clip = createClip(index);
  state.queued = clip;
  clip.video.load();
  if (state.videoSound) soundtrack.prepare(clip);
}

function retire(clip) {
  if (!clip) return;
  clip.controller.abort();
  const { frame, video } = clip;
  video.pause();
  clip.mediaNode?.disconnect();
  clip.level?.disconnect();
  clip.buffer = null;
  clip.decoding = null;
  frame.classList.remove('playing');
  frame.classList.add('retiring');
  setTimeout(() => {
    video.removeAttribute('src');
    video.load();
    frame.remove();
  }, 900);
}

function playNext(retryAt = null, previous = state.active) {
  const clip = retryAt === null ? state.queued : createClip(state.active.index);
  if (!clip) return;
  if (retryAt === null) state.queued = null;
  const { video, frame, index, controller } = clip;
  state.active = clip;
  video.muted = !state.videoSound;
  const events = { signal: controller.signal };
  const last = index === clips.length - 1;
  let shown = false;
  let done = false;
  function advance() {
    if (done || state.active !== clip) return;
    done = true;
    clearTimeout(state.pending?.timer);
    state.pending = null;
    soundtrack.stopClip();
    if (!shown) retire(previous);
    if (last) showPhoto(0);
    else {
      if (!state.queued) preload(index + 1);
      playNext();
    }
  }
  // WebKit can abandon a detached preload before it delivers a first
  // frame. Keep the last visible picture until a fresh decoder is ready.
  function recover() {
    if (done || state.active !== clip) return;
    if (retryAt !== null) return advance();
    const position = video.currentTime;
    done = true;
    controller.abort();
    video.pause();
    soundtrack.stopClip();
    if (!shown) retire(clip);
    playNext(position, shown ? clip : previous);
  }
  function watch(stalled = 0) {
    if (done) return;
    // On some decoders the last audio packet precedes the last video
    // frame and no ended event arrives. Never skip a moving picture.
    const position = video.currentTime;
    schedule(2000, () => {
      if (video.ended) return advance();
      if (Math.abs(video.currentTime - position) > .01) return watch();
      if ((position > 0 && video.duration - position < 2) || stalled >= 9) return advance();
      if (stalled >= (shown ? 1 : 2) && retryAt === null) return recover();
      watch(stalled + 1);
    });
  }
  function playing() {
    if (state.active !== clip || done || document.hidden) return;
    clearTimeout(state.pending?.timer);
    state.pending = null;
    if (state.videoSound && !clip.requiresTap) {
      soundtrack.mix(clip);
      soundtrack.syncTrack(clip);
    }
    watch();
    if (shown) return;
    shown = true;
    showStage('videos');
    frame.classList.add('playing');
    lightCue();
    retire(previous);
    if (!last && !state.queued) preload(index + 1);
  }
  video.addEventListener('playing', playing, events);
  video.addEventListener('ended', advance, events);
  video.addEventListener('waiting', () => {
    soundtrack.stopClip();
    watch();
  }, events);
  video.addEventListener('error', recover, events);
  video.addEventListener('pause', () => {
    if (!done && state.hiddenAt === null && !document.hidden && !video.ended) {
      soundtrack.stopClip();
      schedule(400, clip.play);
    }
  }, events);
  clip.play = async () => {
    if (state.hiddenAt !== null || document.hidden || done || state.active !== clip) return;
    if (video.ended) return advance();
    if (video.error) return recover();
    watch();
    try {
      await video.play();
    } catch (error) {
      if (state.hiddenAt !== null || document.hidden || done) return;
      if (error.name !== 'NotAllowedError' || video.muted) return recover();
      // Some WebKit policies permit only muted inline pictures. Send the
      // clip's original audio through the context unlocked by the first tap.
      video.muted = true;
      try {
        await soundtrack.separateTrack(clip);
        clip.requiresTap = !clip.buffer;
      } catch {
        // If the audio decoder is unavailable, keep the picture moving.
        // The speaker can still enable native sound in a direct gesture.
        clip.requiresTap = true;
      }
      if (state.hiddenAt !== null || document.hidden || done || controller.signal.aborted) return;
      video.play().catch(recover);
    }
  };
  if (retryAt !== null) {
    video.addEventListener('loadedmetadata', () => {
      if (retryAt > 0 && retryAt < video.duration) video.currentTime = retryAt;
    }, { once: true, signal: controller.signal });
  }
  films.append(frame);
  if (retryAt !== null) video.load();
  soundtrack.attach(clip);
  clip.play();
}

function suspend() {
  if (state.hiddenAt !== null) return;
  state.hiddenAt = performance.now();
  cinema.classList.add('suspended');
  clearTimeout(state.pending?.timer);
  soundtrack.pause();
  pauseBloom?.();
  state.active?.video.pause();
}

function resume() {
  if (state.hiddenAt === null || document.hidden) return;
  state.suspended += performance.now() - state.hiddenAt;
  state.hiddenAt = null;
  cinema.classList.remove('suspended');
  soundtrack.resume();
  resumeBloom?.();
  if (state.active) state.active.play();
  else state.pending?.check();
}

document.addEventListener('visibilitychange', () => document.hidden ? suspend() : resume());
window.addEventListener('pagehide', suspend);
window.addEventListener('pageshow', resume);

addDetails();
intro.querySelectorAll('.names, .line, .promise').forEach(letter);
// The original Touch to Begin screen is visible immediately.
prepareOpening();
invitation.addEventListener('click', startOpening);
