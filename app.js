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
const filmSound = document.getElementById('film-toggle').content.querySelector('button');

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

// The silent movie and the static frames come from the same 3D render.
// Never wait for playback permission or restart the bud when a movie stalls.
function beginBloom() {
  const start = clock();
  cinema.dataset.screen = 'loading';
  cinema.dataset.scene = 'bloom';
  invitation.inert = true;
  setTimeout(() => invitation.remove(), 520);
  const surface = bloom.querySelector('.rose');
  const video = surface.querySelector('video');
  const canvas = surface.querySelector('canvas');
  const sheet = document.getElementById('rose-frames');
  let drawing, lastFrame = 0;
  let active = true;

  function draw(index, opacity) {
    const size = canvas.width;
    drawing.globalAlpha = opacity;
    drawing.drawImage(sheet, index % 8 * size, Math.floor(index / 8) * size,
      size, size, 0, 0, size, size);
  }

  function useAnimatedImage() {
    const image = document.getElementById('animation').content.querySelector('img').cloneNode();
    image.onload = () => image.classList.add('ready');
    surface.append(image);
  }

  // A 'playing' event can precede a frozen first frame in mobile WebKit.
  // Check the picture throughout the bloom, including after returning to the tab.
  function observeFrame(_, frame) {
    lastFrame = frame.mediaTime;
    if (active) video.requestVideoFrameCallback(observeFrame);
  }

  function paint() {
    const elapsed = clock() - start;
    if (!active || state.hiddenAt !== null) return;
    const time = video.requestVideoFrameCallback ? lastFrame : video.currentTime;
    if (time > 0 && Math.abs(time * 1000 - elapsed) < 420) {
      video.classList.add('ready');
      canvas.classList.remove('ready');
      return;
    }
    if (elapsed < 260 || !sheet.complete) return;
    if (!drawing) drawing = canvas.getContext('2d', { alpha: false });
    if (!sheet.naturalWidth || !drawing) {
      clearInterval(frameTimer);
      useAnimatedImage();
      return;
    }
    // Blend neighbouring frames at the current foreground time. Static
    // images still work when the OS blocks autoplay or animated WebP.
    const frame = Math.min(47, elapsed * 24 / 5000);
    const left = Math.floor(frame);
    draw(left, 1);
    if (left < 47) draw(left + 1, frame - left);
    canvas.classList.add('ready');
  }

  video.muted = true;
  video.requestVideoFrameCallback?.(observeFrame);
  video.addEventListener('playing', () => {
    video.classList.add('ready');
    const elapsed = (clock() - start) / 1000;
    if (elapsed < 9.8 && elapsed - video.currentTime > .35) video.currentTime = elapsed;
  }, { once: true });
  video.play().catch(() => {}); // paint() covers rejected and pending play requests.
  // The animation frame queue can be throttled for seconds on mobile.
  // Sample the clock on a bounded timer so a late frame never adds delay.
  const frameTimer = setInterval(paint, 1000 / (lightDevice ? 15 : 24));
  schedule(10000 - (clock() - start), () => {
    active = false;
    clearInterval(frameTimer);
    cinema.dataset.screen = 'intro';
    setTimeout(() => { bloom.remove(); document.getElementById('petals').remove(); }, 1300);
    showLine(0);
  });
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
    filmSound.remove();
    retire(state.active);
    state.active = null;
    showStage('photos');
    preload(0);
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

// The preference follows the entire reel, including retries and later loops.
// The soundtrack has a separate output and is never muted by this button.
function reflectSound(clip) {
  const audible = state.videoSound && !clip.requiresTap;
  filmSound.setAttribute('aria-pressed', String(audible));
  filmSound.title = audible ? 'Mute video sound' : 'Enable video sound';
}

filmSound.addEventListener('click', () => {
  const clip = state.active;
  if (!clip || !clip.frame.contains(filmSound)) return;
  state.videoSound = clip.requiresTap || !state.videoSound;
  clip.requiresTap = false;
  reflectSound(clip);
  // The alternate decoded track always needs muted native pictures.
  clip.video.muted = !state.videoSound || !!clip.buffer;
  if (!state.videoSound) {
    soundtrack.stopClip();
  } else {
    soundtrack.resume();
    if (!clip.video.paused && !clip.video.ended) {
      soundtrack.mix(clip);
      soundtrack.syncTrack(clip);
    }
  }
});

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
    if (video.hasAttribute('data-silent')) filmSound.remove();
    else {
      reflectSound(clip);
      frame.append(filmSound);
    }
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
  if (cinema.dataset.screen === 'loading') bloom.querySelector('video')?.pause();
  state.active?.video.pause();
}

function resume() {
  if (state.hiddenAt === null || document.hidden) return;
  state.suspended += performance.now() - state.hiddenAt;
  state.hiddenAt = null;
  cinema.classList.remove('suspended');
  soundtrack.resume();
  if (cinema.dataset.screen === 'loading') bloom.querySelector('video')?.play().catch(() => {});
  if (state.active) state.active.play();
  else state.pending?.check();
}

document.addEventListener('visibilitychange', () => document.hidden ? suspend() : resume());
window.addEventListener('pagehide', suspend);
window.addEventListener('pageshow', resume);

addDetails();
intro.querySelectorAll('.names, .line, .promise').forEach(letter);
// Both media elements must start in this gesture, even on a very early tap.
invitation.addEventListener('click', () => {
  beginBloom();
  soundtrack.start();
}, { once: true });
