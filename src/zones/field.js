// Z1 — A WARNING ZONE IN CELLS (`&zones=z1`). Pure functions, no Phaser: a shape in, a picture out.
//
// The shape is the game's own description of where the blow lands (Telegraph.js `shape`, what `contains` tests). It is laid on
// the floor's 4 px grid once, as a list of cells that each know three things: how far along the sweep they lie, how far in from
// the edge, and which way the attack runs over them. A frame is then one walk down that list, turning those into a shade.
//
// WHAT IT SAYS, as the shipped zone does, each with its own means:
//   WHERE      a hard edge, whole from the first frame, over a dark cut that holds it on any floor; the attacker's own hue
//              outside and the red of danger inside it, whoever he is
//   WHEN       a wall of heat that starts at the caster and reaches the edge as the blow lands, cooling in broken steps behind
//   WHICH WAY  arrowheads running the way the attack will go, at the speed it will go
//   NOW        the last quarter: the edge beats white, faster and faster
// Nothing outside the shape is ever painted as danger: the cut round it is dark, and a circle's clock stands off it.
export const C = 4;
const TAU = Math.PI * 2, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const noise = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wrap = (a) => a - TAU * Math.round(a / TAU);
export const mix = (a, b, k) => { let o = 0; for (const s of [16, 8, 0]) { const p = (a >> s) & 255; o |= Math.round(p + (((b >> s) & 255) - p) * k) << s; } return o; };
const abgr = (c, a) => ((Math.round(a * 255) << 24) | ((c & 255) << 16) | (c & 0xff00) | (c >> 16)) >>> 0;

/** Two of a shape are the same picture when these agree. */
export const keyOf = (s) => (s.kind === 'circle' ? `o${s.r}` : s.kind === 'cone' ? `c${s.len}/${s.spreadDeg}/${s.angle.toFixed(3)}` : `l${s.len}/${s.width}/${s.angle.toFixed(3)}`);
/** How long the sweep is, in cells. */
export const reachOf = (s) => (s.kind === 'circle' ? s.r : s.len) / C;

/** The shape on the grid. `cracks`: the fractures of a floor under load, as Telegraph.js seeded them. */
export function makeField(s, cracks = null) {
  const R = reachOf(s), half = s.kind === 'cone' ? (s.spreadDeg * Math.PI) / 360 : 0, hw = s.kind === 'lane' ? s.width / 2 / C : 0, ca = Math.cos(s.angle || 0), sa = Math.sin(s.angle || 0);
  // the box: a circle's clock stands four cells off it
  let x0, y0, x1, y1;
  if (s.kind === 'circle') { x0 = y0 = -Math.ceil(R) - 6; x1 = y1 = Math.ceil(R) + 6; } else {
    const pts = [[0, 0]];
    if (s.kind === 'cone') { for (let i = 0; i <= 12; i++) { const a = (s.angle || 0) - half + (i / 6) * half; pts.push([Math.cos(a) * R, Math.sin(a) * R]); } } else for (const [u, v] of [[0, hw], [0, -hw], [R, hw], [R, -hw]]) pts.push([ca * u - sa * v, sa * u + ca * v]);
    x0 = Math.floor(Math.min(...pts.map((p) => p[0]))) - 2; x1 = Math.ceil(Math.max(...pts.map((p) => p[0]))) + 2; y0 = Math.floor(Math.min(...pts.map((p) => p[1]))) - 2; y1 = Math.ceil(Math.max(...pts.map((p) => p[1]))) + 2;
  }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, at = [], D = [], E = [], P = [], B = [], G = [], K = [], S = [], cut = [], clock = [];
  const P1 = s.kind === 'lane' ? 110 / C : Math.max(11, Math.min(22, R * 0.42)), n = s.kind === 'circle' ? (R > 40 ? 12 : R > 24 ? 8 : 6) : half * R > 40 ? 14 : 1, crack = cracks?.length ? crackMap(cracks, R, x0, y0, w, h) : null;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = x0 + i + 0.5, y = y0 + j + 0.5, d = Math.hypot(x, y); let e, along, way = 0, col = 99;
    if (s.kind === 'circle') { e = R - d; along = d; const a = Math.atan2(y, x), q = Math.abs(wrap(a * n) / n) * d; way = q; col = q; } else if (s.kind === 'cone') { const a = Math.abs(wrap(Math.atan2(y, x) - s.angle)); e = Math.min(R - d, a >= Math.PI / 2 + half ? -d : Math.sin(half - a) * d); along = d; if (n > 1) col = way = Math.abs(wrap(wrap(Math.atan2(y, x) - s.angle) * n) / n) * d; else { way = a * d * 0.55; col = 0; } } else { along = x * ca + y * sa; const v = Math.abs(-x * sa + y * ca); e = Math.min(along, R - along, hw - v); way = v; col = 0; }
    const o = j * w + i;
    if (e < 0) {
      if (e >= -1.2) cut.push(o);
      if (s.kind === 'circle' && e < -2.2 && e > -4.6) { const t = ((Math.atan2(y, x) + Math.PI / 2 + TAU) % TAU) / TAU, k = Math.floor(t * 24); if (Math.abs(t * 24 - k - 0.5) * (TAU / 24) * d < 0.8) clock.push(o, k); }
      continue;
    }
    at.push(o); D.push(along); E.push(e); B.push(BAYER[(((y0 + j) & 3) << 2) | ((x0 + i) & 3)] / 16 + 0.03);
    G.push(noise((x0 + i) >> 1, (y0 + j) >> 1) * 0.72 + noise(x0 + i, y0 + j) * 0.28);                 // for coming apart: lumps, not a screen
    // where this cell stands in the run of arrowheads: a phase in cells. A lane's arrow is as wide as the lane; a circle's, or a wide fan's, stand in columns
    P.push(n > 1 && col > Math.min(3.7, (Math.PI * d) / n * 0.7) ? NaN : way);
    K.push(crack ? crack[o] : 0);
    // which streak of the blow it lies in: they run out along the attack, two cells wide where they end
    S.push(noise(s.kind === 'lane' ? Math.floor((-x * sa + y * ca) / 2) : Math.floor((Math.atan2(y, x) * R) / 2.4), 7));
  }
  return { kind: s.kind, x: x0, y: y0, w, h, R, hw, period: P1, at: Int32Array.from(at), D: Float32Array.from(D), E: Float32Array.from(E), P: Float32Array.from(P), B: Float32Array.from(B), G: Float32Array.from(G), S: Float32Array.from(S), K: Uint8Array.from(K), columns: n > 1, cut: Int32Array.from(cut), clock: Int32Array.from(clock) };
}
// each cell of a crack: when it opens, 1..100; +100 for the glowing cell in the middle of it
function crackMap(list, R, x0, y0, w, h) {
  const m = new Uint8Array(w * h), put = (x, y, v) => { const i = Math.floor(x) - x0, j = Math.floor(y) - y0; if (i < 0 || j < 0 || i >= w || j >= h) return; const o = j * w + i, was = m[o]; if (!was || (v > 100 && was <= 100) || ((v > 100) === (was > 100) && v < was)) m[o] = v; };
  for (const f of list) {
    const n = f.pts.length - 1;
    for (let i = 0; i < n; i++) {
      const a = f.pts[i], b = f.pts[i + 1], len = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * R * 1.4));
      for (let k = 0; k <= len; k++) {
        const u = k / len, x = (a.x + (b.x - a.x) * u) * R, y = (a.y + (b.y - a.y) * u) * R, v = Math.max(1, Math.min(99, Math.round((f.at + ((i + u) / n) * (1 - f.at)) * 100))), thick = i < 2;
        put(x, y, 100 + v); put(x + 1, y, v); put(x, y + 1, v); if (thick) { put(x - 1, y, v); put(x, y - 1, v); }
      }
    }
  }
  return m;
}

/** The colours of one zone. `color` its own hue, `fill` the hue of its floor, as the game chose them. */
export function rampOf(color, fill, safe) {
  if (safe) return { edge: color, lit: 0xd8ffe4, tones: [mix(color, 0x02100a, 0.66), mix(color, 0x02100a, 0.4), color], hot: [0xb8ffd0, 0xf4fff8], way: 0xc0ffd8, spark: 0xffffff, inner: mix(color, 0x02100a, 0.5), safe };
  return { edge: color, lit: mix(color, 0xffffff, 0.55), tones: [mix(fill, 0x120406, 0.55), mix(fill, 0x120406, 0.16), mix(fill, 0xff8a50, 0.55)], hot: [0xffb070, 0xfff0d0], way: mix(color, 0xffd8a8, 0.6), spark: 0xffe8c0, inner: mix(fill, 0xff3020, 0.55), safe };
}

/**
 * One frame into `px` (Uint32, one word a cell, `F.w` wide rows of `stride`). `t` 0..1 is the wind-up, `ms` how long it has
 * run, `q` {in: the arrows run inward, speed: px a ms, stress}. Returns how far the wall of heat has got, in cells.
 */
export function paintZone(px, stride, F, ramp, t, ms, q) {
  const { at, D, E, P, B, G, K } = F, n = at.length, heat = t * t, front = F.R * t, late = Math.max(0, (t - 0.75) / 0.25), beat = late > 0 && Math.abs(Math.sin(late * late * 22)) > 0.5, tick = Math.floor(ms / 70);
  const wall = 1.1 + heat * 1.3, edgeC = abgr(beat ? 0xffffff : ramp.safe ? ramp.edge : mix(ramp.edge, 0xffffff, heat * 0.5), 1), edge2 = abgr(beat ? ramp.lit : ramp.inner, 1), edgeW = beat ? 2 : 1;
  const a = 0.6 + 0.24 * Math.floor(heat * 3.99) / 3, T0 = abgr(ramp.tones[0], a), T1 = abgr(ramp.tones[1], a), T2 = abgr(ramp.tones[2], Math.min(1, a + 0.12)), H0 = abgr(ramp.hot[0], 1), H1 = abgr(ramp.hot[1], 1), W0 = abgr(ramp.way, 1), W1 = abgr(mix(ramp.way, ramp.tones[1], 0.45), 0.9), AHEAD = abgr(ramp.edge, 0.34), WAY = abgr(ramp.edge, 0.85), SPARK = abgr(ramp.spark, 1);
  const cutC = abgr(0x05050a, 0.78), run = ((ms * q.speed) / C) % F.period, per = F.period, inward = q.in, circle = F.kind === 'circle', char = 0.3 + 0.34 * heat, vein = 0.03 + 0.05 * heat, cool = 16 + F.R * 0.25;
  const CR0 = abgr(0x1a0608, 0.95), CR1 = abgr(mix(0xb82c10, 0xfff0b0, Math.min(1, heat * 1.3)), 1);
  for (let i = 0; i < F.cut.length; i++) px[row(F.cut[i], F.w, stride)] = cutC;
  // a circle's clock: twenty-four notches off its edge, lit clockwise from the top
  const lit = abgr(ramp.way, 1), out = abgr(mix(ramp.edge, 0x08080c, 0.7), 0.8), sec = t * 24;
  for (let i = 0; i < F.clock.length; i += 2) px[row(F.clock[i], F.w, stride)] = F.clock[i + 1] < sec ? lit : out;
  for (let i = 0; i < n; i++) {
    const e = E[i], d = D[i], b = B[i], o = F.w === stride ? at[i] : row(at[i], F.w, stride); let c;
    if (e < edgeW) { px[o] = !beat && noise(at[i], tick) < 0.03 + heat * 0.09 && !ramp.safe ? SPARK : edgeC; continue; }
    const age = front - d;
    // the arrowheads: the phase of this cell in a pattern that runs with the attack
    let way = 0;
    if (e > 1.6 && P[i] === P[i] && !(circle && d < 7)) {
      const v = circle ? (inward ? d - P[i] + run : d + P[i] - run) : d + P[i] * (F.kind === 'lane' ? Math.min(1, 9 / F.hw) : 1) - run, m = ((v % per) + per) % per;
      way = m < 2.4 ? 2 : !F.columns && m >= 4.4 && m < 5.6 ? 1 : 0;
    }
    if (age >= 0) {
      const k = K[i];
      if (k && (k > 100 ? k - 100 : k) <= t * 100) c = k > 100 ? CR1 : CR0;
      else if (age < wall) c = age < wall * 0.6 ? H1 : H0;
      else if (age < wall + 1.5 + heat * 2) c = b < 0.62 ? H0 : T2;
      else if (way === 2) c = W0;
      else if (way === 1) c = W1;
      else if (age < wall + 7 + heat * 5) c = b < 0.55 - (age - wall) * 0.05 ? T2 : T1;
      else { const v = G[i] - char, f = 1 - (age - wall) / cool; c = v < 0 && v > -vein * f ? T2 : b < 0.2 + 0.5 * heat ? T1 : T0; }      // scorched deck: embers behind the heat, then dark
    } else if (way === 2) c = WAY; else if (way === 1) c = b < 0.5 ? WAY : 0; else c = e < 2 ? edge2 : b < 0.13 ? AHEAD : 0;
    if (c) px[o] = c;
  }
  // the molten middle of a floor under load
  if (q.stress && t > 0) { const r = (7 + 26 * t) / C; for (let i = 0; i < n; i++) if (D[i] < r) px[F.w === stride ? at[i] : row(at[i], F.w, stride)] = D[i] < r * 0.55 ? H1 : B[i] < 0.75 || D[i] < r * 0.8 ? H0 : T2; }
  return front;
}
/**
 * The blow has landed: `u` 0..1 over the moment the zone still stands, in three pictures. Streaks thrown out along the attack,
 * white where they end, with the edge lit all round; then only their ends, in the zone's own colour; then sparks of its edge.
 * A wide zone gets fewer: half a screen of white would hide the fight and hurt the eyes.
 */
export function paintFlash(px, stride, F, ramp, u) {
  const { at, D, E, G, S } = F, W = abgr(ramp.safe ? 0xd8ffe4 : 0xffffff, 1), L = abgr(ramp.safe ? ramp.edge : 0xffd8c0, 1), H = abgr(ramp.edge, 1), T = abgr(ramp.tones[2], 0.8), Q = abgr(ramp.tones[1], 0.7), step = u < 0.34 ? 0 : u < 0.67 ? 1 : 2, wide = at.length > 4000, some = wide ? 0.48 : 0.85;
  for (let i = 0; i < at.length; i++) {
    const r = D[i] / F.R, e = E[i], o = F.w === stride ? at[i] : row(at[i], F.w, stride), h = S[i], k = (h * 13.7) % 1, on = k < some, from = 0.12 + 0.68 * h; let c = 0;
    if (step === 0) c = e < 2 ? W : on && r > from ? (r > from + (wide ? 0.34 : 0.2) ? W : r > from + 0.1 ? L : H) : r > 0.2 + 0.3 * h ? T : Q;
    else if (step === 1) c = e < 1 ? L : on && r > from * 0.5 + 0.46 ? (r > 0.9 ? L : H) : G[i] < r * 0.5 ? Q : 0;
    else c = e < 1 ? (G[i] < 0.5 ? H : 0) : on && k < 0.4 && r > 0.86 ? H : 0;
    if (c) px[o] = c;
  }
}
function row(o, w, stride) { return w === stride ? o : Math.floor(o / w) * stride + (o % w); }
