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
      light.append(beginning.querySelector('svg').cloneNode(true));
    }
    light.style.left = left + '%';
    light.style.top = top + '%';
    light.style.setProperty('--size', (heart ? 9 + i % 5 : 2 + i % 3) + 'px');
    light.style.setProperty('--period', 9 + i % 8 + 's');
    light.style.setProperty('--delay', -((i * 3.7 + 3) % 13) + 's');
    lights.append(light);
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

function startCinema() {
  const key = 'riya-amnas.intro';
  let seen = false;
  try {
    seen = sessionStorage.getItem(key) === 'seen';
    sessionStorage.setItem(key, 'seen');
  } catch {
    // Navigation on the same tab can still remember a refresh without storage.
    seen = history.state?.introSeen === true;
    try { history.replaceState({ ...history.state, introSeen: true }, ''); } catch {}
  }

  let timer;
  function begin() {
    if (cinema.dataset.screen === 'memories') return;
    clearTimeout(timer);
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
  if (seen) return begin();
  cinema.classList.add('first-visit');
  beginning.addEventListener('click', begin, { once: true });

  // Refer every cue to the same clock. A late timer cannot extend the intro.
  const timeline = [
    [0, 'opening'], [5000, 'names'], [10000, 'walk'], [14000, 'wish'],
    [18000, 'preview'], [26000, 'future'], [30000, 'finale'], [35000, 'memories'],
  ];
  const start = performance.now();
  function cue() {
    const elapsed = performance.now() - start;
    const next = timeline.findIndex(([time]) => time > elapsed);
    if (next === -1) return begin();
    const [from, scene] = timeline[next - 1];
    const [to] = timeline[next];
    cinema.dataset.scene = scene;
    intro.querySelector('.active')?.classList.remove('active');
    const phrase = intro.querySelector('[data-cue="' + scene + '"]');
    if (phrase) {
      phrase.style.setProperty('--duration', (to - from) + 'ms');
      phrase.style.animationDelay = (from - elapsed) + 'ms';
      phrase.classList.add('active');
    }
    timer = setTimeout(cue, Math.ceil(to - elapsed));
  }
  cue();
}

addDetails();
startCinema();
