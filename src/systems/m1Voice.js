// M1 — THE STEP'S SOUND. The boots under the shipped dash whoosh: they leave, and they come down.
//
// The whoosh (`SFX.dash`) is the game's own and still plays; this adds the two ends of the step: a clipped burst of the
// boot jets as he goes, and a landing with a body to it as both heels dig in. Everything is quiet on purpose, a layer under
// the gun, on the general SFX bus so the player's volume and the slam's duck both apply.
//
// It never draws from `Math.random` (that stream is the fight's): the noise is one buffer filled once from a private
// stream, and the small variations step through a fixed table. `&m1snd=0` turns it off.
import { __fxDebug } from './FX.js';
import { mulberry32 } from './rng.js';

const VARY = [1, 1.06, 0.95, 1.03, 0.98];
const noiseOf = new WeakMap();
function noiseBuffer(ctx) {
  let b = noiseOf.get(ctx);
  if (b) return b;
  const n = Math.floor(ctx.sampleRate * 0.6), r = mulberry32(0x51de0001);
  b = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
  noiseOf.set(ctx, b);
  return b;
}

/** Schedules at absolute times only, so the same code renders offline in the tests. */
export function m1VoiceKit(ctx, dest) {
  const buf = noiseBuffer(ctx);
  const band = (t, { type = 'bandpass', f0, f1 = 0, q = 1, gain, attack = 0.004, dur, off = 0 }) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t, off); s.stop(t + dur + 0.02);
  };
  const drop = (t, { type = 'sine', f0, f1, gain, dur }) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.7);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
  };
  return {
    /** The jets kick: a snap, a short breath of gas falling away, the deck taking the push. */
    push(t, n = 0) {
      const v = VARY[n % VARY.length];
      band(t, { f0: 2600 * v, f1: 700, q: 0.8, gain: 0.13, attack: 0.002, dur: 0.075, off: (n % 5) * 0.05 });
      drop(t, { type: 'triangle', f0: 170 * v, f1: 70, gain: 0.13, dur: 0.07 });
    },
    /** The boot digs in: a tick, a thump a phone can move, grit running out. */
    bite(t, n = 0) {
      const v = VARY[(n + 2) % VARY.length];
      band(t, { type: 'highpass', f0: 2400, q: 0.7, gain: 0.16, attack: 0.001, dur: 0.022 });
      drop(t, { type: 'triangle', f0: 235 * v, f1: 92, gain: 0.2, dur: 0.12 });
      drop(t, { f0: 128 * v, f1: 54, gain: 0.24, dur: 0.16 });
      band(t + 0.012, { f0: 1500 * v, f1: 480, q: 0.9, gain: 0.12, attack: 0.006, dur: 0.15, off: 0.2 });
    },
  };
}

export function createM1Voice(on = true) {
  let kit = null, ctx = null, n = 0;
  const stats = { pushes: 0, bites: 0 };
  const ready = () => {
    if (!on) return false;
    if (!kit) { const d = __fxDebug(); if (!d.ctx || !d.sfxBus) return false; ctx = d.ctx; kit = m1VoiceKit(ctx, d.sfxBus); }
    return ctx.state === 'running';
  };
  return {
    stats,
    push() { if (ready()) { kit.push(ctx.currentTime, n++); stats.pushes++; } },
    bite() { if (ready()) { kit.bite(ctx.currentTime, n); stats.bites++; } },
  };
}
