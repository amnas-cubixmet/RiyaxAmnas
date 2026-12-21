'use strict';

// This player lives for the entire page. Changing scenes never touches its source.
function startSoundtrack() {
  const song = document.getElementById('score');
  const button = document.getElementById('sound');

  function syncIcon() {
    const audible = !song.paused && !song.muted;
    button.classList.toggle('audible', audible);
    button.setAttribute('aria-label', audible ? 'Mute music' : 'Unmute music');
    button.title = button.getAttribute('aria-label');
  }

  function play() {
    if (document.hidden || song.muted || !song.paused || song.error) return;
    song.play().catch(syncIcon);
  }

  function unlock(event) {
    if (!button.contains(event.target)) play();
  }

  button.addEventListener('click', () => {
    if (song.paused || song.muted) {
      song.muted = false;
      play();
    } else {
      song.muted = true;
    }
    syncIcon();
  });

  for (const event of ['playing', 'pause', 'volumechange']) song.addEventListener(event, syncIcon);
  for (const event of ['pointerup', 'touchend', 'keydown', 'click']) {
    document.addEventListener(event, unlock, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', play);
  window.addEventListener('pageshow', play);
  syncIcon();
  play();
}

startSoundtrack();
