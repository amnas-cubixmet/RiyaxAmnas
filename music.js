'use strict';

function connectSound(video) {
  const song = document.getElementById('score');
  const button = document.getElementById('sound');
  const gallery = document.getElementById('memories');
  let songBlocked = false;
  let clipBlocked = false;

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

  // The soundtrack file already contains the quiet mix. The video player
  // keeps its original volume and never changes the song's playback level.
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
    playSong();
    updateButton();
  }

  document.addEventListener('click', gesture, true);
  document.addEventListener('keydown', gesture, true);
  document.addEventListener('touchend', event => {
    if (!gallery.contains(event.target)) gesture(event);
  }, { passive: true });

  for (const type of ['ended', 'emptied']) {
    video.addEventListener(type, () => {
      if (!video.hasAttribute('src') || video.ended) {
        clipBlocked = false;
        updateButton();
      }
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
  playSong();
  return playVideo;
}
