'use strict';

const cinema = document.getElementById('cinema');
const intro = document.getElementById('intro');
const beginning = document.getElementById('beginning');
const modes = document.getElementById('modes');
const photos = document.getElementById('photos');
const prints = [...photos.querySelectorAll('.print')];
const films = document.getElementById('films');
const clips = [...document.getElementById('reel').content.children];
const photoTime = 5000;
let mode = 'auto';
let photoIndex = 0;
let photoTimer;
let currentFilm;
let filmTimer;

function addDetails() {
  const ink = document.getElementById('ink').content;
  for (const print of prints) print.querySelector('.caption').append(ink.cloneNode(true));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lights = document.getElementById('lights');
  const motes = document.querySelector('.motes');
  const heartShape = document.getElementById('heart').content;
  const positions = [
    [7, 49], [14, 26], [24, 82], [42, 44], [60, 15], [64, 81],
    [84, 21], [94, 60], [8, 81], [27, 55], [47, 91], [53, 8],
    [70, 31], [56, 67], [90, 86], [95, 41], [34, 11], [18, 66],
    [71, 94], [5, 19], [73, 10], [39, 72], [62, 51], [14, 93],
    [33, 35], [79, 69], [24, 16], [56, 38], [86, 35], [9, 63],
  ];
  positions.forEach(([left, top], i) => {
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
  });
}

function showStage(name) {
  cinema.dataset.scene = name;
  photos.disabled = name !== 'photos';
  films.disabled = name !== 'videos';
}

function showPhoto(index) {
  clearTimeout(photoTimer);
  const first = photos.disabled;
  if (first) {
    stopFilms();
    showStage('photos');
  }
  prints.forEach((print, i) => {
    const slot = (i - index + prints.length) % prints.length;
    print.classList.toggle('leaving', !first && i === photoIndex && index !== i);
    print.dataset.slot = ['front', 'right', 'left'][slot];
    print.setAttribute('aria-hidden', String(i !== index));
  });
  photoIndex = index;
  photoTimer = setTimeout(advancePhoto, photoTime);
}

function advancePhoto() {
  if (photos.disabled || document.hidden) return;
  const next = (photoIndex + 1) % prints.length;
  if (!next && mode === 'auto') showFilm(0);
  else showPhoto(next);
}

function release(frame) {
  const video = frame.querySelector('video');
  video.onplaying = video.onwaiting = video.onerror = video.onended = null;
  video.pause();
  video.removeAttribute('src');
  video.load();
  frame.remove();
}

// Retain the last picture through the dissolve, then free its decoder.
function retire(frame) {
  frame.querySelector('video').pause();
  frame.classList.remove('playing', 'blocked');
  frame.classList.add('retiring');
  setTimeout(() => release(frame), 800);
}

function stopFilms() {
  clearTimeout(filmTimer);
  currentFilm = null;
  for (const frame of films.querySelectorAll('.frame:not(.retiring)')) retire(frame);
}

function advanceFilm() {
  if (!currentFilm || document.hidden) return;
  const next = (currentFilm.index + 1) % clips.length;
  if (!next && mode === 'auto') showPhoto(0);
  else showFilm(next);
}

function showFilm(index) {
  clearTimeout(photoTimer);
  clearTimeout(filmTimer);
  if (currentFilm) {
    currentFilm.video.pause();
    if (!currentFilm.frame.classList.contains('playing')) release(currentFilm.frame);
  }
  const frame = document.createElement('span');
  const video = clips[index].cloneNode();
  const film = { frame, video, index };
  currentFilm = film;
  frame.className = video.height > video.width ? 'frame portrait' : 'frame';
  video.defaultMuted = true;
  video.muted = true;
  video.playsInline = true;
  video.disablePictureInPicture = true;
  video.preload = 'auto';

  function reveal() {
    if (currentFilm !== film) return;
    clearTimeout(filmTimer);
    for (const old of films.querySelectorAll('.playing')) {
      if (old !== frame) retire(old);
    }
    frame.classList.remove('blocked');
    frame.classList.add('playing');
    films.setAttribute('aria-label', 'Next video');
  }

  function watch(delay) {
    if (currentFilm !== film || document.hidden) return;
    clearTimeout(filmTimer);
    filmTimer = setTimeout(advanceFilm, delay);
  }

  film.play = () => {
    if (document.hidden || currentFilm !== film) return;
    watch(15000);
    video.play().catch(error => {
      if (currentFilm !== film || document.hidden) return;
      if (error.name === 'NotAllowedError') {
        reveal();
        frame.classList.add('blocked');
        films.setAttribute('aria-label', 'Play video');
      } else {
        watch(600);
      }
    });
  };
  video.onplaying = reveal;
  video.onwaiting = () => watch(15000);
  video.onerror = () => watch(600);
  video.onended = () => { if (currentFilm === film) advanceFilm(); };
  frame.append(video);
  films.append(frame);
  showStage('videos');
  film.play();
}

photos.addEventListener('click', advancePhoto);
films.addEventListener('click', () => {
  if (currentFilm?.frame.classList.contains('blocked')) currentFilm.play();
  else advanceFilm();
});

modes.addEventListener('click', event => {
  const selected = event.target.closest('[data-mode]');
  if (!selected || mode === selected.dataset.mode) return;
  mode = selected.dataset.mode;
  for (const button of modes.children) {
    button.setAttribute('aria-pressed', String(button === selected));
  }
  if (mode === 'videos') {
    if (films.disabled) showFilm(0);
  } else if (mode === 'auto' || photos.disabled) {
    showPhoto(0);
  }
});

document.addEventListener('visibilitychange', () => {
  if (cinema.dataset.screen !== 'memories') return;
  clearTimeout(photoTimer);
  clearTimeout(filmTimer);
  if (document.hidden) {
    currentFilm?.video.pause();
  } else if (!photos.disabled) {
    photoTimer = setTimeout(advancePhoto, photoTime);
  } else if (currentFilm?.video.ended) {
    advanceFilm();
  } else {
    currentFilm?.play();
  }
});

// The first frame is also the stage background, so a slow connection or a
// blocked autoplay never exposes a blank video element or a native play button.
function playBloom(stage, elapsed) {
  const surface = stage.querySelector('.rose');
  const source = document.getElementById('animation').content;
  const video = surface.querySelector('video');
  video.muted = video.defaultMuted = video.playsInline = true;

  function fallback() {
    if (!video.isConnected || elapsed() >= 10000) return;
    const animation = source.querySelector('img').cloneNode();
    animation.onload = () => animation.classList.add('ready');
    surface.replaceChildren(animation);
  }
  video.onerror = fallback;
  video.addEventListener('playing', () => {
    // Allow a short buffering delay without jumping over the closed bud.
    // A mid-opening refresh can resume directly at the saved position.
    const time = Math.min(9.94, elapsed() / 1000);
    if (time - video.currentTime > 3) video.currentTime = time;
    else if (time - video.currentTime > .25) video.playbackRate = (10 - video.currentTime) / (10 - time);
    video.classList.add('ready');
  }, { once: true });
  video.play().catch(fallback);
}

function startCinema() {
  const stage = document.getElementById('bloom');
  const key = 'riya-amnas.opening';
  const origin = performance.timeOrigin || Date.now() - performance.now();
  // Navigation timing includes DNS, connection setup and HTML download.
  // Start the first visit when the opening is ready to render instead.
  const readyAt = origin + performance.now();
  let openedAt = readyAt;
  let entered = false;
  try {
    const saved = sessionStorage.getItem(key);
    entered = saved === 'memories';
    const time = Number(saved);
    if (time > 0 && time <= readyAt) openedAt = time;
    else if (!entered) sessionStorage.setItem(key, String(readyAt));
  } catch {
    // Without session storage, this document has its own opening clock.
  }
  const elapsed = () => origin - openedAt + performance.now();
  let timer;

  function begin() {
    if (cinema.dataset.screen === 'memories') return;
    try { sessionStorage.setItem(key, 'memories'); } catch {}
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', cue);
    const focused = document.activeElement === beginning;
    if (cinema.dataset.scene === 'preview') {
      photos.classList.add('gather');
      setTimeout(() => photos.classList.remove('gather'), 1100);
    }
    beginning.hidden = true;
    modes.hidden = false;
    intro.setAttribute('aria-hidden', 'true');
    cinema.dataset.screen = 'memories';
    showPhoto(0);
    if (focused) modes.firstElementChild.focus({ preventScroll: true });
  }

  // Absolute milliseconds from opening. Keep the existing 35-second main
  // sequence after the rose, with an optional early entry at 30 seconds.
  const timeline = [
    [0, 'bloom'], [10000, 'names'], [15500, 'walk'], [20500, 'wish'],
    [25500, 'future'], [30000, 'preview'], [38000, 'finale'], [45000, 'memories'],
  ];
  function cue() {
    clearTimeout(timer);
    const now = elapsed();
    const next = timeline.findIndex(([time]) => time > now);
    if (now >= 10000 && cinema.dataset.screen === 'loading') {
      cinema.dataset.screen = 'intro';
      if (now >= 11150) stage.remove();
      else setTimeout(() => stage.remove(), 1200);
    }
    if (next === -1) return begin();
    const [from, scene] = timeline[next - 1];
    const [to] = timeline[next];
    beginning.hidden = now < 30000;
    if (cinema.dataset.scene !== scene) {
      cinema.dataset.scene = scene;
      intro.querySelector('.active')?.classList.remove('active');
      const phrase = intro.querySelector('[data-cue="' + scene + '"]');
      if (phrase) {
        phrase.style.setProperty('--duration', (to - from) + 'ms');
        phrase.style.animationDelay = (from - now) + 'ms';
        phrase.classList.add('active');
      }
    }
    timer = setTimeout(cue, Math.max(0, Math.ceil(to - elapsed())));
  }

  if (entered) {
    stage.remove();
    return begin();
  }
  beginning.addEventListener('click', begin, { once: true });
  document.addEventListener('visibilitychange', cue);
  if (elapsed() < 10000) playBloom(stage, elapsed);
  cue();
}

addDetails();
startCinema();
