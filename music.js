'use strict';

function startSoundtrack(audio, button) {
  // The production build supplies a source only when the cleared recording exists.
  if (!audio.hasAttribute('src') || audio.error) return;

  function updateIcon() {
    const audible = !audio.paused && !audio.muted;
    button.classList.toggle('audible', audible);
    button.setAttribute('aria-label', audible ? 'Mute music' : 'Unmute music');
  }

  function play() {
    if (audio.error || !audio.paused || audio.muted) return;
    // Call play synchronously inside the gesture so Safari can grant playback.
    audio.play().catch(updateIcon);
  }

  function onGesture(event) {
    if (!button.contains(event.target)) play();
  }

  button.hidden = false;
  button.addEventListener('click', () => {
    if (audio.paused || audio.muted) {
      audio.muted = false;
      play();
    } else {
      // Keep the same playhead even when the listener wants silence.
      audio.muted = true;
    }
    updateIcon();
  });

  audio.addEventListener('playing', updateIcon);
  audio.addEventListener('pause', updateIcon);
  audio.addEventListener('volumechange', updateIcon);
  audio.addEventListener('error', () => { button.hidden = true; });

  for (const action of ['pointerup', 'touchend', 'click', 'keydown']) {
    document.addEventListener(action, onGesture, { passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) play();
  });
  window.addEventListener('pageshow', play);
  play();
}

startSoundtrack(document.getElementById('score'), document.getElementById('sound'));
