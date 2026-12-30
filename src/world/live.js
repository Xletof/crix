// WHAT MOVES IN A LIVING ARENA. A room lists its moving parts as data (`room.live`); this plays them. Nothing here has a body,
// and nothing here draws from Math.random: the room's life never touches the fight.
import Phaser from 'phaser';

const T = 4, ADD = Phaser.BlendModes.ADD;
const rng = (seed) => { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
// how bright a changing light is at time t (ms), in steps, 0..1
const WAVE = {
  pulse: (t, o) => { const q = 0.5 - 0.5 * Math.cos((t / o.ms + (o.ph || 0)) * Math.PI * 2); return (o.lo ?? 0.3) + (1 - (o.lo ?? 0.3)) * q; },
  beacon: (t, o) => { const q = (t / o.ms + (o.ph || 0)) % 1; return q < 0.12 ? 1 : q < 0.24 ? 0.5 : q < 0.36 ? 0.2 : 0; },
  // a tube that is failing: long steady stretches, then a stutter
  fault: (t, o) => { const q = (t + (o.ph || 0) * o.ms) % o.ms, k = o.ms - 620; if (q < k) return 1; const e = Math.floor((q - k) / 45); return [0, 1, 0.2, 1, 0, 0, 0.5, 0, 1, 0.3, 1, 0, 1, 1][e] ?? 1; },
  arc: (t, o) => { const q = (t + (o.ph || 0) * o.ms) % o.ms; if (q > 520) return 0; return [1, 0.1, 0.7, 0, 0, 1, 0.4, 0, 0.9, 0.2, 0, 0][Math.floor(q / 44)] ?? 0; },
  on: () => 1,
};

export class Live {
  constructor(view) {
    this.v = view; this.t = 0; this.items = []; this.rnd = rng(0x9e37 + view.data.id.length * 7919);
    for (const a of view.data.live) { const make = KIND[a.t]; if (make) this.items.push(make(this, a)); }
  }
  im(a, f, x, y, depth, o = {}) { const p = a.frames[f], m = this.v.place(this.v.sheet, p, x ?? p.x ?? a.x, y ?? p.y ?? a.y, depth, o.lo); if (o.add) m.setBlendMode(ADD); if (o.sf != null) m.setScrollFactor(o.sf); return m; }
  tick(dt) { this.t += dt; for (const i of this.items) i(this.t, dt); }
  end() { this.items = []; }
}
const show = (m, f, fr) => { if (m._k !== f) { m._k = f; m.setFrame(fr); } };

const KIND = {
  /** frames played in place */
  anim(L, a) { const m = L.im(a, 0, a.x, a.y, a.depth ?? -7, a); const fr = a.frames.map((p) => L.v.frame(p)); return (t) => show(m, Math.floor(t / a.ms + (a.ph || 0)) % fr.length, fr[Math.floor(t / a.ms + (a.ph || 0)) % fr.length]); },
  /** a light that changes, cast shadows and all; its lamp picture (frames[0]) goes with it */
  light(L, a) {
    const parts = L.v.lights(a.light), w = WAVE[a.wave || 'pulse'], lamp = a.frames.length ? L.im(a, 0, a.x, a.y, a.depth ?? -7.5, { add: true }) : null;
    return (t) => { let k = w(t, a) * (a.k ?? 1); if (a.house) k *= 1 - L.v.power; k = Math.round(k * 8) / 8; for (const p of parts) p.setVisible(k > 0).setAlpha(k); lamp?.setVisible(k > 0).setAlpha(k); };
  },
  /** a light whose shape turns (a fan in front of a lamp): its pictures played in order */
  gobo(L, a) { const sets = a.sets.map((q) => L.v.lights(q)); let was = -1; return (t) => { const on = 1 - L.v.power, f = Math.floor(t / a.ms) % sets.length; if (f !== was) { was = f; sets.forEach((q, i) => { for (const p of q) p.setVisible(i === f); }); } for (const p of sets[f]) p.setAlpha(on); }; },
  /** bright packets running along a trough */
  flow(L, a) { const ms = Array.from({ length: a.n }, () => L.im(a, 0, a.x, a.y, -7.2, { add: true })), len = Math.abs(a.len), sg = Math.sign(a.len); return (t) => ms.forEach((m, i) => { const q = Math.floor(t / a.ms + i * len / a.n) % len; if (a.dir === 'v') m.setPosition((a.x + 1) * T, (a.y + sg * q - 5) * T); else m.setPosition((a.x + sg * q - 5) * T, (a.y + 1) * T); m.setAlpha(q < 6 || q > len - 7 ? 0.35 : 0.8); }); },
  /** lamps lighting one after another along a line, toward the way out */
  chase(L, a) { const ms = a.frames.length ? Array.from({ length: a.n }, (_, i) => L.im(a, 0, a.x + a.dx * i - (a.frames[0].w >> 1), a.y + (a.dy || 0) * i - (a.frames[0].h >> 1), -7, { add: true })) : []; return (t) => { const h = (t / a.ms) % (a.n + (a.gap || 6)); for (let i = 0; i < ms.length; i++) { const d = h - i, k = d < 0 || d > 3 ? 0 : 1 - Math.floor(d) / 3; ms[i].setVisible(k > 0).setAlpha(k); } }; },
  /** a figure walking up and down behind glass */
  walker(L, a) { const m = L.im(a, 0, a.x, a.y, a.depth ?? -7), fr = a.frames.map((p) => L.v.frame(p)); let x = a.x + a.w * L.rnd(), d = L.rnd() < 0.5 ? -1 : 1, wait = 0; return (t, dt) => { if (wait > 0) { wait -= dt; return; } x += d * dt * (a.v || 0.006); if (x < a.x || x > a.x + a.w) { x = Math.max(a.x, Math.min(a.x + a.w, x)); d = -d; wait = 900 + L.rnd() * 3800; } else if (L.rnd() < dt / 9000) { wait = 1200 + L.rnd() * 2600; if (L.rnd() < 0.5) d = -d; } m.setFlipX(d < 0); m.x = Math.round(x) * T; show(m, Math.floor(t / 240) % fr.length, fr[wait > 0 ? 0 : Math.floor(t / 240) % fr.length]); }; },
  /** the errand droid: runs its rounds along `path`, stops, looks about, and bolts from a blast */
  droid(L, a) {
    const sets = { R: [0, 1], L: [2, 3], D: [4], U: [5] }, fr = a.frames.map((p) => L.v.frame(p)), m = L.im(a, 0, 0, 0, 10), P = a.path; let i = 0, x = P[0][0], y = P[0][1], wait = 0, hurry = 0;
    L.v.scene.events.on('player-fire', L.v._scare = () => { const p = L.v.scene.player; if (p && Math.hypot(p.x / T - x, p.y / T - y) < 60) hurry = 900; });
    return (t, dt) => { hurry -= dt; const [tx, ty] = P[(i + 1) % P.length], dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy); if (wait > 0 && hurry <= 0) { wait -= dt; } else { const v = dt * (hurry > 0 ? 0.085 : 0.034); if (d <= v) { x = tx; y = ty; i = (i + 1) % P.length; wait = L.rnd() < 0.5 ? 0 : 500 + L.rnd() * 1700; } else { x += dx / d * v; y += dy / d * v; } }
      const s = sets[Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'L' : 'R') : dy < 0 ? 'U' : 'D'], f = s[wait > 0 ? 0 : Math.floor(t / 90) % s.length]; m._k !== f && show(m, f, fr[f]); m.setPosition(Math.round(x) * T, Math.round(y - a.frames[f].h) * T).setDepth(y * T); };
  },
  /** ships crossing the far picture */
  ships(L, a) { const fr = a.frames.map((p) => L.v.frame(p)), n = a.n || 3, ms = Array.from({ length: n }, () => L.im(a, 0, 0, 0, a.depth ?? -25, { sf: a.sf }).setVisible(false)); let wait = a.first ?? 2500, x = 0, y = 0, d = 1, v = 0; const cam = L.v.scene.cameras.main, b = cam.getBounds(), sy = b.bottom - cam.height;
    return (t, dt) => { if (wait > 0) { if ((wait -= dt) > 0) return; d = L.rnd() < 0.5 ? -1 : 1; v = a.v * (0.8 + L.rnd() * 0.5); const wide = 720 + b.width * a.sf; x = d > 0 ? -120 : wide + 60; y = L.v.spec.bounds.h - sy + sy * a.sf + (a.y0 + L.rnd() * a.dy) * T; for (const m of ms) m.setVisible(true).setFlipX(d < 0); }
      x += d * v * dt; ms.forEach((m, i) => { m.x = Math.round((x - d * i * a.gap * T) / T) * T; m.y = Math.round((y + (i % 2 ? 1 : i ? -1 : 0) * a.gap * T * 0.5) / T) * T; show(m, 0, fr[Math.floor(t / 900) % fr.length]); }); if (d > 0 ? x > 720 + b.width * a.sf + 400 : x < -400) { wait = a.every * (0.6 + L.rnd() * 0.8); for (const m of ms) m.setVisible(false); } }; },
  /** a fighter going over the open deck: only its shadow is seen */
  overfly(L, a) { const m = L.im(a, 0, 0, 0, -6).setVisible(false); let wait = a.first ?? 6000, q = 0, x0 = 0, x1 = 0; return (t, dt) => { if (wait > 0) { if ((wait -= dt) > 0) return; q = 0; x0 = L.rnd() * L.v.data.w; x1 = L.rnd() * L.v.data.w; m.setVisible(true); L.v.scene.fx?.shake && a.shake && L.v.scene.fx.shake(0.0016, 260); } q += dt / 1100; const y = L.v.data.h + 30 - q * (L.v.data.h + 130); m.setPosition(Math.round(x0 + (x1 - x0) * q) * T, Math.round(y) * T); if (q >= 1) { m.setVisible(false); wait = a.every * (0.7 + L.rnd() * 0.7); } }; },
  /** a racked fighter drops, runs south under the deck and out of the bay; the next one is let down into its place */
  launch(L, a) { const m = L.im(a, 0, a.x, a.y, -20), g = L.im(a, 1, a.x, a.y, -19.9, { add: true }).setVisible(false), y0 = a.y; let st = 0, q = -(a.first ?? 5000), y = y0, v = 0; const put = () => { m.setY(Math.round(y) * T); g.setY(Math.round(y - 13) * T); }; g.setX((a.x + (a.frames[0].w >> 1) - (a.frames[1].w >> 1)) * T);
    return (t, dt) => { q += dt; if (st === 0) { const hot = q > a.every - 1300; g.setVisible(hot && Math.floor(q / 90) % 2 === 0); if (q > a.every) { st = 1; v = 0.004; g.setVisible(true); } } else if (st === 1) { v = Math.min(0.34, v + dt * 0.00028); y += v * dt; put(); if (y > a.end) { st = 2; q = 0; m.setVisible(false); g.setVisible(false); } } else if (st === 2) { if (q > 2600) { st = 3; y = y0 - 44; m.setVisible(true); put(); } } else { y = Math.min(y0, y + dt * 0.016); put(); if (y >= y0) { st = 0; q = 0; } } }; },
  /** steam from a vent, now and then */
  steam(L, a) { const fr = a.frames.map((p) => L.v.frame(p)), ms = [0, 1, 2].map(() => L.im(a, 0, a.x, a.y, a.depth ?? a.y * T).setVisible(false)); let wait = (a.ph ?? L.rnd()) * a.every, q = -1; return (t, dt) => { if (q < 0) { if ((wait -= dt) > 0) return; q = 0; } q += dt; ms.forEach((m, i) => { const k = (q - i * 190) / 120, f = Math.floor(k); const on = f >= 0 && f < fr.length; m.setVisible(on); if (on) { show(m, f, fr[f]); m.setPosition((a.x - 9 + (i - 1) * 2) * T, (a.y - 20 - f - i) * T); } }); if (q > 190 * 2 + 120 * fr.length) { q = -1; wait = a.every * (0.6 + L.rnd() * 0.8); } }; },
  /** a picture sliding slowly back and forth (a crane trolley, a drifting capital ship) */
  drift(L, a) { const m = L.im(a, 0, a.x, a.y, a.depth ?? -26, { sf: a.sf, lo: a.lo }); const cam = L.v.scene.cameras.main, b = cam.getBounds(), sy = b.bottom - cam.height, ox = a.sf != null ? b.x * a.sf : 0, oy = a.sf != null ? L.v.spec.bounds.h - sy + sy * a.sf : 0; return (t) => { const k = 0.5 - 0.5 * Math.cos((t / a.ms + (a.ph || 0)) * Math.PI * 2); m.setPosition(ox + Math.round(a.x + a.dx * k) * T, oy + Math.round(a.y + (a.dy || 0) * k) * T); }; },
};
