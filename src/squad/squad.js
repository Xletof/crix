// THE SQUAD (`?gunners=g2`; HUMAN brief, 2027-01-02). OPT-IN. Ordinary Gunners and Riflemen, Regular and Elite; never a nemesis.
//
//   1. They always find a way round cover. Every walk is an exact shortest walk for his own body (nav.js), every place he walks to
//      is one he can shoot from, and a man who cannot see the player is never standing still by choice.
//   2. Teamwork. The man the player is busy with holds him there with short steps in the open; while he does, one man (two from
//      four up) swings round to the side.
//   3. Reactions. Hide from most of them for 2.5 s and they push: from both sides, close, without pausing. Hurt one while a mate has the player
//      and he runs for cover, once, and comes back from the side.
//
// What stays: speeds, ranges, the leg-and-settle rhythm of a man with a line in the open, the easing, the plant for the shot, and
// the shot itself (`_maybeFireAt`, frozen, is still the only thing that fires). Two rules make every shot readable: the gun glows on the
// shot's own clock, so a cut line or a hit can never leave a shot unlit, and nobody starts a shot from outside the screen.
//
// The module replaces `_tickSwarm` on the men it is given (`GameScene.spawnEnemyAt`). `Enemy.js` is untouched.
import { Nav } from './nav.js';

export const SQUAD = {
  think: 150,                 // ms between thoughts of a man on his way
  lost: 120,                  // ms without a line before it counts as lost: a flicker at an edge is not a player who hid
  warn: 300, drop: 150,       // the frozen warning's length, and the blind spell that ends it
  hide: 2500, hideMax: 3500,  // ms out of sight of most of them that bring the push; it ends when most have seen him for as long
  side: 1.7, sideOk: 1,       // rad off the front man's bearing: where the flanker goes, and what counts as being there
  again: 2500,                // ms between one man's walks to the side
  hurt: 0.5, rest: 700,       // the health he runs at, and the breath he takes behind cover
};
const MAN = {
  grunt: { near: 150, min: 70, back: 0, band: [110, 140], wide: [230, 290], push: [80, 120] },
  shooter: { near: 340, min: 205, back: 160, band: [230, 280, 330], wide: [240, 290, 335], push: [130, 190] },
};
const { PI, abs, atan2, cos, sin, hypot, min, max, random, exp, sign, sqrt } = Math, TAU = PI * 2, RAYS = 24;
const COS = [], SIN = [], A = []; for (let i = 0; i < RAYS; i++) { COS.push(cos(i / RAYS * TAU)); SIN.push(sin(i / RAYS * TAU)); }
const wrap = (a) => a - TAU * Math.floor((a + PI) / TAU);

class Squad {
  constructor(scene) { this.scene = scene; this.men = []; this.navs = new Map(); this.beat = 0; this.hide = 0; this.push = false; this.front = null; this.think = 0; this.px = NaN; this.vx = this.vy = 0; this.n = 0; this.nBeat = -1; this.O = []; this.X = []; this.Y = []; this.G = []; this.H = []; this.room(); }

  // the floor he is on: new boxes or holes mean a new room
  room() { const s = this.scene; if (s.losRects === this.rects && (s.__pits || null) === this.pits) return; this.rects = s.losRects; this.pits = s.__pits || null; this.navs.clear(); this.hide = 0; this.push = false; for (const m of this.men) { m.nav = this.nav(m.r); go(m); } }
  nav(r) { let n = this.navs.get(r); if (!n) { const { w, h } = this.scene.roomSpec.bounds; this.navs.set(r, n = new Nav((this.rects || []).map((q) => ({ x: q.x, y: q.y, r: q.right, b: q.bottom })), this.pits?.r || [], w, h, r)); } return n; }

  /** Once a tick, before the first man moves. */
  step(dt) {
    const s = this.scene, P = s.player, men = this.men; this.beat++; this.room();
    // the player's own motion over the last moment, and the screen
    const k = min(1, dt / 150); if (dt > 0 && this.px === this.px) { const c = (v) => (v > 420 ? 420 : v < -420 ? -420 : v); this.vx += (c((P.x - this.px) / dt * 1000) - this.vx) * k; this.vy += (c((P.y - this.py) / dt * 1000) - this.vy) * k; } this.px = P.x; this.py = P.y;
    const cam = s.cameras.main, hw = this.hw = cam.width / 2 / cam.zoom, hh = this.hh = cam.height / 2 / cam.zoom; this.cx = cam.scrollX + cam.width / 2; this.cy = cam.scrollY + cam.height / 2;
    // how long he has been out of sight of most of the men near him, and whom he is busy with
    const aim = P.aiming ? P.aim : P.facing, q = min(1, dt / 400); let see = 0, near = 0;
    for (let i = men.length; i--;) { const m = men[i]; if (!m.e.active || !m.e.alive) { men.splice(i, 1); if (m === this.front) this.think = 0; continue; } const on = m.see && abs(wrap(m.b - aim)) < 0.45 ? 1 : 0; m.eye += (on - m.eye) * q; if (m.d < 500) { near++; if (m.see) see++; } }
    this.hide = near && see * 2 <= near ? min(SQUAD.hideMax, this.hide + dt) : max(0, this.hide - dt);
    if (this.push ? this.hide <= 0 : this.hide >= SQUAD.hide) { this.push = !this.push; for (const m of men) m.t = 0; }
    if ((this.think -= dt) <= 0) { this.think = SQUAD.think; this.roles(); }
  }

  /** The front man is whoever the player is busy with; the flankers are whoever gets to his sides soonest. They keep the job until it changes hands. */
  roles() {
    const ready = (m) => m.phase !== 'back' && m.d <= 800; let f = null, top = -1e9, fit = 0;
    for (const m of this.men) if (ready(m)) { fit++; const v = m.eye + (m.see ? 0.5 : 0) + (m === this.front ? 0.35 : 0) + (m.kind.back ? 0.15 : 0) - m.d / 2000; if (v > top) { top = v; f = m; } }
    this.front = f; const slots = fit < 2 ? 0 : fit < 4 ? 1 : 2, taken = { 1: 0, [-1]: 0 }; let n = 0;
    for (const m of this.men) if (m.flank) { let s = 0; if (m !== f && ready(m) && n < slots) { const o = wrap(m.b - f.b); s = abs(o) > SQUAD.sideOk ? sign(o) : m.flank; if (taken[s]) s = taken[-s] ? 0 : -s; } m.flank = s; if (s) { taken[s] = 1; n++; } }
    while (n < slots) { let best = null, bs = 0, c = 1e9; for (const m of this.men) if (m !== f && !m.flank && ready(m)) for (const s of [1, -1]) if (!taken[s]) { const v = abs(wrap(f.b + s * SQUAD.side - m.b)) * 200 + m.d * 0.3 - (m.kind.back ? 0 : 60) - (m.ran ? 120 : 0); if (v < c) { c = v; best = m; bs = s; } } if (!best) break; best.flank = bs; taken[bs] = 1; n++; }
  }

  // Everybody else on the floor, and where each is headed. Swarmlings are everywhere and count for nothing.
  others() { if (this.nBeat === this.beat) return this.n; this.nBeat = this.beat; const { O, X, Y, G, H } = this; let n = 0; for (const o of this.scene.enemies.getChildren()) if (o.active && o.alive && o.enemyType !== 'swarmling') { const d = o._angDest || o._dest || o; O[n] = o; X[n] = o.x; Y[n] = o.y; G[n] = d.x; H[n++] = d.y; } return (this.n = n); }
  /** What standing at a spot beside the others costs, in px of walk. */
  crowd(me, x, y) { const n = this.others(), { O, X, Y, G, H } = this; let q = 19600; for (let i = 0; i < n; i++) { if (O[i] === me) continue; let a = X[i] - x, b = Y[i] - y; if ((a = a * a + b * b) < q) q = a; a = G[i] - x; b = H[i] - y; if ((a = a * a + b * b) < q) q = a; } return q >= 19600 ? 0 : q < 3600 ? 400 : 160 * (1 - (sqrt(q) - 60) / 80); }
  tight(me) { const n = this.others(), { O, X, Y } = this; for (let i = 0; i < n; i++) if (O[i] !== me) { const a = X[i] - me.x, b = Y[i] - me.y; if (a * a + b * b < 2500) return true; } return false; }
  shown(x, y, m) { return abs(x - this.cx) < this.hw - m && abs(y - this.cy) < this.hh - m; }
}

/** Once per ordinary v2.2 Gunner or Rifleman, from `spawnEnemyAt`. */
export function enlist(e) {
  const q = e.scene.__squad ||= new Squad(e.scene), r = e.body.sourceWidth / 2 * e._baseScale; q.room(); const m = { e, q, kind: MAN[e.enemyType], r, nav: q.nav(r), sure: false, phase: 'go', path: null, i: 0, gx: e.x, gy: e.y, gb: 0, gr: 0, t: 0, dur: 0, run: 0, flank: 0, rest: 0, ran: false, hp: e.hp, see: false, blind: 1e3, dropped: false, cut: 0, eye: 0, b: 0, d: 1e3, beat: q.beat, dir: 0, legs: 0, fx: NaN, fy: NaN, side: 0, errand: 0 };
  // one question a tick: whether he sees the player. The frozen shot asks it three times more, from the same two places
  q.men.push(m); e._man = m; e._hasLOS = (ax, ay, bx, by) => (m.sure ? m.see : m.nav.sight(ax, ay, bx, by));
  e._tickSwarm = function (dt, P) { tick(m, dt, P); };
  // one clock: the gun glows for exactly as long as the shot is coming, whatever cuts in
  const gun = e._weaponFx, glow = gun?.tick; if (gun) gun.tick = function (dt) { this.chargeT = e._warnFlashed ? SQUAD.warn - e.fireCd - dt : -1; return glow.call(this, dt); };
}

function tick(m, dt, P) {
  const { e, q, kind } = m; if (m.beat === q.beat) q.step(dt); m.beat = q.beat;
  e.lastKnownX = P.x; e.lastKnownY = P.y; e.lostTrackMs = 0;
  const dx = P.x - e.x, dy = P.y - e.y; m.d = hypot(dx, dy); m.b = atan2(-dy, -dx); m.see = e.canSee(P); m.blind = m.see ? 0 : m.blind + dt; m.t -= dt; m.run -= dt; if (m.side && !m.flank) m.side = m.errand = 0;
  const top = e.cfg.speed * (kind.back ? 1 : 1.2), lost = m.blind > SQUAD.lost; let v = 0;

  // hurt, and a mate has him: fall back to cover, once
  if (e.hp < m.hp) { if (!m.ran && e.hp <= e.hpMax * SQUAD.hurt && q.men.some((o) => o !== m && o.see && o.phase !== 'back')) { m.ran = true; if (cover(m, P)) { m.phase = 'back'; m.rest = -1; } } m.hp = e.hp; }

  if (m.phase === 'back') {
    if (m.rest < 0) { if (walk(m)) m.rest = SQUAD.rest; else v = top * 1.1; } else if ((m.rest -= dt) <= 0 || (m.see && m.d < 180)) go(m);
  }
  const side = m.flank && !q.push && m.run <= 0 && q.front && abs(wrap(m.b - q.front.b)) < SQUAD.sideOk;
  if (m.phase === 'fight' || m.phase === 'leg') {
    if (lost || m.d > kind.near + 40 || (m.d < kind.back && !q.push) || side) go(m);
    else if (m.phase === 'leg') { m.dur -= dt; if (walk(m) || m.dur <= 0) settle(m, q.push ? 100 : 320 + random() * 280); else v = top * (q.push ? 1 : 0.65); } else if ((m.dur -= dt) <= 0 || q.tight(e)) { if (leg(m, P, top)) v = top * 0.65; else { go(m); choose(m, P, false, true); } }   // no room to step: round to another place
  }
  if (m.phase === 'go') {
    const there = m.path && walk(m);
    // in the band, with a line that will last, and nowhere else to be: this is the place
    if (m.see && !side && !m.errand && !q.push && m.d <= kind.near && m.d >= kind.min && steady(m, e.x, e.y, P) && !q.tight(e)) settle(m, 180);
    else if (there && m.see) settle(m, 120); else { if (m.t <= 0 || there || !m.path) { choose(m, P, side); walk(m); } v = top; }
  }

  // the walk, eased; in the band he slows through the warning and stands for the shot
  let tx = 0, ty = 0; if (v && m.path) { const x = m.path[m.i] - e.x, y = m.path[m.i + 1] - e.y, l = hypot(x, y) || 1; tx = x / l * v; ty = y / l * v; }
  if (m.phase === 'fight' || m.phase === 'leg') { if (e._fireAnimTimer > 0 || (e._warnFlashed && e.fireCd < 160)) tx = ty = 0; else if (e._warnFlashed) { tx *= 0.3; ty *= 0.3; } }
  const o = e.body.velocity, k = 1 - exp(-dt / (tx * tx + ty * ty > o.x * o.x + o.y * o.y ? 90 : 70)), vx = o.x + (tx - o.x) * k, vy = o.y + (ty - o.y) * k; e.setVelocity(vx, vy);
  e._aim = lost && vx * vx + vy * vy > 900 ? atan2(vy, vx) : atan2(dy, dx);
  fire(m, dt, P);
}

// The frozen shot, held while he cannot be read: off the screen, or on the run. He readies it all the same, up to where its warning starts.
function fire(m, dt, P) {
  const { e, q } = m, hot = e._warnFlashed;
  if (m.see && m.phase !== 'back' && (hot || q.shown(e.x, e.y, 0))) { if (m.dropped) { e.fireCd = SQUAD.warn + dt - 1e-6; m.dropped = false; } m.cut = 0; shoot(m, dt, P); }
  else if (hot) { m.cut += dt; if (m.cut >= SQUAD.drop || m.phase === 'back') { e._warnFlashed = false; m.dropped = true; m.cut = 0; } }
  else if (m.see && !m.dropped && e.fireCd > SQUAD.warn + dt) shoot(m, dt, P);
}
function shoot(m, dt, P) { m.sure = true; m.e._maybeFireAt(dt, P); m.sure = false; }

const settle = (m, ms) => { m.phase = 'fight'; m.dur = ms; m.path = null; m.e._dest = null; m.errand = m.side = 0; };
const go = (m) => { m.phase = 'go'; m.t = 0; m.path = null; m.errand = m.side = 0; };
const steady = (m, x, y, P) => { const dx = P.x - x, dy = P.y - y, l = 40 / (hypot(dx, dy) || 1); return m.nav.sight(x, y, P.x - dy * l, P.y + dx * l) && m.nav.sight(x, y, P.x + dy * l, P.y - dx * l); };

function head(m, x, y) { const p = m.nav.way(x, y); if (!p) return false; m.path = p; m.i = 0; m.gx = x; m.gy = y; m.gb = atan2(y - m.q.py, x - m.q.px); m.e._dest = { x, y }; return true; }

// Along the path: on to the next corner as soon as it is clear. True when he is there, or was pushed off it.
function walk(m) {
  const { e, nav, path: p } = m; if (!p) return true; while (m.i + 2 < p.length && nav.clear(e.x, e.y, p[m.i + 2], p[m.i + 3])) m.i += 2;
  const x = p[m.i] - e.x, y = p[m.i + 1] - e.y; if (m.i + 2 >= p.length && x * x + y * y < 64) return true; if (!nav.clear(e.x, e.y, p[m.i], p[m.i + 1])) { if (head(m, m.gx, m.gy)) return false; return true; } return false;
}

// WHERE TO GO. Two dozen bearings round the player, at the ranges his gun wants; each costs its walk in px, and everything else that
// speaks against it in px of walk too. The cheapest place with a line wins.
function choose(m, P, side, away) {
  const { e, q, nav, kind } = m, push = q.push; m.t = SQUAD.think; if (side) { m.side = m.flank; m.run = SQUAD.again; } if (push) m.side = 0; m.errand = m.side || away || (m.errand && m.path) ? 1 : 0;
  const R = push ? kind.push : m.side ? kind.wide : kind.band, want = m.side && q.front ? q.front.b + m.side * SQUAD.side : 0, ex = e.x, ey = e.y, o = e.body.velocity, sp = sqrt(o.x * o.x + o.y * o.y);
  let lx = P.x + q.vx * 0.25, ly = P.y + q.vy * 0.25, moved = (lx - P.x) ** 2 + (ly - P.y) ** 2 > 16; if (!moved || !nav.free(lx, ly) || !nav.sight(P.x, P.y, lx, ly)) { lx = P.x; ly = P.y; moved = false; }
  // they spread: a bearing costs more the closer it is to where a mate stands, or is headed
  const apart = (push ? 240 : m.blind > SQUAD.lost ? 140 : 60) / 1.6; A.length = 0; for (const a of q.men) if (a !== m && a.d < 700 && a.phase !== 'back') A.push(a.path && a.phase === 'go' ? a.gb : a.b);
  let best = 1e9, bx = 0, by = 0, bb = 0, br = 0; nav.from(ex, ey);
  const weigh = (b, c, s, r, c0) => {
    const x = lx + c * r, y = ly + s * r, l = sqrt((x - ex) ** 2 + (y - ey) ** 2); let w = c0; if (away && l < 90) w += 400; if (l + w >= best) return; if (!q.shown(x, y, 30)) w += 200; if (l + w >= best || !nav.free(x, y) || !nav.sight(x, y, P.x, P.y)) return;
    w += q.crowd(e, x, y); if (l + w >= best) return; if (!steady(m, x, y, P)) w += 60; if (moved && !nav.sight(x, y, lx, ly)) w += 80; if (l + w >= best) return;
    let d = nav.far(x, y, best - w); if (d === Infinity) return; if (sp > 60) { const z = nav.last, i = z < 0 ? -1 : nav.V[z], hx = (i < 0 ? x : nav.X[i]) - ex, hy = (i < 0 ? y : nav.Y[i]) - ey; d += 110 * (1 - (hx * o.x + hy * o.y) / (sp * (sqrt(hx * hx + hy * hy) || 1))); }   // turning back has to be worth it
    if (d + w < best) { best = d + w; bx = x; by = y; bb = b; br = r; }
  };
  const bias = (b) => { let c = m.side ? 300 * max(0, abs(wrap(b - want)) - 0.35) : 0; for (let i = 0; i < A.length; i++) { const d = abs(wrap(b - A[i])); if (d < 1.6) c += apart * (1.6 - d); } return c; };
  // the place he is already on his way to, moved with the player, goes first and with a head start: most of the others fall at the first sum
  if (m.path && m.gr && R.includes(m.gr)) weigh(m.gb, cos(m.gb), sin(m.gb), m.gr, bias(m.gb) - 90);
  const at = Math.round(m.b / TAU * RAYS); for (let k = 0; k < RAYS; k++) { const i = ((at + (k & 1 ? -(k + 1) >> 1 : k >> 1)) % RAYS + RAYS) % RAYS, c = COS[i], s = SIN[i], a = (lx - ex) * c + (ly - ey) * s, h = abs((lx - ex) * s - (ly - ey) * c); if (h >= best) continue; const b = i / RAYS * TAU, c0 = bias(b); if (h + c0 >= best) continue; for (const r of R) if (abs(a + r) + c0 < best) weigh(b, c, s, r, c0); }
  if (best < 1e9 && head(m, bx, by)) { m.gb = bb; m.gr = br; return; }
  // no such place: the nearest corner he is in sight of. A walk to the player always passes one.
  let z = -1; best = Infinity; if (!nav.ready) nav.reach(); for (let i = 0; i < nav.n; i++) { const d = nav.F[i] + hypot(nav.X[i] - P.x, nav.Y[i] - P.y) * 0.6 + (nav.sight(nav.X[i], nav.Y[i], P.x, P.y) ? 0 : 2000); if (d < best && hypot(nav.X[i] - e.x, nav.Y[i] - e.y) > 8) { best = d; z = i; } } m.gr = 0; if (z >= 0) head(m, nav.X[z], nav.Y[z]);
}

// A LEG in the open fight, as v2.2 walks it: a place in the band a few steps to either side, straight there, then a pause.
function leg(m, P, top) {
  const { e, q, nav, kind } = m, front = m === q.front, R0 = q.push ? kind.push[1] : kind.near - 70, d = m.d, lo = q.push ? kind.push[0] - 10 : kind.min, Rt = max(lo, min(kind.near, d + max(-60, min(60, R0 - d)))), db = (95 + random() * 45) / max(90, Rt); let best = -1e9, bx = 0, by = 0, bd = 0;
  for (const [k, dr] of front ? [[0.9, 0], [0.6, -50], [0.6, 50], [1.6, 0]] : [[1, 0], [1.8, 0], [2.6, 0], [0.9, -60], [0.9, 60]]) for (const dir of [1, -1]) {
    const b = m.b + dir * k * db, r = max(lo, min(kind.near, Rt + dr)), x = P.x + cos(b) * r, y = P.y + sin(b) * r; if (!nav.free(x, y) || !nav.clear(e.x, e.y, x, y) || !nav.sight(x, y, P.x, P.y)) continue;
    let v = (steady(m, x, y, P) ? 1.5 : 0) - q.crowd(e, x, y) / 65 - 0.004 * hypot(x - e.x, y - e.y) + random() * 0.3; if (!q.shown(x, y, 30)) v -= 2; if (hypot(x - m.fx, y - m.fy) < 60) v -= 1.5; if (dir === m.dir) v += m.legs < 2 ? 0.4 : -0.3;
    if (m.flank && q.front && abs(wrap(b - q.front.b)) < SQUAD.sideOk) v -= 1.5; if (v > best) { best = v; bx = x; by = y; bd = dir; }
  }
  if (best === -1e9) return false; const l = hypot(bx - e.x, by - e.y); m.path = [bx, by]; m.i = 0; m.gx = bx; m.gy = by; m.gb = atan2(by - P.y, bx - P.x); m.fx = e.x; m.fy = e.y; m.legs = bd === m.dir ? m.legs + 1 : 1; m.dir = bd; m.phase = 'leg'; m.dur = min(1500, l / (top * 0.65) * 1000 + 250); e._dest = { x: bx, y: by }; return true;
}

// COVER: the nearest corner of a box that the player cannot see, not past him.
function cover(m, P) {
  const { e, nav } = m; nav.from(e.x, e.y).reach(); let z = -1, best = 420; for (let i = 0; i < nav.n; i++) { const d = nav.F[i] + m.q.crowd(e, nav.X[i], nav.Y[i]); if (d < best && hypot(nav.X[i] - P.x, nav.Y[i] - P.y) > max(180, m.d - 40) && !nav.sight(P.x, P.y, nav.X[i], nav.Y[i])) { best = d; z = i; } }
  if (z < 0 || !head(m, nav.X[z], nav.Y[z])) return false; return true;
}
