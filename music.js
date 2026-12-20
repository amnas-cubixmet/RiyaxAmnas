'use strict';

function connectSound(video) {
  const song = document.getElementById('score');
  const button = document.getElementById('sound');
  const gallery = document.getElementById('memories');
  let videosMuted = false;
  let clipBlocked = false;
  let songBlocked = false;
  let lastRecovery = -Infinity;

  function updateButton() {
    const needsGesture = songBlocked || clipBlocked || (song.paused && !song.error);
    const label = needsGesture ? 'Enable sound' :
      videosMuted ? 'Unmute video sound' : 'Mute video sound';
    button.classList.toggle('audible', !needsGesture && !videosMuted);
    button.setAttribute('aria-label', label);
    button.title = label;
  }

  // The soundtrack has one source and one playhead for the entire visit.
  // A browser may interrupt it when an inline video takes audio focus.
  function playSong() {
    if (!song.paused || song.error || document.hidden) return;
    song.play().catch(() => {
      songBlocked = song.paused;
      updateButton();
    });
  }

  function recoverSong() {
    if (song.paused && !songBlocked && !document.hidden && !song.error) {
      // Bound retries if the operating system is holding audio focus.
      const now = performance.now();
      if (now - lastRecovery > 1000) {
        lastRecovery = now;
        playSong();
      }
    }
    updateButton();
  }

  function applyVideoSound() {
    video.muted = videosMuted || clipBlocked || video.hasAttribute('data-silent');
    updateButton();
  }

  async function playVideo() {
    const source = video.src;
    clipBlocked = false;
    applyVideoSound();
    try {
      await video.play();
    } catch (error) {
      if (source !== video.src || !video.isConnected) return;
      if (error.name !== 'NotAllowedError' || video.muted) throw error;
      clipBlocked = true;
      applyVideoSound();
      await video.play();
    }
  }

  function unlock() {
    playSong();
    if (clipBlocked && video.isConnected && !video.ended) {
      clipBlocked = false;
      applyVideoSound();
      if (video.paused) playVideo().catch(() => {
        clipBlocked = true;
        updateButton();
      });
    }
    updateButton();
  }

  button.addEventListener('click', () => {
    if (songBlocked || clipBlocked || (song.paused && !song.error)) {
      unlock();
      return;
    }
    videosMuted = !videosMuted;
    applyVideoSound();
  });

  function gesture(event) {
    if (button.contains(event.target)) return;
    if (clipBlocked && video.isConnected && gallery.contains(event.target)) {
      // Keep the current clip on screen when a tap unlocks its sound.
      event.stopPropagation();
    }
    unlock();
  }

  document.addEventListener('click', gesture, true);
  document.addEventListener('keydown', gesture, true);
  document.addEventListener('touchend', event => {
    if (!gallery.contains(event.target)) gesture(event);
  }, { passive: true });

  for (const type of ['ended', 'emptied']) {
    video.addEventListener(type, () => {
      if (!video.hasAttribute('src') || video.ended) clipBlocked = false;
      recoverSong();
    });
  }
  video.addEventListener('playing', recoverSong);
  video.addEventListener('pause', recoverSong);
  song.addEventListener('pause', recoverSong);
  song.addEventListener('playing', () => {
    songBlocked = false;
    updateButton();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) playSong();
  });
  window.addEventListener('pageshow', playSong);
  updateButton();
  playSong();
  return playVideo;
}
