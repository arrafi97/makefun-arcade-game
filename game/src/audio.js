// All sound is synthesised with WebAudio — no audio files, no network.
// The synth starts only after the first user gesture (browser policy);
// screenshot mode never touches it.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  // Pentatonic lullaby line, one soft triangle note per step.
  const MELODY = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];
  const BASS = [130.81, 130.81, 174.61, 196.0];

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      /* audio is best-effort */
    }
  }

  function unlock() {
    const ac = ensure();
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
  }

  function startMusic() {
    if (musicTimer || muted) return;
    const ac = ensure();
    if (!ac) return;
    musicTimer = setInterval(() => {
      if (muted) return;
      const note = MELODY[musicStep % MELODY.length];
      tone(note, 0.5, 'triangle', 0.045);
      if (musicStep % 2 === 0) tone(BASS[(musicStep / 2 | 0) % BASS.length], 0.9, 'sine', 0.05);
      musicStep++;
    }, 420);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    unlock,
    startMusic,
    stopMusic,
    // Pitch climbs with the combo so a hot streak sounds like one.
    catchStar(combo) {
      const base = 660 * Math.pow(1.059463, Math.min(combo, 12));
      tone(base, 0.16, 'sine', 0.16);
      tone(base * 1.5, 0.2, 'sine', 0.1, 0.03);
    },
    catchGold() {
      [880, 1108.7, 1318.5, 1760].forEach((f, i) => tone(f, 0.22, 'sine', 0.13, i * 0.05));
    },
    nearMiss() {
      tone(1174.7, 0.1, 'triangle', 0.08);
    },
    hit() {
      tone(220, 0.35, 'sawtooth', 0.18, 0, 55);
      tone(110, 0.4, 'square', 0.1, 0.02, 40);
    },
    dash() {
      tone(440, 0.12, 'sine', 0.08, 0, 880);
    },
    waveClear(wave) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, i * 0.07));
      void wave;
    },
    gameOver() {
      [392, 329.63, 261.63, 196].forEach((f, i) => tone(f, 0.45, 'triangle', 0.12, i * 0.16));
    },
    toggleMute() {
      muted = !muted;
      if (muted) stopMusic();
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
