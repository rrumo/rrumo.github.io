/* Single broadcast bus. A navigation, mute, editor open or video invalidates every old cue. */
((W) => {
  'use strict';
  const files = {
    roll: 'academy_timpani_tension.mp3',
    choke: 'academy_cymbal_choke.mp3',
    sweep: 'academy_sweep.mp3',
    fanfare: 'winner_reveal_fanfare.mp3',
  };
  const sounds = new Map();
  const voices = new Set();
  const level = 0.62; // headroom for the choke tail under the fanfare
  let ctx, bus, generation = 0, muted = false, pendingRoll = null;
  function ready(name, sound) {
    sounds.set(name, sound);
    if (name === 'roll' && pendingRoll !== null) play(name, pendingRoll);
  }
  if (location.protocol !== 'file:') {
    try {
      ctx = new (W.AudioContext || W.webkitAudioContext)({ latencyHint: 'interactive' });
      bus = ctx.createGain();
      bus.gain.value = level;
      bus.connect(ctx.destination);
    } catch (_) { ctx = null; }
  }
  if (ctx) {
    const unlock = () => {
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    };
    W.addEventListener('keydown', unlock, true);
    W.addEventListener('pointerdown', unlock, true);
    W.addEventListener('touchend', unlock, true);
  }
  for (const [name, file] of Object.entries(files)) {
    const url = `assets/sfx/${file}`;
    const fallback = () => {
      const audio = new Audio(url);
      audio.preload = 'auto';
      audio.loop = name === 'roll';
      ready(name, audio);
    };
    if (!ctx) fallback();
    else fetch(url).then((r) => {
      if (!r.ok) throw new Error(r.statusText);
      return r.arrayBuffer();
    }).then((data) => ctx.decodeAudioData(data)).then((buffer) => {
      ready(name, buffer);
    }).catch(fallback);
  }

  function stopAll(releaseRoll = false) {
    generation++;
    pendingRoll = null;
    for (const voice of voices) {
      const fade = releaseRoll && voice.name === 'roll';
      if (voice.audio) {
        clearInterval(voice.timer);
        const stop = () => {
          clearInterval(voice.timer);
          voice.audio.pause();
          voice.audio.currentTime = 0;
          voices.delete(voice);
        };
        if (!fade) stop();
        else {
          const start = performance.now();
          voice.timer = setInterval(() => {
            const remaining = 1 - (performance.now() - start) / 30;
            if (remaining <= 0) stop();
            else voice.audio.volume = remaining * level;
          }, 5);
        }
      } else {
        const now = ctx.currentTime;
        if (fade) {
          voice.gain.cancelScheduledValues(now);
          voice.gain.setValueAtTime(voice.gain.value, now);
          voice.gain.linearRampToValueAtTime(0, now + 0.03);
        }
        voice.source.stop(now + (fade ? 0.03 : 0));
        if (!fade) voices.delete(voice);
      }
    }
    return generation;
  }

  function play(name, token = generation) {
    if (muted || token !== generation || W.GotyEditor?.active ||
        [...document.querySelectorAll('video')].some((v) => !v.paused && !v.ended)) return;
    const sound = sounds.get(name);
    if (name === 'roll') pendingRoll = sound ? null : token;
    if (!sound) return; // Never queue a late transient behind a slow network request.
    if (sound instanceof HTMLAudioElement) {
      const voice = { name, audio: sound };
      voices.add(voice);
      sound.volume = level;
      sound.currentTime = 0;
      sound.onended = () => voices.delete(voice);
      sound.play().catch(() => voices.delete(voice));
      return;
    }
    if (ctx.state !== 'running' && !navigator.userActivation?.hasBeenActive) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = sound;
    source.loop = name === 'roll';
    if (source.loop) {
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.08);
    }
    source.connect(gain).connect(bus);
    const voice = { name, source, gain: gain.gain };
    voices.add(voice);
    source.onended = () => {
      voices.delete(voice);
      source.disconnect();
      gain.disconnect();
    };
    source.start();
  }
  document.addEventListener('play', (e) => {
    if (e.target instanceof HTMLVideoElement) stopAll();
  }, true);
  W.LiveSfx = {
    play, stopAll,
    get muted() { return muted; },
    setMuted(value) { muted = value; if (muted) stopAll(); },
  };
})(window);
