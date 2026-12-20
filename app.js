'use strict';

function startMemories() {
  const gallery = document.getElementById('memories');
  const reel = document.getElementById('reel');
  const paper = gallery.firstElementChild.cloneNode(true);
  const first = paper.querySelector('img');
  first.remove();
  const sources = [first, ...reel.content.children];
  const photoTime = 7500;
  let current = gallery.firstElementChild;
  let pending = null;
  let retiring = null;
  let retirementTimer;
  let index = 0;
  let timer;
  let failures = 0;

  // Keep the same player across clips so a gesture can unlock sound for the reel.
  const player = document.createElement('video');
  player.playsInline = true;
  const playVideo = connectSound(player, advance);

  function releasePlayer() {
    player.onended = player.onerror = player.onplaying = player.onwaiting = null;
    player.pause();
    player.removeAttribute('src');
    player.load();
  }

  // Leave a still in the outgoing print while the player moves to its next source.
  function holdFrame() {
    if (!current.contains(player)) return;
    const still = document.createElement('canvas');
    still.width = player.videoWidth || player.width;
    still.height = player.videoHeight || player.height;
    if (player.readyState >= 2) still.getContext('2d')?.drawImage(player, 0, 0);
    player.replaceWith(still);
    releasePlayer();
  }

  function discard(frame) {
    if (frame.contains(player)) releasePlayer();
    frame.remove();
  }

  function finishTransition() {
    clearTimeout(retirementTimer);
    if (retiring) discard(retiring);
    retiring = null;
  }

  function schedule(delay) {
    clearTimeout(timer);
    timer = setTimeout(advance, delay);
  }

  function advance() {
    if (document.hidden || pending) return;
    clearTimeout(timer);
    finishTransition();
    index = (index + 1) % sources.length;
    const source = sources[index];
    const video = source instanceof HTMLVideoElement;
    const media = video ? player : source.cloneNode();
    const frame = paper.cloneNode(true);
    pending = frame;
    if (video) {
      holdFrame();
      media.width = source.width;
      media.height = source.height;
      media.toggleAttribute('data-silent', source.hasAttribute('data-silent'));
    }

    if (media.width > media.height) frame.classList.add('wide');
    else if (media.height / media.width > 1.5) frame.classList.add('tall');
    frame.style.setProperty('--tilt', index % 2 ? '-4deg' : '5deg');
    frame.classList.add('incoming');
    frame.querySelector('.window').append(media);

    // Keep the outgoing photo visible until a replacement has actually decoded.
    function reveal() {
      if (pending !== frame) return;
      clearTimeout(timer);
      pending = null;
      failures = 0;
      if (!video) holdFrame();
      retiring = current;
      current = frame;
      retiring.classList.add('outgoing');
      retirementTimer = setTimeout(finishTransition, 1150);
      // A cached image can load before the browser has painted its starting pose.
      frame.getBoundingClientRect();
      frame.classList.remove('incoming');
      if (!video) schedule(photoTime);
    }

    function skip() {
      if (pending !== frame && current !== frame) return;
      if (pending === frame) {
        pending = null;
        discard(frame);
      }
      // A network outage should leave a photograph in place, not a busy retry loop.
      failures++;
      schedule(failures >= sources.length ? 30000 : 250);
    }

    timer = setTimeout(skip, 12000);
    media.onerror = skip;
    if (video) {
      media.src = source.getAttribute('src');
      media.onplaying = () => {
        if (pending === frame) reveal();
        else if (current === frame && !pending) clearTimeout(timer);
      };
      media.onwaiting = () => {
        if (current === frame && !pending && !document.hidden) schedule(12000);
      };
      media.onended = () => { if (current === frame) advance(); };
    } else {
      media.onload = reveal;
    }
    gallery.append(frame);
    if (video) playVideo().catch(skip);
  }

  document.addEventListener('visibilitychange', () => {
    const clip = current.querySelector('video');
    if (document.hidden) {
      clearTimeout(timer);
      if (pending) {
        discard(pending);
        pending = null;
        index = (index + sources.length - 1) % sources.length;
      }
      clip?.pause();
    } else if (clip && !clip.ended) {
      playVideo().catch(advance);
    } else {
      schedule(clip ? 0 : photoTime);
    }
  });

  gallery.addEventListener('click', advance);
  schedule(photoTime);
}

function addLights() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lights = document.getElementById('lights');
  const positions = [
    [7, 49], [14, 26], [24, 82], [42, 44], [59, 12], [62, 83],
    [85, 15], [93, 63], [8, 81], [27, 55], [47, 91], [53, 8],
    [70, 31], [56, 67], [90, 86], [95, 41], [34, 11], [18, 66],
    [71, 94], [5, 16], [79, 8], [39, 72], [62, 51], [14, 93],
  ];
  positions.forEach(([left, top], index) => {
    const light = document.createElement('i');
    if (index < 8) {
      light.className = 'heart';
      light.append(document.querySelector('.ornament svg').cloneNode(true));
    }
    light.style.left = left + '%';
    light.style.top = top + '%';
    light.style.animationDuration = 8 + index % 6 + 's';
    light.style.animationDelay = -((index * 3.7 + 3) % 11) + 's';
    lights.append(light);
  });
}

startMemories();
addLights();
