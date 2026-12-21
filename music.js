'use strict';

// One audio element for the lifetime of the document. A rejected autoplay
// promise leaves it paused and ready to retry inside the next user gesture.
function startSoundtrack() {
  const song = document.getElementById('score');
  function play() {
    if (document.hidden || !song.paused || song.error) return;
    song.play().catch(() => {});
  }

  for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) {
    document.addEventListener(type, play, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', play);
  window.addEventListener('pageshow', play);
  play();
}

startSoundtrack();
