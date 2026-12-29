// M1 — THE PROTAGONIST'S OWN MOTION FRAMES (`&motion=m1`, opt-in). Pure pixel data: no Phaser, no DOM, so
// `tests/m1-sheet.mjs` can draw the same frames to a PNG for review.
//
// WHAT WAS WRONG. The V2C hero has a walk, one fire frame and nothing else. A dash was his STANDING frame, wobbled
// ±15 degrees by `Player.preUpdate` (which breaks the 4 px pixel grid) behind a full-screen cyan flash; a hit was a
// white silhouette; the melee rotated the whole sprite; and he had no death at all: the screen went red and he stood
// there. He wears a jetpack that never lit.
//
// THE FRAMES. Same design, same palette, same 4 px grain as `vpPaint.js` (HUMAN-APPROVED, not edited), painted on a
// wider 40x34 canvas so a body can lean, run flat out and lie down. The approved frame's cell (x, y) is this frame's
// (x + OX, y + OY), so a pose lands on the exact spot the standing body occupied.
//
// Facings: `side` is painted facing right (the seam flips it), `front` toward the camera, `back` away from it.

import { rot90, turn, place } from './m1Pixels.js';

import { M1H, OUTLINE, HS, HU, HC, HL, HB, HV, CYAN, P, grid, helm, PAULDRON, legP, standLeg, over, capeBlow, capeHang } from './m1HeroParts.js';
import { quarterDown, quarterUp } from './m1QuarterPaint.js';
import { RUN, REST, DASH, BEATS } from './m1RunPoses.js';

export { M1H, grid };

// ═══════════════════════════════════════════════════════════════════════════
// SIDE (facing right)
// ═══════════════════════════════════════════════════════════════════════════
// The upright body with every part free to move: `b` drops the whole upper body, `lean` shears it (helmet most,
// belt none), the legs are hip / knee / ankle points with a boot. `hang` / `blow` drag the cape or stream it.
function sideUpright(g, o) {
  const b = o.b || 0, L = o.lean || 0, hl = o.head ?? L, sw = o.cape || 0, ch = o.capeH ?? 9;
  const s = (r) => Math.round((L * (18 - r)) / 7);                         // shear by row
  g.at(M1H.ox, M1H.oy);
  if (o.wrap) capeBlow(g, 11 + s(14), 15 + b, ...o.wrap);
  if (o.blow) capeBlow(g, 7 + s(13), 14 + b, ...o.blow);
  else capeHang(g, (o.legs ? 3 : 4) + s(12), 12 + b, { rows: ch, w: 4, grow: 1, sweep: sw, ...o.hang });
  if (o.legs) o.legs(g, 10, 18 + b, true);
  if (o.stand) { over(g, (t) => standLeg(t, 7, 18 + b, 6 - b, false)); over(g, (t) => standLeg(t, 10, 18 + b, 6 - b, true)); }
  if (o.far) legP(g, o.far, false);
  if (o.near) over(g, (t) => legP(t, o.near, true));
  // pack
  over(g, (t) => {
    for (let y = 10; y <= 18; y++) { const x = 6 + s(y); if (y === 10) { t.px(x, y + b, HS.lit); t.px(x + 1, y + b, HS.mid); } else if (y === 18) t.hl(y + b, x, x + 1, HS.sh); else { t.px(x, y + b, HS.lit); t.px(x + 1, y + b, y > 11 ? HS.dk : HS.mid); } }
    t.px(6, 19 + b, CYAN);
  });
  // torso
  for (let y = 12; y <= 17; y++) {
    const x = 8 + s(y);
    if (y === 17) { g.hl(y + b, x, x + 5, HL.mid); g.px(x + 4, y + b, HL.lit); g.px(x + 1, y + b, HL.lit); continue; }
    g.hl(y + b, x, x + 5, HU.mid); g.px(x, y + b, HU.dk);
    if (y <= 14) { g.hl(y + b, x + 2, x + 5, y === 12 ? HS.lit : y === 14 ? HS.dk : HS.mid); if (y === 12) g.px(x + 4, y + b, HS.hi); }
    if (y === 15) g.hl(y + b, x + 3, x + 5, HS.dk);                         // ab plate
  }
  g.rect(10, 18 + b, 2, 2, HB); g.px(10, 18 + b, HS.dk);                    // holster
  // arm: from the shoulder to the hand, the elbow bent if it is given
  const ax = 11 + s(14), ay = 14 + b, [hx, hy] = o.hand || [16, 15 + b], sh = o.sh || 0;
  over(g, (t) => {
    const run = (p, q, c0, c1) => { const n = Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]), 1); for (let k = 0; k <= n; k++) { const x = Math.round(p[0] + ((q[0] - p[0]) * k) / n), y = Math.round(p[1] + ((q[1] - p[1]) * k) / n); t.px(x, y, c0); if (Math.abs(q[0] - p[0]) >= Math.abs(q[1] - p[1])) t.px(x, y + 1, c1); else t.px(x + 1, y, c1); } };
    const el = o.elbow || [Math.round(ax + (hx - ax) * 0.4), Math.round(ay + (hy - ay) * 0.4 + 0.6)];
    run([ax + sh, ay], el, HU.mid, HU.dk); run(el, [hx, hy], HS.lit, HS.mid);
    t.rect(hx, hy, 2, 2, HB); t.px(hx, hy, HU.lit);
  });
  // pauldron: a cap of beskar over the shoulder, swinging a cell with the stride
  const px = 9 + s(12) + sh;
  over(g, (t) => { t.hl(11 + b, px, px + 3, HS.lit); t.px(px + 1, 11 + b, HS.hi); t.hl(12 + b, px, px + 3, HS.mid); t.px(px, 12 + b, HS.lit); t.hl(13 + b, px, px + 3, HS.dk); });
  g.hl(11 + b, 11 + s(11), 12 + s(11), HU.dk);
  helm(g, 'side', 9 + hl, 3 + b + (o.headY || 0));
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
  // the cape behind him: a mass from the shoulders to the hem, opening by `fl` cells a side. Coming at the camera fast, it
  // streams away up the screen and shows past his shoulders and helmet
  if (o.blow) capeBlow(g, 11 + tx + Math.round(o.blow[0] * 4), 14 + b, ...o.blow);
  if (!o.blow) for (let y = 12 + b, hem = o.hem ?? 21; y <= hem; y++) {
    const k = (y - 12 - b) / 9, w = o.wave == null ? 0 : Math.round(Math.sin((o.wave - k * 0.7) * Math.PI * 2) * 1.2 * k), e = Math.round(fl * k), x0 = 6 + tx - e + sw + w, x1 = 19 + tx + e + sw + w;
    g.hl(y, x0, x1, HC.mid); g.px(x0, y, HC.lit); g.px(x1, y, HC.dk); if (y === hem) g.hl(y, x0, x1, HC.dk);
  }
  if (typeof o.legs === 'function') o.legs(g, 11, 18 + b);
  else {
    const LG = o.legs || [[8, 0], [13, 0]], top = 18 + b, bot = o.foot ?? 23;
    legFB(g, LG[0][0], top, bot - (LG[0][2] || 0), LG[0][0], LG[0][1]);
    legFB(g, LG[1][0], top, bot - (LG[1][2] || 0), LG[1][0] + 2, LG[1][1]);
  }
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
  if (typeof o.legs === 'function') o.legs(g, 11, 18 + b);
  else {
    const LG = o.legs || [[8, 0], [13, 0]], top = 18 + b, bot = o.foot ?? 23;
    legFB(g, LG[0][0], top, bot - (LG[0][2] || 0), LG[0][0], LG[0][1]);
    legFB(g, LG[1][0], top, bot - (LG[1][2] || 0), LG[1][0] + 2, LG[1][1]);
  }
  // the cape between him and the camera: running, the hem rides up off the legs and swings
  const hem = o.blow ? 18 + b : o.hem ?? (o.wave == null ? 21 : 20 + (b > 0 ? 1 : 0)), H = hem - 12 - b;
  over(g, (t) => {
    if (o.blow) capeBlow(t, 11 + tx + Math.round(o.blow[0] * 4), 16 + b, ...o.blow);
    for (let y = 12 + b; y <= hem; y++) {
      const k = (y - 12 - b) / Math.max(1, H), w = o.wave == null ? 0 : Math.sin((o.wave - k * 0.7) * Math.PI * 2) * 1.2 * k, e = Math.round(fl * k * k), s = Math.round(sw * k + w), x0 = 6 + tx + s - e, x1 = 17 + tx + s + e;
      t.hl(y, x0, x1, y === hem ? HC.dk : HC.mid); t.px(x0, y, HC.lit);
      if (y - b >= 17) for (const x of [7, 12, 16]) t.px(x + tx + s, y, HC.dk);
    }
  });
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

export const M1_HERO_FRAMES = [];
const F = (name, paint, light) => M1_HERO_FRAMES.push({ name, paint, light });

// RUNNING, STANDING, SHOOTING ON THE MOVE, AND THE DASH: posed once (m1RunPoses.js), painted from five sides.
const VIEW = { side: sideUpright, front: frontUpright, back: backUpright, down: quarterDown, up: quarterUp };
for (const v of ['side', 'down', 'front', 'up', 'back']) {
  for (let k = 0; k < 4; k++) F(`rest-${v}-${k}`, (g) => VIEW[v](g, REST(v, k)));
  F(`shot-${v}`, (g) => VIEW[v](g, REST(v, 4)));
}
/**
 * What he aims at and where he is going are two directions, so these come in groups, painted the first time one is needed:
 *   run-<body>-<way>-0..7   gun-<body>-<way>-0..7 (the trunk taking a shot)   dash-<body>-<way>-<beat>
 * `body` is the view his helmet, trunk and gun face (his left is the same picture mirrored), `way` the eighth of a turn he
 * travels in on that picture: 0 right, 2 toward the camera, 4 left, 6 away.
 */
export function heroGroup(id) {
  const [kind, v, d] = id.split('-'), names = kind === 'dash' ? BEATS : [0, 1, 2, 3, 4, 5, 6, 7];
  return names.map((k) => ({ name: `${id}-${k}`, paint: (g) => VIEW[v](g, kind === 'dash' ? DASH(v, +d, k) : RUN(v, +d, k, kind === 'gun')) }));
}
export const HERO_GROUPS = ['dash', 'run', 'gun'].flatMap((k) => ['side', 'down', 'front', 'up', 'back'].flatMap((v) => [0, 1, 2, 3, 4, 5, 6, 7].map((d) => `${k}-${v}-${d}`)));

// HURT — thrown away from the hit. `side-b` is struck from the front, `side-f` from behind; the front and back pairs
// lean to screen right (the seam flips them for a hit from the other side). First the snap, then the catch.
F('hurt-side-b-0', (g) => sideUpright(g, { b: 1, lean: -4, head: -5, headY: 0, cape: 3, hand: [17, 11], near: [[11, 19], [15, 20], [16, 22]], far: [[8, 19], [7, 21], [6, 22]] }));
F('hurt-side-b-1', (g) => sideUpright(g, { b: 1, lean: -2, head: -2, cape: 1, hand: [16, 14], near: [[11, 19], [14, 20], [14, 22]], far: [[8, 19], [8, 21], [7, 22]] }));
F('hurt-side-f-0', (g) => sideUpright(g, { b: 2, lean: 4, head: 5, headY: 1, cape: -2, hand: [19, 19], near: [[11, 19], [14, 21], [14, 22]], far: [[8, 20], [6, 21], [4, 22]] }));
F('hurt-side-f-1', (g) => sideUpright(g, { b: 1, lean: 2, head: 2, cape: -1, hand: [17, 17], near: [[11, 19], [13, 21], [13, 22]], far: [[8, 19], [7, 21], [6, 22]] }));
F('hurt-down-b-0', (g) => quarterDown(g, { b: 1, lean: -3, head: -4, cape: 2, hand: [13, 13], elbow: [6, 14], fhand: [18, 12], near: [[8, 19], [7, 21], [5, 21]], far: [[13, 19], [16, 20], [16, 23]], farLit: true }));
F('hurt-down-b-1', (g) => quarterDown(g, { b: 1, lean: -1, head: -2, cape: 1, hand: [12, 16], near: [[8, 19], [7, 21], [6, 22]], far: [[13, 19], [15, 20], [15, 23]], farLit: true }));
F('hurt-down-f-0', (g) => quarterDown(g, { b: 2, lean: 3, head: 4, headY: 1, cape: -1, capeH: 9, hand: [14, 21], elbow: [8, 19], fhand: [19, 19], near: [[8, 20], [6, 21], [4, 21]], far: [[13, 20], [16, 21], [15, 23]], farLit: true }));
F('hurt-down-f-1', (g) => quarterDown(g, { b: 1, lean: 1, head: 2, hand: [13, 19], fhand: [17, 18], near: [[8, 19], [7, 21], [5, 21]], far: [[13, 19], [15, 21], [14, 23]], farLit: true }));
F('hurt-up-b-0', (g) => quarterUp(g, { b: 1, lean: -3, head: -4, cape: 2, hand: [20, 8], elbow: [18, 10], near: [[13, 19], [16, 20], [17, 21]], far: [[8, 19], [7, 21], [5, 23]] }));
F('hurt-up-b-1', (g) => quarterUp(g, { b: 1, lean: -1, head: -2, cape: 1, hand: [20, 11], near: [[13, 19], [15, 20], [16, 21]], far: [[8, 19], [7, 21], [6, 23]] }));
F('hurt-up-f-0', (g) => quarterUp(g, { b: 2, lean: 3, head: 4, headY: 1, cape: -1, capeH: 9, hand: [21, 16], near: [[13, 20], [16, 21], [16, 21]], far: [[8, 20], [6, 21], [4, 23]] }));
F('hurt-up-f-1', (g) => quarterUp(g, { b: 1, lean: 1, head: 2, hand: [20, 14], near: [[13, 19], [15, 21], [15, 21]], far: [[8, 19], [7, 21], [5, 23]] }));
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
// the same from three quarters
F('melee-down-low', (g) => quarterDown(g, { b: 2, lean: 2, head: 2, cape: 1, capeH: 9, hand: [8, 20], elbow: [5, 18], near: [[8, 20], [7, 21], [4, 21]], far: [[13, 20], [16, 21], [16, 23]], farLit: true }));
F('melee-down-mid', (g) => quarterDown(g, { b: 3, lean: 3, head: 4, headY: 1, cape: 4, capeH: 8, hand: [17, 18], elbow: [11, 18], fhand: [18, 17], near: [[8, 21], [6, 21], [2, 21]], far: [[13, 21], [17, 21], [18, 23]], farLit: true }));
F('melee-down-high', (g) => quarterDown(g, { b: 2, lean: 1, head: 1, cape: 2, capeH: 9, hand: [19, 12], elbow: [13, 15], fhand: [19, 13], near: [[8, 20], [7, 21], [4, 21]], far: [[13, 20], [16, 21], [16, 23]], farLit: true }));
F('melee-up-low', (g) => quarterUp(g, { b: 2, lean: 2, head: 2, cape: 1, capeH: 8, hand: [20, 18], elbow: [18, 17], near: [[13, 20], [17, 20], [17, 21]], far: [[8, 20], [6, 21], [4, 23]] }));
F('melee-up-mid', (g) => quarterUp(g, { b: 3, lean: 3, head: 4, cape: 4, capeH: 7, hand: [20, 9], elbow: [20, 12], near: [[13, 21], [18, 20], [18, 21]], far: [[8, 21], [5, 21], [2, 23]] }));
F('melee-up-high', (g) => quarterUp(g, { b: 1, lean: 1, head: 1, cape: 2, capeH: 8, hand: [14, 4], elbow: [17, 8], near: [[13, 19], [16, 20], [16, 21]], far: [[8, 19], [6, 21], [4, 23]] }));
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
F('slam-down-0', (g) => quarterDown(g, { b: 5, lean: 3, head: 4, headY: 1, cape: -2, capeH: 7, hand: [13, 22], elbow: [7, 20], fhand: [18, 21], near: [[8, 22], [5, 21], [2, 21]], far: [[13, 21], [17, 21], [17, 23]], farLit: true }));
F('slam-down-1', (g) => quarterDown(g, { b: 4, lean: 2, head: 3, cape: 1, capeH: 8, hand: [12, 21], elbow: [6, 19], fhand: [17, 20], near: [[8, 21], [5, 21], [3, 21]], far: [[13, 20], [16, 21], [16, 23]], farLit: true }));
F('slam-up-0', (g) => quarterUp(g, { b: 5, lean: 3, head: 4, headY: 1, cape: -2, capeH: 7, hand: [21, 16], elbow: [19, 18], near: [[13, 21], [17, 21], [17, 21]], far: [[8, 22], [6, 22], [3, 23]] }));
F('slam-up-1', (g) => quarterUp(g, { b: 4, lean: 2, head: 3, cape: 1, capeH: 7, hand: [21, 15], elbow: [19, 17], near: [[13, 20], [16, 21], [16, 21]], far: [[8, 21], [6, 22], [4, 23]] }));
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
