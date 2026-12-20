'use strict';

function connectSound(video) {
  const song = document.getElementById('score');
  const button = document.getElementById('sound');
  const gallery = document.getElementById('memories');
  let songBlocked = false;
  let clipBlocked = false;
  let context;
  let gain;

  function updateButton() {
    button.hidden = !songBlocked && !clipBlocked;
  }

  function playSong() {
    if (!song.paused || song.error || document.hidden) return;
    song.play().catch(error => {
      if (error.name === 'NotAllowedError') {
        songBlocked = true;
        updateButton();
      }
    });
  }

  // Leave the song running at its current position underneath the original voices.
  function mix() {
    const voices = !video.paused && !video.muted && !video.hasAttribute('data-silent');
    const level = voices ? 0.1 : 0.55;
    if (gain) gain.gain.setTargetAtTime(level, context.currentTime, 0.06);
    else song.volume = level;
  }

  // Some iPhones ignore media-element volume. Only connect a running audio
  // context after a gesture so an inactive context cannot silence the song.
  function enableVolumeControl() {
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine || (!context && song.volume < 1)) return;
    try {
      context ??= new AudioEngine();
      if (gain && context.state === 'running') return;
      context.resume().then(() => {
        if (gain || context.state !== 'running') return;
        const node = context.createGain();
        node.connect(context.destination);
        context.createMediaElementSource(song).connect(node);
        gain = node;
        mix();
      }).catch(() => { /* Native media playback remains available. */ });
    } catch { /* Use the device volume. */ }
  }

  async function playVideo() {
    const source = video.src;
    clipBlocked = false;
    updateButton();
    video.muted = video.hasAttribute('data-silent');
    try {
      await video.play();
    } catch (error) {
      if (source !== video.src || !video.isConnected) return;
      if (error.name !== 'NotAllowedError' || video.muted) throw error;
      clipBlocked = true;
      updateButton();
      video.muted = true;
      await video.play();
    }
  }

  function gesture(event) {
    if (clipBlocked && video.isConnected && !video.ended) {
      // The first tap should unlock this clip without skipping to the next one.
      if (gallery.contains(event.target)) event.stopPropagation();
      video.muted = false;
      clipBlocked = false;
      if (video.paused) playVideo().catch(() => {
        clipBlocked = true;
        updateButton();
      });
    }
    enableVolumeControl();
    mix();
    playSong();
    updateButton();
  }

  document.addEventListener('click', gesture, true);
  document.addEventListener('keydown', gesture, true);
  document.addEventListener('touchend', event => {
    if (!gallery.contains(event.target)) gesture(event);
  }, { passive: true });

  video.addEventListener('playing', mix);
  video.addEventListener('pause', mix);
  for (const type of ['ended', 'emptied']) {
    video.addEventListener(type, () => {
      if (!video.hasAttribute('src') || video.ended) {
        clipBlocked = false;
        updateButton();
      }
      mix();
    });
  }
  song.addEventListener('playing', () => {
    songBlocked = false;
    updateButton();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) playSong();
  });
  window.addEventListener('pageshow', playSong);
  mix();
  playSong();
  return playVideo;
}
