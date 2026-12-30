// S1 — THE NEMESES (`&model=s1`): the named elites, one rank below Vader. Three bodies, three outlines, one family.
//
//   nem-brute   THE WALL. Wide as his frame: one huge pauldron and one big one, a small helmet sunk between them, power fists
//               that hang to his knees, short thick legs, the gold belt plate. Grey-blue steel, red eyes.
//   nem-demo    THE ARSENAL. A padded blast suit like a barrel, an orange-lipped collar up to the visor, a round helmet with one
//               yellow slit, the yellow chevron, and red-nosed rockets standing over both shoulders from every side.
//   nem-marks   THE HUNTER. A pointed hood with the green eye line, a half-cape over one shoulder, one armoured arm, a coat split
//               at the back, and a long case slung corner to corner.
//
// Each sheet: 33 frames of 32x32 in the stock order: front 0 idle, 1-6 walk, 7 fire; back 8-15; side 16-23 (faces EAST, the
// engine mirrors it); 24-32 raise / thrust / recoil for front, back, side. A step is contact, down, passing, twice.
//
// WHAT THE REST OF THE GAME ASSUMES, so keep it: feet on row 30 (outline 31), body centred on 15.5, head top on row 4 to 5, the
// shoulder on the screen's right at row 14 to 15. `Enemy.preUpdate` hangs a nemesis's trait marks by fixed offsets: the back mark
// centred on (16, 3.5) UNDER the body, so only what rises over the helmet shows; the shoulder mark centred on (26, 13) OVER it.
// The whole sheet is multiplied by the trait's colour at run time (`setTint`), so the read must live in light against dark.
// The weapon is its own sprite: none is painted here.
import { grid, shade, lum, rgb } from './kit.js';

const GROUND = 30;                                   // the row of the soles; the outline under them is row 31
const layer = (g, z) => { (g.z ||= [0]).push(z); return g.part(z); };
const T = (g, z, x, y, rows, map, flip = false) => layer(g, z).art(x, y, rows, map, flip);
const dim = (map, k) => Object.fromEntries(Object.entries(map).map(([a, c]) => [a, shade(c, k)]));

const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]], RGB = new Map();
const val = (c) => { let v = RGB.get(c); if (!v) RGB.set(c, v = [...rgb(c), lum(c)]); return v; };
const apart = (a, b) => { if (a === b) return 0; const A = val(a), B = val(b); return Math.abs(A[0] - B[0]) + Math.abs(A[1] - B[1]) + Math.abs(A[2] - B[2]); };
/**
 * The last pass, the same for all three. One dark line where a nearer part lies over a farther one (one colour, so the line reads
 * as a line). A cool light along every outer edge too dark to see on a dark deck: `top`, `left`, `right`, never on a `hole` (the
 * black of a visor). Then no texel left alone except the ones that mean something (`keep`): a stray one joins its nearest neighbour.
 */
function done(g, o) {
  const { w, h, c, p, z } = g, keep = new Set(o.keep), hole = new Set(o.hole), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? null : c[y * w + x]), cuts = [], lit = [];
  for (let i = 0; i < c.length; i++) { if (!c[i]) continue; const x = i % w, y = (i - x) / w; for (let k = 0; k < 4; k++) { const X = x + N8[k][0], Y = y + N8[k][1]; if (at(X, Y) && z[p[Y * w + X]] > z[p[i]]) { cuts.push(i); break; } } }
  for (const i of cuts) if (val(c[i])[3] > val(o.seam)[3]) c[i] = o.seam;
  for (let i = 0; i < c.length; i++) { const q = c[i]; if (!q || keep.has(q) || hole.has(q)) continue; const x = i % w, y = (i - x) / w, e = !at(x, y - 1) ? o.top : !at(x - 1, y) ? o.left : !at(x + 1, y) ? o.right : null; if (e && val(q)[3] < val(e)[3]) lit.push([i, e]); }
  for (const [i, e] of lit) c[i] = e;
  for (let n = 0; n < 2; n++) for (let i = 0; i < c.length; i++) {
    const q = c[i]; if (!q || keep.has(q)) continue; const x = i % w, y = (i - x) / w; let best = null, d = 1e9;
    for (let k = 0; k < 8 && d >= 54; k++) { const r = at(x + N8[k][0], y + N8[k][1]); if (r && !keep.has(r)) { const t = apart(q, r); if (t < d) { d = t; best = r; } } }
    if (best && d >= 54) c[i] = best;
  }
  return g.finish({ outline: '#07080c', seam: 0 });
}

// ── LEGS, side view: hip at the top left, ground at the last row of `stand` ───────────────────────────────────────────
// a thigh, b its back edge, k knee plate, u boot, U its lit instep and toe, v sole
const LEG5 = {
  stand: [0, ['baaaa..', 'baaaa..', 'baakk..', 'baaak..', '.uuuu..', 'uuUUUU.', 'uuuuuUU', 'vvvvvvv']],
  reach: [0, ['baaaa......', '.baaaa.....', '..baakk....', '...baaak...', '....uuuuU..', '....uuuUUU.', '....uuuuuUU', '.....vvvv..']],
  flat: [1, ['baaaa....', '.baaaa...', '.baakkk..', '..baak...', '..uuuu...', '..uuUUUU.', '..uuuuuUU', '..vvvvvvv']],
  push: [-4, ['....baaaa', '...baaaa.', '..baakk..', '.baaak...', '.uuuuU...', 'uuuuUUU..', '.vuuuuUU.', '...vvvvv.']],
  trail: [-4, ['....baaaa', '....baaaa', '...baakkk', 'uubbaak..', 'uuUUb....', 'vuuuU....', '.vvv.....']],
  swing: [0, ['baaaakk..', '.baaaakk.', '..uuuu...', '..uuUUUU.', '..uuuuuUU', '..vvvvvv.']],
};
const LEG4 = {
  stand: [0, ['baaa..', 'baaa..', 'baaa..', 'baaa..', 'baak..', 'baak..', 'baaa..', 'uuUU..', 'uuuUUU', 'vvvvvv']],
  reach: [0, ['baaa.......', 'baaa.......', '.baaa......', '..baaa.....', '...baak....', '....baak...', '.....baaa..', '.....uuuUU.', '.....uuuuUU', '......vvv..']],
  flat: [0, ['baaa.....', 'baaa.....', '.baaa....', '..baaa...', '..baak...', '..baak...', '..baaa...', '..uuUU...', '..uuuUUU.', '..vvvvvv.']],
  push: [-5, ['.....baaa', '.....baaa', '....baaa.', '...baaa..', '..baak...', '.baak....', 'uuaa.....', 'uuuU.....', '.uuuUU...', '..vvvv...']],
  trail: [-5, ['.....baaa', '.....baaa', '.....baaa', '....baaak', '...baakk.', 'uubaaa...', 'uuUb.....', 'vuuU.....', '.vv......']],
  swing: [0, ['baaa.....', 'baaaa....', '.baaaak..', '..baaakk.', '...baaa..', '...uuUU..', '...uuuUUU', '...vvvvv.']],
};
const WALK = ['reach', 'flat', 'stand', 'push', 'trail', 'swing'];
// n: which frame of the walk (0-5), or -1 standing. The far leg is half a cycle on, darker, and a row further up the screen unless
// it is the one that carries him
function legsSide(g, set, n, x, top, map, far, gapX = 3) {
  const a = n < 0 ? 'stand' : WALK[n], b = n < 0 ? 'stand' : WALK[(n + 3) % 6];
  T(g, 1, x + (n < 0 ? gapX : [-1, 0, 2, 3, 1, -1][n]) + set[b][0], top - (n > 3 ? 0 : 1), set[b][1], far); T(g, 3, x + set[a][0], top, set[a][1], map);
}
// front / back: the boot rides up by `lift`, the leg above it gets shorter
function legFB(g, z, x, y0, lift, map, leg, boot, flip) {
  layer(g, z); const top = GROUND - lift - boot.length + 1, n = top - y0;
  for (let k = 0; k < n; k++) g.art(x, y0 + k, [leg[Math.max(0, leg.length - n + k)]], map, flip);
  g.art(x, top, boot, map, flip);
}
// frame -> [left lift, right lift, bob, sway, arm swing]   (left / right on the screen)
const GAIT = [[0, 0, 0, 0, 0], [0, 1, 0, 0, 1], [0, 2, 1, -1, 1], [0, 3, 0, -1, 0], [1, 0, 0, 0, -1], [2, 0, 1, 1, -1], [3, 0, 0, 1, 0], [0, 0, 0, 0, 0]];
// what he carries has weight: it drops one frame after the body does
const late = (f, pose, b) => (pose || f === 7 ? b : f === 3 || f === 6 ? 1 : 0);
const SWING = [-3, -2, 0, 3, 2, 0];                  // the near arm, side view: back when the near leg is ahead

// ── THE BRUTE ───────────────────────────────────────────────────────────────────────────────────────────────────────
const BR = { W: '#e2eef4', S: '#b0c8d0', L: '#8a9aa8', M: '#6a7080', B: '#4a5058', D: '#353840', K: '#22252d', X: '#0b0d12', Y: '#ffc830', G: '#dea020', g: '#8a6010', R: '#ff0808',
  a: '#4a5058', b: '#353840', k: '#8a9aa8', u: '#4a5058', U: '#8a9aa8', v: '#22252d' };
const brHelmF = ['..SSWWSS..', '.SLLSSLLM.', '.SLMSLMMB.', 'SLLLLLLLLM', 'BXXXLLXXXB', 'MXRXXXXRXD', 'BXXXXXXXXD', 'DBMKMMKMBD'];
const brHelmB = ['..SSWWSS..', '.SLLSSLLM.', '.SLMSLMMB.', '.LMMSLMMB.', 'KKKKKKKKKK', 'LLLLLLLLLM', 'MMMMMMMMMB', 'DDDDDDDDDD'];
const brHelmS = ['..SSWWSS..', '.SLLLLLLM.', 'SLMMMMMMLM', 'LMMMMLLLLL', 'LMMBXXXXX.', 'MMMBXXXRX.', 'BMMBXXXXX.', 'DBMMMMMMB.', '.DDBBBBD..'];
const brPauL = ['..SSSSS...', '.SLLLLLLM.', 'SLLLLLLMMB', 'LLMMMMMMMB', 'GGGGGGGGGg', 'LMMMMMMMMB', 'MMMMBBBBBD', '.DDDDDDDD.'];
const brPauR = ['..SSSS..', '.SLLLLM.', 'SLMMMMMB', 'GGGGGGGg', 'LMMMMMMB', '.DDDDDD.'];
const brFist = ['.DDDDDD.', 'SLLLLLLM', 'LMMMMMMB', 'LMMMMMMB', 'SLKSLKSL', 'MMKMMKMM', 'BBBBBBBB', '.DDDDDD.'];
const brFistU = ['.SLKSLK..', 'SLLKLLKLM', 'LMMKMMKMB', 'BBBKBBKBB', 'LLLLLLLLB', 'LMMMMMMMB', '.BBBBBBD.'];
const brPunch = ['..SSSSSS..', '.SLLLLLLM.', 'SLLLLLLLLM', 'SSKSSKSSKM', 'LLKLLKLLKB', 'LMKLMKLMKB', 'MMKMMKMMKD', '.DDDDDDDD.'];
const brFistS = ['.SLLLLL.', 'SLLLLLLM', 'LMMKKKKK', 'LMMSLLLM', 'LMMKKKKK', 'BMMLLLMB', '.DBBBBD.'];
const brChestF = ['.KKKKKKKKKK.', 'LLLLLSSLLLLM', 'MMMMMSLMMMMB', 'MMMMMSLMMMMB', 'BMMMBSLBMMBD', 'KBBBBBBBBBDK', '.KDDDDDDDDK.', '.KDDDDDDDDK.', '.KKKKKKKKKK.', '.KKKKKKKKKK.'];
const brChestB = ['.KKKKKKKKKK.', 'LLLLLSSLLLLM', 'MKKKMSLMKKKB', 'MMMMMSLMMMMB', 'BKKKBSLBKKKD', 'KBBBBSLBBBDK', '.KDDDDDDDDK.', '.KDDDDDDDDK.', '.KKKKKKKKKK.', '.KKKKKKKKKK.'];
const brBelt = ['LMMMMMMMMMMMMB', 'BBBBBBBBBBBBBD', 'KDDDDDDDDDDDDK'], brPlate = ['YYYYYG', 'YGXXGg', 'gggggg'];
const brLeg = ['baaab.', 'baaab.', 'baaab.', 'baaab.', '.kkkk.'], brBoot = ['uUUUUu', 'uuuuuu', 'UUUUUu', 'vvvvvv'], brBootB = ['uUUUUu', 'uuuuuu', 'uuuuuu', 'vvvvvv'];
const brPack = ['.SSSS', 'SLLLM', 'LMMMB', 'KKKKK', 'LMMMB', 'KKKKK', 'MBBBD', '.DDDD'];
const brChestS = ['....LLLLLL..', '..LLMMMMMLL.', '.LMMMMMMMMLL', '.MMMMMMMMMLL', '.BMMMMMMMMML', '.BBMMMMMMMMB', '.DBBBBBBBBB.', '..DKKKKKKK..', '..KDDDDDDK..', '..KDDDDDDK..'];

function brute(view, f, pose) {
  const g = grid(32, 32), [ll, rl, b0, sw, as] = pose ? GAIT[0] : GAIT[f], C = BR, F = dim(BR, 0.66), fire = !pose && f === 7;
  const up = pose === 'raise', th = pose === 'thrust', rc = pose === 'recoil', b = up ? -2 : th ? 2 : rc ? 3 : fire ? 1 : b0, lb = late(f, pose, b);
  if (view === 'side') {
    const n = f >= 1 && f <= 6 ? f - 1 : -1, s = n < 0 ? 0 : SWING[n], lean = th ? 2 : rc ? -2 : 0;
    if (th || fire) { T(g, 1, 6, 22, LEG5.push[1], F); T(g, 3, 13, 23, LEG5.flat[1], C); } else if (rc) { T(g, 1, 9, 22, LEG5.stand[1], F); T(g, 3, 13, 23, LEG5.flat[1], C); } else legsSide(g, LEG5, n, n < 0 ? 10 : 11, 23, C, F, n < 0 ? 5 : 3);
    g.at(lean, 0);
    if (up) T(g, 2, 18, 17 + b, brFistS, F); else if (rc) T(g, 2, 22, 18, brFistS, F); else if (!th && !fire && s < 0) T(g, 2, 18 - s, 17 + b, brFistS, dim(BR, 0.52));
    T(g, 2, 5, 13 + lb, brPack, C); T(g, 4, 9, 13 + b, up ? brChestS : brChestS.slice(0, 9), C);
    T(g, 5, 10, 22 + b, pose || fire ? ['LMMMMMMMMM', 'BBBBBBYYGG', 'KDDDDDgggg'] : ['LMMMMMMMMM', 'BBBBBBBBBB', 'KDDDDDDDDD'], C);
    T(g, 6, 13 + (th ? 1 : 0), 6 + b + (rc ? 1 : 0), brHelmS, C);
    if (up) { T(g, 7, 7, 9, ['.LMMB.', '.LMMB.', '.LMMB.', '.LMMB.'], C); T(g, 8, 4, 3, brFistU, C); }
    else if (th || fire) { const e = fire ? -2 : 0; T(g, 7, 14, 16 + b, ['BMMMMMMLL', 'BMMMMMMMM', 'BBMMMMMMM', '.DDBBBBBB'].map((r) => r.slice(0, 9 + e)), C); T(g, 8, 21 + e, 14 + b, brFistS, C); }
    else if (rc) { T(g, 7, 8, 19 + b, ['BMMMB', 'BMMMB', 'BMMB.'], C); T(g, 8, 5, 20 + b, brFist.slice(1), C); }
    else { T(g, 7, 9 + Math.round(s / 2), 19 + b, ['.MMMMB', '.MMMMB', '.BBMMB', '..DDDD'], C); T(g, 8, 13 + s, 18 + b, ['SLM', 'LMB', 'LMB', 'LMB', 'LMB', 'BBD', '.DD'], C); T(g, 9, 16 + s, 18 + b, brFistS, C); }
    T(g, 9, 7, 12 + lb + (rc ? 1 : 0), brPauL, C);
  } else {
    const back = view === 'back', bt = back ? brBootB : brBoot, w = th || rc ? 1 : 0, m = (x, W) => (back ? 32 - x - W : x);
    legFB(g, 1, 9 - w, 24 + b, ll, ll ? F : C, brLeg, bt, true); legFB(g, 1, 17 + w, 24 + b, rl, rl ? F : C, brLeg, bt, false);
    g.at(sw, 0); const hx = rc ? -1 : 0, hy = th ? 2 : rc ? 2 : 0, px = rc ? 1 : 0, py = up ? 1 : rc ? 1 : th ? 1 : 0;
    T(g, 3, 10, 13 + b, (back ? brChestB : brChestF).slice(0, up ? 10 : 9), C); T(g, 4, 9, 22 + b, brBelt.slice(0, rc ? 2 : 3), C);
    if (!back) T(g, 5, 13, 22 + b, brPlate, C);
    const fl = m(2, 8), fr = m(22, 8);
    if (up) { for (const [x, fp] of [[m(1, 9), back], [m(22, 9), !back]]) { T(g, 6, x + 3, 9, ['BMMB', 'BMMB', 'BMMB', 'BMMB', 'BMMB'], C, fp); T(g, 7, x, 2, brFistU, C, fp); } }
    else if (th && back) { T(g, 2, m(2, 9), 8, brFistU, C, true); T(g, 2, m(21, 9), 9, brFistU, C); }
    else if (th) { T(g, 9, 3, 18 + b, brPunch, C); T(g, 9, 19, 18 + b, brPunch, C, true); }
    else if (fire && !back) { T(g, 9, 5, 18 + b, brPunch, C); T(g, 6, 22, 18 + b, brFist, C, true); }
    else { const o = rc ? 1 : 0; T(g, 6, fl + (back ? o : -o), 19 + b - (back ? -as : as), brFist, C, back); T(g, 6, fr + (back ? -o : o), 19 + b + (back ? -as : as), brFist, C, !back); }
    T(g, 5, 11 + hx, 6 + b + hy, back ? brHelmB : brHelmF, C);
    T(g, 8, m(2 - px, 10), 12 + lb + py, brPauL, C, back); T(g, 8, m(21 + px, 8), 14 + lb + py, brPauR, C, back);
  }
  return done(g, { seam: '#2a2e38', top: C.L, left: C.M, right: C.B, keep: [C.W, C.R, C.Y, C.g], hole: [C.X] });
}

// ── THE DEMOLISHER ──────────────────────────────────────────────────────────────────────────────────────────────────
const DM = { W: '#eef0f4', S: '#969cab', L: '#6a7080', M: '#4b505e', B: '#353944', D: '#24262e', K: '#15171c', X: '#08090c', O: '#ff8810', o: '#a84e0c', Y: '#ffee20', R: '#cc3010', r: '#a82410', T: '#9a9da8', t: '#5c5f69',
  a: '#4b505e', b: '#2d3039', k: '#858b9b', u: '#4b505e', U: '#969cab', v: '#15171c' };
const dmHelmF = ['...SSSSSS...', '..SWWLLLLM..', '.SLWLLMMMMB.', 'SLLMMMMMMMMB', 'LLMMMMMMMMMB', 'LKKKKKKKKKKD', 'LKXYYYYYYXKD', 'MKKKKKKKKKKD', '.BMMBBBBMBD.', '..DBBDDBBD..'];
const dmHelmB = ['...SSSSSS...', '..SWWLLLLM..', '.SLWLLMMMMB.', 'SLLMMMMMMMMB', 'LLMMMMMMMMMB', 'LMMMMMMMMMMB', 'KKKKKKKKKKKK', 'MMMMMMMMMMBD', '.BBBBBBBBBD.', '..DDDDDDDD..'];
const dmHelmS = ['...SSSSS...', '..SWWLLLLS.', '.SLWLLMMMLM', 'SLLMMMMMMMM', 'LLMMMMMMMMM', 'LMMMMKKKKKK', 'LMMMKKXYYYY', 'MMMMKKKKKKK', '.BMMBBBBMB.', '..DBBBBBD..'];
const dmPod = ['.R...R.', 'RRr.RRr', 'RRrKTTt', 'TTtKTTt', 'YYYKYYY', 'TttKTtt', 'TttKTtt', 'TttKTtt', 'TttKTtt', 'LLLLLLL', 'BBBBBBB'];
const dmPodF = dmPod.map((r) => r.replace('YYYKYYY', 'YYYKTTt'));
const dmPodS = ['.R..R.', 'RR.RRr', 'RRKRRr', 'TtKTTt', 'TtKTTt', 'YYKYYY', 'ttKTtt', 'ttKTtt', 'ttKTtt', 'LLLLLL', 'KKKKKK', 'MMMMMM', 'BBBBBB'];
const dmCollarF = ['OO..............oo', 'LOO............OoM', 'LLOO..........OOMB', 'MMMOOOOOOOOOOOOMMB', '.BMMMMMMMMMMMMBBD.', '..DBBBBBBBBBBBBD..'];
const dmCollarB = ['.OOOOOOOOOOOOOOOO.', 'SLLLLLLLLLLLLLLLLM', 'LMMMMMMMMMMMMMMMMB', 'MMMMMMMMMMMMMMMMBD', '.BBBBBBBBBBBBBBBD.'];
const dmCollarS = ['OOO...........', 'LLMOO.........', 'LMMMMOO.....OO', 'MMMMMMMOOOOOOB', '.BMMMMMMMMMBB.', '..DBBBBBBBBD..'];
const dmBody = ['LMMMMMMMMMMMMB', 'LMMMMMMMMMMMMB', 'LMMMMMMMMMMMMB', 'MMMMMMMMMMMMBB', 'MMMMMMMMMMMMBD', 'BMMMMMMMMMMBBD', '.BBBBBBBBBBBD.', '..DDDDDDDDDD..', '..DDDDDDDDDD..'];
const dmBodyS = ['...MMMMMM...', '..MMMMMMMMM.', '.LMMMMMMMMMM', '.LMMMMMMMMML', '.MMMMMMMMMML', '.BMMMMMMMMMB', '.DBBBBBBBBB.', '..DDDDDDDD..', '..DDDDDDDD..'];
const dmChev = ['YY....YY', 'YYY..YYY', '.YYYYYY.', '...YY...'];
const dmPlate = ['SLLLLLLLLM', 'LKKKKKKKKB', 'LMMMMMMMMB', 'LKKKKKKKKB', 'LMMOOOOMMB', 'MBBBBBBBBD', '.DDDDDDDD.'];
const dmArm = ['.SSLL.', 'SLLLMB', 'LMMMMB', 'LMMMBB', 'OOOOOO', '.MMMBD', 'SLLLLM', 'LMMMMB', '.DKDD.'];
const dmArmUp = ['.SLSL..', 'SLLMMB.', 'LMMMMB.', '.OOOOO.', '.LMMMB.', '.LMMMMB', '..MMMMB', '...BBB.'];
const dmLeg = ['baaaab', 'baaaab', 'baaaab', 'baaaab', '.kkkk.'], dmBoot = ['uUUUUu', 'uuuuuu', 'UUUUUu', 'vvvvvv'], dmBootB = ['uUUUUu', 'uuuuuu', 'uuuuuu', 'vvvvvv'];

function demo(view, f, pose) {
  const g = grid(32, 32), [ll, rl, b0, , as] = pose ? GAIT[0] : GAIT[f], C = DM, F = dim(DM, 0.62), fire = !pose && f === 7;
  const up = pose === 'raise', th = pose === 'thrust', rc = pose === 'recoil', b = up ? -2 : th ? 2 : rc ? 3 : fire ? 1 : b0, lb = late(f, pose, b);
  if (view === 'side') {
    const n = f >= 1 && f <= 6 ? f - 1 : -1, s = n < 0 ? 0 : SWING[n], lean = th ? 2 : rc ? -2 : 0;
    if (th || fire) { T(g, 1, 6, 22, LEG5.push[1], F); T(g, 3, 13, 23, LEG5.flat[1], C); } else if (rc) { T(g, 1, 9, 22, LEG5.stand[1], F); T(g, 3, 13, 23, LEG5.flat[1], C); } else legsSide(g, LEG5, n, n < 0 ? 10 : 11, 23, C, F, 4);
    g.at(lean, 0);
    T(g, 2, rc ? 4 : 3, up ? 5 : 8 + lb, dmPodS, C); T(g, 2, 8, 14 + b, ['MMMM', 'KKKK', 'BBBB', 'KKKK'], C);
    T(g, 4, 9, 15 + b, up ? dmBodyS : dmBodyS.slice(0, 8), C);
    T(g, 4, 16, 17 + b, ['YYY..', '.YYYY', '..YYY'], C);
    T(g, 5, 11, 22 + b, pose || fire ? ['LLMMMMOOO', 'KKKKKKooo'] : ['LLMMMMMMM', 'KKKKKKKKK'], C);
    T(g, 6, 12 + (th ? 1 : 0), 5 + b + (rc ? 1 : 0), dmHelmS, C); T(g, 7, 9, 11 + b, dmCollarS, C);
    if (up) T(g, 8, 11, 10, dmArmUp, C);
    else if (th || fire) T(g, 8, 11, 16 + b, ['.SSSL.........', 'SLLMMLLOLLSLL.', 'LMMMMMMOMMLMMM', 'LMMMMMMoMMLMMB', '.DBBBBBoBB.BD.'], C);
    else if (rc) T(g, 8, 8, 16 + b, ['..SSLL', '.SLLMB', '.LMMMB', 'LMMMB.', 'OOOoo.', 'SLLLM.', 'LMMMB.', '.DKD..'], C);
    else T(g, 8, 11 + Math.sign(s), 15 + b, ['.SSLL.....', 'SLLMMB....', 'LMMMMB....', 'LMMMMB....', 'OOOOOO....', 'LMMMSLLSLL', '.MMMMMMLMM', '..BBBBBMKB', '.......DD.'], C);
  } else {
    const back = view === 'back', bt = back ? dmBootB : dmBoot, w = th || rc ? 1 : 0, o = rc ? 1 : 0, py = up ? 0 : rc ? 1 : 0;
    legFB(g, 1, 9 - w, 24 + b, ll, ll ? F : C, dmLeg, bt, true); legFB(g, 1, 17 + w, 24 + b, rl, rl ? F : C, dmLeg, bt, false);
    const push = ['.SSLL..', 'SLLMMB.', 'OOOOOO.', 'LMMMMB.', 'SSLLLLM', 'SLLLLMM', 'LKMKMKB', '.DDDDD.'], pods = (z, x, y) => { T(g, z, x, y, back ? dmPod : dmPodF, C); T(g, z, 32 - x - 7, y, back ? dmPod : dmPodF, C, true); };
    if (!back) pods(2, 2 - o, 7 + lb + py - (up || th ? 1 : 0));
    T(g, 3, 9, 16 + b, dmBody.slice(0, up ? 9 : 8), C);
    if (!back) T(g, 4, 12, 17 + b, dmChev, C);
    T(g, 5, 10 - o, 5 + b + (th && !back || rc ? 1 : 0), back ? dmHelmB : dmHelmF, C);
    const armsUp = () => { T(g, 9, 3, 10, dmArmUp, C); T(g, 9, 22, 10, dmArmUp, C, true); };
    if (up) { if (!back) armsUp(); } else if ((th || fire) && !back) { const k = th ? 7 : 5; T(g, 9, k, 17 + b, push, C); T(g, 9, 25 - k, 17 + b, push, C, true); }
    else if (th) { T(g, 2, 5, 12 + b, dmArm, C); T(g, 2, 21, 12 + b, dmArm, C, true); }
    else { const k = fire ? 1 : 0; T(g, 5, 4 - o + k, 16 + b - as, dmArm, C); T(g, 5, 22 + o - k, 16 + b + as, dmArm, C, true); }
    T(g, 6, 7, (back ? 12 : 11) + b, back ? dmCollarB : dmCollarF, C);
    if (back) { T(g, 6, 11, 16 + b, dmPlate, C); pods(7, 3 - o, 8 + lb + py - (up ? 1 : 0)); if (up) armsUp(); }
    T(g, 6, 12, 23 + b, back ? ['LLLLLLLL', 'MMBBBBMB'] : ['LLOOOOLL', 'MMooooMB'], C);
  }
  return done(g, { seam: '#17191f', top: C.S, left: C.L, right: C.M, keep: [C.W, C.R, C.r, C.Y, C.O, C.o], hole: [C.X] });
}

// ── THE MARKSMAN ────────────────────────────────────────────────────────────────────────────────────────────────────
// cloth S L M B D K, steel P p o, the green eye E e
const MK = { S: '#93a2ba', L: '#566179', M: '#2d3344', B: '#20242f', D: '#171a23', K: '#0e1016', X: '#07080b', P: '#a9b6ca', p: '#6d7990', o: '#454e61', E: '#80ff80', e: '#20d020', q: '#11601a',
  a: '#3c4457', b: '#1f2330', k: '#8d9bb2', u: '#2c3242', U: '#7e8ca4', v: '#11131a' };
const mkHoodF = ['....SS....', '...SLLS...', '..SLLLLS..', '.SLMLLMLM.', '.LMMLLMMB.', 'SLMMLLMMMB', 'LMKKSSKKMB', 'LKEeeeeEKB', 'LMKXXXXKMB', '.MMKXXKMB.', '..BMKKBB..'];
const mkHoodB = ['....SS....', '...SLLS...', '..SLMLLS..', '.SLMMLMLM.', '.LMMMLMMB.', 'SLMMMLMMMB', 'LMMMMLMMMB', 'LMMMMMMMMB', 'LMMMMMMMBB', '.MMMMMMBB.', '..BBMMBB..'];
const mkHoodS = ['..SSS......', '.SLLLSS....', '.SLMMLLSS..', 'SLLMMMMLLS.', 'SLMMMMMMLLS', 'LMMMMMMMMLL', 'LMMMMMMKKKL', 'LMMMMMKXXXK', 'BLMMMKXeEE.', '.BMMMKXXXX.', '.BBMMMKXK..', '..BBMMMB...'];
const mkCape = ['...SSSS.', '.SSLLLLM', 'SLLMMMMB', 'SLMMMMMB', 'SLMMBMMB', 'LMMMBMMB', 'LMMBMMBB', 'LMMBMMB.', 'LMBMMMD.', 'oooooo..'];
const mkWing = ['.PPp......', 'PppoB.....', 'SLLMMSS...', 'SLMMMLLSS.', 'LMMLMMMLLM', 'LMBLMMMMMM', 'LMBLMMLMMB', 'LMBLMBLMB.', 'LB.LMBLMB.', 'D..LB.LB..', '...o..o...'];
const mkArm = ['.SSSS', 'PpppP', 'KeeqK', '.LMMB', '.LMMB', '.PppB', '.PpoB', '.oooD', '.KKK.'];
const mkArmUp = ['.PpP.', 'PpppB', '.ppoB', '.LMMB', '.LMMB', 'LMMB.', 'PPPpP', 'KeeqK', '.BBD.'];
const mkChest = ['LLLLLLLL', 'pppppppp', 'PPPPPPPP', 'pppppppp', 'oooooooo', 'pppppppo', 'LLLLLLLL', 'BBBBBBBB'];
const mkChestB = ['LMMMMMMMMB', 'LMMMMMMMMB', 'MMMMMMMMMB', 'BMMMMMMMMB', 'BMMMMMMMBB', '.BMMMMMBB.', '.LLLLLLLM.', '.BBBBBBBD.'];
const mkChestS = ['..SLLLp..', '.LMMMppP.', '.MMMMMppP', '.MMMMMppp', '.BMMMMpoo', '..BMMMpo.', '..LLLLLL.', '..BMMMBB.', '..BMMMB..', '..BMMMB..'];
const mkTail = ['..SLMMB', '..LMMMB', '.SLMMBD', '.LMMMBD', '.LMMBBD', 'SLMMBD.', 'LMMBBD.', 'ooooo..'];
const mkTailWide = ['..SLMMB', '.SLMMMB', '.LMMMBB', 'SLMMMBD', 'LMMMBBD', 'LMMMBD.', 'LMMBD..', 'oooo...'];
const mkBackCoat = ['LMMMMMMMMB', 'LMMMMMMMMB', 'MMMBKKMMMB', 'MMMBKKMMMB', 'MMMBKKBMMB', 'MMMB..BMMB', 'MMBB..BMMB', 'ooo....ooo'];
// the coat's tail behind him, side view: hanging, lifted by a step, streaming
const mkCoatS = { hang: [8, ['....SLMMB', '....LMMMB', '...SLMMMB', '...LMMMBB', '..SLMMMB.', '..LMMMMB.', '..LMMMBD.', '..ooooo..']], step: [7, ['....SLMMMB', '...SLMMMMB', '..SLMMMMBB', '..LMMMMBB.', '.SLMMMBB..', 'SLMMMBB...', 'LMMMBD....', 'ooooo.....']], fly: [4, ['.......SLMMMB', '....SSSLMMMMB', '..SSLLMMMMMBB', '.SLMMMMMMMBB.', 'SLMMMMMMBBB..', 'LMMMMBBBDD...', 'oooooooo.....']] };
const mkCapeS = ['....SSSS.', '..SSLLLLM', '..SLLMMMB', '..SLMMMMB', '.SLMMMBMB', '.SLMMMBMB', 'SLMMMBMB.', 'SLMMBMMB.', 'LMMMBMMD.', 'ooooooo..'];
const mkCapeFly = ['.....SSSSS.', '...SSLLLLLM', 'SSSLLMMMMMB', 'SLLMMMLLMMB', 'LMMMLLMMMBB', '.BMMMMMMBB.', '..ooooooo..'];

// the long case slung across his back: one straight bar at 45 degrees, both ends in sight, so it can never be taken for an arm
function slung(g, z, x, y, n, dir, map, lamp = true) {
  layer(g, z); const e = n - 1, row = (k) => (!k ? 'PP..' : k === e ? '..oo' : k < 3 || k > e - 3 ? 'Pppo' : k === 3 || k === e - 3 ? 'KKKK' : k === 5 && lamp ? 'LeeB' : k === 12 ? 'pppo' : 'LMMB');
  for (let k = 0; k < n; k++) g.art(x + dir * k, y + k, [row(k)], map, dir > 0);
}

function marks(view, f, pose) {
  const g = grid(32, 32), [ll, rl, b0, , as] = pose ? GAIT[0] : GAIT[f], C = MK, F = dim(MK, 0.62), fire = !pose && f === 7;
  const up = pose === 'raise', th = pose === 'thrust', rc = pose === 'recoil', b = up ? -1 : th ? 2 : rc ? 3 : fire ? 1 : b0, lb = late(f, pose, b);
  if (view === 'side') {
    const n = f >= 1 && f <= 6 ? f - 1 : -1, s = n < 0 ? 0 : SWING[n], lean = th ? 3 : rc ? -2 : 0;
    if (th || fire) { T(g, 1, 7, 21, LEG4.push[1], F); T(g, 3, 13, 21, LEG4.flat[1], C); } else if (rc) { T(g, 1, 10, 20, LEG4.stand[1], F); T(g, 3, 12, 21, LEG4.reach[1], C); } else legsSide(g, LEG4, n, 12, 21, C, F, 3);
    const [cx, cr] = mkCoatS[th || rc ? 'fly' : n < 0 ? 'hang' : [1, 2, 4, 5].includes(n) ? 'step' : 'hang'];
    T(g, 5, cx + (th ? 1 : 0), 20 + b, cr, C);
    g.at(lean, 0); slung(g, 2, rc ? 3 : 2, 5 + lb, 16, 1, C);
    T(g, 4, 11, 14 + b, up ? mkChestS : mkChestS.slice(0, 9), C);
    T(g, 6, 11 + (th ? 1 : rc ? 1 : 0), 4 + b + (rc ? 1 : 0), mkHoodS, C);
    if (up) { T(g, 7, 17, 16 + b, ['LLPPP.', 'MMpppp', '.BooKK'], F); T(g, 8, 6, 6, mkWing, C); }
    else if (th || fire) { T(g, 9, 15, 16 + b, ['SLLLPPPPpP', 'LMMMpppppp', '.BBBoooKKo'], C); T(g, 8, 6, 14 + b, mkCapeFly, C); }
    else if (rc) { T(g, 7, 17, 17 + b, ['LLPPP', 'MMppp', '.BooK'], C); T(g, 8, 6, 14 + b, mkCapeFly, C); }
    else { T(g, 7, 15 + s, 19 + b, ['LLPPP.', 'MMpppp', '.BooKK'], C); T(g, 8, 9 + Math.round(s / 2), 14 + b, mkCapeS, C); }
  } else {
    const back = view === 'back', bt = ['uUUu', 'UUUU', 'vvvv'], lg = ['baab', 'baab', 'baab', 'baab', 'akkb', 'akkb', 'baab'], m = (x, W) => (back ? 32 - x - W : x), w = th || rc ? 1 : 0;
    const hem = (r) => (b > 1 ? [...r.slice(0, 7 - b), r[r.length - 1]] : r); legFB(g, 1, 11 - w, 21 + b, ll, ll ? F : C, lg, bt, true); legFB(g, 1, 17 + w, 21 + b, rl, rl ? F : C, lg, bt, false);
    if (!back) slung(g, 2, 24, 5 + lb, 22 - Math.max(0, b), -1, C, !rc);
    if (back) T(g, 3, 11, 14 + b, mkChestB, C); else T(g, 3, 12, 14 + b, mkChest, C);
    const wide = th || rc, tl = hem(wide ? mkTailWide : mkTail), o = rc ? 2 : th ? 1 : 0;
    T(g, 4, 8 - o - (ll > 1 ? 1 : 0), 21 + b - (ll > 1 ? 1 : 0), tl, C); T(g, 4, 17 + o + (rl > 1 ? 1 : 0), 21 + b - (rl > 1 ? 1 : 0), tl, C, true);
    if (back) T(g, 4, 11, 21 + b, hem(mkBackCoat), C);
    if (up) T(g, 5, m(21, 5), 8, mkArmUp, C, !back); else if ((th || fire) && !back) T(g, 7, 17, 15 + b, ['..SSSS', '.PpppP', '.KeeqK', 'PPLMM.', 'pppoB.', 'KKoo..'], C); else T(g, 5, m(20 + (rc ? 1 : 0), 5) - (back ? 1 : 0), 14 + b + as + (rc ? 1 : 0), mkArm, C, !back);
    T(g, 6, 11 - (rc ? 1 : 0), 4 + b + (rc ? 1 : 0), back ? mkHoodB : mkHoodF, C);
    if (up) T(g, 7, m(3, 10), 8, mkWing, C, back); else T(g, 7, m(6 - (rc ? 1 : 0), 8), 14 + b, mkCape, C, back);
    if (back) slung(g, 8, 4, 5 + lb, 22 - Math.max(0, b), 1, C);
  }
  return done(g, { seam: '#12151d', top: C.S, left: C.L, right: C.L, keep: [C.E, C.e, C.q], hole: [C.X] });
}

const ALL = (draw) => { const out = []; for (const v of ['front', 'back', 'side']) for (let f = 0; f < 8; f++) out.push(draw(v, f)); for (const v of ['front', 'back', 'side']) for (const p of ['raise', 'thrust', 'recoil']) out.push(draw(v, 0, p)); return out; };
export const sheets = { 'nem-brute': () => ALL(brute), 'nem-demo': () => ALL(demo), 'nem-marks': () => ALL(marks) };
