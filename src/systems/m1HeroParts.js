// M1 — WHAT EVERY VIEW OF THE PROTAGONIST IS MADE OF (`&motion=m1`): the canvas, the approved palette, the helmets, limbs
// and the pack's flame. Pure pixel data, no Phaser and no DOM. Used by `m1HeroPaint.js` (side, front, back) and
// `m1QuarterPaint.js` (the two three-quarter views).

export const M1H = { w: 40, h: 34, ox: 8, oy: 6 };
export const OUTLINE = '#06070a';
export const HS = { hi: '#f2f8fb', lit: '#b8c7d2', mid: '#7f8f9e', dk: '#525d6b', sh: '#323a45' };   // beskar
export const HU = { lit: '#51473a', mid: '#362f27', dk: '#231f1a' };                                 // flight suit
export const HC = { lit: '#6c563e', mid: '#4b3c2c', dk: '#2e241b' };                                 // cape
export const HL = { lit: '#a57e4a', mid: '#71552f' };                                                // leather
export const HB = '#17161a', HV = '#07090c', CYAN = '#7fe8ff';
// the pack's exhaust, hottest first: his own colour family, never the enemy's red
export const JET = { core: '#ffffff', hot: '#d9fbff', mid: '#7fe8ff', cool: '#2f9fe0', tail: '#1b5fa8' };

export function grid(w = M1H.w, h = M1H.h) {
  const c = new Array(w * h).fill(null);
  const g = { w, h, c, dx: 0, dy: 0 };
  g.at = (dx, dy) => { g.dx = dx; g.dy = dy; return g; };                   // part offset
  g.raw = (x, y, col) => { if (col && x >= 0 && y >= 0 && x < w && y < h) c[y * w + x] = col; };
  g.px = (x, y, col) => g.raw(x + g.dx, y + g.dy, col);
  g.get = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? c[y * w + x] : null);
  g.rect = (x, y, rw, rh, col) => { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) g.px(x + i, y + j, col); };
  g.hl = (y, x0, x1, col) => { for (let x = x0; x <= x1; x++) g.px(x, y, col); };
  g.vl = (x, y0, y1, col) => { for (let y = y0; y <= y1; y++) g.px(x, y, col); };
  // painted light (exhaust, glints) goes on after the outline, so it never gets a black edge
  g.outline = (col = OUTLINE) => {
    const add = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (c[y * w + x]) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = g.get(x + dx, y + dy); if (v && v !== col) { add.push(y * w + x); break; } }
    }
    for (const i of add) c[i] = col;
  };
  // rows of characters through a palette, top-left at (x, y); ' ' and '.' are transparent
  g.art = (x, y, rows, pal) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) g.px(x + i, y + j, pal[ch]); }));
  return g;
}

export const P = {
  H: HS.hi, L: HS.lit, M: HS.mid, D: HS.dk, S: HS.sh, u: HU.lit, U: HU.mid, v: HU.dk,
  c: HC.lit, C: HC.mid, k: HC.dk, t: HL.lit, T: HL.mid, B: HB, V: HV, Y: CYAN,
};

// ── shared parts ───────────────────────────────────────────────────────────
// Helmets, 9 wide x 8 high: the approved cells of `heroHelmet` / `heroSide`, as art.
const HELM_SIDE = [
  '.LHLL..',
  'LLLLLL.',
  'DLLLLLL',
  'DMMMVVY',
  'DMMMMMV',
  'DMMMMMV',
  'DMMMMMV',
  '.DDDDDD'];
const HELM_FRONT = [
  '..LHLL...',
  '.LHLLLLL.'.slice(0, 9),
  'LLLLLLLLL'.slice(0, 8) + 'D',
  'LYVVVVVDD',
  'LMMVVMMD.',
  'LMMVVMMD.',
  'LMMVVMMD.',
  '.DDDDDD..'];
const HELM_BACK = [
  '...LHLL..',
  'L.LHLLLL.',
  'DLMMMMMMD',
  'DLMMMMMMD',
  '.LMMMMMMD',
  '.LDDDDDDD',
  '.LMMMMMMD',
  '..DDDDDD.'];
export const helm = (g, dir, x, y) => g.art(x, y, dir === 'side' ? HELM_SIDE : dir === 'front' ? HELM_FRONT : HELM_BACK, P);

export const PAULDRON = ['LHM', 'MMM', 'DDD'];
// a limb: a 2-wide polyline with a lit upper/right edge, ending in a boot or a glove
export function limb(g, pts, col, w = 2) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= n; k++) { const x = Math.round(x0 + ((x1 - x0) * k) / n), y = Math.round(y0 + ((y1 - y0) * k) / n); g.rect(x, y, w, w, col[0]); if (col[1]) g.px(x + w - 1, y, col[1]); }
  }
}
export function leg(g, hip, knee, foot, near = true, toe = 1) {
  limb(g, [hip, knee, foot], near ? [HU.mid, HU.lit] : [HU.dk, null]);
  if (near) { g.px(knee[0], knee[1], HS.lit); g.px(knee[0] + 1, knee[1], HS.mid); }
  g.rect(foot[0] - (toe < 0 ? 1 : 0), foot[1] + 1, 3, 2, HB); if (near) g.px(foot[0] + (toe < 0 ? -1 : 2), foot[1] + 1, HU.lit);
}

// ── THE EXHAUST — painted per frame, hottest cells nearest the nozzle ──────
// `dir` is the direction the flame leaves in, in cells; `len` its length; `f` picks the flicker phase.
export function flame(g, x, y, dx, dy, len, f, w = 2) {
  const L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, px = -uy, py = ux;
  for (let i = 0; i < len; i++) {
    const t = i / len, half = Math.max(0, (w / 2) * (t < 0.25 ? 0.8 + t : 1.15 * (1 - t) + 0.12));
    for (let s = -2; s <= 2; s++) {
      if (Math.abs(s) > half + 0.3) continue;
      const jag = ((i * 7 + s * 5 + f * 11) % 4 + 4) % 4;
      if (t > 0.55 && jag === f % 4) continue;
      if (t > 0.8 && (i + f) % 2) continue;
      const cx = Math.round(x + ux * i + px * s), cy = Math.round(y + uy * i + py * s);
      const heat = t + Math.abs(s) * 0.22;
      g.raw(cx, cy, heat < 0.18 ? JET.core : heat < 0.36 ? JET.hot : heat < 0.6 ? JET.mid : heat < 0.85 ? JET.cool : JET.tail);
    }
  }
}

// ── A LEG THAT WORKS ───────────────────────────────────────────────────────
// hip, knee, ankle, and how the boot meets the deck. Both boots always point the way he faces: a foot turned the other way
// is the first thing the eye finds wrong in a profile.
const BOOTS = {
  flat: [0, 1, ['BBv.', 'BBBu']],            // planted
  heel: [0, 0, ['.BBu', 'BBB.', 'B...']],    // the strike: toe up, heel first
  toe: [-1, 0, ['BB..', 'BBB.', '.BBu']],    // pushing off: heel up, on the ball of the foot
  kick: [-2, 0, ['BBB', 'BB.', 'uB.']],      // swung up behind him, sole to the rear
  air: [0, 0, ['BBB.', '.BBu']],             // reaching, toe a little down
};
const LIMB = { near: ['#453b30', '#5f523f', HU.dk], far: ['#2f2923', '#3d352c', '#1c1916'] };
export function legP(g, [hip, knee, foot, boot = 'flat'], near = true) {
  const [c, lit, dk] = near ? LIMB.near : LIMB.far, steep = (a, b) => Math.abs(b[1] - a[1]) >= Math.abs(b[0] - a[0]);
  const at = (a, b, k, n) => [Math.round(a[0] + ((b[0] - a[0]) * k) / n), Math.round(a[1] + ((b[1] - a[1]) * k) / n)];
  const seg = (a, b, w, plate) => {
    const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1), up = steep(a, b);
    for (let k = 0; k <= n; k++) {
      const [x, y] = at(a, b, k, n);
      if (up) { g.hl(y, x, x + w - 1, c); g.px(x, y, dk); g.px(x + w - 1, y, plate && k > 0 && k < n ? plate : lit); }
      else { g.vl(x + 1, y, y + w - 1, c); g.px(x + 1, y, plate && k > 0 && k < n ? plate : lit); g.px(x + 1, y + w - 1, dk); }
    }
  };
  seg(knee, foot, 2, near ? HS.mid : HS.sh);                                       // the greave
  seg(hip, knee, steep(hip, knee) ? 3 : 2, near ? HS.dk : HS.sh);                  // the thigh plate
  g.hl(knee[1], knee[0] + 1, knee[0] + 2, near ? HS.mid : HS.dk); if (near) g.px(knee[0] + 2, knee[1], HS.lit);
  const [bx, by, rows] = BOOTS[boot];
  g.art(foot[0] + bx, foot[1] + by, rows, near ? { B: '#1d1b20', u: '#6a5a46', v: '#2c282a' } : { B: '#141317', u: HU.lit, v: '#1f1c1e' });
}
// The eight positions of a running leg in profile, drawn by hand (hip at column 5, row 0 under the belt). t/T/d thigh cloth,
// k/K knee plate, g/G/s greave, B boot, u its lit toe cap, v the sole.
export const RUNLEG = [
  // strike: reaching out ahead, heel down, toe up
  ['....dtTT', '....dtTTT', '......dtkK', '.......sKgG', '........sgGu', '........BBBBu', '........BBv'],
  // load: the knee bends over the foot as his weight comes down
  ['....dtTT', '....dtTTkK', '......dtKk', '.......sgG', '.......BBBu', '.......vBBBu'],
  // stand: straight under him
  ['....dtTT', '....dtTT', '....dtKk', '....sgKG', '....sgG', '....BBBu', '....vBBBu'],
  // push: stretched out behind, on the ball of the foot
  ['....dtTT', '...dtTT', '...dtKk', '..sgKK', '..sgG', '.sgG', '.BBB', '.vBBu'],
  // leave: the toe has gone, the shin starts up behind him
  ['....dtTT', '....dtTT', '....dtKk', '.BsgGKk', 'BBsgG', 'BBB', '.uv'],
  // kick: the heel all the way up
  ['....dtTT', '....dtTT', 'BB..dtKk', 'BBsgGKk', 'vBsgG', '.u'],
  // drive: the knee comes through, the shin folded under it
  ['....dtTTT', '....dtTTkK', '.....dtKk', '....sgGG', '...sgG', '...BBB', '....vBu'],
  // reach: the knee is highest, the shin swings out
  ['....dtTTT', '....dtTTTk', '......dtKkK', '........sgG', '........sgG', '.........BBBu', '.........vBBu'],
];
const LEGMAP = {
  near: { t: '#4a4034', T: '#65573f', d: '#2c261f', k: HS.lit, K: HS.mid, g: HS.mid, G: HS.dk, s: HS.sh, B: '#1f1d22', u: '#77654d', v: '#121115' },
  far: { t: '#2b2620', T: '#372f27', d: '#1c1916', k: HS.dk, K: HS.sh, g: HS.sh, G: '#333a44', s: '#262b33', B: '#141317', u: '#3f372d', v: '#0d0c0f' },
};
// The dash: short, bent and close together, so he crosses the floor as one block. N is the leg on the camera's side.
Object.assign(RUNLEG, {
  goN: ['....dtTTkK', '......dtKk', '.......BBBu', '.......vBBBu'],                                  // coiled: the front knee over its boot
  goF: ['...dtTT', '..dtKk', '.BsgG', '.vBBu'],                                                     //         the rear boot driving off its toe
  under: ['....dtTT', '....dtKk', '....sgKG', '....BBBu', '....vBBBu'],                              // the boots pass under him
  tuck: ['....dtTTT', '....dtTTkK', '.....sgKk', '...BBsG', '...vBBu'],
  lead: ['....dtTTT', '.....dtTkK', '......sgKk', '.......BBBu', '.......vBBu'],                    // a short stride, half a run's
  trail: ['....dtTT', '...dtKk', '..sgKG', '.BBG', '.vBBu'],
  digN: ['....dtTTT', '......dtTkK', '.......sgKk', '........sgGBu', '.........BBB'],                // heels in, toes up, out ahead of him
  digF: ['....dtTT', '.....dtTkK', '......sgKk', '......sgGBu', '.......BBB'],
  sitN: ['....dtTTkKk', '.......BBBu', '.......vBBBu'],                                            // everything folds down over the boots
  sitF: ['...dtTKk', '..sBBBu', '..vBBBu'],
});
// the same poses seen end on: [cells ahead of the hip, rows off the deck]
const AHEAD = { 0: [6, 0], 1: [3, 0], 2: [0, 0], 3: [-4, 0], 4: [-5, 1], 5: [-4, 2], 6: [0, 1], 7: [5, 1], goN: [3, 0], goF: [-2, 0], under: [0, 0], tuck: [1, 1], lead: [3, 0], trail: [-3, 0], digN: [5, 0], digF: [2, 0], sitN: [3, 0], sitF: [-2, 0], st: [0, 0] };

/** One leg in profile, its hip's left cell at (x, y). `tilt`: rows down per cell ahead, for a stride seen from three quarters. */
export function runLeg(g, x, y, k, near = true, tilt = 0, flip = false) {
  const map = near ? LEGMAP.near : LEGMAP.far;
const rows = RUNLEG[k], boot = Math.min(...rows.map((q) => { const i = q.search(/[Buv]/); return i < 0 ? 99 : i; }));
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    const c = Math.round((i - 4) * (tilt ? 0.88 : 1)), t = 'Buv'.includes(ch) ? (boot - 4.5) * tilt + (i - boot) * tilt * 0.35 : (i - 5) * tilt;      // a boot stays a boot: it hardly tips
    g.px(flip ? x + 2 - c : x + c, y + j + Math.round(t), map[ch]);
  }));
}
// a leg seen end on: what is nearer the camera is lower on the screen, and what is behind him is darker
function legF(g, x, hip, ahead, lift, outer) {
  const back = ahead < -1, c = back ? [LIMB.far[0], LIMB.far[1]] : [LIMB.near[0], LIMB.near[1]], foot = Math.max(hip + 2, Math.max(21, Math.min(24, Math.round(22 + ahead * 0.4))) - lift), knee = Math.min(foot - 1, hip + (foot - hip > 4 ? 2 : 1));
  g.rect(x, hip, 3, foot - hip, c[0]); g.vl(outer, hip, foot - 1, c[1]);
  g.hl(knee, x, x + 2, back ? HS.dk : HS.mid); if (!back) g.px(x, knee, HS.lit);
  if (foot - knee > 1) { g.rect(x, knee + 1, 3, foot - knee - 1, back ? HS.sh : HS.dk); if (!back) g.px(x + 1, knee + 1, HS.mid); }
  g.rect(x, foot, 3, 2, back ? '#141317' : '#1f1d22'); g.px(x + 1, foot, back ? '#3f372d' : '#77654d'); if (ahead > 2) g.hl(foot, x, x + 2, '#77654d');
}
/**
 * Both legs, pointing one of eight ways (`d`: 0 right, 1 down-right, 2 toward the camera ... 7 up-right) whatever the body
 * above them faces. `c` is the middle of his hips; `slim`: a body seen from the side has them closer.
 */
export function legsTo(g, d, c, y, n, f, slim = false) {
  if (d === 2 || d === 6) {
    const sg = d === 2 ? 1 : -1, xs = slim ? [c - 3, c] : [Math.floor(c - 3), Math.floor(c + 2)], L = [n, f].map((k, i) => ({ x: xs[i], a: AHEAD[k][0] * sg, l: AHEAD[k][1], o: i ? xs[i] + 2 : xs[i] })).sort((p, q) => p.a - q.a);
    for (const p of L) over(g, (t) => legF(t, p.x, y, p.a, p.l, p.o));
    return;
  }
  const flip = d > 2 && d < 6, side = d === 0 || d === 4;
  if (side) { over(g, (t) => runLeg(t, Math.round(c - 1), y, f, false, 0, flip)); over(g, (t) => runLeg(t, Math.round(c - 1), y, n, true, 0, flip)); return; }
  const dn = d === 1 || d === 3, w = slim ? 2 : 3, L = Math.round(c - w), R = Math.round(c + 1), nx = dn !== flip ? L : R, fx = dn !== flip ? R : L;
  over(g, (t) => runLeg(t, fx, y - (dn ? 1 : 0), f, false, dn ? 0.3 : -0.26, flip)); over(g, (t) => runLeg(t, nx, y, n, true, dn ? 0.3 : -0.26, flip));
}

/** A leg he stands on, knee soft, `n` rows from the belt to the deck. */
export function standLeg(g, x, y, n, near = true) {
  const art = ['....dtTT', '....dtTT', '....dtTT', '....dtKk', '....sgG', '....BBBu', '....vBBBu'], map = near ? LEGMAP.near : LEGMAP.far;
  g.art(x - 4, y, art.slice(art.length - n), map);
}

/** Paint a part in front of what is already there, cut out of it by a one-cell dark line. */
export function over(g, paint, col = '#0c0b0d') {
  const t = grid(g.w, g.h); t.at(g.dx, g.dy); paint(t);
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const v = t.get(x, y);
    if (v) { g.raw(x, y, v); continue; }
    if (g.get(x, y) && (t.get(x - 1, y) || t.get(x + 1, y) || t.get(x, y - 1) || t.get(x, y + 1))) g.raw(x, y, col);
  }
}

// ── THE CAPE IN FLIGHT ─────────────────────────────────────────────────────
// A cloth pulled off the shoulders at (x, y) and streaming back (`dir` 1: forward, past him) for `len` cells, `slope` rows per cell (+ falls, - climbs).
// `f` 0 to 2 is its beat: the wave runs down it and the folds move, the shoulder end never does.
export function capeFly(g, x, y, { len = 10, slope = 0.2, f = 0, th = 7, end = 3, dir = -1 } = {}) {
  for (let c = 0; c <= len; c++) {
    const u = c / len, w = Math.sin(c * 0.8 + f * Math.PI + 0.6) * 1.3 * u, top = Math.round(y + slope * c + w), n = Math.max(1, Math.round(th + (end - th) * u ** 1.4));
    for (let j = 0; j < n; j++) {
      if (c >= len - 1 && (Math.floor(f) & 1 ? j === 0 : j === n - 1)) continue;                  // the hem comes to a point, on the other side each beat
      const fold = c > 1 && (j === 2 + (c + Math.floor(f) * 2 >> 2) % 3) && (c + Math.floor(f)) % 5 < 3;
      g.px(x + dir * c, top + j, j === n - 1 ? HC.dk : j === 0 ? HC.lit : fold ? HC.dk : HC.mid);
    }
  }
}
// The same cloth hanging from the shoulders and dragged back by the run: `sweep` cells at the hem, with a wave `f` (0 to 1,
// one lap per cycle) travelling down it.
export function capeHang(g, x, y, { rows = 10, w = 5, grow = 2, sweep = 3, f = 0, amp = 1.1 } = {}) {
  for (let i = 0; i < rows; i++) {
    const u = i / Math.max(1, rows - 1), wave = Math.sin((f - u * 0.75) * Math.PI * 2) * amp * u, x0 = Math.round(x - sweep * u ** 1.35 + wave), n = Math.round(w + grow * u), last = i === rows - 1;
    for (let k = 0; k < n; k++) {
      if (last && (k === 0 || (k + Math.round(f * 4)) % 4 === 3)) continue;        // the worn hem
      const fold = i > 2 && k === 2 + Math.round((f * 2 + u) % 2);
      g.px(x0 + k, y + i, last || k === n - 1 ? HC.dk : k === 0 ? HC.lit : fold ? HC.dk : HC.mid);
    }
  }
}
/**
 * The cape blown out along (vx, vy) from (x, y): a sheet of cloth `len` cells long and `w` wide at the shoulders, narrowing,
 * with a wave running down it (`f`, 0 to 1) and a torn end. One shape for every direction he can be moving in.
 */
export function capeBlow(g, x, y, vx, vy, { len = 9, w = 7, f = 0, amp = 1, taper = 0.4 } = {}) {
  const m = Math.hypot(vx, vy) || 1, ux = vx / m, uy = vy / m, R = Math.ceil(len + w), up = uy * 0 + ux;      // `up`: which edge the light is on
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const u = (i * ux + j * uy) / len, v0 = -i * uy + j * ux;
    if (u < -0.12 || u > 1.05) continue;
    const v = v0 - Math.sin((u * 0.9 - f) * Math.PI * 2) * amp * Math.max(0, u), hw = (w / 2) * (1 - taper * u * u), k = Math.floor(v + hw);
    if (Math.abs(v) > hw || (u > 0.75 && u > (w > 9 ? 1 - 0.1 * Math.abs(((k + Math.round(f * 3)) % 5) - 2) - 0.12 * (v / hw) ** 2 : 1 - 0.11 * ((k * 5 + Math.round(f * 4)) % 3)))) continue;
    const lit = Math.abs(ux) > 0.4 ? v * Math.sign(up) < -hw + 1 : v0 * -Math.sign(uy || 1) > hw - 1, dark = Math.abs(ux) > 0.4 ? v * Math.sign(up) > hw - 1 : v0 * -Math.sign(uy || 1) < -hw + 1, fold = u > 0.2 && Math.abs(v + hw * 0.1) < 0.5;
    g.px(Math.round(x) + i, Math.round(y) + j, u > 0.92 ? HC.dk : lit ? HC.lit : dark || fold ? HC.dk : HC.mid);
  }
}
