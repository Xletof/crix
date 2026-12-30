// S1 — THE TWO HEAVIES (`&model=s1`): THE BULWARK AND THE DEMOLISHER. 24 x 26 texels, 51 frames, the shipped order:
//   0-7 front (idle, walk 1-6, fire) · 8-15 back · 16-23 side (faces EAST) · 24-32 raise / thrust / recoil x front, back, side
//   33-38 strafe front · 39-44 strafe back · 45-50 strafe side
//
// Each man is a stack of hand-drawn pieces (rows of letters) that move by WHOLE texels: a piece is never repainted between frames.
// What the game lights at run time is stamped last, at the shipped numbers: the Bulwark's emitter core (`BULWARK_CORE`) and the
// Demolisher's lamps (`DEMO_LAMPS`). Both tables live in systems/rosterPaint.js; the few numbers needed are copied here, because
// that file imports the scene code.
import { grid, blend, rgb } from './kit.js';

const W = 24, H = 26;

// A GRID THAT REMEMBERS ITS LAYERS, so that a seam can be a SHADOW: deep under a nearer part, softer beside it, faint above it (there
// the nearer part's own lit edge does the work), and in the model's own dark instead of grey. `seal` cuts the seams, takes out the
// specks and draws the line round the figure. swarm.js uses it too.
const RGB = new Map(), num = (c) => { let v = RGB.get(c); if (!v) RGB.set(c, (v = rgb(c))); return v; };
const MIX = new Map(), mix = (c, dark, t) => { const k = `${c}${dark}${t}`; let v = MIX.get(k); if (!v) MIX.set(k, (v = blend(c, dark, t))); return v; };
const UNDER = 0.72, BESIDE = 0.6, ABOVE = 0.4, SAME = 54;       // SAME: two colours closer than this (sum over r, g, b) read as one
export function model(W, H) {
  const g = grid(W, H), zs = [0], { c, p } = g;
  g.layer = (z) => { g.part(z); zs.push(z); return g; };
  g.count = () => zs.length - 1;
  g.seal = (dark, keep) => {
    const n = W * H, cut = [], nearer = (i, j) => c[j] && p[j] !== p[i] && zs[p[j]] > zs[p[i]];
    for (let i = 0; i < n; i++) {
      if (!c[i] || keep?.has(c[i])) continue; const x = i % W; let t = 0;            // `keep`: lights, never shaded, never smoothed
      if (i >= W && nearer(i, i - W)) t = UNDER;
      else if ((x && nearer(i, i - 1)) || (x < W - 1 && nearer(i, i + 1))) t = BESIDE;
      else if (i + W < n && nearer(i, i + W)) t = ABOVE;
      if (t && ((x && !c[i - 1]) || (x < W - 1 && !c[i + 1]))) t *= 0.5;                    // it must not eat the figure's own edge
      if (t) cut.push(i, mix(c[i], dark, t));
    }
    for (let k = 0; k < cut.length; k += 2) c[cut[k]] = cut[k + 1];
    // no specks: a texel that matches none of its eight neighbours takes the colour of the closest one, of its own piece if it can
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
      const q = c[i]; if (!q) continue; const x = i % W;
      if ((x && c[i - 1] === q) || (x < W - 1 && c[i + 1] === q) || c[i + W] === q || c[i - W] === q || keep?.has(q)) continue;
      const A = num(q); let best = 1e9, to = null, alone = true;
      for (let b = -W; b <= W && alone; b += W) for (let a = -1; a < 2; a++) {
        const j = i + a + b; if (j === i || j < 0 || j >= n || !c[j] || x + a < 0 || x + a >= W) continue;
        if (c[j] === c[i]) { alone = false; break; }
        const B = num(c[j]), d = Math.abs(A[0] - B[0]) + Math.abs(A[1] - B[1]) + Math.abs(A[2] - B[2]); if (d < SAME) { alone = false; break; }
        const e = d + (p[j] === p[i] ? 0 : 60); if (e < best && !keep?.has(c[j])) { best = e; to = c[j]; }
      }
      if (alone && to) c[i] = to;
    }
    return g.finish({ outline: '#07080c', seam: 0 });
  };
  return g;
}
// a piece: rows of letters at a place, on its own layer
const at = (g, x, y, rows, map, z, flip) => { g.layer(z); g.art(x, y, rows, map, flip); };

// ── THE TWO GAITS ──────────────────────────────────────────────────────────
// dx / bob: the upper body's weight shift and settle — the shipped values (the Demolisher's lamps ride on them).
// A leg: f = columns out of its socket; planted, trailing with the heel up (back) or lifted (knee).
const N0 = { f: 0 }, HEEL = { f: 0, back: 1 }, KNEE = { f: 0, knee: 1 }, OUT = { f: 1 }, OUT_K = { f: 1, knee: 1 };
const FB = {
  idle: { L: N0, R: N0, dx: 0, bob: 0 },
  //  1 contact   2 down   3 passing   4 contact   5 down   6 passing
  walk: [
    { L: N0, R: HEEL, dx: 0, bob: 0 }, { L: N0, R: KNEE, dx: -1, bob: 1 }, { L: N0, R: KNEE, dx: 0, bob: 0 },
    { L: HEEL, R: N0, dx: 0, bob: 0 }, { L: KNEE, R: N0, dx: 1, bob: 1 }, { L: KNEE, R: N0, dx: 0, bob: 0 },
  ],
  fire: { L: { f: -1 }, R: OUT, dx: 0, bob: 0 },
  strafe: [
    { L: N0, R: N0, dx: 0, bob: 0 }, { L: N0, R: OUT_K, dx: 0, bob: 0 }, { L: N0, R: OUT, dx: 1, bob: 1 },
    { L: KNEE, R: OUT, dx: 1, bob: 0 }, { L: OUT_K, R: OUT, dx: 0, bob: 0 }, { L: N0, R: N0, dx: 0, bob: 1 },
  ],
};

// ════════════════════════════════════════════════════════════════════════
// THE BULWARK
// ════════════════════════════════════════════════════════════════════════
const B = {
  W: '#e6eefb', L: '#c3d1e7', M: '#92a6c7', D: '#64799a', S: '#455672',                 // pale steel-blue plate
  a: '#a9bad6', b: '#7a8fb1', c: '#566a8b',                                             // the same plate a step down: chest, arms
  U: '#272d38', u: '#191d25',                                                           // undersuit
  T: '#b2bdcd', l: '#8d97a8', g: '#5f6876', d: '#4a525f', n: '#272d38',                 // hardware graphite and steel
  X: '#14233a', x: '#2b4568',                                                           // the slit: cold, unlit
  h: '#f4faff', r: '#a9d3f5', o: '#6f93b6',                                             // emitter light
};
const B_KEEP = new Set([B.h, B.r, B.o]);
const BLW_CORE = { R: { front: [[17, 16]], side: [[17, 17]] }, E: { front: [[17, 16], [18, 16], [17, 17], [18, 17]], side: [[18, 16], [18, 17]] } };

const HELM_F = [
  '.WWWWLL.',
  'LLLWLMMD',
  'LLLWLMMD',
  'LLLWLMMD',
  'XXXXXXXX',
  'MxxxxxxS',
  'LMMWMDDS',
  '.MMWMDS.'];
const HELM_B = [
  '.WWWWLL.',
  'LLLWMMMD',
  'LMMWMMDD',
  'LMMWMMDD',
  'LMMWMMDD',
  'LMMWMMDD',
  'DMMWMDDS',
  '.DDDDSS.'];
const HELM_S = [
  '.WWWW...',
  'LLLLLL..',
  'MMMLLLL.',
  'MMMMLLLL',
  'DMMXXXXX',
  'DMMxxxxx',
  'DDMMMMM.',
  '.SDDDD..'];
const PAUL_L = ['..WWW.', '.WLLLM', 'WLLMMM', 'LMMMMD', 'MMMDDD', '.SSSS.'];
const PAUL_S = ['..WWW.', '.WLLLM', 'WLLLMM', 'LLMMMM', 'MMMMDD', '.DSSS.'];
const PAUL_SE = ['TT....', 'TLTTT.', 'WLLLLM', 'LLLMMM', 'LMMMMD', 'MMMDDS', '.DSSS.'];
const PAUL_LE = ['TT....', 'TLTTT.', 'WLLLLM', 'LLMMMM', 'LMMMDD', 'MMDDDS', '.SSSS.'];
const PAUL_RE = ['....TT', '.TTTLT', 'LLLLMM', 'LMMMMD', 'MMMMDD', 'DDMDDS', '.SSSS.'];
const PAUL_R = ['.LLL..', 'LLLLM.', 'LMMMMM', 'MMMMMD', 'DMMDDS', '.SSSS.'];
const CHEST_F = [
  'aaaaaabbbb',
  'aaaaaabbbb',
  'abbbabbbbc',
  'bbbbabbbcc',
  'cbbbabbccc',
  '.UccaccUU.',
  '.uuuTTuuu.',
  '.UUU..UUU.'];

// LEGS, FRONT AND BACK: three drawings (planted, trailing with its heel up, lifted with the knee forward), five wide with the boot
// one texel out on the outer side. The pelvis covers the top of a planted leg, so settling a row never redraws it.
const LEG_F = {
  flat: [17, ['.bbbc', '.MMMD', '.LLLM', '.LMMD', '.MMDD', 'SSSSS', 'llllg', 'ggggd']],
  heel: [17, ['.cccS', '.DDDS', '.MMMD', '.MDDD', 'SSSSS', 'gggdd', 'ddddd']],
  knee: [17, ['.LLLM', '.LLMM', '.MMDD', 'SSSSS', 'llllg', 'ggggd']],
};
const LEG_B = {
  flat: [17, ['.bbbc', '.MMMD', '.MMMD', '.MMDD', '.DDDS', 'SSSSS', 'llggg', 'ggddd']],
  heel: [17, ['.cccS', '.DDDS', '.DDDS', '.DDSS', 'SSSSS', 'gggdd', 'ddddd']],
  knee: [17, ['.bbbc', '.MMMD', '.DDDS', 'llllg', 'ggggd', 'ddddd']],
};
function legFB(g, set, map, x, leg, dy) { const [y, rows] = set[leg.back ? 'heel' : leg.knee ? 'knee' : 'flat'], right = x > 12; g.art(x + leg.f - (right ? 0 : 1), y + dy, right ? rows.map((r) => r.slice(1) + (r[0] === '.' ? '.' : r[4])) : rows, map); }
// `lifted`: a lifted leg swings in front of the pelvis, so it is painted after the trunk
function legsFB(g, set, map, sp, z, lifted, dy = 0) { for (const [x, leg] of [[6, sp.L], [14, sp.R]]) if (!!leg.knee === lifted) { g.layer(z); legFB(g, set, map, x, leg, dy); } }

// THE ELITE BULWARK is the same man with better machinery: horned pauldrons with a steel edge, a six-wide projector with a ringed core,
// a finned generator twice the size. THE PROJECTOR DOES NOT BOB: it is painted against the frame, not the body (`g.at(0, 0)`).
function blwPauldrons(g, E, o) {
  if (E) { at(g, 2, 7 + o.arm, PAUL_LE, B, 6); at(g, 16, 7 + o.arm, PAUL_RE, B, 6); }
  else { at(g, 2, 8 + o.arm, PAUL_L, B, 6); at(g, 16, 8 + o.arm, PAUL_R, B, 6); }
}
function blwFront(g, E, sp, o) {
  const { dx, bob: b } = sp;
  legsFB(g, LEG_F, B, sp, 1, false);
  g.at(dx, b); at(g, 7, 10, CHEST_F, B, 4);
  g.at(0, 0); legsFB(g, LEG_F, B, sp, 5, true); g.at(dx, b);
  // right arm: the forearm across the belly to a gloved fist, where the sidearm's own forearm starts
  at(g, 3, 13 + Math.min(0, o.arm), ['DDD....', 'MMMD...', 'LLLLLll', 'MMMMMgg', '.DDDDgg'], B, 5);
  at(g, 18, 12, ['DDS', 'DDS', 'DSS'], B, 5);
  blwPauldrons(g, E, o);
  at(g, 8, 3, HELM_F, B, 7);
  g.at(0, 0);
  if (E) at(g, 15, 14, ['.TTTT.', 'Tgrrgd', 'lrhhrd', 'lrhhrd', 'ggrrgd', '.dddd.'], B, 8);
  else at(g, 15, 14, ['.lll.', 'lgrgd', 'lrhrd', '.grd.'], B, 8);
}
function blwBack(g, E, sp, o) {
  const { dx, bob: b } = sp;
  legsFB(g, LEG_B, B, sp, 1, false);
  g.at(dx, b);
  at(g, 7, 10, ['bbbbbbbbbb', 'bbbbbbbbbb', 'bbbbbbbbbc', 'bbbbbbbbcc', 'cccccccccc', 'cccccccccc', 'uuuuuuuuuu', '.UUUUUUUU.'], B, 4);
  g.at(0, 0); legsFB(g, LEG_B, B, sp, 5, true); g.at(dx, b);
  at(g, 3, 13, ['DDD', 'MDS', 'MDS', 'ggd'], B, 5); at(g, 18, 13, ['DDS', 'DDS', 'DDS', 'ggd'], B, 5);
  blwPauldrons(g, E, o);
  at(g, 8, 3, HELM_B, B, 7);
  if (E) at(g, 6, 7, ['..TTTTTTTT..', '.TllllllllT.', 'TlggggggggdT', 'glgnnggnngdd', '.lgnrggrngd.', 'TlgnrggrngdT', 'glgnoggongdd', '.lgnnggnngd.', '.ggggggggdd.', '..dddddddd..'], B, 8);
  else at(g, 8, 9, ['.TllllT.', 'llggggld', 'lgnnnngd', 'lgnrrngd', 'lgnrrngd', 'lgnoongd', 'ggnnnngd', '.dddddd.'], B, 8);
  g.at(0, 0);
}
// LEGS IN PROFILE: every key pose is drawn (columns 4-17, first row 17). The far leg is the same drawing in a darker map.
const LEG_S = {
  reach: ['......DMMM....', '......DMMML...', '.......DMLLL..', '........DMLL..', '........DMMM..', '........SSSS..', '........llllll', '........gggggg'],
  stand: ['......DMMM....', '......DMMML...', '......DMLLL...', '......DMMLL...', '......DDMMM...', '.......SSSS...', '.......llllll.', '.......gggggg.'],
  under: ['......DMMM....', '......DMMM....', '.....DMLLL....', '.....DMMLL....', '.....DDMMM....', '.....SSSS.....', '.....llllll...', '.....gggggg...'],
  toe:   ['......DMMM....', '.....DMMML....', '....DMLLL.....', '...DMMLL......', '..DDMMM.......', '..SSSS........', '..ggllll......', '....ggll......'],
  kick:  ['......DMMML...', '......DMMLLL..', '....DDMMLL....', '..SSSSDM......', '..llllll......', '...ggggg......'],
  swing: ['......DMMMLL..', '.......DMMLLL.', '........DMLLL.', '........SSSS..', '........llllll', '........gggggg'],
};
const far = (m, o) => ({ ...m, L: m.D, M: m.D, D: m.S, ...o });
const B_FAR = far(B, { l: B.g, g: B.d });
function legSide(g, map, leg, z) { g.layer(z); g.art(4 + leg.x, 17 + leg.y, LEG_S[leg.p], map); }
const q = (p, x = 0) => ({ p, x, y: 0 }), v = (p, x = 0) => ({ p, x, y: -1 });   // v: the far foot stands one row up the screen
const BS = {
  idle: { N: q('reach', -1), F: v('under', -4), bob: 0 },
  walk: [
    { N: q('reach'), F: v('toe'), bob: 0 }, { N: q('stand'), F: v('kick'), bob: 1 }, { N: q('under'), F: v('swing'), bob: 0 },
    { N: q('toe'), F: v('reach'), bob: 0 }, { N: q('kick'), F: v('stand'), bob: 1 }, { N: q('swing'), F: v('under'), bob: 0 },
  ],
  fire: { N: q('reach'), F: v('under', -4), bob: 0 },
  strafe: [
    { N: q('reach', -1), F: v('under', -4), bob: 0 }, { N: q('swing', -1), F: v('under', -3), bob: 0 }, { N: q('stand'), F: v('under', -4), bob: 1 },
    { N: q('reach', -1), F: v('under', -4), bob: 0 }, { N: q('stand'), F: v('kick', -1), bob: 0 }, { N: q('stand'), F: v('under', -4), bob: 1 },
  ],
};
function blwSide(g, E, sp, o) {
  const b = sp.bob, L = o.lean;
  legSide(g, B_FAR, sp.F, 1); if (sp.N.p !== 'swing') legSide(g, B, sp.N, 3);
  g.at(L, b);
  // generator on the back
  if (E) at(g, 1, 6, ['..TTTT..', '.TllllT.', 'Tlgggggg', 'glgrrngg', '.lgrrngg', 'Tlgrrngg', 'glgoongg', '.lgnnngg', '.ggggggg', '..ddddd.'], B, 2);
  else at(g, 4, 8, ['.llll', 'lgggg', 'lrrgg', 'lrrgg', 'loogg', 'ggggg', 'ggggg', '.dddd'], B, 2);
  at(g, 9, 9, ['ccccc', 'ccccc', 'ccccb', 'ccccb', 'ccccc', 'ccccc', 'SSSSS', 'SSSSS', 'ccccc'], B, 4);
  g.at(0, 0);
  if (E) at(g, 13, 15, ['.TTTT.', 'lgggrh', 'lgggrh', 'dggggT', '.dddd.'], B, 5);
  else at(g, 13, 15, ['.lll.', 'llggr', 'ggggh', '.ggdr'], B, 5);
  if (sp.N.p === 'swing') legSide(g, B, sp.N, 5.5);              // the near knee comes up in front of the far arm
  g.at(L, b);
  at(g, 10, 3, HELM_S, B, 6);
  // near arm: a full pauldron over the jaw, the forearm forward, to where the sidearm's own forearm starts
  at(g, 9 + o.hand, 13 + Math.min(0, o.arm), ['MMMM...', 'LLLLLLM', 'MMMMMMD', '.DDDDS.'], B, 7);
  at(g, 7 - (o.fire ? 1 : 0), (E ? 7 : 8) + o.arm, E ? PAUL_SE : PAUL_S, B, 8);
  g.at(0, 0);
}
function blwFrame(dir, E, sp, o) {
  const g = model(W, H);
  (dir === 'side' ? blwSide : dir === 'back' ? blwBack : blwFront)(g, E, sp, o);
  g.seal('#141b2a', B_KEEP);
  if (dir !== 'back') for (const [x, y] of BLW_CORE[E ? 'E' : 'R'][dir]) g.c[y * W + x] = B.h;
  return g;
}

// ════════════════════════════════════════════════════════════════════════
// THE DEMOLISHER
// ════════════════════════════════════════════════════════════════════════
const O = {
  W: '#ffc88c', L: '#f4a55a', M: '#dc7a2e', D: '#a8541d', S: '#7c3e1a',                 // orange armour
  u: '#1d1e23',                                                                         // webbing
  T: '#c9ced6', l: '#8f939d', g: '#646872', d: '#4a4e57', n: '#2c2f36',                 // hardware
  C: '#c2c9d2', c: '#8b939e', e: '#59606b', Y: '#f0c244', y: '#b58a2a', K: '#a3abb6',   // THE PAYLOAD (and nothing else)
  G: '#6b707b', H: '#555b66',                                                           // the Elite's containment hoops (part of the payload)
  X: '#101116', x: '#3c4553',                                                           // the slot
  i: '#5e2d0f', s: '#4c2711',                                                           // the lamps, unlit (rosterPaint's own lens colours)
};
const O_FAR = far(O, { l: O.g, g: O.d });
// one upright tube, w wide and n tall: domed cap, a plain collar (the lamp sits in it), a hazard band two texels deep, then the lit shell
const TUBE = { 4: { cap: '.KK.', collar: 'ccce', band: 'YYYy', shell: 'cCce', foot: 'eeee' }, 5: { cap: '.KKK.', collar: 'cccce', band: 'YYYYy', shell: 'cCCce', foot: 'eeeee' } };
const tube = (w, n, band, foot) => Array.from({ length: n }, (_, k) => TUBE[w][k === 0 ? 'cap' : k < band ? 'collar' : k < band + 2 ? 'band' : k === n - 1 && foot ? 'foot' : 'shell']);
// the Elite's tubes are the same cylinders locked in CONTAINMENT: graphite hoops standing proud of the shell on both sides
const tubes = (g, E, list, z) => {
  for (const [x, y, w, n, band, hoops, foot] of list) {
    at(g, x, y, tube(w, n, band, foot), O, z++);
    if (E) for (const h of hoops) { g.hl(y + h, x - 1, x + w - 2, O.G); g.hl(y + h, x + w - 1, x + w, O.H); }
  }
};
const DHELM_F = [
  '.WWLLLM.',
  'WLLLLMMD',
  'XXXXXXXX',
  'DXxxxxXS',
  'MMLMMMDS',
  '.lllggd.'];
const DHELM_B = [
  '.WWLLLM.',
  'WLLLMMMD',
  'LMMLMMDD',
  'LMMLMMDD',
  'MMMLMDDS',
  '.DDDDSS.'];
const DHELM_S = [
  '..WWLLL.',
  '.LLLLLLL',
  'MMMMXXXX',
  'DMMMXxxx',
  'DDMMMMD.',
  '.gglll..'];
const CHARGE = ['ccc', 'YYy', 'YYy', 'eee'], SKIRT = ['TTTTT..TTTTT', 'lgggd..lgggd', '.ddd....ddd.'];
const DPAUL_E = ['TTTTT', 'WLLMM', 'LLMMM', 'LMMMD', 'MMDDD', '.SSS.'], DPAUL_ER = ['TTTTT', 'LLLMM', 'LMMMM', 'MMMMD', 'DDDDS', '.SSS.'];
const DPAUL = ['.WLL.', 'WLLMM', 'LMMMD', 'MMDDS', '.SSS.'];

// THE ELITE DEMOLISHER: hooped tubes, square steel-edged shoulder plates and a steel blast skirt over the hips.
// `mark` notes which pieces are payload: those are what the heat sheet lights. Each view returns its lamp texels (`DEMO_LAMPS`).
function demFront(g, E, sp, o, mark) {
  const { dx, bob: b } = sp;
  legsFB(g, LEG_F, O, sp, 1, false, -1);
  g.at(dx, b);
  mark(() => tubes(g, E, [[3, 4, 4, 9, 3, [2, 5]], [17, 4, 4, 9, 3, [2, 5]]], 2));
  at(g, 7, 11, ['MllllllllM', 'MggggggggD', 'MgnnnnlllD', 'DgnnnnlnnD', 'DgnnnnlllS', 'DddddddddS', '.uuugguuu.'], O, 4);
  g.at(0, 0); legsFB(g, LEG_F, O, sp, 5, true, -1); g.at(dx, b);
  if (E) at(g, 6, 16, SKIRT, O, 5.5);
  at(g, 3, 13 + o.arm, ['DDS', 'MMD', 'llg', 'ggd'], O, 6); at(g, 18, 13 + o.arm, ['DDS', 'MDS', 'llg', 'ggd'], O, 6);
  g.layer(4.5); g.rect(6, 17, 2, 1, O.g);
  mark(() => at(g, 3, 17, CHARGE, O, 6.5));                                             // the hip charge
  at(g, 2, 10 + o.arm, E ? DPAUL_E : DPAUL, O, 7); at(g, 17, 10 + o.arm, E ? DPAUL_ER : ['.LLM.', 'LLMMM', 'LMMMD', 'MDDDS', '.SSS.'], O, 7);
  at(g, 8, 5, DHELM_F, O, 8);
  g.at(0, 0);
  return { ind: [[14 + dx, 14 + b], [15 + dx, 14 + b]], st: [4, 5, 18, 19].map((x) => [x + dx, 5 + b]) };
}
function demBack(g, E, sp, o, mark) {
  const { dx, bob: b } = sp;
  legsFB(g, LEG_B, O, sp, 1, false, -1);
  g.at(dx, b);
  at(g, 7, 11, ['MMMMMMMMMD', 'MMMMMMMMMD', 'MMMMMMMMDD', 'DDDDDDDDDD', 'DDDDDDDDSS', 'DDDDDDDDSS', '.uuuuuuuu.'], O, 3);
  g.at(0, 0); legsFB(g, LEG_B, O, sp, 4, true, -1); g.at(dx, b);
  if (E) at(g, 6, 16, SKIRT, O, 4.5);
  at(g, 2, 10 + o.arm, ['LL.', 'LMM', 'MMM', 'MDD', 'DDD', 'llg', 'ggd'], O, 5); at(g, 19, 10 + o.arm, ['.LL', 'LLM', 'MMM', 'DDM', 'DDD', 'llg', 'ggd'], O, 5);
  g.layer(3.5); g.rect(16, 17, 2, 1, O.g); mark(() => at(g, 18, 17, CHARGE, O, 6.5));
  at(g, 8, 5, DHELM_B, O, 6);
  at(g, 9, 11, ['gggggg', 'dlllld', 'dgnngd', 'dgnngd', 'dddddd'], O, 7);
  mark(() => tubes(g, E, [[4, 3, 5, 13, 4, [3, 6, 10], 1], [15, 3, 5, 13, 4, [3, 6, 10], 1]], 8));
  g.at(0, 0);
  return { ind: [], st: [5, 6, 17, 18].map((x) => [x + dx, 4 + b]) };
}
const DS = {
  idle: { N: q('reach', -1), F: v('under', -3), bob: 0 },
  walk: [
    { N: q('reach', 1), F: v('kick', -1), bob: 0 }, { N: q('stand'), F: v('kick'), bob: 1 }, { N: q('toe', -1), F: v('swing', 1), bob: 0 },
    { N: q('kick', -1), F: v('reach', 1), bob: 0 }, { N: q('kick'), F: v('stand'), bob: 1 }, { N: q('swing', 1), F: v('toe', -1), bob: 0 },
  ],
  fire: { N: q('reach'), F: v('under', -4), bob: 1 },
  strafe: [
    { N: q('reach', -1), F: v('under', -3), bob: 0 }, { N: q('swing'), F: v('under', -3), bob: 0, back: 1 }, { N: q('stand'), F: v('under', -3), bob: 1 },
    { N: q('reach', -1), F: v('under', -3), bob: 0 }, { N: q('stand'), F: v('kick', -1), bob: 0 }, { N: q('stand'), F: v('under', -3), bob: 1 },
  ],
};
const lower = (leg) => ({ ...leg, x: leg.x + 1, y: leg.y - 1 });
function demSide(g, E, sp, o, mark) {
  const b = sp.bob, L = o.lean;
  legSide(g, O_FAR, lower(sp.F), 1); if (sp.N.p !== 'swing') legSide(g, O, lower(sp.N), 3);
  g.at(L, b);
  mark(() => tubes(g, E, [[1, 3, 4, 11, 3, []], [4, 4, 4, 12, 3, [2, 5, 9], 1]], 1));
  at(g, 9, 11, ['.lllll...', 'MMMMMllll', 'MMMMMlggg', 'DDDDDlggg', 'DDDDDgg..', 'DDDDDgg..', 'DDDDDD...'], O, 4);
  if (E) at(g, 11, 16, ['TTTTTT', 'lggggd', '.dddd.'], O, 4.5);
  g.at(0, 0); if (sp.N.p === 'swing') legSide(g, O, lower(sp.N), 5); g.at(L, b);
  at(g, 10, 5, DHELM_S, O, 6);
  if (o.back || sp.back) at(g, 8, 13, ['MMMM', 'LLMM', 'MMMD', 'llgg', 'ggdd'], O, 7);
  else at(g, 9 + o.hand, 14 + Math.min(0, o.arm), ['MMMM...', 'LLLLLll', 'MMMMMlg', '.DDDDgg'], O, 7);
  mark(() => at(g, 8, 18, ['ccc', 'YYy', 'eee'], O, 7.5));
  at(g, 8, 10 + o.arm, E ? DPAUL_E : DPAUL, O, 8);
  g.at(0, 0);
  return { ind: [[16 + L, 13 + b], [17 + L, 13 + b]], st: [[3 + L, 4 + b], [5 + L, 5 + b], [6 + L, 5 + b]] };
}
// the payload, heated: the same texels in the colours of the glow (rosterPaint's DHEAT), with its hot rim
const HEAT = { [O.C]: '#ffc27e', [O.K]: '#ff9a4a', [O.c]: '#ff8a30', [O.e]: '#e2581a', [O.Y]: '#fff0b4', [O.y]: '#ffa246', [O.G]: '#c8391a', [O.H]: '#a02a10' }, HEAT_RIM = '#d8300c';
function demFrame(dir, E, sp, o) {
  const g = model(W, H), load = new Set(), mark = (f) => { const a = g.count(); f(); for (let i = a + 1; i <= g.count(); i++) load.add(i); };
  const lamps = (dir === 'side' ? demSide : dir === 'back' ? demBack : demFront)(g, E, sp, o, mark);
  const was = g.c.slice(), own = g.p.slice();
  g.seal('#1a100c');
  for (const [k, col] of [['ind', O.i], ['st', O.s]]) for (const [x, y] of lamps[k]) g.c[y * W + x] = col;
  const h = grid(W, H), lamp = new Set([...lamps.ind, ...lamps.st].map(([x, y]) => y * W + x)), hot = (i) => was[i] && load.has(own[i]);
  for (let i = 0; i < W * H; i++) {
    if (!g.c[i] || lamp.has(i)) continue; const x = i % W;
    if (was[i]) { if (hot(i)) h.c[i] = HEAT[was[i]] || HEAT[O.e]; }
    else if ((x && hot(i - 1)) || (x < W - 1 && hot(i + 1)) || hot(i - W) || hot(i + W)) h.c[i] = HEAT_RIM;
  }
  return { body: g, heat: h };
}

const DFB = { ...FB, fire: { ...FB.fire, bob: 1 }, walk: FB.walk.map((s, k) => (k === 2 ? { ...s, L: HEEL } : k === 5 ? { ...s, R: HEEL } : s)) };
const DRUN = (dir, k) => (dir === 'side' ? { ...REST, lean: 1, back: k < 2 || k === 5 } : REST);   // he leans into the run

// ── the sheet: 51 frames in the shipped order ──────────────────────────────
const POSE = { raise: { arm: -2, lean: 0, hand: 0 }, thrust: { arm: 0, lean: 1, hand: 2 }, recoil: { arm: 1, lean: -1, hand: -1 } }, REST = { arm: 0, lean: 0, hand: 0 };
function sheet(frame, E, fb, side, run) {
  const out = new Array(51);
  ['front', 'back', 'side'].forEach((dir, d) => {
    const T = dir === 'side' ? side : fb;
    out[d * 8] = frame(dir, E, T.idle, REST);
    T.walk.forEach((s, k) => { out[d * 8 + 1 + k] = frame(dir, E, s, run?.(dir, k) || REST); });
    out[d * 8 + 7] = frame(dir, E, T.fire, { ...REST, fire: 1 });
    Object.values(POSE).forEach((p, k) => { out[24 + d * 3 + k] = frame(dir, E, k ? T.fire : T.idle, p); });
    T.strafe.forEach((s, k) => { out[33 + d * 6 + k] = frame(dir, E, s, REST); });
  });
  return out;
}

// a Demolisher frame and its heat are one drawing: paint the pair once
const PAIRS = [], dem = (E, k) => (PAIRS[E] ||= sheet(demFrame, E, DFB, DS, DRUN)).map((f) => f[k]);

export const sheets = {
  'ro-blw-R': () => sheet(blwFrame, 0, FB, BS),
  'ro-blw-E': () => sheet(blwFrame, 1, FB, BS),
  'ro-dem-R': () => dem(0, 'body'),
  'ro-dem-E': () => dem(1, 'body'),
  'ro-dem-R-heat': () => dem(0, 'heat'),
  'ro-dem-E-heat': () => dem(1, 'heat'),
};
