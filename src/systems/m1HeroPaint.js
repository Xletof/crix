// M1 — THE PROTAGONIST'S OWN MOTION FRAMES (`&motion=m1`, opt-in). Pure pixel data: no Phaser, no DOM, so
// `tests/m1-sheet.mjs` can draw the same frames to a PNG for review.
//
// WHAT WAS WRONG. The V2C hero has a walk, one fire frame and nothing else. A dash was his STANDING frame, wobbled
// ±15 degrees by `Player.preUpdate` (which breaks the 4 px pixel grid) behind a full-screen cyan flash; a hit was a
// white silhouette; the melee rotated the whole sprite; and he had no death at all: the screen went red and he stood
// there. He wears a jetpack that never lit.
//
// THE FRAMES. Same design, same palette, same 4 px grain as `vpPaint.js` (HUMAN-APPROVED, not edited), painted on a
// wider 40x34 canvas so a body can lean, fly and lie down. The approved frame's cell (x, y) is this frame's
// (x + OX, y + OY), so a pose lands on the exact spot the standing body occupied.
//
// Facings: `side` is painted facing right (the seam flips it), `front` toward the camera, `back` away from it.

import { rot90, turn, place } from './m1Pixels.js';

export const M1H = { w: 40, h: 34, ox: 8, oy: 6 };
const OUTLINE = '#06070a';
const HS = { hi: '#f2f8fb', lit: '#b8c7d2', mid: '#7f8f9e', dk: '#525d6b', sh: '#323a45' };   // beskar
const HU = { lit: '#51473a', mid: '#362f27', dk: '#231f1a' };                                 // flight suit
const HC = { lit: '#6c563e', mid: '#4b3c2c', dk: '#2e241b' };                                 // cape
const HL = { lit: '#a57e4a', mid: '#71552f' };                                                // leather
const HB = '#17161a', HV = '#07090c', CYAN = '#7fe8ff';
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

const P = {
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
const helm = (g, dir, x, y) => g.art(x, y, dir === 'side' ? HELM_SIDE : dir === 'front' ? HELM_FRONT : HELM_BACK, P);

const PAULDRON = ['LHM', 'MMM', 'DDD'];
// a limb: a 2-wide polyline with a lit upper/right edge, ending in a boot or a glove
function limb(g, pts, col, w = 2) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= n; k++) { const x = Math.round(x0 + ((x1 - x0) * k) / n), y = Math.round(y0 + ((y1 - y0) * k) / n); g.rect(x, y, w, w, col[0]); if (col[1]) g.px(x + w - 1, y, col[1]); }
  }
}
function leg(g, hip, knee, foot, near = true, toe = 1) {
  limb(g, [hip, knee, foot], near ? [HU.mid, HU.lit] : [HU.dk, null]);
  if (near) { g.px(knee[0], knee[1], HS.lit); g.px(knee[0] + 1, knee[1], HS.mid); }
  g.rect(foot[0] - (toe < 0 ? 1 : 0), foot[1] + 1, 3, 2, HB); if (near) g.px(foot[0] + (toe < 0 ? -1 : 2), foot[1] + 1, HU.lit);
}

// ── THE EXHAUST — painted per frame, hottest cells nearest the nozzle ──────
// `dir` is the direction the flame leaves in, in cells; `len` its length; `f` picks the flicker phase.
function flame(g, x, y, dx, dy, len, f, w = 2) {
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

// ═══════════════════════════════════════════════════════════════════════════
// SIDE (facing right)
// ═══════════════════════════════════════════════════════════════════════════
// The upright body with every part free to move: `b` drops the whole upper body, `lean` shears it (helmet most,
// belt none), the legs are hip / knee / foot points.
function sideUpright(g, o) {
  const b = o.b || 0, L = o.lean || 0, hl = o.head ?? L, sw = o.cape || 0, ch = o.capeH ?? 9;
  const s = (r) => Math.round((L * (18 - r)) / 7);                         // shear by row
  g.at(M1H.ox, M1H.oy);
  // cape
  for (let y = 12; y < 12 + ch; y++) { const k = (y - 12) / 9, x = 4 + s(Math.min(y, 18)) - Math.round(sw * k * k); g.hl(y + b, x, x + 3, HC.mid); g.px(x, y + b, y > 18 ? HC.mid : HC.dk); if (y === 11 + ch) g.hl(y + b, x, x + 3, HC.dk); }
  if (o.far) leg(g, ...o.far, false, o.toe ?? 1);
  if (o.near) leg(g, ...o.near, true, o.toe ?? 1);
  // pack
  for (let y = 10; y <= 18; y++) { const x = 6 + s(y); if (y === 10) { g.px(x, y + b, HS.lit); g.px(x + 1, y + b, HS.mid); } else if (y === 18) g.hl(y + b, x, x + 1, HS.sh); else { g.px(x, y + b, HS.lit); g.px(x + 1, y + b, y > 11 ? HS.dk : HS.mid); } }
  g.px(6, 19 + b, CYAN);
  // torso
  for (let y = 12; y <= 17; y++) {
    const x = 8 + s(y);
    if (y === 17) { g.hl(y + b, x, x + 5, HL.mid); g.px(x + 4, y + b, HL.lit); continue; }
    g.hl(y + b, x, x + 5, HU.mid);
    if (y <= 14) { g.hl(y + b, x + 2, x + 5, y === 12 ? HS.lit : y === 14 ? HS.dk : HS.mid); if (y === 12) g.px(x + 4, y + b, HS.hi); }
  }
  g.rect(11, 18 + b, 2, 2, HB); g.px(11, 18 + b, HS.dk);                    // holster
  // arm: from the shoulder to the hand
  const ax = 12 + s(14), ay = 14 + b, hx = o.hand?.[0] ?? 16, hy = o.hand?.[1] ?? 15;
  const n = Math.max(Math.abs(hx - ax), Math.abs(hy - ay), 1);
  for (let k = 0; k <= n; k++) { const x = Math.round(ax + ((hx - ax) * k) / n), y = Math.round(ay + ((hy - ay) * k) / n); g.px(x, y, k < n * 0.35 ? HU.mid : HS.mid); if (Math.abs(hx - ax) >= Math.abs(hy - ay)) g.px(x, y + 1, k < n * 0.35 ? HU.dk : HS.dk); else g.px(x + 1, y, k < n * 0.35 ? HU.dk : HS.dk); }
  g.rect(hx, hy, 2, 2, HB); g.px(hx, hy, HU.lit);
  // pauldron
  const px = 9 + s(12);
  g.hl(11 + b, px, px + 3, HS.lit); g.px(px + 1, 11 + b, HS.hi); g.hl(12 + b, px, px + 3, HS.mid); g.hl(13 + b, px, px + 3, HS.dk);
  g.hl(11 + b, 11 + s(11), 12 + s(11), HU.dk);
  helm(g, 'side', 9 + hl, 3 + b + (o.headY || 0));
  g.at(0, 0);
}

// THE SLIDE: feet first, leaning back, the lead boot out along the line of travel, the rear knee on the deck. In layers,
// so a diagonal swings the lead leg and the cape while the body stays the same man. [x, y, rows] of each layer.
const SLIDE_TRUNK = [
  '.LM.LHLLM..........',
  '.LMDMMMMLHMM.......',
  '..LMDDDDMMMMS......',
  '...LMDvUUDDDMS.....',
  '....LMDvUUUUUDS....',
  '.....LMDTTtTTUUu...',
  '......SYvTTTUUUUu..',
];
const SLIDE_REAR = [
  '.........vUUUUv',
  '.BB..uUUUUUUUUU',
  'BBBBuUUUUUULHMU',
  'BBB......UUMMD.',
];
const SLIDE_LEAD = {
  side: [20, 25, ['.uu..........BB', 'UUUuuLHM....BBB', '.UUUUMMMUuuuBBB', '..UUU.DUUUUMMBB', '..........UMMB.']],
  down: [19, 25, ['.uu...........', 'UUUuuu........', 'UUUUULHM......', '.UUUUMMMUu..BB', '..UU..DUUUuuBB', '........UUUMBB', '..........MMBB', '...........MB.']],
  up: [20, 21, ['...........BB', '.........MMBB', '.......uuMMBB', '...LHMuUUUUBB', 'uuuMMMUUU....', 'UUUUDUU......', 'UUUUU........', '.UUU.........']],
};
const SLIDE_CAPE = {
  side: [[0, 18, ['...cc......', '.cCCCCc....', 'cCCCCCCCcc.', 'kkCCCCCCCCc', '..cCCkkCCCC', 'cCCCCCCkkCC', 'CCkkkCCCCCC', 'k....kkkCCC', '........kkC']],
    [0, 18, ['.......cc..', '..ccCCCCCc.', '.CCCCCCCCCc', 'cCCkkkCCCCC', 'kk.cCCCkCCC', '.cCCCCCCkCC', 'cCCkkCCCCCC', 'kk...kkCCCC', '........kkk']]],
  down: [[0, 14, ['..cc........', '.cCCc.......', 'cCCCCCc.....', 'kCCCCCCCc...', 'cc.kCCCCCc..', 'CCCc.kCCCCc.', 'kCCCCckCCCCc', '.kkCCCCkCCCC', '....kCCCCCCC', '......kkCCCC']],
    [0, 14, ['............', '...ccc......', '.cCCCCCc....', 'cCCkCCCCCc..', 'kk..kCCCCCc.', '.ccc.kCCCCCc', 'cCCCCckCCCCC', 'kkCCCCCkCCCC', '...kkCCCCCCC', '.......kkCCC']]],
  up: [[0, 20, ['..........cc', '.......cCCCC', '....cCCCCCCC', '..cCCCCkCCCC', 'cCCCCkkCCCCC', 'CCkk.cCCCCCk', 'k..cCCCCCCk.', '..cCCCCkkk..', '..CCkk......']],
    [0, 20, ['..........cc', '........cCCC', '.....cCCCCCC', '..cCCCCCkCCC', '.CCCCCkkCCCC', 'cCkkk.cCCCCC', 'k...cCCCCCk.', '...CCCCkkk..', '...kkk......']]],
};
function sideSlide(g, v, f) {
  g.at(1, 0);
  g.art(...SLIDE_CAPE[v][f], P);
  if (v === 'up') g.art(...SLIDE_LEAD.up, P);                                  // away from the camera: behind him
  g.art(7, 27, SLIDE_REAR, P);
  if (v !== 'up') g.art(...SLIDE_LEAD[v], P);
  g.art(7, 21, SLIDE_TRUNK, P);
  helm(g, 'side', 11, 13);
  g.at(0, 0);
}

// ═══════════════════════════════════════════════════════════════════════════
// FRONT / BACK
// ═══════════════════════════════════════════════════════════════════════════
function legFB(g, x, y0, y1, outer, spread = 0) {
  for (let y = y0; y < y1; y++) { const dx = Math.round((spread * (y - y0)) / Math.max(1, y1 - y0)); g.hl(y, x + dx, x + 2 + dx, HU.mid); g.px(outer + dx, y, HU.lit); if (y === y0 + 2) { g.hl(y, x + dx, x + 2 + dx, HS.mid); g.px(x + dx, y, HS.lit); } }
  g.rect(x + spread, y1, 3, 2, HB); g.px(outer + spread, y1, HU.lit);
}
function armFB(g, x, y, hx = x, hy = y + 4) {
  const n = 4;
  for (let k = 0; k <= n; k++) { const X = Math.round(x + ((hx - x) * k) / n), Y = Math.round(y + ((hy - y) * k) / n); const c = k < 2 ? HU.mid : k < 4 ? HS.mid : HB; g.px(X, Y, c); g.px(X + 1, Y, c); if (k === 2) g.px(X, Y, HS.lit); }
}
const pauld = (g, x, y, flip) => PAULDRON.forEach((r, j) => [...r].forEach((ch, i) => g.px(x + (flip ? 2 - i : i), y + j, P[ch])));

function frontUpright(g, o) {
  const b = o.b || 0, tx = o.tx || 0, hx = o.hx ?? tx, hy = o.hy || 0, sw = o.cape || 0, fl = o.flare || 0;
  g.at(M1H.ox, M1H.oy);
  // the cape behind him: a mass from the shoulders to the hem, opening by `fl` cells a side
  for (let y = 12 + b; y <= (o.hem ?? 21); y++) { const k = (y - 12 - b) / 9, e = Math.round(fl * k), x0 = 6 + tx - e + sw, x1 = 19 + tx + e + sw; g.hl(y, x0, x1, HC.mid); g.px(x0, y, HC.lit); g.px(x1, y, HC.dk); if (y === (o.hem ?? 21)) g.hl(y, x0, x1, HC.dk); }
  const LG = o.legs || [[8, 0], [13, 0]], top = 18 + b, bot = o.foot ?? 23;
  legFB(g, LG[0][0], top, bot - (LG[0][2] || 0), LG[0][0], LG[0][1]);
  legFB(g, LG[1][0], top, bot - (LG[1][2] || 0), LG[1][0] + 2, LG[1][1]);
  g.at(M1H.ox + tx, M1H.oy + b);
  g.rect(7, 12, 10, 5, HU.mid); g.vl(7, 12, 16, HU.lit);
  for (const x of [8, 13]) { g.rect(x, 12, 3, 3, HS.mid); g.hl(12, x, x + 2, HS.lit); g.hl(14, x, x + 2, HS.dk); }
  g.px(8, 12, HS.hi); g.px(13, 12, HS.hi); g.rect(11, 12, 2, 3, HU.dk); g.hl(15, 10, 13, HS.dk); g.px(10, 15, HS.mid);
  g.hl(17, 7, 16, HL.mid); g.px(11, 17, HL.lit); g.px(12, 17, HL.lit); g.px(8, 18, HL.mid); g.px(15, 18, HL.mid);
  const A = o.arms || {};
  armFB(g, 4, 14 + (A.ly || 0), A.lhx ?? 4, A.lhy ?? 18); armFB(g, 18, 14 + (A.ry || 0), A.rhx ?? 18, A.rhy ?? 18);
  pauld(g, 4, 11 + (A.ly || 0), false); pauld(g, 17, 11 + (A.ry || 0), true);
  g.hl(11, 10, 13, HU.dk);
  g.at(M1H.ox + hx, M1H.oy + b + hy); helm(g, 'front', 8, 3);
  g.at(0, 0);
}

// the canisters' tops, seen past his shoulders when he crouches toward the camera
function packTips(g, b) { g.at(M1H.ox, M1H.oy + b); for (const x of [6, 17]) { g.vl(x, 7, 12, HS.lit); g.vl(x + 1, 7, 12, HS.dk); g.px(x, 6, HS.hi); g.px(x + 1, 6, HS.mid); } g.at(0, 0); }

function backUpright(g, o) {
  const b = o.b || 0, tx = o.tx || 0, hx = o.hx ?? tx, hy = o.hy || 0, sw = o.cape || 0, fl = o.flare || 0;
  g.at(M1H.ox, M1H.oy);
  const LG = o.legs || [[8, 0], [13, 0]], top = 18 + b, bot = o.foot ?? 23;
  legFB(g, LG[0][0], top, bot - (LG[0][2] || 0), LG[0][0], LG[0][1]);
  legFB(g, LG[1][0], top, bot - (LG[1][2] || 0), LG[1][0] + 2, LG[1][1]);
  // cape, flaring by `fl` cells a side at the hem
  const hem = o.hem ?? 21;
  for (let y = 12 + b; y <= hem; y++) {
    const k = (y - 12 - b) / Math.max(1, hem - 12 - b), e = Math.round(fl * k * k), s = Math.round(sw * k);
    g.hl(y, 6 + tx + s - e, 17 + tx + s + e, y === hem ? HC.dk : HC.mid); g.px(6 + tx + s - e, y, HC.lit);
    if (y >= 17) for (const x of [7, 12, 16]) g.px(x + tx + s, y, HC.dk);
  }
  g.at(M1H.ox + tx, M1H.oy + b);
  const A = o.arms || {};
  armFB(g, 4, 14 + (A.ly || 0), A.lhx ?? 4, A.lhy ?? 18); armFB(g, 18, 14 + (A.ry || 0), A.rhx ?? 18, A.rhy ?? 18);
  pauld(g, 4, 11 + (A.ly || 0), false); pauld(g, 17, 11 + (A.ry || 0), true);
  packBack(g, 8, 11);
  g.hl(11, 10, 13, HU.dk);
  g.at(M1H.ox + hx, M1H.oy + b + hy); helm(g, 'back', 7, 3);
  g.at(0, 0);
}
function packBack(g, x0, y0) {
  for (const x of [x0, x0 + 6]) {
    g.px(x, y0, HS.lit); g.px(x + 1, y0, HS.mid);
    g.rect(x, y0 + 1, 2, 6, HS.mid); g.vl(x, y0 + 1, y0 + 6, HS.lit); g.vl(x + 1, y0 + 2, y0 + 6, HS.dk);
    g.hl(y0 + 7, x, x + 1, HS.sh); g.px(x + (x === x0 ? 0 : 1), y0 + 8, CYAN);
  }
  g.rect(x0 + 2, y0 + 2, 4, 5, HS.sh); g.hl(y0 + 2, x0 + 2, x0 + 5, HS.dk);
  g.px(x0 + 3, y0 + 4, HS.mid); g.px(x0 + 4, y0 + 4, HS.dk);
}

// Sliding at the camera, three-quarters on: leaning back up the screen, the lead leg reaching down it with the sole to us, the
// cape streaming away behind his shoulder.
const SLIDE_TOWARD_CAPE = [
  ['..c...cc......', '.cCc.cCCc..c..', '.CCCcCCCCcCCc.', 'cCCCCCCCCCCCC.', 'CCCkCCCkCCCCCc', '.CCkCCCkCCkCCC', '.kCCkCCCkCkCCC', '..CCkCCCkCCkCC', '..kCCkCCCkCCCC', '...CCCkCCCkCCC', '...kCCCCCCkCCC', '....kCCCCCCCCC', '.....kCCCCCCCC', '......kkCCCCCC'],
  ['........c.....', '..cc...cCCc...', '.cCCCc.CCCCcc.', 'cCCCCCcCCCCCC.', 'kCCCkCCCkCCCCc', '.kCCCkCCkCCkCC', '..CCCkCCCkCkCC', '..kCCCkCCkCCkC', '...CCCkCCCkCCC', '...kCCCkCCkCCC', '....CCCCCCkCCC', '....kCCCCCCCCC', '.....kCCCCCCCC', '......kkCCCCCC'],
];
const SLIDE_TOWARD_TRUNK = ['LHM.LHMMuuLHM.MHL.', 'MMMUMMMMvvMMMUMMM.', 'DDDUDDDMMDDDUUDDD.', '.MMvUUDDDDUUUUMMM.', '.BBMTTTTttTTTTUBBu', '....uUUUUUUUUUUUUU', '....vUUUvUUUUUUUUU'];
const SLIDE_TOWARD_LEAD = ['UUUuu........', 'UUUUUULHM....', '.UUUUUMMMu...', '...UUUUUUUBBB', '......UUUBBBB', '........BSSDB', '........BBBBB', '........BSDSB', '.........BBB.'];
const SLIDE_TOWARD_REAR = ['..uUUUUU', 'LHMUUUUU', 'MMDUUUv.', '.BBBv...', '.BBB....'];
function towardSlide(g, f) {
  g.at(1, 0);
  g.art(1, 5, SLIDE_TOWARD_CAPE[f], P);
  g.art(7, 26, SLIDE_TOWARD_REAR, P);
  g.art(20, 24, SLIDE_TOWARD_LEAD, P);
  g.art(8, 19, SLIDE_TOWARD_TRUNK, P);
  helm(g, 'front', 10, 12);
  g.at(0, 0);
}

// Sliding away, seen three-quarters from behind: the pack to the camera, the lead leg reaching up the screen from his hip, the
// cape dragged down and behind. The seam mirrors it for the side he was facing.
const SLIDE_AWAY_LEAD = ['.......BBB', '......BBBB', '......MMB.', '.....uMM..', '.....uUU..', '....uUUU..', '...LHMU...', '..uUMMU...', '..UUUU....', '.uUUUU....', '.UUUU.....', 'UUUUU.....', 'UUUU......'];
const SLIDE_AWAY_REAR = ['.....vUUUUUU..', '.BB.uUUUUUUUu.', 'BBBuUUUUUUULHM', 'BBB.....UUUMMD'];
const SLIDE_AWAY_TRUNK = ['LHM.HMSSSHM.LM...', 'MMMULDSMDLDUMMu..', 'DDDULDSSSLDUDDUu.', '.UU.LDSSSLDUUUUU.', '.MM.SSUTTSSTTUUUU', '.BB..YvTTTYtTUUUU', '.....vUUUUUUUUUU.'];
const SLIDE_AWAY_CAPE = [
  ['.........cC', '.......cCCC', '......cCCCC', '....ccCCCCC', '..cCCCCkCCC', '.cCCCCkCCCC', 'cCCCCkCCCCk', 'CCCkkCCCCk.', 'CCk.kCCCk..', 'kk...kkk...'],
  ['.........cC', '........CCC', '.....ccCCCC', '...cCCCCCCC', '..CCCCkCCCC', '.cCCCkCCCCC', '.CCCkCCCCCk', 'cCCk.CCCCk.', 'CCk..kCCCk.', '.k....kCk..'],
];
function awaySlide(g, f) {
  g.at(0, 0);
  g.art(20, 13, SLIDE_AWAY_LEAD, P);
  g.art(1, 22, SLIDE_AWAY_CAPE[f], P);
  g.art(9, 27, SLIDE_AWAY_REAR, P);
  g.art(8, 21, SLIDE_AWAY_TRUNK, P);
  helm(g, 'back', 9, 13);
}

// Braking: the cape does not know he has stopped. It swings on past his far side and falls back a beat later.
const CAPE_PAST = {
  bite: [[18, 25, ['.......ccc..', '...cCCCCCCc.', '.CCCCCCCCkCc', 'CCCCCkkCCk.k', '.kkk...kk...']]],
  rise: [[19, 25, ['..........', '..cCCCCc..', 'CCCCCCCCc.', 'CCCCkCCkk.', 'kkk..kk...']]],
};
function capePast(g, k) { for (const [x, y, rows] of CAPE_PAST[k]) { g.at(0, 0); g.art(x, y, rows, P); } }

export const M1_HERO_FRAMES = [];
const F = (name, paint, light) => M1_HERO_FRAMES.push({ name, paint, light });

// DASH — a slide: `go` pitched forward with the pack lit, `kick` the legs shoot out from under him, `a` / `b` the slide itself
// (one held shape, only the cape moves), `bite` the lead boot digs in, `rise` his own weight swings him up over it and the
// cape goes past him, `settle` the last bend of the knees. `down` and `up` are the diagonals, facing right.
F('dash-side-go', (g) => sideUpright(g, { b: 4, lean: 5, head: 5, cape: 3, capeH: 8, hand: [17, 20], near: [[11, 21], [15, 21], [14, 22]], far: [[8, 21], [5, 21], [1, 22]] }), (g) => { flame(g, 11, 26, -1, 0.35, 8, 0, 3); });
const KICK = { side: [22, 22], down: [21, 25], up: [21, 19] };
for (const v of ['side', 'down', 'up']) {
  const [kx, ky] = KICK[v], dy = v === 'side' ? 0 : v === 'down' ? 2 : -2;
  F(`dash-${v}-kick`, (g) => sideUpright(g, { b: 6, lean: -2, head: -2, cape: 7, capeH: 7, hand: [15, 20], near: [[11, 22], [16, 21 + dy / 2], [kx - 1, ky - 1]], far: [[8, 22], [9, 22], [3, 22]] }));
  F(`dash-${v}-a`, (g) => sideSlide(g, v, 0));
  F(`dash-${v}-b`, (g) => sideSlide(g, v, 1));
  F(`dash-${v}-bite`, (g) => { capePast(g, 'bite'); sideUpright(g, { b: 5, lean: -3, head: -2, cape: -1, capeH: 6, hand: [16, 19], near: [[11, 21], [17, 19 + dy / 2], [19, 22 + dy]], far: [[8, 21], [10, 23], [5, 22]] }); });
  F(`dash-${v}-rise`, (g) => { capePast(g, 'rise'); sideUpright(g, { b: 3, lean: 3, head: 4, cape: -2, capeH: 7, hand: [18, 18], near: [[11, 20], [16, 20 + dy / 2], [16, 22 + dy]], far: [[8, 20], [8, 22], [5, 22]] }); });
}
F('dash-side-settle', (g) => sideUpright(g, { b: 1, lean: 1, head: 1, cape: -1, hand: [16, 16], near: [[11, 19], [14, 20], [14, 22]], far: [[8, 19], [8, 21], [7, 22]] }));
F('dash-front-go', (g) => { packTips(g, 4); frontUpright(g, { b: 4, hy: 2, flare: 2, hem: 21, legs: [[7, -2], [14, 2]], arms: { lhx: 1, lhy: 15, rhx: 21, rhy: 15 } }); }, (g) => { flame(g, 14, 15, 0, -1, 7, 0, 2); flame(g, 25, 15, 0, -1, 7, 1, 2); });
F('dash-front-kick', (g) => { towardSlide(g, 1); });
F('dash-front-a', (g) => towardSlide(g, 0));
F('dash-front-b', (g) => towardSlide(g, 1));
F('dash-front-bite', (g) => frontUpright(g, { b: 4, hx: -1, hy: 1, cape: 1, flare: 4, hem: 23, legs: [[7, -2], [14, 5]], foot: 24, arms: { lhx: 0, lhy: 15, rhx: 22, rhy: 15 } }));
F('dash-front-rise', (g) => frontUpright(g, { b: 2, hy: 1, flare: 3, hem: 22, legs: [[7, -1], [14, 1]], arms: { lhx: 2, lhy: 17, rhx: 20, rhy: 17 } }));
F('dash-front-settle', (g) => frontUpright(g, { b: 1, flare: 1, arms: { lhx: 3, lhy: 18, rhx: 19, rhy: 18 } }));
F('dash-back-go', (g) => backUpright(g, { b: 4, hy: 1, flare: 2, hem: 21, legs: [[7, -2], [14, 2]], arms: { lhx: 1, lhy: 15, rhx: 21, rhy: 15 } }), (g) => { flame(g, 17, 29, 0, 1, 5, 0, 3); flame(g, 23, 29, 0, 1, 5, 1, 3); });
F('dash-back-kick', (g) => awaySlide(g, 1));
F('dash-back-a', (g) => awaySlide(g, 0));
F('dash-back-b', (g) => awaySlide(g, 1));
F('dash-back-bite', (g) => backUpright(g, { b: 4, hx: -1, hy: 0, flare: 4, hem: 20, legs: [[7, -3], [14, 3]], arms: { lhx: 0, lhy: 14, rhx: 22, rhy: 14 } }));
F('dash-back-rise', (g) => backUpright(g, { b: 2, hy: 0, flare: 3, hem: 20, legs: [[7, -1], [14, 1]], arms: { lhx: 2, lhy: 17, rhx: 20, rhy: 17 } }));
F('dash-back-settle', (g) => backUpright(g, { b: 1, flare: 1, hem: 21, arms: { lhx: 3, lhy: 18, rhx: 19, rhy: 18 } }));

// HURT — thrown away from the hit. `side-b` is struck from the front, `side-f` from behind; the front and back pairs
// lean to screen right (the seam flips them for a hit from the other side). First the snap, then the catch.
F('hurt-side-b-0', (g) => sideUpright(g, { b: 1, lean: -4, head: -5, headY: 0, cape: 3, hand: [17, 11], near: [[11, 19], [15, 20], [16, 22]], far: [[8, 19], [7, 21], [6, 22]] }));
F('hurt-side-b-1', (g) => sideUpright(g, { b: 1, lean: -2, head: -2, cape: 1, hand: [16, 14], near: [[11, 19], [14, 20], [14, 22]], far: [[8, 19], [8, 21], [7, 22]] }));
F('hurt-side-f-0', (g) => sideUpright(g, { b: 2, lean: 4, head: 5, headY: 1, cape: -2, hand: [19, 19], near: [[11, 19], [14, 21], [14, 22]], far: [[8, 20], [6, 21], [4, 22]] }));
F('hurt-side-f-1', (g) => sideUpright(g, { b: 1, lean: 2, head: 2, cape: -1, hand: [17, 17], near: [[11, 19], [13, 21], [13, 22]], far: [[8, 19], [7, 21], [6, 22]] }));
F('hurt-front-0', (g) => frontUpright(g, { b: 2, tx: 2, hx: 4, hy: 1, cape: -1, flare: 1, legs: [[8, -2], [13, 1]], arms: { ly: -1, lhx: 0, lhy: 12, ry: 1, rhx: 20, rhy: 18 } }));
F('hurt-front-1', (g) => frontUpright(g, { b: 1, tx: 1, hx: 2, legs: [[8, -1], [13, 0]], arms: { lhx: 2, lhy: 16, rhx: 19, rhy: 18 } }));
F('hurt-back-0', (g) => backUpright(g, { b: 2, tx: 2, hx: 4, hy: 1, flare: 2, cape: -2, hem: 21, legs: [[8, -2], [13, 1]], arms: { ly: -1, lhx: 0, lhy: 12, ry: 1, rhx: 20, rhy: 18 } }));
F('hurt-back-1', (g) => backUpright(g, { b: 1, tx: 1, hx: 2, flare: 1, legs: [[8, -1], [13, 0]], arms: { lhx: 2, lhy: 16, rhx: 19, rhy: 18 } }));

// DEATH — facing right, thrown onto his back to the left: the arch, the knees go, the topple, the landing, the end.
// Lying on his back, head to the left, seen from the game's three-quarter camera; the cape spilled under him.
const LIE_HELM = [
  '.LLLLD.',
  'LHLYMMD',
  'LLLVMMD',
  'HLLVVVD',
  'LLLVVVD',
  'LLLVMMD',
  'DMMVMMD',
  '.DDDDD.'];
const LIE_BODY = [
  '..LHM...................',
  '.LMMMU.....uuu...BB.....',
  '.DMMMLLDUTuUULMuMMBB....',
  '.vUUUMMDUTUUUMMUUUBB....',
  '.vvUUDDUUTvvv...........',
  '.vUUUMMDUtUUvvv...BB....',
  '.DMMMLMDUTUUULMUMMBBB...',
  '.LMMMDDUUTUUUMMUUUBB....',
  '..DDDUUUU..UUU..........'];
const LIE_CAPE = [
  '.....CCCCCC........',
  '..CCCCCCCCCCCCC....',
  '.CCCCCCCCCCCCCCC...',
  'CCCCCCCCCCCCCCCCCc.',
  'CCCCCCCCCCCCCCCCCCc',
  '.CCkCCCCCCCCkCCCCCk',
  '.CkCCCCCkCCCCCCkCk.',
  '..kkCCCkkkCCCkkkk..',
  '....kkk...kkk......'];
// `arms`: 0 thrown up off the bounce, 1 fallen wide; `slack` rolls the head
function lie(g, x, y, o) {
  g.at(x, y);
  g.art(9 + (o.spill || 0), 5, LIE_CAPE, P);
  // the far arm, thrown past his head, and the near one out across the deck
  if (o.arms) { g.art(6, 0, ['BB.....', 'BBMM...', '..LMUU.', '....UUU'], P); g.art(8, 11, ['...UUU', '..MMU.', '.LMM..', 'BBM...', 'BB....'], P); }
  else { g.art(8, -3, ['BB...', 'BBM..', '.LM..', '..UU.', '..UUU'], P); g.art(9, 11, ['..UU', '.MU.', 'LM..', 'BB..'], P); }
  g.art(7, 3, LIE_BODY, P);
  g.art(1, 3 + (o.slack || 0), LIE_HELM, P);
  if (o.dark) g.px(4, 4 + (o.slack || 0), HV);
  g.at(0, 0);
}
const tilt = (g, paint, deg, dx, dy) => { const s = grid(); paint(s); s.outline(); const r = turn(s, deg, 19, 28, g.w, g.h, 19 + dx, 28 + dy, OUTLINE); for (let i = 0; i < r.c.length; i++) if (r.c[i] && r.c[i] !== OUTLINE) g.c[i] = r.c[i]; };
F('death-0', (g) => sideUpright(g, { b: 1, lean: -5, head: -6, headY: 0, cape: 4, hand: [18, 9], near: [[11, 19], [15, 20], [16, 21]], far: [[8, 19], [7, 21], [6, 22]] }));
F('death-1', (g) => sideUpright(g, { b: 4, lean: -5, head: -7, headY: 1, cape: 2, capeH: 7, hand: [15, 12], near: [[11, 21], [15, 20], [15, 22]], far: [[8, 21], [12, 21], [10, 22]] }));
F('death-2', (g) => tilt(g, (s) => sideUpright(s, { b: 2, lean: -2, head: -3, cape: -3, hand: [17, 10], near: [[11, 20], [15, 18], [18, 20]], far: [[8, 20], [12, 20], [14, 22]] }), -48, 2, 0));
F('death-3', (g) => lie(g, 4, 11, { arms: 0, spill: -1 }));
F('death-4', (g) => lie(g, 4, 15, { arms: 1, spill: -2 }));
F('death-5', (g) => lie(g, 4, 15, { arms: 1, slack: 1, spill: -2 }));
F('death-6', (g) => lie(g, 4, 15, { arms: 1, slack: 1, dark: true, spill: -2 }));

// MELEE — the body under the blade. Cast 1 sweeps the blade from low to high (side), cast 2 back down.
F('melee-side-low', (g) => sideUpright(g, { b: 2, lean: 3, head: 3, cape: 1, hand: [14, 20], near: [[11, 20], [15, 20], [16, 22]], far: [[8, 20], [6, 21], [3, 22]] }));
F('melee-side-mid', (g) => sideUpright(g, { b: 3, lean: 4, head: 4, cape: 4, capeH: 8, hand: [20, 16], near: [[11, 21], [16, 21], [18, 22]], far: [[8, 21], [5, 21], [1, 22]] }));
F('melee-side-high', (g) => sideUpright(g, { b: 1, lean: 1, head: 0, cape: 2, hand: [18, 7], near: [[11, 19], [15, 20], [16, 22]], far: [[8, 19], [6, 21], [4, 22]] }));
F('melee-front-l', (g) => frontUpright(g, { b: 2, tx: -1, hx: -2, flare: 2, hem: 21, legs: [[7, -2], [13, 2]], arms: { ly: 0, lhx: 2, lhy: 16, ry: 1, rhx: 13, rhy: 18 } }));
F('melee-front-mid', (g) => frontUpright(g, { b: 3, hy: 1, flare: 3, hem: 20, legs: [[7, -2], [14, 2]], arms: { ly: 1, lhx: 9, lhy: 19, ry: 1, rhx: 13, rhy: 19 } }));
F('melee-front-r', (g) => frontUpright(g, { b: 2, tx: 1, hx: 2, flare: 2, hem: 21, legs: [[8, -2], [14, 2]], arms: { ly: 1, lhx: 9, lhy: 18, ry: 0, rhx: 20, rhy: 16 } }));
F('melee-back-l', (g) => backUpright(g, { b: 2, tx: -1, hx: -2, flare: 2, hem: 21, legs: [[7, -2], [13, 2]], arms: { ly: -1, lhx: 2, lhy: 13, ry: 0, rhx: 19, rhy: 18 } }));
F('melee-back-mid', (g) => backUpright(g, { b: 2, hy: -1, flare: 3, hem: 20, legs: [[7, -2], [14, 2]], arms: { ly: -1, lhx: 3, lhy: 10, ry: -1, rhx: 19, rhy: 10 } }));
F('melee-back-r', (g) => backUpright(g, { b: 2, tx: 1, hx: 2, flare: 2, hem: 21, legs: [[8, -2], [14, 2]], arms: { ly: 0, lhx: 3, lhy: 18, ry: -1, rhx: 20, rhy: 13 } }));

// THE FINISHER — a tucked somersault: one tucked body, turned on the grid (quarter turns lossless, eighths resampled)
const TUCK = [
  '.....LHLL......',
  '....LLLLLL.....',
  '.LL.DLLLLLL....',
  'LLMMDMMMVVY....',
  'SLMMDMMMMMV....',
  'SDMMLDMMMMV....',
  'SDDMMHLDDDDLL..',
  'SDDUMMMLUUMMLL.',
  '.SSUUUUMMLUUMD.',
  '.kCUUTTUUMMUUD.',
  '.kCCTtTTUUUUUB.',
  '..kCCUUUUUUBBB.',
  '...kkCUUBBBBB..',
  '.....kk.BB.....'];
const tuck = (deg) => (g) => {
  const s = grid(15, 14); s.art(0, 0, TUCK, P); s.outline();
  const r = deg % 90 ? turn(s, deg, 7.5, 7, g.w, g.h, 20, 18, OUTLINE) : (() => { const q = rot90(s, deg / 90); return place(q, g.w, g.h, 20 - Math.floor(q.w / 2), 18 - Math.floor(q.h / 2)); })();
  for (let i = 0; i < r.c.length; i++) if (r.c[i] && r.c[i] !== OUTLINE) g.c[i] = r.c[i];
};
for (let k = 0; k < 8; k++) F(`flip-${k}`, tuck(k * 45));
// the landing: one knee and one fist in the deck
F('slam-side-0', (g) => sideUpright(g, { b: 6, lean: 4, head: 4, headY: 0, cape: -3, capeH: 6, hand: [17, 22], near: [[11, 21], [15, 20], [15, 22]], far: [[7, 22], [5, 22], [2, 22]] }));
F('slam-side-1', (g) => sideUpright(g, { b: 5, lean: 3, head: 3, cape: 2, capeH: 7, hand: [16, 21], near: [[11, 21], [15, 20], [15, 22]], far: [[7, 22], [5, 22], [3, 22]] }));
F('slam-front-0', (g) => { packTips(g, 5); frontUpright(g, { b: 5, tx: 0, hx: 1, hy: 1, flare: 4, hem: 22, legs: [[6, -2], [15, 2]], arms: { ly: 0, lhx: 3, lhy: 16, ry: 1, rhx: 20, rhy: 18 } }); });
F('slam-front-1', (g) => frontUpright(g, { b: 4, hx: 1, flare: 3, hem: 23, legs: [[6, -1], [15, 1]], arms: { ly: 0, lhx: 3, lhy: 17, ry: 1, rhx: 20, rhy: 19 } }));
F('slam-back-0', (g) => backUpright(g, { b: 5, hx: 1, hy: 1, flare: 4, hem: 22, legs: [[6, -2], [15, 2]], arms: { ly: 0, lhx: 3, lhy: 16, ry: 1, rhx: 20, rhy: 18 } }));
F('slam-back-1', (g) => backUpright(g, { b: 4, hx: 1, flare: 3, hem: 22, legs: [[6, -1], [15, 1]], arms: { ly: 0, lhx: 3, lhy: 17, ry: 1, rhx: 20, rhy: 19 } }));

/** One painted frame as a grid of '#rrggbb' cells (or null). */
export function heroCell(f) {
  const g = grid();
  f.paint(g); g.outline(); f.light?.(g);
  return g;
}
