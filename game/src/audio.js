// Small synthesized sounds — no audio files. A WebAudio context is made on
// the first user gesture; every call is safe before that (it just stays
// silent) and inside a headless browser.

let ctx = null;

export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  } catch {
    /* sound is decoration; never break the game for it */
  }
}

export const sfx = {
  swing() { tone(300, 120, 0.09, 'square', 0.05); },
  chop() { tone(150, 90, 0.08, 'triangle', 0.16); },
  crack() { tone(220, 60, 0.16, 'sawtooth', 0.12); },
  pickup() { tone(620, 940, 0.1, 'sine', 0.12); },
  eat() { tone(280, 190, 0.14, 'sine', 0.14); },
  hurt() { tone(130, 70, 0.2, 'sawtooth', 0.16); },
  wolfHit() { tone(340, 180, 0.1, 'square', 0.1); },
  wolfDie() { tone(500, 90, 0.35, 'sawtooth', 0.12); },
  howl() { tone(380, 720, 0.7, 'sine', 0.05); tone(360, 690, 0.7, 'sine', 0.04, 0.09); },
  place() { tone(210, 160, 0.1, 'square', 0.14); },
  cook() { tone(500, 800, 0.12, 'triangle', 0.1); tone(700, 1050, 0.12, 'triangle', 0.08, 0.1); },
  dawn() { tone(392, 392, 0.16, 'sine', 0.1); tone(523, 523, 0.16, 'sine', 0.1, 0.14); tone(659, 659, 0.3, 'sine', 0.1, 0.28); },
  denied() { tone(160, 120, 0.12, 'square', 0.1); },
};
