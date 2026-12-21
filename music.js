'use strict';

// One mixer and one song throughout. The video bus is independent so the
// analyser measures the actual clip instead of reacting to Dhadak itself.
function createSoundtrack(song) {
  const normal = .42;
  let context, music, film, meter, samples, timer;
  let current = null;
  let started = false;
  let needsTrack = false;

  function resume() {
    if (!started || document.hidden) return;
    if (context && context.state !== 'running') context.resume().catch(() => {});
    if (song.paused) song.play().catch(() => {});
  }

  function start() {
    if (started) return;
    started = true;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      context = new Audio();
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -5;
      limiter.knee.value = 4;
      limiter.ratio.value = 15;
      limiter.attack.value = .003;
      limiter.release.value = .22;
      const output = context.createGain();
      output.gain.value = .82;
      limiter.connect(output).connect(context.destination);
      music = context.createGain();
      music.gain.value = normal;
      music.connect(limiter);
      film = context.createGain();
      film.gain.value = 0;
      meter = context.createAnalyser();
      meter.fftSize = 2048;
      samples = new Float32Array(meter.fftSize);
      meter.connect(film).connect(limiter);
      context.createMediaElementSource(song).connect(music);
      context.onstatechange = () => {
        if (context.state === 'interrupted' && !document.hidden) resume();
      };
    } catch {
      context?.close().catch(() => {});
      context = null;
      song.volume = normal;
    }
    // Both calls must happen in the original click stack on mobile.
    resume();
  }

  function ramp(bus, target, seconds) {
    const now = context.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(target, now, seconds);
  }

  function stopClip() {
    clearInterval(timer);
    if (!current) return;
    const clip = current;
    current = null;
    clip.bufferSource?.stop();
    if (context) {
      ramp(film, 0, .055);
      ramp(music, normal, .38);
    } else {
      song.volume = normal;
    }
  }

  function mix(clip) {
    if (clip.video.hasAttribute('data-silent') || current === clip) return;
    stopClip();
    current = clip;
    if (!context) {
      song.volume = .12;
      clip.video.volume = .8;
      return;
    }
    ramp(film, .74, .025);
    ramp(music, .16, .075);
    let holdUntil = context.currentTime + .25;
    let target = .16;
    timer = setInterval(() => {
      meter.getFloatTimeDomainData(samples);
      let power = 0;
      for (const value of samples) power += value * value;
      const rms = Math.sqrt(power / samples.length);
      const now = context.currentTime;
      // Hold through short pauses between words, release in quiet stretches.
      if (rms > .009) holdUntil = now + .48;
      const next = now > holdUntil ? normal : rms > .009 ? Math.max(.07, .14 - rms * .7) : target;
      if (Math.abs(next - target) > .008) {
        ramp(music, next, next < target ? .065 : .38);
        target = next;
      }
    }, 65);
  }

  function attach(clip) {
    if (!context || clip.video.hasAttribute('data-silent')) return;
    // Keep the graph connected through buffering and visibility changes.
    // Disconnecting a playing media source can stall its decoder.
    try {
      clip.mediaNode = context.createMediaElementSource(clip.video);
      clip.level = context.createGain();
      clip.mediaNode.connect(clip.level).connect(meter);
    } catch {
      clip.video.volume = .8;
    }
  }

  async function decodeTrack(clip) {
    const response = await fetch(clip.video.src, { signal: clip.controller.signal });
    if (!response.ok) throw new Error('Cannot read clip audio');
    return context.decodeAudioData(await response.arrayBuffer());
  }

  // Only warm a separate audio track after a browser has actually refused
  // audible inline playback. At most one upcoming clip is held in memory.
  function prepare(clip) {
    if (!needsTrack || clip.video.hasAttribute('data-silent')) return;
    clip.decoding = decodeTrack(clip).catch(() => null);
  }

  async function separateTrack(clip) {
    if (!context || clip.video.hasAttribute('data-silent')) return;
    needsTrack = true;
    const buffer = (await clip.decoding) || await decodeTrack(clip);
    if (clip.controller.signal.aborted) return;
    clip.buffer = buffer;
    if (clip.level) clip.level.gain.value = 0;
  }

  function syncTrack(clip) {
    if (!clip.buffer || current !== clip || clip.video.paused) return;
    clip.bufferSource?.stop();
    const source = context.createBufferSource();
    source.buffer = clip.buffer;
    source.connect(meter);
    source.start(0, clip.video.currentTime);
    clip.bufferSource = source;
  }

  function pause() {
    if (!started) return;
    song.pause();
    context?.suspend().catch(() => {});
  }

  // Pulse intervals measured on the trimmed stereo master. Re-read its
  // playback position at every cut, including after a loop or interruption.
  function onBeat(duration) {
    if (song.paused || song.readyState < 2) return duration;
    const seconds = (song.currentTime + duration / 1000) % (song.duration || Infinity);
    const middle = seconds > 90 && seconds < 150;
    const interval = 60 / (middle ? 151 : 155);
    const phase = middle ? .232 : seconds > 150 ? .032 : -.014;
    const position = (seconds - phase) / interval;
    return duration + (Math.round(position) - position) * interval * 1000;
  }
  return {start, resume, pause, attach, mix, stopClip, prepare, separateTrack, syncTrack, onBeat};
}
