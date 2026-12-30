// Installed before any game code (Playwright addInitScript). Until `roll()` the page runs on real time, so a build can boot, load
// fonts and bake its rooms on its workers. After `roll()`, just before the Game scene starts, every clock the game can read is the film's: one tick is exactly 1/60 s.
// The same goes for sound: the first AudioContext the game asks for after `sound()` is an OfflineAudioContext whose time is film time.
(() => {
  const W = window, real = { st: W.setTimeout.bind(W), ct: W.clearTimeout.bind(W), si: W.setInterval.bind(W), ci: W.clearInterval.bind(W), date: Date.now.bind(Date), perf: performance.now.bind(performance), AC: W.AudioContext };
  const C = W.__clock = { real, on: false, t: 0, date0: 0, perf0: 0, timers: new Map(), id: 1e9, draws: 0, seeded: true, s: 20260526 };       // seeded from the first line: sprites and floors are painted with these numbers too
  W.setTimeout = (fn, ms = 0, ...a) => { if (!C.on || typeof fn !== 'function') return real.st(fn, ms, ...a); C.timers.set(++C.id, { at: C.t + Math.max(1, +ms || 0), fn, a }); return C.id; };
  W.setInterval = (fn, ms = 0, ...a) => { if (!C.on || typeof fn !== 'function') return real.si(fn, ms, ...a); C.timers.set(++C.id, { at: C.t + Math.max(1, +ms || 0), every: Math.max(1, +ms || 0), fn, a }); return C.id; };
  W.clearTimeout = (id) => { if (!C.timers.delete(id)) real.ct(id); };
  W.clearInterval = (id) => { if (!C.timers.delete(id)) real.ci(id); };
  Date.now = () => (C.on ? Math.round(C.date0 + C.t) : real.date());
  performance.now = () => (C.on ? C.perf0 + C.t : real.perf());
  // the page's random numbers: seeded once a seed is given, so a take can be repeated on any build
  const rnd = Math.random.bind(Math);
  Math.random = () => { if (!C.seeded) return rnd(); C.draws++; C.s = (Math.imul(C.s, 1664525) + 1013904223) >>> 0; return C.s / 4294967296; };
  C.seed = (n) => { C.seeded = true; C.s = (n >>> 0) || 1; };
  C.roll = () => { if (C.on) return; C.date0 = 1.8e12; C.perf0 = real.perf(); C.t = 0; C.on = true; };
  C.advance = (ms) => { C.t += ms; for (let g = 0; g < 400; g++) { let best = null, bid = 0; for (const [id, q] of C.timers) if (q.at <= C.t && (!best || q.at < best.at)) { best = q; bid = id; } if (!best) break; if (best.every) best.at += best.every; else C.timers.delete(bid); best.fn(...best.a); } };
  // SOUND. The game's own synth graph, rendered in step with the picture: the offline context is suspended at each tick, the tick
  // runs, the context goes on. Nothing is recorded in real time, nothing is replaced: these are the game's nodes and envelopes.
  C.sound = (seconds, rate = 48000) => {
    const o = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate), own = { suspend: o.suspend.bind(o), resume: o.resume.bind(o) };
    Object.defineProperty(o, 'state', { get: () => 'running' }); o.resume = async () => {}; o.suspend = async () => {}; o.close = async () => {};
    const AC = function () { return o; }; W.AudioContext = AC; W.webkitAudioContext = AC; C.audio = { ctx: o, own, rate };
    return C.audio;
  };
})();
