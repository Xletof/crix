// S1 — THE SWARMLING (`&model=s1`): a low green beetle on six thick legs. 16 x 15 texels at the game's own 4 px a texel, 33 frames:
//   0-7 front (idle, walk 1-6, fire) · 8-15 back · 16-23 side (faces EAST) · 24-32 raise / thrust / recoil x front, back, side
//
// WHAT IT MUST SAY AT 64 px: a lit green DOME with a dark rim, a black head with one hot eye and two pale mandibles, and legs that are
// two texels thick, bent at the knee and joined to the body in every frame. The legs go in two tripods (A: fore and hind of one flank
// with the middle of the other; B: the rest): one stands while the other is up and swinging.
import { model } from './heavies.js';

const W = 16, H = 15;
const P = {
  H: '#cdf57c', L: '#93d63e', M: '#62a92a', D: '#3f7e1d', S: '#264f15',                 // the shell
  a: '#a3ae98', b: '#717b66', c: '#525b4a',                                             // legs: lit knee, limb, far limb
  n: '#20261d', m: '#4d5945',                                                           // head, under-chassis
  W: '#f3f6ec', w: '#b9c1b1',                                                           // mandibles
  E: '#fffff0', e: '#d6ff3c',                                                           // the eye
};
const at = (g, z, x, y, rows, flip) => { g.layer(z); g.art(x, y, rows, P, flip); };
// the same drawing on both flanks
const pair = (g, z, x, y, rows, other) => { at(g, z, x, y, rows); const r = other || rows, w = r[0].length; at(g, z, W - x - w, y, r, true); };

// THE GAIT, per walk frame: is each tripod up, and where its feet are along the way it is going (-1 trailing .. 1 reaching)
const UP = { A: [0, 0, 0, 0, 1, 1, 0, 0], B: [0, 1, 1, 0, 0, 0, 0, 0] }, REACH = { A: [0, 0, -1, -1, 0, 1, 1, 0], B: [0, 0, 1, 1, 0, -1, -1, 0] }, BOB = [0, 0, 1, 0, 0, 1, 0, 0];

const SHELL = ['..HHLLLM..', '.HHLLLLMM.', 'HLLLSSLMMD', 'LLLMSSMMMD', 'LLMMSSMMDD', 'MMMDSSDDDD', '.DDSSSSDS.'];
const HEAD = { calm: ['neEEen', 'mnnnnm'], hot: ['eEEEEe', 'meeeem'] };
const JAW = { shut: ['WW.', 'wWW'], open: ['WW', 'Ww'] };
// the legs of the left flank, [x, y, rows]: standing, up, trailing. They run on UNDER the shell, so a settling body never leaves one behind
const LEG = {
  hind: [[1, 2, ['.aaab', 'aabbb', 'bb...']], [1, 1, ['.aabb', 'aabbb', '..bbb']], [1, 2, ['.aaab', 'aabbb', 'bb...']]],
  mid: [[1, 6, ['aaabb', 'bbbb.', 'bb...']], [1, 6, ['aaabb', '.bbb.']], [1, 6, ['aaabb', 'bbbb.', 'bb...']]],
  fore: [[1, 9, ['.aabb', 'aabb.', 'bb...', 'bb...', 'bb...']], [1, 8, ['..aabb', '.aabb.', '.bb...', '.bb...']], [1, 9, ['.aabb', 'aabb.', 'bb...', 'bb...']]],
};
const legs = (g, o) => { const st = (t) => (o.up[t] ? 1 : o.at[t] < 0 ? 2 : 0); for (const [k, l, r] of [['hind', 'A', 'B'], ['mid', 'B', 'A'], ['fore', 'A', 'B']]) for (const [t, right] of [[l, 0], [r, 1]]) { const [x, y, rows] = LEG[k][o.rear && k === 'fore' ? 1 : st(t)]; at(g, 1, right ? W - x - rows[0].length : x, y, rows, right); } };

function front(g, o) {
  legs(g, o);
  pair(g, 2, o.open ? 3 : 4, 10 + o.y, o.open ? JAW.open : JAW.shut);
  at(g, 3, 5, 8 + o.y, o.hot ? HEAD.hot : HEAD.calm);
  at(g, 3, 3, 1 + o.y, SHELL);
}
function back(g, o) {
  legs(g, o);
  at(g, 3, 3, 1 + o.y, ['..HHLLLM..', '.HHLLLLMM.', 'HLLLSSLMMD', 'LLLMSSMMMD', 'LLMMSSMMMD', 'LMMMSSMMDD', 'MMMMSSMMDD', 'DMMSmmSDDS', '.DDSmmSDS.', '..SSmmSS..']);
}
// in profile: a low wedge of plates that slopes down to the jaws, on legs that splay: the hind foot behind the body, the fore
// foot ahead of it. Straight legs under a round back made a grazing animal of it. The hip and the knee stay, the shin travels.
const SLEG = {
  hind: [[1, 9, ['...aab', '..aab.', '.ab...', 'bb....', 'bb....']], [1, 9, ['...aab', '.aaab.', 'abb...', 'b.....']]],
  mid: [[5, 9, ['..aab', '.aab.', '.bb..', 'bb...', 'bb...']], [5, 9, ['..aab', '.aab.', '.bb..', '.b...']]],
  fore: [[9, 9, ['baa...', '.baa..', '..ab..', '...bb.', '...bb.']], [9, 9, ['baa...', '.baaa.', '...bb.', '....b.']]],
};
function side(g, o) {
  const X = o.x;
  for (const [k, t] of [['hind', 'A'], ['mid', 'B'], ['fore', 'A']]) { const [x, y, rows] = SLEG[k][o.up[t] || (o.rear && k === 'fore') ? 1 : 0]; g.layer(1); rows.forEach((r, j) => g.art(x + (j > 1 ? o.at[t] : 0), y + j, [r], P)); }
  at(g, 3, 1 + Math.max(0, X), 2 + o.y, ['...HHLL.....', '.HHLLSLLM...', 'HLLLMSLMMMM.', 'LLMMMSMMMSMD', 'MMMMDSMMDSDD', 'DDDDDSDDDSDD', '.SSSSSSSSSS.']);
  at(g, 5, 10 + X, 6 + o.y, ['.mmm.', o.hot ? 'nEEEn' : 'nnEen', 'nnnnn']);
  at(g, 6, 11 + X, 9 + o.y, o.open ? ['nWWW', '...W', 'WW..'] : ['nWWW', '..WW']);
}
const VIEW = [front, back, side], KEEP = new Set([P.E, P.e]), REST = { up: { A: 0, B: 0 }, at: { A: 0, B: 0 }, y: 0, x: 0 };
function frame(v, o) { const g = model(W, H); VIEW[v](g, { ...REST, ...o }); return g.seal('#0d150c', KEEP); }
function sheet() {
  const out = new Array(33);
  for (let v = 0; v < 3; v++) {
    for (let k = 0; k < 8; k++) out[v * 8 + k] = frame(v, k === 7 ? { hot: 1, open: 1, x: 1 } : { up: { A: UP.A[k], B: UP.B[k] }, at: { A: REACH.A[k], B: REACH.B[k] }, y: BOB[k] });
    out[24 + v * 3] = frame(v, { y: v < 2 ? 0 : -1, rear: 1, open: 1 });
    out[25 + v * 3] = frame(v, { y: 1, x: 1, hot: 1 });
    out[26 + v * 3] = frame(v, { y: 1, x: -1 });
  }
  return out;
}
export const sheets = { 'vp-swarm': sheet };
