// Tiny synthesised sound effects: plain WebAudio oscillators, no audio files
// and no network. The context is created lazily on the first user gesture,
// so a headless screenshot run stays silent, and every call is guarded so a
// browser without audio never breaks the game.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context || muted) return context;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      context = new AC();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const ctx = ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      // Sound is garnish: never let it stop the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    jump() {
      tone(280, 0.16, 'sine', 0.12, 520);
    },
    flap() {
      tone(420, 0.1, 'triangle', 0.1, 640);
    },
    corn() {
      tone(880, 0.09, 'sine', 0.1, 1320);
    },
    golden() {
      tone(660, 0.12, 'sine', 0.12, 990);
      setTimeout(() => tone(990, 0.16, 'sine', 0.12, 1480), 70);
    },
    chili() {
      tone(180, 0.25, 'sawtooth', 0.08, 720);
    },
    hit() {
      tone(160, 0.3, 'sawtooth', 0.16, 60);
    },
    level() {
      tone(523, 0.1, 'triangle', 0.1);
      setTimeout(() => tone(784, 0.14, 'triangle', 0.1), 90);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.12), i * 110));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'sawtooth', 0.08), i * 140));
    },
  };
}
