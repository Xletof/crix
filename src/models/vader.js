// S1 — DARTH VADER (`boss`, 36 frames of 40x40, the shipped order: 0-7 front, 8-15 back, 16-23 side facing east, 24-32 raise /
// thrust / recoil per facing, 33-35 the enraged thrust; the 8th of a facing is the enraged stand). Rules: docs/engineering/models.md.
//
// BLACK ARMOUR IS DRAWN WITH LIGHT: large dark planes, small bright edges. Three silhouettes: front, a helmet over broad shoulders with
// the cape open round two planted boots; back, dome and brim over one folded cape; side, the jutting mask with the cape as a sail behind.
//
// WHAT CODE ELSEWHERE COUNTS ON: the body stands at x 19-20, the sole's outline on row 39, the helmet's top on row 7 (5 raised, 8
// thrusting, 10 spent, one lower where a step lands). The saber is its own sprite: Boss.js puts the grip 12.5 texels from the middle along
// his aim, so front it lies over the two fists of the thrust and in the side raise over the lifted forearm. Never paint a saber here.
// Red is the chest lamps and the enraged eyes, green the one lamp, texel for texel as many as the shipped sheet has.
import { grid } from './kit.js';

// the ramp, dark to light. K line, B..J cloth, L..N armour edges, H W light on polished metal
const M = { K: '#07080c', B: '#0f1118', C: '#14161f', D: '#1b1f2b', E: '#232836', F: '#2c3244', G: '#3c445a', J: '#4a546e', P: '#59637a', L: '#6a7691', N: '#7a87a3', H: '#9fb0cc', W: '#dfe8f6', r: '#ff0808', R: '#ee1010', g: '#08ee08' };
const mir = (rows) => rows.map((r) => r + [...r].reverse().join(''));

// seams and outline, then any texel of floor that the outline has shut in is closed: no holes in him
const done = (g) => {
  g.finish({ seam: 0.6 }); const { w, h, c } = g, out = new Uint8Array(w * h), st = [];
  const go = (x, y) => { const k = y * w + x; if (x >= 0 && y >= 0 && x < w && y < h && !c[k] && !out[k]) { out[k] = 1; st.push(k); } };
  for (let i = 0; i < w; i++) { go(i, 0); go(i, h - 1); go(0, i); go(w - 1, i); }
  while (st.length) { const k = st.pop(), x = k % w, y = (k - x) / w; go(x + 1, y); go(x - 1, y); go(x, y + 1); go(x, y - 1); }
  for (let k = 0; k < w * h; k++) if (!c[k] && !out[k]) c[k] = M.K; return g;
};

// ── HELMETS ── one drawing per facing, only ever moved
const HELM_FRONT = mir([ // x 10..29, first row = the crown
  '......HHHH',
  '....LLDDEJ',
  '...LDCCCDJ',
  '...LCCCCCG',
  '...LCCCCCG',
  '...LHHCCCG',
  '..LCKKHHCJ',
  '..LCKKKKNL',
  '.LCCLKKKLN',
  '.LCCDLLJJN',
  'NDCCGJLNKK',
  'NEDCCLNKJK',
  'LDDB.LKJKJ',
]);
const HELM_BACK = mir([
  '......HHHH',
  '....LLDDEJ',
  '...LDCCCDJ',
  '...LCCCCDG',
  '...LCCCCCG',
  '...LCCCCCG',
  '..LCCCCCCF',
  '..LCCCCCCF',
  '.LCCCCCCCE',
  '.LDCCCCCCE',
  'NJJGGFFFFF',
  'NLLLNNNHHH',
  'LDDDDDEEEE',
]);
const HELM_SIDE = [ // x 10..29
  '......HHHHHHL.......',
  '....LLDDDDDDDLL.....',
  '...LDCCCCCCCCDDL....',
  '...LCCCCCCCCCCDL....',
  '...LCCCCCCCCCCCDL...',
  '...LCCCCCCCCHHHHH...',
  '..LCCCCCCCHHKKKKL...',
  '..LCCCCCCHKEKKKKL...',
  '.LCCCCCCHKEGGKKNL...',
  '.LCCCCCHKBEGJNNNLL..',
  'NDCCCCHKBDEGJJKKJLL.',
  'NEDCCHKBBDEGJKJKJLL.',
  'LDDDDE..KBDEGKJKJL..',
];
const helm = (g, dir, dy = 0, hot = false, dx = 0) => {
  g.part(9).at(dx, dy);
  if (dir === 'side') { g.art(10, 8, HELM_SIDE, M); if (hot) g.rect(23, 15, 2, 2, M.R); }
  else { g.art(10, 8, dir === 'front' ? HELM_FRONT : HELM_BACK, M); g.px(24, 10, M.J).px(24, 11, M.J); if (hot && dir === 'front') g.hl(15, 14, 16, M.R).hl(16, 15, 17, M.R).hl(15, 23, 25, M.R).hl(16, 22, 24, M.R); }
  g.px(16, 9, M.H).px(17, 9, M.H).px(15, 10, M.H).px(16, 10, M.W).at(0, 0);
};

// ── THE CAPE ── a cloth hung from y0 to y1 between two edges, in `n` folds: each has a lit crest and falls off into a dark valley.
// edge(t) → [left, right]; sway moves the hem sideways; hem[k] lowers fold k; side: which way the crests face; round: how far the
// shoulders slope; yoke: rows of lit cloth over them; inner: a light on the edge that faces the body
const fold = (d, w, hi) => (d === 0 ? (w < 3 ? M.G : hi ? M.J : M.G) : d === w - 1 ? M.B : d === 1 ? (w > 3 ? M.F : M.D) : d === w - 2 ? M.C : M.D);
const drape = (g, o) => {
  const { y0, y1, edge, n, sway = 0, hem = [], side = 'both', yoke = 2, rim = M.P, top = M.H, round = 0, inner = 0 } = o;
  for (let y = y0; y <= y1 + 3; y++) {
    const t = Math.min(1, (y - y0) / (y1 - y0)), s = sway * t * t; let [a, b] = edge(t, y); a = Math.round(a + s); b = Math.round(b + s); const cut = Math.max(0, round - (y - y0));
    const X = (k) => Math.round(a + (b - a + 1) * k / n);
    for (let k = 0; k < n; k++) {
      const xa = X(k), xb = X(k + 1) - 1, w = xb - xa + 1, end = y1 + (hem[k] ?? 0), mid = side === 'both' && n % 2 && k === (n - 1) / 2, right = side === 'both' ? k >= n / 2 : side === 'right';
      for (let x = xa; x <= xb; x++) {
        const d = right ? xb - x : x - xa;
        if (y > end || (y === end && d === w - 1 && !mid) || x < a + cut || x > b - cut) continue;
        let col = mid ? (Math.min(x - xa, xb - x) === 0 ? M.B : Math.abs(x - (xa + xb) / 2) < 1 ? (t < 0.75 ? M.G : M.F) : M.E) : fold(d, w, t < 0.6);
        if ((k === 0 && x === xa && side !== 'right') || (k === n - 1 && x === xb && side !== 'left')) col = rim; else if (inner && x === xb && k === n - 1) col = inner;
        if (y === end || (inner && y === end - 1 && d === w - 1)) col = M.J;
        if (y === y0) col = top; else if (y - y0 < yoke) col = M.J;
        g.px(x, y, col);
      }
    }
  }
};
// the same cloth blown out flat to the left: from x0 back to x1 between an upper and a lower edge, folds lying along the wind
const sail = (g, o) => {
  const { x0, x1, edge, n, hem = [] } = o;
  for (let x = x0; x >= x1 - 3; x--) {
    const t = Math.min(1, (x0 - x) / (x0 - x1)), [a, b] = edge(t).map(Math.round), Y = (k) => Math.round(a + (b - a + 1) * k / n);
    for (let k = 0; k < n; k++) { const ya = Y(k), yb = Y(k + 1) - 1, w = yb - ya + 1, end = x1 - (hem[k] ?? 0); for (let y = ya; y <= yb; y++) { const d = y - ya; if (x < end || (x === end && d === w - 1)) continue; g.px(x, y, k === 0 && d === 0 ? M.H : x === end || (k === n - 1 && d === w - 1) ? M.J : fold(d, w, true)); } }
  }
};
const ln = (a, b, p = 1) => (t) => a + (b - a) * t ** p;
const edges = (l, r) => (t) => [l(t), r(t)];

// ── LEGS ── front and back: a boot 5 wide with its sole on `sole`; the farther or trailing one is darker
const boot = (g, [x, sole, far], z, top = 32) => {
  g.part(z); const a = far ? M.D : M.E, hi = far ? M.J : M.L, e = far ? M.G : M.J;
  for (let y = top; y <= sole; y++) { const j = sole - y; for (let i = 0; i < 5; i++) g.px(x + i, y, j === 0 ? (i % 4 ? M.C : e) : j === 1 ? (i % 4 ? hi : e) : j === 5 ? e : i === 0 ? e : i === 4 ? M.C : a); }
};
const both = (g, x, y, rows) => { g.art(x, y, rows, M); g.art(40 - x - rows[0].length, y, rows, M, true); };
const PAULDRON = ['..HHHEEEE', 'HHEEEDDDD', 'LLJJJJGGG', 'LCCCCCCCC'];
const ARM = ['LDDDCCB', 'NNNNNNL', 'PEEEDDC', 'PEEEDDC', 'PFEEDDC', '.PPPPP.', '.JJFEC.'];

const chest = (g, lamps = 26) => {
  g.part(4).rect(13, 20, 14, 11, M.D).vl(13, 20, 30, M.F).vl(26, 20, 30, M.C).hl(22, 13, 26, M.G);
  g.part(5).rect(15, 24, 10, 5, M.F).hl(24, 15, 24, M.H).hl(28, 15, 24, M.C).px(16, lamps, M.r).px(19, lamps, M.g).px(20, lamps, M.g).px(23, lamps, M.r);
  g.part(5).hl(30, 13, 26, M.L).hl(31, 13, 26, M.F).rect(18, 30, 4, 2, M.H);
};

const lining = (g, y0, y1, a = 10, b = 29) => { g.part(0); for (let y = y0; y <= y1; y++) g.hl(y, a, b, y === y1 ? M.J : M.B); };
function front(o) {
  const g = grid(40, 40), { bob = 0, sway = 0, arm = 0, L = [13, 38], R = [22, 38], hot = false } = o;
  lining(g, 24 + bob, 35);
  g.part(1); drape(g, { y0: 21 + bob, y1: 36, edge: edges(ln(7, 3, 1.4), ln(11, 11)), n: 2, sway, side: 'left', hem: [1, 0] });
  drape(g, { y0: 21 + bob, y1: 36, edge: edges(ln(28, 28), ln(32, 36, 1.4)), n: 2, sway, side: 'right', hem: [0, 1] });
  boot(g, L, L[2] ? 2 : 3); boot(g, R, R[2] ? 2 : 3);
  g.at(0, bob); chest(g); g.part(6).art(4, 23 + Math.sign(arm), ARM, M).art(29, 23 - Math.sign(arm), ARM, M, true); g.part(7); both(g, 4, 20, PAULDRON); g.at(0, 0);
  helm(g, 'front', bob, hot);
  return done(g);
}
function back(o) {
  const g = grid(40, 40), { bob = 0, sway = 0, L = [13, 38], R = [22, 38] } = o;
  boot(g, L, 1); boot(g, R, 1);
  g.part(4); drape(g, { y0: 20 + bob, y1: 35, edge: edges(ln(5, 3), ln(34, 36)), n: 5, sway, round: 2, hem: [1, 0, 0, 0, 1] });
  helm(g, 'back', bob);
  return done(g);
}

// ── SIDE ── faces east. a leg runs from the hip to a boot whose heel is at x
const legSide = (g, hip, [x, sole], z, far) => {
  g.part(z); const a = far ? M.D : M.E, h = far ? M.J : M.L, e = far ? M.F : M.J, y0 = 30;
  for (let y = y0; y < sole - 1; y++) { const t = Math.min(1, (y - y0) / (sole - 3 - y0)), X = Math.round(hip + (x - hip) * t); g.hl(y, X, X + 4, a).px(X + 4, y, h).px(X, y, M.J); if (y === sole - 5) g.hl(y, X, X + 4, e); }
  g.hl(sole - 2, x, x + 4, a).hl(sole - 1, x, x + 2, M.J).hl(sole - 1, x + 3, x + 6, h).hl(sole, x, x + 6, M.C).px(x, sole, far ? M.C : M.J).px(x + 6, sole, far ? M.C : h);
};
const PAULDRON_SIDE = ['.CCCCCCC.', 'NHHHHHHHN', 'LEEEEEEEL', '.GGGGGGG.'];
const ARM_SIDE = ['.DDDDDG', '.DDDDDG', '.GGGGGL', '.EEFFFL', '.EEFFFL', '.EEFFFL', '.LLLLN.', '.EFFFF.'];
const armSide = (g, x, y, swing) => { g.part(7); ARM_SIDE.forEach((r, k) => g.art(x + Math.round(k / 5 + swing * k / 6), y + k, [r], M)); };
const chestSide = (g) => {
  g.part(4).rect(15, 20, 10, 11, M.D).rect(20, 22, 5, 8, M.E).hl(22, 20, 25, M.J).hl(23, 20, 25, M.F).px(25, 22, M.J).vl(24, 28, 29, M.F).hl(30, 15, 24, M.L).hl(31, 15, 24, M.F).px(24, 30, M.H).px(23, 30, M.H);
  g.part(5).rect(23, 24, 5, 5, M.F).hl(24, 23, 27, M.H).vl(27, 25, 27, M.L).hl(27, 23, 26, M.J).px(26, 26, M.r).hl(28, 23, 27, M.C);
};
function side(o) {
  const g = grid(40, 40), { bob = 0, sway = 0, near = [17, 38], far = [21, 38], arm = 0, hot = false } = o;
  legSide(g, 20, far, 1, true); legSide(g, 17, near, 3, false);
  g.at(0, bob); chestSide(g); g.at(0, 0).part(6);
  drape(g, { y0: 20 + bob, y1: 37, edge: edges(ln(11, 3, 0.8), ln(15, 12)), n: 2, sway, side: 'left', inner: M.J });
  g.at(0, bob); armSide(g, 13, 24, arm); g.part(8).art(13, 21, PAULDRON_SIDE, M); g.at(0, 0);
  helm(g, 'side', bob, hot);
  return done(g);
}

// ── THE ATTACK POSES ──
// RAISE: drawn up tall, both fists beside the helmet, the cape lifted with them like wings
const FIST_UP = ['HHHHHH', 'PJGJGJ', 'PJGJGJ', 'PLLLGG', '.EEDD.', 'NNNNNN'], ARM_UP = [...FIST_UP, 'LEEEDC', 'LEEEDC', '.LEEDC', '.LEEDC', '..LEDC'];
function frontRaise() {
  const g = grid(40, 40); lining(g, 20, 33, 9, 30);
  g.part(1); drape(g, { y0: 18, y1: 34, edge: edges(ln(5, 2, 1.8), ln(9, 12, 0.6)), n: 2, side: 'left', yoke: 1, hem: [2, 0] });
  drape(g, { y0: 18, y1: 34, edge: edges(ln(30, 27, 0.6), ln(34, 37, 1.8)), n: 2, side: 'right', yoke: 1, hem: [0, 2] });
  boot(g, [13, 38], 3, 30); boot(g, [22, 38], 3, 30);
  g.part(6); both(g, 3, 8, ARM_UP);
  g.at(0, -2); chest(g); g.part(7); both(g, 5, 20, ['..HHEEEE', 'HHEEEDDD', 'LLJJJJGG', 'JCCCCCCC']); g.at(0, 0);
  helm(g, 'front', -2);
  return done(g);
}
function backRaise() {
  const g = grid(40, 40); boot(g, [13, 38], 1, 30); boot(g, [22, 38], 1, 30);
  g.part(6); both(g, 2, 9, ARM_UP);
  g.part(7); drape(g, { y0: 18, y1: 34, edge: edges(ln(4, 2, 1.8), ln(35, 37, 1.8)), n: 7, round: 2, hem: [2, 1, 0, 0, 0, 1, 2] });
  helm(g, 'back', -2);
  return done(g);
}
function sideRaise() {
  const g = grid(40, 40); legSide(g, 19, [21, 38], 1, true); legSide(g, 16, [15, 38], 3, false);
  g.part(4).rect(14, 18, 10, 11, M.D).vl(23, 19, 27, M.J).vl(22, 19, 27, M.E).hl(28, 14, 24, M.L).hl(29, 14, 24, M.F).px(24, 28, M.H).px(23, 28, M.H);
  g.part(5).rect(22, 23, 5, 4, M.F).hl(23, 22, 26, M.H).vl(26, 24, 25, M.L).px(25, 25, M.r).hl(26, 22, 26, M.C);
  g.part(6); drape(g, { y0: 18, y1: 34, edge: edges(ln(10, 2, 0.7), ln(14, 12)), n: 2, side: 'left', hem: [-1, 1] });
  g.part(7).art(18, 18, ['LLLLLLLLLL.', 'EFFFFFFFFFL', 'DEEEEEEEEEL', '.CCCCCCCCC.'], M).art(29, 8, ['HHHHHH', 'JGJGJP', 'JGJGJP', 'GGLLLP', '.EEFP.', 'NNNNNN', 'EEFFFL', 'EEFFFL', '.EFFFL', '.EFFFL', '.EFFL.', '.EFFL.', '.EFL..', '.DEL..'], M);
  g.part(8).art(12, 19, PAULDRON_SIDE, M);
  helm(g, 'side', -2, false, -1);
  return done(g);
}
// THRUST: driven forward and low, both hands on the strike, the cape torn out behind him
function frontThrust(hot) {
  const g = grid(40, 40); lining(g, 25, 33);
  g.part(1); drape(g, { y0: 22, y1: 32, edge: edges(ln(6, 2, 0.6), ln(11, 12)), n: 2, side: 'left', hem: [-1, 2] });
  drape(g, { y0: 22, y1: 32, edge: edges(ln(28, 27), ln(33, 37, 0.6)), n: 2, side: 'right', hem: [2, -1] });
  boot(g, [9, 38], 3, 33); boot(g, [26, 38], 3, 33);
  g.at(0, 1); chest(g); g.at(0, 0);
  g.part(6); both(g, 5, 24, ['LEEEDC......', 'LFFEEDC.....', '.LFFFEDC....', '..LFFFEDC...', '...LFFFENN..', '....LFFNNLDC', '.....CNNLEDC', '.......CCCC.']);
  g.part(8); both(g, 14, 30, ['HHHHH.', 'PJGJGC', 'PJGJGC', 'PLLLGC', '.EEDD.']);
  g.at(0, 1).part(7); both(g, 5, 20, ['..HHEEEE', 'HHEEEDDD', 'LLJJJJGG', 'JCCCCCCC']); g.at(0, 0);
  helm(g, 'front', 1, hot);
  return done(g);
}
function backThrust() {
  const g = grid(40, 40); boot(g, [10, 38], 1, 31); boot(g, [25, 37, 1], 1, 31);
  g.part(4); drape(g, { y0: 21, y1: 33, edge: edges(ln(7, 2, 1.5), ln(32, 37, 1.5)), n: 5, round: 2, sway: 0, hem: [-2, 1, 0, 2, -1] });
  helm(g, 'back', 1);
  return done(g);
}
function sideThrust(hot) {
  const g = grid(40, 40); legSide(g, 18, [7, 38], 1, true); legSide(g, 22, [26, 38], 3, false);
  g.part(4).rect(17, 21, 11, 11, M.D).vl(27, 21, 30, M.J).hl(31, 18, 28, M.L).hl(32, 18, 28, M.F);
  g.part(5).rect(26, 22, 5, 4, M.F).hl(22, 26, 30, M.H).vl(30, 23, 25, M.L).px(29, 24, M.r);
  g.part(2); sail(g, { x0: 18, x1: 4, edge: edges(ln(20, 25, 1.7), ln(31, 35, 1.3)), n: 2, hem: [0, 2] });
  g.part(7).art(21, 25, ['...........HHHH.', 'LLLLLLLLNNHLLLLN', 'DEEEEEEELNPGJGJP', 'DEEEEEEELNPGJGJP', 'FFJJJJJJPLPJJJJJ', '.DDDDDDDDD.DDDD.'], M);
  g.part(8).art(15, 22, PAULDRON_SIDE, M);
  helm(g, 'side', 1, hot, 1);
  return done(g);
}
// RECOIL: spent. The head sinks between the shoulders, one knee and one fist are down and the cape settles on the deck
const slump = (top, mid, low) => (t) => (t > 0.82 ? low : t < 0.35 ? top + (mid - top) * (t / 0.35) ** 0.6 : mid);
const ARM_DOWN = ['.LDDDC', '.LDDDC', '.LDDDC', 'NNNNNL', 'LFFEDC', 'LFFEDC', '.FFEDC', '.HHHH.', 'LLJJJG', 'LJGGGG', '.DDDD.'];
function frontRecoil() {
  const g = grid(40, 40); lining(g, 26, 34);
  g.part(1); drape(g, { y0: 24, y1: 38, edge: edges(slump(9, 6, 2), ln(11, 11)), n: 2, side: 'left' });
  drape(g, { y0: 24, y1: 38, edge: edges(ln(28, 28), slump(30, 33, 37)), n: 2, side: 'right' });
  g.at(0, 1); chest(g); g.at(0, 0);
  boot(g, [22, 38], 3, 33); g.part(3).rect(13, 33, 6, 2, M.D); g.part(5).mass(12, 35, 7, 4, [M.N, M.F, M.D, M.C], { left: M.J });
  g.part(6); both(g, 3, 26, ARM_DOWN);
  g.part(7); both(g, 4, 23, ['....HEEEE', '..HHEEDDD', 'HHEEDDDDD', 'LLJJJJGGG', 'LCCCCCCCC']);
  helm(g, 'front', 3);
  return done(g);
}
function backRecoil() {
  const g = grid(40, 40); helm(g, 'back', 3);
  g.part(10); drape(g, { y0: 21, y1: 38, edge: edges(slump(11, 5, 2), slump(28, 34, 37)), n: 5, round: 1, yoke: 2 });
  return done(g);
}
function sideRecoil() {
  const g = grid(40, 40); g.part(1).mass(12, 35, 9, 4, [M.J, M.D, M.C, M.C]);
  g.part(3).mass(19, 34, 10, 3, [M.N, M.F, M.D], { flat: true }).vl(28, 35, 36, M.L).hl(37, 21, 24, M.J).hl(37, 25, 28, M.L).hl(38, 21, 28, M.C);
  g.at(1, 2); chestSide(g); g.at(0, 0).part(6);
  drape(g, { y0: 22, y1: 38, edge: edges(slump(12, 7, 2), ln(15, 14)), n: 2, side: 'left' });
  g.part(7).art(15, 27, ['.DDDDDG', '.DDDDDG', '.DDDDDG', '.JJJJJL', '.EEFFFL', '.EEFFFL', '..EFFL.', '.HHHHN.', 'LJJJJJN', 'LJGGGGL', '.DDDDD.'], M); g.part(8).art(13, 24, PAULDRON_SIDE, M);
  helm(g, 'side', 3, false, 1);
  return done(g);
}

// ── THE WALK ── a heavy stride of six: swing, land (he drops a texel), push off, then the other foot. The hem follows a frame late.
const BOB = [0, 0, 1, 0, 0, 1, 0], SWAY = [0, -1, 1, 2, 1, -1, -2];
const FL = [[13, 38], [13, 38], [13, 37, 1], [13, 36, 1], [13, 35], [13, 38], [13, 38]], FR = [[22, 38], [22, 35], [22, 38], [22, 38], [22, 38], [22, 37, 1], [22, 36, 1]];
const NEAR = [[17, 38], [16, 38], [12, 38], [13, 37], [21, 36], [23, 38], [21, 38]], ARMS = [0, -1, -2, -1, 1, 2, 1], FAR = [[21, 38], [22, 36], [24, 38], [22, 38], [16, 38], [12, 38], [13, 37]];

export function paintVader() {
  const F = [];
  for (let i = 0; i < 8; i++) { const k = i % 7, p = { bob: BOB[k], sway: SWAY[k], L: FL[k], R: FR[k], near: NEAR[k], far: FAR[k], arm: -ARMS[k], hot: i === 7 }; F[i] = front(p); F[8 + i] = back(p); F[16 + i] = side(p); }
  return F.concat(frontRaise(), frontThrust(false), frontRecoil(), backRaise(), backThrust(), backRecoil(), sideRaise(), sideThrust(false), sideRecoil(), frontThrust(true), backThrust(), sideThrust(true));
}
export const sheets = { boss: () => paintVader() };
