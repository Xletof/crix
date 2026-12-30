// F1 — THE BIG ONES: the Super (its gathering, its blast, its casings), what Vader does with a shot (turns a bolt, swallows a
// Super, throws it back) and the cluster pod with its missiles. All of it is presentation of calls the game already makes:
// the shipped effect runs unseen and this is drawn for it, at the same place, the same way and for as long.

import { setBolt } from './sheet.js';
import { BOLT_LEN, FLASHES, HITS, ORB, PARRY, POD, POP, SUPER } from './forms.js';
import { PALETTE } from './palette.js';
import { arc } from './shine.js';
import { BURST, BURST_MS, BURST_R } from './burst.js';

const C = 4, TAU = Math.PI * 2, BRASS = [0xffe9a0, 0xe8b440, 0xb07c20, 0x6e4a14];
const PP = PALETTE.super, PR = PALETTE.returned, HEAT = [0xffffff, PP[3], PP[2], PP[1], PP[0]];

export class Big {
  constructor(shots) {
    this.shots = shots; this.scene = shots.scene; this.rings = []; this.pulls = []; this.orb = null; this.blastAt = -1e9; this.marked = new Set(); this.fan = []; this.bursts = []; this.charged = new Map();
    this.stats = { blasts: 0, casings: 0, parries: 0, caught: 0, orb: 0, missiles: 0, pods: 0 };
  }
  destroy() { this.rings.length = this.pulls.length = this.fan.length = this.bursts.length = 0; this.charged.clear(); this.orb = null; }
  /** Where the hero's rifle ends, as drawn; without the drawn rifle, where the game says the shot leaves. */
  _mouth(x, y) { const m = this.shots.hero.at; return m && this.shots.hero.gun.visible ? m : { x, y }; }

  seams(wrap) {
    const s = this.scene, fx = s.fx, me = this, S = this.shots, px = S.px;
    // the arenas light the room at every shipped explosion (src/world/install.js) and ask here first: what this file draws
    // brings its own light
    const mine = (k) => me.muted || (k === 1.1 && S.clock - me.blastAt < 160) || (k === 1.2 && S.at === 'wall');
    fx.__hush = mine; S.off.push(() => { delete fx.__hush; });
    // ── the Super
    wrap(s, 'firePlayerSuper', (o) => function (a, ...r) { me.gather(a); return S.cloak(() => o.call(this, a, ...r)); });
    wrap(s, '_superBlast', (o) => function (...a) { const was = me.blasting; me.blasting = true; try { return o.apply(this, a); } finally { me.blasting = was; } });
    wrap(fx, 'superMuzzleFlash', (o) => function (x, y, ang, ...r) { me.blast(x, y, ang); me.muted = true; try { return S.cloak(() => o.call(this, x, y, ang, ...r)); } finally { me.muted = false; } });
    wrap(fx, 'burstDir', (o) => function (...a) { return me.blasting ? S.cloak(() => o.apply(this, a)) : o.apply(this, a); });
    // its second pop comes 45 ms later by a timer of its own; a pellet's or the orb's end on a wall brings one too
    wrap(fx, 'explosion', (o) => function (x, y, k, ...r) {
      if (me.muted || !mine(k)) return o.call(this, x, y, k, ...r);
      if (k === 1.2 && S.clock - (me.wallAt ?? -1e9) > 120) { me.wallAt = S.clock; me.burst(x, y); }      // one blast for a fan of pellets
      return S.cloak(() => o.call(this, x, y, k, ...r));
    });
    wrap(fx, 'ejectCasing', (o) => function (x, y, ang, ...r) { me.casing(x, y, ang); return S.cloak(() => o.call(this, x, y, ang, ...r)); });
    // the plain game's rifle flash; under P2-A and B2 this call never gets here with a picture of its own
    wrap(fx, 'muzzleFlash', (o) => function (x, y, ang, ...r) { if (!s._p2a) me.rifle(x, y, ang); return S.cloak(() => o.call(this, x, y, ang, ...r)); });
    // ── Vader and a shot
    wrap(fx, 'saberParry', (o) => function (x, y, a, out, ...r) {
      me.stats.parries++; S.splat(PARRY, PR, x, y, a, y + 60);
      px.sparks(x, y, out, 0.4, 7, 420, [0xffffff, PR[3], PR[2], PR[1]], 0); px.sparks(x, y, a + Math.PI, 1.1, 3, 240, [0xffffff, PR[3], PR[2]], 0); px.glow(x, y + 22, 56, PR[2], 100, 0.22, 0.6);
      return S.cloak(() => o.call(this, x, y, a, out, ...r));
    });
    wrap(fx, 'superCaught', (o) => function (x, y, hx, hy, ...r) { me.stats.caught++; me.pulls.push({ x, y, hx, hy, t: 0, ms: 140 }); S.splat(HITS.m, PP, x, y, Math.atan2(hy - y, hx - x) + Math.PI, y + 60); return S.cloak(() => o.call(this, x, y, hx, hy, ...r)); });
    wrap(fx, 'superCharged', (o) => function (x, y, ms, ...r) { me.rings.push({ x, y, r0: 21, r1: 4, t: 0, ms, pal: PR, w: 2 }); return S.cloak(() => o.call(this, x, y, ms, ...r)); });
    // ── the pod
    wrap(s, 'clusterSplit', (o) => function (x, y, z = 0, ...r) {
      S.splat(POP, PALETTE.flak, x, y - z, 0, 3000 + y); px.sparks(x, y - z, 0, Math.PI, 12, 330, [0xffffff, 0xfff094, 0xffca2a, 0xb0800e], 0);
      const was = S.at; S.at = null; me.pod = true; try { return o.call(this, x, y, z, ...r); } finally { me.pod = false; S.at = was; }
    });
    wrap(fx, 'airBurst', (o) => function (...a) { return me.pod ? S.cloak(() => o.apply(this, a)) : o.apply(this, a); });
    wrap(fx, 'impactRing', (o) => function (...a) { return me.pod ? S.cloak(() => o.apply(this, a)) : o.apply(this, a); });
    // each missile brings a shadow and a line to its target; the line is the second thing its call adds
    wrap(s, '_clusterFragment', (o) => function (x, y, z, a, reach, target = null) {
      const dl = this.sys.displayList, own = Object.prototype.hasOwnProperty.call(dl, 'add'), prev = dl.add, got = [];
      dl.add = function (c, ...r) { got.push(c); return prev.call(this, c, ...r); };
      let b; try { b = o.call(this, x, y, z, a, reach, target); } finally { if (own) dl.add = prev; else delete dl.add; }
      const t = b && S.tag.get(b);
      if (t) { t.line = got.flat().filter((q) => q?.type === 'Graphics').pop(); t.target = target; }
      return b;
    });
  }

  // ── the Super ─────────────────────────────────────────────────────────────
  // light drawn in to the mouth of the rifle for the length of the wind-up: the ring closes, grains run ahead of it
  gather(ang) {
    const p = this.scene.player, m = this._mouth(p.x + Math.cos(ang) * 36, p.y + Math.sin(ang) * 36), px = this.shots.px;
    this.rings.push({ x: m.x, y: m.y, r0: 10, r1: 2, t: 0, ms: 70, pal: PP, w: 1, on: true });
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.3, r = 46 + (i % 3) * 9; px.emit({ x: m.x + Math.cos(a) * r, y: m.y + Math.sin(a) * r, vx: (-Math.cos(a) * r) / 0.08, vy: (-Math.sin(a) * r) / 0.08, life: 74, ramp: [PP[1], PP[2], PP[3], 0xffffff], size: 1, end: 2 }); }
  }
  blast(x, y, ang) {
    const S = this.shots, px = S.px, m = this._mouth(x, y), c = Math.cos(ang), s = Math.sin(ang), at = (d) => [m.x + c * d, m.y + s * d];
    this.blastAt = S.clock; this.stats.blasts++;
    S.splat(SUPER, PP, m.x, m.y, ang, Math.max(m.y, y) + 40, { held: 2 });
    this.from = { x: m.x, y: m.y, c, s };
    px.glow(m.x + c * 60, m.y + s * 60 + 26, 170, PP[2], 200, 0.24, 0.6); px.glow(m.x + c * 40, m.y + s * 40 + 26, 84, PP[3], 120, 0.26, 0.6);
    px.sparks(...at(30), ang, 0.34, 16, 640, HEAT, 0); px.sparks(...at(12), ang, 1, 8, 330, HEAT, 0);
    // the powder smoke rolls out along the shot and is left hanging
    for (let i = 0; i < 9; i++) { const d = 14 + i * 13, w = px.r(-0.24, 0.24), a = ang + w; px.emit({ x: m.x + Math.cos(a) * d, y: m.y + Math.sin(a) * d, z: 2, vx: Math.cos(a) * px.r(60, 170), vy: Math.sin(a) * px.r(60, 170) * 0.8, vz: px.r(6, 30), drag: 3.6, life: px.r(330, 720), ramp: [0xb86a74, 0x74606c, 0x4e4a56, 0x3a3c46], size: i % 3 ? 2 : 3, end: 1, delay: 60 + i * 6 }); }
    // the floor under it is swept: two dark lines away from his feet
    for (const q of [-0.13, 0.13]) px.scuff(m.x + Math.cos(ang + q) * 92, m.y + 26 + Math.sin(ang + q) * 92, ang, 15);
  }
  /** The fan breaking on a wall: one blast for all of it. */
  burst(x, y) {
    const px = this.shots.px, R = BURST_R * C;
    this.bursts.push({ x, y, t: 0, flip: px.rnd() < 0.5 });
    px.glow(x, y, R * 2.1, PP[2], 260, 0.24); px.glow(x, y, R * 1.1, PP[3], 130, 0.26);
    px.ring(x, y + 6, { r0: R * 0.6, r1: R * 2.1, ms: 260, w: 2, ramp: [0xffffff, PP[3], PP[2], PP[1], PP[0]], squash: 0.86, delay: 34 });
    px.chips(x, y, 12, [PP[3], PP[1], 0x4a4650, 0x33323c], 270); px.sparks(x, y, 0, Math.PI, 14, 380, HEAT);
    px.smoke(x, y, 4, 20, R * 0.5, 300); px.dust(x, y + 8, 10, 190); px.scorch(x, y + 6, R * 0.62);
  }
  /** One pellet, for this frame: its image in the deck, and its light (shine.js). */
  pellet(b, t, x, y, ang, len, ph, low) {
    const S = this.shots;
    this.fan.push({ x, y, ang, len });
    S.shine.add(x - Math.cos(ang) * 26, y + 22, 185, 1);
    if (!low) setBolt(S._im(), 'mirror', x, y + 44, ang, len / C, ph).setDepth(5.3).setAlpha(0.6);
  }
  /** Who a pellet went into carries its charge for a moment. */
  struckBy(b, x, y) {
    let e = null, d = 100;
    for (const q of [this.scene.boss, ...this.scene.enemies.getChildren()]) if (q?.active) { const v = Math.hypot(q.x - x, q.y - y); if (v < d) { d = v; e = q; } }
    if (e) this.charged.set(e, 0);
  }
  casing(x, y, ang) {
    const px = this.shots.px, a = ang - Math.PI / 2 + px.r(-0.35, 0.35), v = px.r(70, 130), p = this.scene.player;
    this.stats.casings++;
    px.emit({ x: p.x + Math.cos(ang) * 14, y: p.y + 14 + Math.sin(ang) * 14, z: 16, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: px.r(120, 190), g: 620, drag: 0.6, life: px.r(620, 900), ramp: BRASS, bounce: 0.45, size: 1, end: 1 });
  }
  rifle(x, y, ang) { const S = this.shots, w = this.scene.player.weaponSprite; if (w?.active && w.visible) ({ x, y } = S.tip(w)); S.splat(FLASHES.trooper, PR, x, y, ang, y + 20); S.px.glow(x, y + 22, 46, PR[2], 80, 0.2, 0.6); }

  // ── Vader's answer ────────────────────────────────────────────────────────
  orbAt(x, y) { const o = this.orb; return o?.active && o.x === x && o.y === y ? o : null; }
  strike(b, at) {
    const S = this.shots, px = S.px, v = b.body.velocity, a = Math.atan2(v.y, v.x);
    if (this.struck === b._gen) return; this.struck = b._gen;
    S.stats.strikes[at] = (S.stats.strikes[at] || 0) + 1;
    S.splat(HITS.wallb, PR, b.x + Math.cos(a) * 30, b.y + Math.sin(a) * 30, a, b.y + 60);
    px.sparks(b.x, b.y, a + Math.PI, 1.2, 18, 460, [0xffffff, PR[3], PR[2], PR[1]], 0); px.glow(b.x, b.y + 20, 130, PR[2], 200, 0.24, 0.62); if (at === 'wall') px.scorch(b.x, b.y + 14, 26);
  }

  tick(dt) {
    this.orb = this.scene.bossSuperOrbs?.getChildren().find((o) => o.active) || null;
    for (const [e, t] of this.charged) if (!e.active || t > 210) this.charged.delete(e); else this.charged.set(e, t + dt);
    for (const q of this.bursts) q.t += dt;
    for (const k of ['rings', 'pulls']) { let n = 0; for (const q of this[k]) { q.t += dt; if (q.t < q.ms) this[k][n++] = q; } this[k].length = n; }
  }

  // ── the picture ───────────────────────────────────────────────────────────
  draw(ph, low) {
    const S = this.shots;
    for (const o of S.found.big) { S.hide(o); this.stats.pods++; S.now(POD, o.isTinted && o.tintTopLeft !== 0xffffff ? 1 : 0, o.x, o.y, o.rotation, PALETTE.pod, o.depth); }
    for (const q of this.rings) this._ring(q);
    for (const q of this.pulls) this._pull(q);
    if (this.orb?.visible) this._orb(this.orb, low);
    this._plasma(low);
    this.marked.clear();
  }
  // the charge in it: threads between the pellets while they are still close, out of the mouth, and over whoever was hit; and
  // the light all of that throws
  _plasma(low) {
    const S = this.shots, now = S.clock - this.blastAt, beat = Math.floor(S.clock / 34), F = this.fan, o = this.from;
    if (o && now < 240) S.shine.add(o.x + o.c * 60, o.y + o.s * 60 + 22, 330, now < 70 ? 1 : now < 130 ? 0.8 : now < 190 ? 0.55 : 0.3);
    if (o && now < 120 && !low) { const g = S.gfx(o.y + 41); for (let i = 0; i < 4; i++) { const a = Math.atan2(o.s, o.c) + [-0.52, -0.2, 0.24, 0.5][(i + beat) % 4], l = 96 + ((i * 37 + beat * 29) % 64); arc(g, o.x + o.c * 18, o.y + o.s * 18, o.x + Math.cos(a) * l, o.y + Math.sin(a) * l, beat * 9 + i); } }
    if (F.length > 1 && !low) {
      F.sort((p, q) => p.ang - q.ang);
      if (F[F.length - 1].ang - F[0].ang > Math.PI) F.sort((p, q) => ((p.ang + TAU) % TAU) - ((q.ang + TAU) % TAU));
      const g = S.gfx(Math.max(...F.map((q) => q.y)) + 8), at = (q, u) => [q.x - Math.cos(q.ang) * q.len * u, q.y - Math.sin(q.ang) * q.len * u];
      for (let i = 1; i < F.length; i++) { const p = F[i - 1], q = F[i], d = Math.hypot(p.x - q.x, p.y - q.y); if (d > 150 || (d > 70 && (i + beat) % 3 === 0)) continue; const u = 0.3 + ((i * 5 + beat * 3) % 5) * 0.12; arc(g, ...at(p, u), ...at(q, 0.95 - u), beat * 5 + i, 0.3); }
    }
    F.length = 0;
    for (const [e, t] of this.charged) {
      if (!e.active || !e.visible) continue;
      S.shine.add(e.x, e.y + 26, 150, 0.8 * (1 - t / 230));
      if (low) continue;
      const g = S.gfx(e.depth + 9), hw = Math.min(40, e.displayWidth * 0.3), hh = Math.min(52, e.displayHeight * 0.4);
      for (let i = 0; i < (t < 90 ? 3 : beat % 3 ? 1 : 0); i++) { const a = ((beat * 7 + i * 5) % 12) / 12 * TAU, b = a + 1 + ((beat + i) % 3) * 0.5; arc(g, e.x + Math.cos(a) * hw, e.y + Math.sin(a) * hh, e.x + Math.cos(b) * hw, e.y + Math.sin(b) * hh, beat * 3 + i, 0.4, [0xffffff, PP[3]]); }
    }
    let n = 0;
    for (const q of this.bursts) {
      let f = 0, u = q.t; while (f < BURST_MS.length && u >= BURST_MS[f]) u -= BURST_MS[f++];
      if (f >= BURST_MS.length) continue;
      this.bursts[n++] = q;
      S._im().setTexture(BURST, `b${f}`).setOrigin(0.5).setScale(C).setFlip(q.flip, false).setPosition(Math.floor(q.x / C) * C, Math.floor((q.y - 6) / C) * C).setDepth(q.y + 24).setAlpha(1);
      if (f < 7) S.shine.add(q.x, q.y + 20, 260, 1 - f / 8);
    }
    this.bursts.length = n;
  }
  // a ring closing on a point, broken in eight, each piece a comet's head running inward
  _ring(q) {
    const S = this.shots, u = q.t / q.ms, k = u * u, r = q.r0 + (q.r1 - q.r0) * k, m = q.on ? this._mouth(q.x, q.y) : q, X = Math.floor(m.x / C), Y = Math.floor(m.y / C), R = Math.ceil(r + q.w), g = S.gfx(m.y + 400);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const d = Math.hypot(i, j); if (d > r + 0.5 || d < r - q.w + 0.5) continue;
      const a = ((Math.atan2(j, i) / TAU) * 8 + 8 + u * 1.5) % 1; if (a > 0.62 + 0.38 * u) continue;
      g.fillStyle(a < 0.2 || u > 0.75 ? 0xffffff : u > 0.4 ? q.pal[3] : q.pal[2], 1); g.fillRect((X + i) * C, (Y + j) * C, C, C);
    }
  }
  // what the blade caught runs up it into his hand: the far end lets go first
  _pull(q) {
    const S = this.shots, u = q.t / q.ms, dx = q.hx - q.x, dy = q.hy - q.y, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / C)), g = S.gfx(Math.max(q.y, q.hy) + 60);
    for (let i = Math.floor(n * u); i <= n; i++) {
      const t = i / n, X = Math.floor((q.x + dx * t) / C), Y = Math.floor((q.y + dy * t) / C), wide = u < 0.5 && i % 3 !== 2;
      if (wide) { g.fillStyle(PR[2], 1); g.fillRect((X - 1) * C, (Y - 1) * C, 3 * C, 3 * C); }
    }
    for (let i = Math.floor(n * u); i <= n; i++) { const t = i / n; g.fillStyle(u < 0.6 ? 0xffffff : PR[3], 1); g.fillRect(Math.floor((q.x + dx * t) / C) * C, Math.floor((q.y + dy * t) / C) * C, C, C); }
  }
  _orb(o, low) {
    const S = this.shots, fx = this.scene._superOrbFx, v = o.body.velocity, a = Math.atan2(v.y, v.x), c = Math.cos(a), s = Math.sin(a), i = Math.floor(S.clock / 45) % ORB.n, px = S.px;
    S.hide(o); if (fx) { S.hide(fx.corona); fx.ghosts.forEach((q) => S.hide(q)); }
    this.stats.orb++;
    S.now(ORB, i, o.x, o.y, a, PR, 1990);
    if (low) return;
    for (const [d, al] of [[0, 0.42], [34, 0.26], [66, 0.15]]) S._pool(o.x - c * d, o.y - s * d + 46, PR[2], al);
    // it sheds what it is made of
    if (S.clock - (this.shed || 0) > 26) { this.shed = S.clock; for (const q of [-1, 1]) { const w = px.r(16, 40) * q; px.emit({ x: o.x - c * 30 - s * w, y: o.y - s * 30 + c * w, vx: c * 160, vy: s * 160, drag: 3, life: px.r(170, 300), ramp: [PR[3], PR[2], PR[1], PR[0]], size: 2, end: 1 }); } }
  }

  // ── the pod's missiles ────────────────────────────────────────────────────
  missile(b, t, ph) {
    const S = this.shots, lit = !!t.line?.active && t.line.commandBuffer.length > 0, a = b.rotation, c = Math.cos(a), s = Math.sin(a), n = 4 * C;
    this.stats.missiles++;
    if (t.line?.active) S.hide(t.line);
    setBolt(S._im(), 'shard', b.x + c * n, b.y + s * n, a, lit ? BOLT_LEN.missile : BOLT_LEN.missile * 0.62, ph).setDepth(b.depth).setAlpha(1);
    if (!lit) return;
    if (S.clock - (t.shed || 0) > 30) { t.shed = S.clock; S.px.emit({ x: b.x - c * 26, y: b.y - s * 26, vx: -c * 30, vy: -s * 30, life: 260, ramp: [0xffca70, 0xff7d24, 0x6a5c58, 0x3a3c44], size: 2, end: 1 }); }
    // what it chose: four corners on the floor round that man, and a short dashed lead out of its nose
    const e = t.target; if (!e?.active || !e.alive) return;
    const dx = e.x - b.x, dy = e.y - b.y, d = Math.hypot(dx, dy) || 1, g = S.gfx(b.depth - 1), walk = Math.floor(S.clock / 34) % 6;
    g.fillStyle(0xd87a30, 1);
    for (let i = 7; i < Math.min(26, d / C - 6); i++) if ((i - walk + 6) % 6 < 2) g.fillRect(Math.floor((b.x + (dx / d) * i * C) / C) * C, Math.floor((b.y + (dy / d) * i * C) / C) * C, C, C);
    if (this.marked.has(e)) return; this.marked.add(e);
    const f = S.gfx(e.y - 3), r = 7 + (Math.floor(S.clock / 90) & 1), X = Math.floor(e.x / C), Y = Math.floor((e.y + 14) / C);
    f.fillStyle(0xffa040, 1);
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = X + i * r, y = Y + j * Math.round(r * 0.62); f.fillRect((i < 0 ? x : x - 2) * C, y * C, 3 * C, C); f.fillRect(x * C, (j < 0 ? y : y - 1) * C, C, 2 * C); }
  }
}
