'use strict';

function connectSound(video, nextMemory) {
  const song = document.getElementById('score');
  const button = document.getElementById('sound');
  const gallery = document.getElementById('memories');
  const hasSong = () => song.hasAttribute('src') && !song.error;
  let state = 'auto';

  function setState(value) {
    state = value;
    const on = state === 'on';
    button.classList.toggle('audible', on);
    button.setAttribute('aria-label', on ? 'Mute sound' : 'Unmute sound');
  }

  function playSong() {
    if (!hasSong() || !song.paused || state === 'muted') return;
    song.play().catch(() => {
      // A blocked song must never disable the original sound of a playing video.
      if (state === 'auto') setState('blocked');
    });
  }

  function mix() {
    if (!hasSong()) return;
    const voices = !video.paused && !video.muted && !video.hasAttribute('data-silent');
    song.volume = voices ? 0.1 : 0.55;
    // On devices with fixed media volume, give the voices priority without seeking.
    song.muted = state === 'muted' || (voices && song.volume > 0.2);
  }

  async function playVideo() {
    const source = video.src;
    video.muted = state === 'muted' || video.hasAttribute('data-silent');
    try {
      await video.play();
    } catch (error) {
      if (source !== video.src || !video.isConnected) return;
      if (error.name !== 'NotAllowedError' || video.muted) throw error;
      setState('blocked');
      video.muted = true;
      await video.play();
    }
  }

  function enable() {
    setState('on');
    if (video.isConnected && !video.ended && !video.hasAttribute('data-silent')) {
      video.muted = false;
      if (video.paused) playVideo().catch(() => setState('blocked'));
    }
    mix();
    playSong();
  }

  function gesture(event) {
    if (button.contains(event.target) || state === 'muted') return;
    // A tap to hear a blocked clip should leave that same clip on screen.
    if (state === 'blocked' && video.isConnected && gallery.contains(event.target)) {
      event.stopPropagation();
    }
    if (state !== 'on') enable();
    else playSong();
  }

  button.hidden = false;
  button.addEventListener('click', () => {
    if (state === 'on') {
      setState('muted');
      video.muted = true;
      mix();
    } else {
      enable();
      if (!hasSong() && !video.isConnected) nextMemory();
    }
  });
  document.addEventListener('click', gesture, true);
  document.addEventListener('keydown', gesture, true);
  document.addEventListener('touchend', event => {
    if (!gallery.contains(event.target)) gesture(event);
  }, { passive: true });

  video.addEventListener('playing', () => {
    if (!video.muted && state !== 'muted') setState('on');
    mix();
  });
  for (const type of ['pause', 'ended', 'emptied']) video.addEventListener(type, mix);
  song.addEventListener('playing', () => {
    if (state === 'auto') setState('on');
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) playSong();
  });
  window.addEventListener('pageshow', playSong);
  mix();
  playSong();
  return playVideo;
}
