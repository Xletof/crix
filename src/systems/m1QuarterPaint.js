// M1 — THE PROTAGONIST ON THE DIAGONAL (`&motion=m1`). Pure pixel data, like the rest of his frames.
//
// WHAT WAS WRONG. The approved hero has three views: front, back and side. A diagonal showed one of them, whichever 45
// degree wedge the stick fell into, so running down-right he ran in profile and slid sideways, and a stick held near the
// corner flickered between two bodies that share no line.
//
// `down` faces down-right (three-quarters from the front), `up` faces up-right (three-quarters from behind); the seam
// mirrors both for the left. Same man: same palette, same helmet height, same shoulder line, same belt row as the approved
// frames, so turning through the eight views keeps every landmark on its row.
//
// One painter per view, every part free to move: `b` drops the upper body, `lean` shears it along the travel (helmet most,
// belt none), `head` / `headY` move the helmet, `cape` streams the hem back, legs are hip / knee / foot points.
import { M1H, HS, HU, HC, HL, HB, CYAN, P, legP, standLeg, over, capeBlow, capeHang } from './m1HeroParts.js';

// Helmets, 8 wide x 8 high. From the front the T sits right of centre with a sliver of the far cheek past it; from behind
// the seam sits left of centre and the last cell of the visor shows on the edge.
const HELM_DOWN = [
  '..LHLL..',
  '.LHLLLL.',
  'DLLLLLLL',
  'DMMVVVVY',
  'DMMMMVVM',
  'DMMMMVVM',
  'DMMMMVVD',
  '.DDDDDD.'];
const HELM_UP = [
  '...LHLL..',
  'L.LHLLLL.',
  'DLMMMMMMM',
  'DLMMMMMVV',
  '.LMMMMMMV',
  '.LDDDDMMD',
  '.LMMMMMMD',
  '..DDDDDD.'];

// an arm: suit to the elbow, vambrace, glove
function armQ(g, a, e, h, near) {
  const line = (p, q, c0, c1, from = 0) => { const n = Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]), 1); for (let k = from; k <= n; k++) { const x = Math.round(p[0] + ((q[0] - p[0]) * k) / n), y = Math.round(p[1] + ((q[1] - p[1]) * k) / n); g.px(x, y, c0); if (Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1])) g.px(x, y + 1, c1); else g.px(x + 1, y, c1); } };
  line(a, e, near ? HU.mid : HU.dk, HU.dk); line(e, h, near ? HS.lit : HS.mid, near ? HS.mid : HS.dk, 1);
  g.rect(h[0], h[1], 2, 2, HB); g.px(h[0], h[1], near ? HU.lit : HU.dk);
}
/** Facing down-right. */
export function quarterDown(g, o = {}) {
  const b = o.b || 0, L = o.lean || 0, hl = o.head ?? L, s = (r) => Math.round((L * (18 - r)) / 7);
  g.at(M1H.ox, M1H.oy);
  // cape, behind the near shoulder
  if (o.wrap) capeBlow(g, 11 + s(14), 15 + b, ...o.wrap);
  if (o.blow) capeBlow(g, 8 + s(13), 14 + b, ...o.blow);
  else capeHang(g, 4 + s(12), 12 + b, { rows: o.capeH ?? 10 - b, w: 5, grow: 1, sweep: o.cape || 0, ...o.hang });
  const far = o.far || [[13, 18], [13, 20], [13, 21]], near = o.near || [[8, 18], [8, 20], [8, 22]];
  if (o.legs) o.legs(g, 11, 18 + b);
  else if (o.stand) { over(g, (t) => standLeg(t, 12, 17 + b, 6 - b, false)); over(g, (t) => standLeg(t, 7, 18 + b, 6 - b, true)); }
  else { legP(g, far, !!o.farLit); over(g, (t) => legP(t, near, true)); }
  // the pack's near canister, past his shoulder
  for (let y = 9; y <= 11; y++) { const x = 5 + s(y); g.px(x, y + b, HS.lit); g.px(x + 1, y + b, y === 9 ? HS.mid : HS.dk); }
  // far arm and pauldron
  const fh = o.fhand || [15, 16], fx = 15 + s(12);
  armQ(g, [fx + 1, 14 + b], [fx + 1, 15 + b], fh, false);
  g.hl(11 + b, fx, fx + 2, HS.lit); g.px(fx + 1, 11 + b, HS.hi); g.hl(12 + b, fx, fx + 2, HS.mid); g.hl(13 + b, fx, fx + 1, HS.dk);
  // trunk: two plates with the gap right of centre, ab plate, belt
  const rows = ['UULHLvLM', 'UUMMMvMM', 'UUDDDvDD', 'UUUMDDUU', 'uUUUUUUU', 'TTTTTtTT'];
  rows.forEach((r, i) => g.art(8 + s(12 + i), 12 + b + i, [r], P));
  g.px(9, 18 + b, HL.mid); g.px(14, 18 + b, HL.mid);
  g.hl(11 + b, 10 + s(11), 13 + s(11), HU.dk);
  // near arm across the body to the gun, and the big pauldron over it
  const nx = 5 + s(12) + (o.sh || 0), nh = o.hand || [12, 17], el = o.elbow || [nx + 1, 16 + b];
  armQ(g, [nx + 1, 14 + b], el, nh, true);
  g.hl(11 + b, nx, nx + 3, HS.lit); g.px(nx + 1, 11 + b, HS.hi); g.px(nx + 2, 11 + b, HS.hi); g.hl(12 + b, nx, nx + 3, HS.mid); g.px(nx, 12 + b, HS.lit); g.hl(13 + b, nx, nx + 3, HS.dk);
  g.art(8 + hl, 3 + b + (o.headY || 0), HELM_DOWN, P);
  g.at(0, 0);
}

/** Facing up-right. */
export function quarterUp(g, o = {}) {
  const b = o.b || 0, L = o.lean || 0, hl = o.head ?? L, s = (r) => Math.round((L * (18 - r)) / 7);
  g.at(M1H.ox, M1H.oy);
  // legs: the far one is the left; the cape hangs over both
  const far = o.far || [[8, 18], [8, 20], [8, 21]], near = o.near || [[13, 18], [13, 20], [13, 22]];
  if (o.legs) o.legs(g, 11, 18 + b);
  else if (o.stand) { over(g, (t) => standLeg(t, 13, 17 + b, 6 - b, true)); over(g, (t) => standLeg(t, 8, 18 + b, 6 - b, false)); }
  else { legP(g, near, true); over(g, (t) => legP(t, far, !!o.farLit)); }
  if (o.wrap) capeBlow(g, 12 + s(14), 14 + b, ...o.wrap);
  // far pauldron and arm, past his left side
  const fx = 4 + s(12);
  armQ(g, [fx, 14 + b], [fx, 15 + b], o.fhand || [fx, 18 + b], false);
  // his right flank: suit and belt, forward of the cape
  for (let y = 12; y <= 17; y++) { const x = 13 + s(y); g.hl(y + b, x, x + 3, y === 17 ? HL.mid : HU.mid); if (y < 15) g.px(x + 3, y + b, y === 12 ? HS.lit : HS.mid); }
  g.rect(15, 18 + b, 2, 2, HB); g.px(15, 18 + b, HS.dk);                                      // holster
  // cape, shoulder to the back of the knees
  over(g, (t) => {
    if (o.blow) { capeBlow(t, 9 + s(14), 15 + b, ...o.blow); for (let y = 12; y <= 18; y++) t.hl(y + b, 5 + s(y), 14 + s(y), y === 18 ? HC.dk : HC.mid); t.vl(5 + s(12), 12 + b, 16 + b, HC.lit); }
    else { const h = o.hang || {}; capeHang(t, 5 + s(13), 12 + b, { rows: (h.rows ?? o.capeH ?? 10 - b) - (h.amp === 0 ? 0 : 1), w: 10, grow: h.sweep > 0 ? 0 : 1, sweep: o.cape || 0, amp: 0.9, ...h, ...(h.amp === 0 ? {} : { rows: (h.rows ?? 10) - 1 }) }); }
  });
  g.hl(11 + b, fx, fx + 2, HS.lit); g.px(fx + 1, 11 + b, HS.hi); g.hl(12 + b, fx, fx + 2, HS.mid); g.hl(13 + b, fx, fx + 1, HS.dk);
  // the pack: two canisters and the core, turned with his back
  for (const [x0, w] of [[7, 0], [12, 1]]) for (let y = 11; y <= 18; y++) { const x = x0 + s(y); if (y === 18) { g.hl(y + b, x, x + 1, HS.sh); continue; } g.px(x, y + b, HS.lit); g.px(x + 1, y + b, y === 11 ? HS.mid : HS.dk); if (w && y > 11) g.px(x + 1, y + b, HS.mid); }
  for (let y = 13; y <= 17; y++) { const x = 9 + s(y); g.hl(y + b, x, x + 2, y === 13 ? HS.dk : HS.sh); if (y === 15) g.px(x + 1, y + b, HS.mid); }
  g.px(7, 19 + b, CYAN); g.px(13, 19 + b, CYAN);
  g.hl(11 + b, 9 + s(11), 12 + s(11), HU.dk);
  // near arm, forward up the line of travel, and its pauldron
  const nx = 15 + s(12) + (o.sh || 0);
  armQ(g, [nx + 1, 14 + b], o.elbow || [nx + 2, 15 + b], o.hand || [20, 12], true);
  g.hl(11 + b, nx, nx + 3, HS.lit); g.px(nx + 1, 11 + b, HS.hi); g.hl(12 + b, nx, nx + 3, HS.mid); g.px(nx + 3, 12 + b, HS.dk); g.hl(13 + b, nx, nx + 3, HS.dk);
  g.art(7 + hl, 3 + b + (o.headY || 0), HELM_UP, P);
  g.at(0, 0);
}
