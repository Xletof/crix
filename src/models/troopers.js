// THE TROOPERS (`&model=s1`): RIFLEMAN, GUNNER, MARKSMAN, each regular (R) and elite (E). Pure functions; node runs them too.
//
// Each sheet is the shipped 51 frames of 24x26 (`rosterPaint.js`, gait v2): per facing 0 idle, 1-6 walk, 7 fire (front 0, back 8, side 16);
// 24-32 raise / thrust / recoil x front / back / side; 33-50 the strafe, six a facing. The side faces east, the engine mirrors it.
//
// ONE RIG, THREE MEN. A man is a palette, a set of legs and, per facing, his PARTS: `id: [channel, depth, x, y, rows]`, rows of letters
// into the palette. The rig moves whole parts by whole texels (a helmet is the same helmet in every frame of a facing), draws them far to
// near, and lets every nearer part throw a shadow line on the one behind it. That line is what keeps a white arm on a white chest an arm.
//   rifleman  white plate on a dark undersuit, T visor, a small field pack      elite: crest, radio with an antenna, banded pauldrons, chest rig
//   gunner    the broad one: flat-topped helm, heavy firing shoulder, whip antenna   elite: second antenna, bigger pack, steel-edged pauldrons
//   marksman  the lean one: pointed hood, one magenta optic, bent arms, coat tail    elite: rangefinder mast, steel shoulder plate, full cape
// THE GUN IS NOT HERE: it is its own sprite, turning about (12,13), so the hands meet at the belly (front) or reach ahead (side).
import { grid, blend } from './kit.js';

const W = 24, H = 26, FLARE = '#b4ffc6';                                    // FLARE: the gunner's pack cells while he fires

// ── WHAT EVERY FRAME OF A FACING IS ──
// front / back: per leg [foot x, state]: F flat, H trailing (one row up, dark), S lifted (two rows up, the knee over the belt), P coming down.
// `dx` puts the upper body over the planted leg, `bob` settles it a row
const FB = {
  idle: { L: [0, 'F'], R: [0, 'F'] },
  walk: [
    { L: [0, 'F'], R: [0, 'H'] },
    { L: [0, 'F'], R: [0, 'S'], dx: -1, bob: 1 },
    { L: [0, 'F'], R: [0, 'P'], dx: -1 },
    { L: [0, 'H'], R: [0, 'F'] },
    { L: [0, 'S'], R: [0, 'F'], dx: 1, bob: 1 },
    { L: [0, 'P'], R: [0, 'F'], dx: 1 },
  ],
  fire: { L: [-1, 'F'], R: [1, 'F'], fire: 1 },
  strafe: [
    { L: [0, 'F'], R: [0, 'F'] },
    { L: [0, 'F'], R: [1, 'S'] },
    { L: [-1, 'F'], R: [1, 'F'] },
    { L: [-1, 'F'], R: [1, 'F'], dx: 1, bob: 1 },
    { L: [0, 'S'], R: [0, 'F'], dx: 1 },
    { L: [0, 'F'], R: [0, 'F'], bob: 1 },
  ],
};
// side: a pose of LEG for the near and the far leg; `sw` swings the near arm against its leg, `go` lets the coat fly
const SD = {
  idle: { N: 'stand', F: 'standF' },
  walk: [
    { N: 'fwd', F: 'back', sw: -1, go: 1 },
    { N: 'load', F: 'kick', bob: 1, go: 1 },
    { N: 'mid', F: 'pass' },
    { N: 'back', F: 'fwd', sw: 1, go: 1 },
    { N: 'kick', F: 'load', bob: 1, go: 1 },
    { N: 'pass', F: 'mid' },
  ],
  fire: { N: 'braceN', F: 'braceF', fire: 1 },
  strafe: [
    { N: 'stand', F: 'standF' },
    { N: 'knee', F: 'standF' },
    { N: 'stand', F: 'standF', bob: 1 },
    { N: 'stand', F: 'standF' },
    { N: 'stand', F: 'kneeF' },
    { N: 'stand', F: 'standF', bob: 1 },
  ],
};
// side leg poses: x of the leg's back edge, from the hip, for rows 17, 18, ...; then the boot [x, y, kind]; 1 = off the ground
const LEG = {
  fwd:    [[0, 1, 1, 2, 3], [3, 22, 'flat']],
  load:   [[0, 1, 2, 2, 1], [1, 22, 'flat']],
  mid:    [[0, 0, 0, 0, -1], [-1, 22, 'flat']],
  back:   [[0, -1, -1, -2, -3], [-4, 22, 'heel']],
  kick:   [[0, 0, -1], [-4, 19, 'swing'], 1],
  pass:   [[1, 3], [3, 19, 'flat'], 1],
  stand:  [[0, 0, -1, -2, -2], [-3, 22, 'flat']],
  standF: [[1, 2, 3, 4, 5], [5, 22, 'flat']],
  braceN: [[0, -1, -2, -3, -4], [-5, 22, 'flat']],
  braceF: [[1, 2, 3, 4, 5], [5, 22, 'flat']],
  knee:   [[0, 0, 0], [-1, 20, 'flat'], 1],
  kneeF:  [[2, 4, 5], [5, 20, 'flat'], 1],
};
// attack poses: how far the arms and the upper body go
const POSE = {
  raise:  { up: 1 },
  thrust: { bob: 1, out: 1, lean: 1, hand: 2, brace: 1 },
  recoil: { bob: 1, armDy: 1, lean: -1, hand: -1, brace: 1 },
};
const mir = (p) => ['armR', p[1], W - p[2] - p[4][0].length, p[3], p[4].map((r) => [...r].reverse().join(''))];   // his other arm
const pair = (R) => { const f = R.front, b = R.back; f.armR = mir(f.armL); f.upR = mir(f.upL); b.armR = mir(b.armL); return R; };

// ══ RIFLEMAN ══  W L M D S white plate, u v w undersuit, B T b boot, G g glove, R r q graphite, A amber
const RIF = pair({
  seam: '#2a2d37',
  pal: {
    W: '#f2f3f7', L: '#dadde5', M: '#b8bcc7', D: '#8f94a1', S: '#646977', K: '#0b0c10',
    u: '#3a3d47', v: '#2a2c34', w: '#1b1c22', B: '#5a5f6d', T: '#9196a3', b: '#22242b', G: '#626774', g: '#4a4e5a',
    R: '#838996', r: '#565b68', q: '#3a3d47', A: '#ffb347',
  },
  far: { W: '#a3a8b4', L: '#9196a3', M: '#7d828f', D: '#676c79', B: '#4c505c', T: '#6b707d', b: '#1b1c22', u: '#2e3038', v: '#22242b' },
  legs: {
    x: 8, hip: 10,
    F: [17, ['vuv', 'vuv', 'WWL', 'LLM', 'LLM', 'BBB', 'TTT', 'bbb']],
    P: [17, ['vuv', 'WWL', 'WWL', 'LLM', 'BBB', 'TTT', 'bbb']],
    H: [17, ['vuv', 'vuv', 'MMD', 'MMD', 'BBB', 'BBB', 'bbb']],
    S: [18, ['LLM', 'WWL', 'BBB', 'TTT', 'bbb']],
    rows: ['vuu', 'MWW', 'MWW', 'MLL', 'MLL'],
    boot: { flat: ['BBB.', 'BBTT', 'bbbb'], heel: ['BBB.', 'BBTT', '..bb'], swing: ['BB..', 'BBBB', 'bBTT'] },
  },
  front: {
    torso: ['body', 2, 8, 11, [
      'LLLLLLLL',
      'LWWWWWWL',
      'LLLMMLLL',
      'MMMMMMMM',
      'vvuuuuvv',
      'wvvvvvvw',
      'MLLrrLLM',
      'vvvvvvvv']],
    armL: ['armL', 3, 5, 11, [
      '.WW....',
      'WWWL...',
      'LLLM...',
      'vuu....',
      'vLWWL..',
      '.DMLLGG',
      '.....gg']],
    upL: ['armL', 3, 5, 10, [
      '.WW....',
      'WWWL.GG',
      'LLLMLGg',
      'vuuLWM.',
      '.vLWM..',
      '..DM...']],
    head: ['head', 4, 8, 4, [
      '..WWWW..',
      '.WWWWWW.',
      'WWWWWWWL',
      'LKKKKKKM',
      'LKKKKKKM',
      'LLMKKMLD',
      '.LMDDMD.']],
  },
  back: {
    torso: ['body', 2, 8, 11, [
      'LWWWWWWL',
      'LWWWWWWL',
      'WWWWWWWW',
      'LWWWWWWL',
      'LLLLLLLL',
      'MLLLLLLM',
      'MLLLLLLM',
      'vvvvvvvv']],
    pack: ['body', 5, 9, 11, ['RRRRRR', 'rrrrrr', 'rqqqqr', 'rrrrrr', 'qqqqqq']],
    armL: ['armL', 1.5, 5, 11, [
      '.WW',
      'WWL',
      'LLM',
      'vuv',
      'LLM',
      'MMD',
      'Ggg']],
    head: ['head', 4, 8, 4, [
      '..WWWW..',
      '.WWWWWW.',
      'WWWLLWWL',
      'WWWLLWWL',
      'SSSSSSSS',
      'LLLLLLLM',
      '.MMMMMD.']],
  },
  side: {
    pack: ['body', 2.6, 6, 11, ['.RRR', 'RRrr', 'Rrrr', 'rrrq', '.qqq']],
    torso: ['body', 3, 9, 11, [
      '.LWW.',
      'LLWWW',
      'MLLWW',
      'DMLLL',
      '.uuu.',
      '.vuu.',
      '.LLLL',
      '.vvvv']],
    head: ['head', 5, 10, 4, [
      '..WWWW..',
      '.WWWWWW.',
      'WWWWWWWW',
      'LWWWKKKK',
      'SSSWWKKK',
      'LLLLLWWL',
      '.MLLLMM.',
      '..vvDD..']],
    arm: ['arm', 6, 9, 14, ['.uu......', '.uLWWLL..', '..DMLLLGG', '.......gg']],
    upA: ['arm', 6, 9, 11, ['......GGG', '.....WLGG', '..uWWLL..', '..uLLL...', '...MM....']],
    pad: ['pad', 7, 9, 11, ['.WW.', 'WWWL', 'LLLM']],
  },
});

// ══ GUNNER ══  R the cool rim, L M D S armour, P p q pack, R a antenna, E eyes, e pack cells. His two arms differ: the firing side is the heavy one
const GUN = {
  seam: '#0b0c11',
  pal: {
    R: '#98a1bd', L: '#6d748c', M: '#4b4f60', D: '#343744', S: '#20222a', K: '#050506', E: '#3dff6a', e: '#3dff6a',
    u: '#2a2c35', v: '#1a1b21', g: '#2a2c35', G: '#6d748c', P: '#767d90', p: '#4b505d', q: '#30333d', a: '#565b6d',
  },
  far: { R: '#6d748c', L: '#565b6d', M: '#4b4f60', D: '#2b2d37', S: '#1a1b21' },
  legs: {
    x: 7, hip: 9,
    F: [17, ['vuuv', 'SDDS', 'LMMD', 'LMMD', 'DMDS', 'RRLM', 'LMMD', 'SSSS']],
    P: [17, ['vuuv', 'LMMD', 'LMMD', 'SDDS', 'RRLM', 'LMMD', 'SSSS']],
    H: [17, ['vuuv', 'SDDS', 'MDDS', 'SDDS', 'LLMD', 'MDDS', 'SSSS']],
    S: [18, ['LLMD', 'RLLM', 'SDDS', 'RRLM', 'SSSS']],
    rows: ['vuuv', '.MLL', '.MLL', '.MMM', '.MMM'],
    boot: { flat: ['LLRR.', 'MMMLL', 'SSSSS'], heel: ['LLRR.', 'MMMLL', '..SSS'], swing: ['LRR..', 'MMMLL', 'SMMLL'] },
  },
  front: {
    pack: ['body', 0, 14, 8, ['.PPPP.', 'Pppppq', 'ppppqq', 'ppppqq', 'ppppqq']],
    ant: ['body', 0, 17, 1, ['R.', 'R.', 'R.', 'Ra', 'Ra', 'Ra', 'Ra', 'Ra']],
    torso: ['body', 2, 7, 11, [
      'DMMMMMMMMD',
      'MMLLLLLLMM',
      'DMLLLLLLMD',
      'DDMMMMMMDD',
      'SDDDDDDDDS',
      'vvuuuuuuvv',
      'vDMMDDMMDv',
      'vvvvvvvvvv']],
    armL: ['armL', 3, 3, 10, [
      '.RRRR...',
      'RLLLLM..',
      'LMMMMD..',
      'MMMMMD..',
      '.SDDS...',
      '.RRLL...',
      '.LMMMLGG',
      '..MDDDgg']],
    upL: ['armL', 3, 3, 10, [
      '.RRRR.GG',
      'RLLLLMGG',
      'LMMMLLLM',
      'MMMLLLM.',
      '.SDMMM..',
      '..SDD...']],
    upR: ['armR', 3, 13, 10, [
      'GG......',
      'GG..RRR.',
      'MLLRLLLL',
      '.MLLMMMM',
      '..MMDDS.',
      '...DDS..']],
    armR: ['armR', 3, 13, 11, [
      '....RRR.',
      '...RLLLL',
      '...MMMMM',
      '....SDS.',
      '...LLRR.',
      'GGLMMML.',
      'ggDDDM..']],
    head: ['head', 4, 8, 4, [
      '.RRRRRR.',
      'RLLMMLLR',
      'LMMMMMML',
      'LMDDDDML',
      'MKEKKEKM',
      'DLKKKKLD',
      '.MLDDLM.',
      '..DSSD..']],
  },
  back: {
    torso: ['body', 2, 7, 11, [
      'MLLLLLLLLM',
      'LRRRRRRRRL',
      'DMMMMMMMMD',
      'DMMMMMMMMD',
      'SDDDDDDDDS',
      'vvuuuuuuvv',
      'DMMMMMMMMD',
      'vvvvvvvvvv']],
    armR: ['armR', 2.5, 15, 10, ['.RRRR.', 'RLLLLL', 'LMMMML', 'LMMMMM', '.DDDD.', '.DMLL.', '.DMML.', '..GG..']],
    armL: ['armL', 1.5, 4, 11, ['.RRR', 'RLLM', 'LMMD', '.DD.', '.LLD', '.LMD', '..GG']],
    head: ['head', 4, 8, 4, [
      '.RRRRRR.',
      'RLLLLLLR',
      'LMMMMMML',
      'LMMMMMMD',
      'LMMMMMMD',
      'MDDDDDDS',
      '.DMMMMS.',
      '..vvvv..']],
    pack: ['body', 5, 7, 11, ['.PPPPPP', 'PPppppq', 'Pqeeqpq', 'pqqqqpq', 'ppppppq', 'qqqqqqq']],
    ant: ['body', 5, 6, 1, ['R.', 'R.', 'R.', 'Ra', 'Ra', 'Ra', 'Ra', 'Ra', 'Ra', 'Ra']],
  },
  side: {
    pack: ['body', 1, 4, 9, ['.PPPP', 'PPppp', 'Pppqq', 'Pepqq', 'Pepqq', 'pppqq', '.qqqq']],
    ant: ['body', 1, 4, 1, ['R.', 'R.', 'R.', 'Ra', 'Ra', 'Ra', 'Ra', 'Ra']],
    torso: ['body', 3, 8, 11, [
      'MLLLLL.',
      'DMMMMLL',
      'DMMMMML',
      'SDMMMML',
      '.uuuuu.',
      '.vuuuu.',
      '.MMMMML',
      '.vvvvv.']],
    head: ['head', 5, 10, 4, [
      '.RRRRRR.',
      'RLLLLLLR',
      'LMMMMLLL',
      'LMMMDKKK',
      'LMMDKKEE',
      'MDDDMMMM',
      '.SDMMLM.',
      '..vvDD..']],
    arm: ['arm', 6, 8, 14, ['.SDS.......', '.LRRRLL....', '.DMMMMMLGG.', '..SDDMMMGG.']],
    upA: ['arm', 6, 8, 11, ['.......GGG', '......RLGG', '..SRRRLLM.', '..DMMMMM..', '...DDDD...']],
    pad: ['pad', 7, 8, 10, ['.RRR.', 'RLLLM', 'LMMMM', 'LMMMD', '.SSS.']],
  },
};

// ══ MARKSMAN ══  R rim, L M D S purple, O lens, h H its housing, u v undersuit, B T b boot, G g glove
const MRK = pair({
  seam: '#120d1c',
  pal: {
    R: '#ac92d6', L: '#8b6db1', M: '#6b4e8c', D: '#4d3a68', S: '#322546', K: '#0b0c10', O: '#ff4fd8',
    h: '#7f8493', H: '#565a67', u: '#3f384d', v: '#2a2435', w: '#1b1822', g: '#3f384d', G: '#6a6080', B: '#574e6b', T: '#8d82a6', b: '#221d2b',
  },
  far: { R: '#7c62a0', L: '#6b4e8c', M: '#573f74', D: '#3f2f57', S: '#2a1f3c', B: '#51496a', T: '#655b7c' },
  legs: {
    x: 8, hip: 10,
    F: [16, ['.vv', '.LD', '.LD', '.LD', '.MD', '.MD', 'BBB', 'TTT', 'bbb']],
    P: [16, ['.vv', '.RM', '.LD', '.LD', '.MD', 'BBB', 'TTT', 'bbb']],
    H: [16, ['.vv', '.DS', '.DS', '.DS', '.DS', 'BBB', 'BBB', 'bbb']],
    S: [17, ['.RL', '.LM', '.MD', 'BBB', 'TTT', 'bbb']],
    rows: ['vuv', 'DML', 'DML', '.DL', '.DL'],
    boot: { flat: ['BBB.', 'BBTT', 'bbbb'], heel: ['BBB.', 'bBBT', '..bb'], swing: ['BB..', 'BBBB', 'bBTT'] },
  },
  front: {
    torso: ['body', 2, 9, 11, [
      'LRRRRL',
      'LMMMMM',
      'DMMMMD',
      'SDMMDS',
      '.vuuv.',
      '.vuuv.',
      'DMMMMD']],
    armL: ['armL', 3, 6, 12, [
      '.RR..',
      'RLM..',
      'LD...',
      'LMMGG',
      '.DDgg']],
    upL: ['armL', 3, 6, 11, [
      '.RR..',
      'RLMGG',
      'LD.gg',
      'LMMD.',
      '.DD..']],
    head: ['head', 4, 8, 4, [
      '...RR..',
      '..RLLR.',
      'hhhLLLM',
      'hOOKKKM',
      'hOOKKKD',
      'hhhMLMD',
      '..DMMS.',
      '...vv..']],
  },
  back: {
    torso: ['body', 2, 9, 11, [
      'LRRRRL',
      'LMMMMM',
      'DMMMMD',
      'SDMMDS',
      '.vuuv.',
      'DMMMMD',
      'DMDSMD',
      'DMDSMD',
      'SDSSDS']],
    armL: ['armL', 1.5, 6, 12, ['.RR', 'RLM', 'LM.', 'LD.', 'MD.', 'Gg.']],
    head: ['head', 4, 9, 4, [
      '..RR..',
      '.RLLR.',
      'RLLLMh',
      'LMMMMh',
      'LMMMMh',
      'MMMMDD',
      '.DDDS.',
      '..vv..']],
  },
  side: {
    tail: ['body', 1.5, 7, 15, ['.DD', 'LDD', 'LDS', 'LDS', 'LDS', 'DS.']],
    tailW: ['body', 1.5, 5, 15, ['...DD', '..LDD', '.LDDS', 'LDDS.', 'LDS..', 'DS...']],
    torso: ['body', 3, 9, 11, [
      '.LLL.',
      'DMMML',
      'DMMMM',
      'SDMMD',
      '.uuu.',
      '.vuv.',
      '.DMMD']],
    head: ['head', 5, 10, 4, [
      '..RR....',
      '.RLLR...',
      'RLLLuuu.',
      'LMMhhOO.',
      'LMMHHOO.',
      'LMMMMMM.',
      '.DDMMM..',
      '..vvD...']],
    arm: ['arm', 6, 9, 14, ['.LM......', '.LMLLL...', '..DDMMLGG', '.......gg']],
    upA: ['arm', 6, 10, 11, ['......GG', '....LLgg', 'LMLLMD..', '.DDD....']],
    pad: ['pad', 7, 9, 11, ['.RR.', 'RLLM', 'LMMD']],
  },
});

// ══ THE ELITES: the same men, better issued ══  a part with the id of a regular one replaces it
const elite = (R, o) => ({ ...R, pal: { ...R.pal, ...o.pal }, front: { ...R.front, ...o.front }, back: { ...R.back, ...o.back }, side: { ...R.side, ...o.side } });
const RIFE = elite(RIF, {
  pal: { R: '#9499a7' },
  front: {
    ant: ['body', 0, 18, 3, ['R.', 'R.', 'Rr', 'Rr', 'Rr']],
    pack: ['body', 0, 15, 7, ['.RRRR', 'RrAAr', 'rrrrr', 'rrrrq']],
    crest: ['head', 4, 11, 3, ['RR', 'Rr', 'rr']],
    rig: ['body', 2.2, 9, 13, ['RRRRRR', 'rrqqrr']],
    padL: ['armL', 3.5, 4, 10, ['.WWW.', 'WWWWL', 'RRRRr', 'LLLMD']],
    padR: ['armR', 3.5, 15, 10, ['.WWW.', 'LWWWW', 'rRRRR', 'DMLLL']],
  },
  back: {
    ant: ['body', 6, 6, 3, ['.R', '.R', 'Rr', 'Rr', 'Rr', 'Rr', 'Rr', 'Rr']],
    crest: ['head', 4, 11, 3, ['Rr', 'Rr', 'Rr', 'Rr', 'rq']],
    padL: ['armL', 3.5, 4, 10, ['.WWW.', 'WWWWL', 'RRRRr', 'LLLMD']],
    padR: ['armR', 3.5, 15, 10, ['.WWW.', 'LWWWW', 'rRRRR', 'DMLLL']],
    pack: ['body', 5, 8, 11, ['RRRRRRR.', 'RrrrrrrR', 'rAArqqrr', 'rrrrqqrq', 'qrrrrrqq']],
  },
  side: {
    ant: ['body', 3.5, 5, 3, ['R.', 'R.', 'Rr', 'Rr', 'Rr', 'Rr', 'Rr']],
    pack: ['body', 4, 4, 9, ['.RRRR', 'RRrrr', 'RArrr', 'RArrq', 'rrrrq', 'rrrqq', 'qqqqq']],
    crest: ['head', 5, 11, 3, ['.RRRR.', 'Rrrrr.', 'rq....']],
    rig: ['body', 3.2, 12, 12, ['RRr', 'rrr', 'rqq']],
    pad: ['pad', 7, 8, 10, ['.WWWW.', 'WWWWWL', 'RRRRRr', 'LLLLMD']],
  },
});
const GUNE = elite(GUN, {
  pal: { Z: '#cfd4dc', z: '#8d949f', y: '#4f5560' },
  front: {
    ant2: ['body', 0, 5, 4, ['R.', 'R.', 'Ra', 'Ra', 'Ra', 'Ra', 'Ra']],
    pack: ['body', 0, 14, 6, ['.PPPPPP.', 'PppppppP', 'pppeeeeq', 'ppppppqq', 'ppppppqq']],
    crest: ['head', 4, 10, 3, ['.ZZ.', 'Zzzy', '.zy.']],
    module: ['body', 2.2, 9, 13, ['pPPPPp', 'qqeeqq']],
    padL: ['armL', 3.5, 2, 9, ['.RRRRR.', 'RRLLLLM', 'RLMMMMD', 'LMMMMMD', 'ZZZzzzy', '.ySSSS.']],
    padR: ['armR', 3.5, 16, 10, ['.RRRR.', 'RLLLLM', 'LMMMMD', 'ZZzzzy', '.SSSS.']],
  },
  back: {
    ant2: ['body', 0, 17, 4, ['R.', 'R.', 'Ra', 'Ra', 'Ra', 'Ra', 'Ra']],
    crest: ['head', 4, 10, 3, ['.ZZ.', 'Zzzy', '.zy.', '.zy.']],
    padR: ['armR', 3.5, 15, 9, ['.RRRRR.', 'RLLLLLM', 'LMMMMMD', 'LMMMMMD', 'Zzzzzzy', '.SSSSS.']],
    padL: ['armL', 3.5, 2, 10, ['.RRRR.', 'RLLLLM', 'LMMMMD', 'ZZzzzy', '.SSSS.']],
    pack: ['body', 5, 6, 10, ['.PPPPPPPP.', 'PPpppppppq', 'peeeeeeepq', 'pqqqqqqqpq', 'ppPppppPpq', 'pppppppppq', 'qqqqqqqqqq']],
  },
  side: {
    ant2: ['body', 1, 6, 4, ['R.', 'R.', 'Ra', 'Ra', 'Ra']],
    ant: ['body', 1, 3, 1, ['R.', 'R.', 'R.', 'Ra', 'Ra', 'Ra', 'Ra', 'Ra']],
    pack: ['body', 1, 2, 8, ['.PPPPPP', 'PPppppq', 'peeeepq', 'pqqqqpq', 'Ppppppq', 'peepppq', 'pppppqq', 'ppppqqq', 'qqqqqqq']],
    crest: ['head', 5, 12, 3, ['ZZZZ.', 'zzzzy', 'yy...']],
    pad: ['pad', 7, 7, 9, ['.RRRRR.', 'RLLLLLM', 'LMMMMMD', 'LMMMMMD', 'ZZzzzzy', '.SSSSS.']],
  },
});
const MRKE = elite(MRK, {
  pal: { h: '#b8bdc8', H: '#8b909d' },
  front: {
    mast: ['head', 3.5, 14, 1, ['OO', 'hH', 'hH', 'hH', 'hH', 'hH', 'hH', 'HH']],
    padR: ['armR', 3.5, 14, 11, ['.RRR.', 'RLLLM', 'LMMMD', 'hhhHH']],
  },
  back: {
    mast: ['head', 3.5, 8, 1, ['OO', 'hH', 'hH', 'hH', 'hH', 'hH', 'hH', 'HH']],
    padL: ['armL', 3.7, 5, 11, ['.RRR.', 'RLLLM', 'LMMMD', 'hhhHH']],
    cape: ['body', 3.5, 8, 11, ['.RRRRRR.', '.LLLLLM.', '.LMMMMD.', '.LMMMMD.', 'LLMMMMMD', 'LMMDMMMD', 'LMMDDMMD', 'LMMDDMMD', 'LMDSDMMD', 'LMD..DMD', 'DD....DD']],
  },
  side: {
    mast: ['head', 4.5, 10, 1, ['OO', 'hH', 'hH', 'hH', 'hH', 'hH']],
    tail: ['body', 1.5, 6, 13, ['..LL', '.LMD', '.LMD', 'LMMD', 'LMDS', 'LMDS', 'LMDS', 'LDDS', 'DDS.']],
    tailW: ['body', 1.5, 4, 13, ['...LLL', '..LMMD', '..LMMD', '.LMMDS', '.LMMDS', 'LMMDS.', 'LMDS..', 'DDS...']],
    pad: ['pad', 7, 8, 11, ['.RRR.', 'RLLLM', 'LMMMD', 'hhHHH']],
  },
});

// ── ONE FRAME ──
// a colour as a number, how far apart two of them are (0..765), and a colour in the shadow of a nearer part
const NUM = new Map(), SHADE = new Map();
const num = (c) => { let v = NUM.get(c); if (v === undefined) NUM.set(c, v = parseInt(c.slice(1), 16)); return v; };
const dist = (a, b) => Math.abs((a >> 16) - (b >> 16)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255));
const shadow = (c, seam) => { const k = c + seam; let q = SHADE.get(k); if (!q) SHADE.set(k, q = blend(c, seam, 0.78)); return q; };
const N8 = [1, -1, W, -W, W + 1, W - 1, 1 - W, -W - 1];                    // the first four are the sides

function frame(R, dir, sp, pose) {
  const g = grid(W, H), q = pose ? POSE[pose] : {}, X = R.legs, parts = R[dir], side = dir === 'side';
  const P = sp.fire ? { ...R.pal, e: FLARE } : R.pal, far = { ...P, ...R.far };
  const bob = (sp.bob || 0) + (q.bob || 0), dx = (sp.dx || 0) + (side ? q.lean || 0 : 0), up = q.up && (side ? parts.upA : parts.upL);
  const jobs = [], add = (z, ...arts) => jobs.push([z, arts]);              // a part: its depth, then what g.art takes
  if (side) for (const [id, map, z] of [[sp.F, far, 0], [sp.N, P, 2]]) {
    // the far foot stands one row up the screen; when it carries him alone it takes the ground row. A lifted near leg is in front of the belt
    const [xs, [bx, by, kind], lifted] = LEG[id], dy = z || lifted || LEG[sp.N][2] ? 0 : -1;
    add(z && lifted ? 3.3 : z, ...xs.map((x, i) => [X.hip + x, 17 + i + dy, [X.rows[lifted ? i + 1 : i]], map]), [X.hip + bx, by + dy, X.boot[kind], map]);
  } else for (const s of ['L', 'R']) {
    const [fx, st] = sp[s], [y, rows] = X[st], w = rows[0].length;
    add(st === 'S' && dir === 'front' ? 2.5 : 1, [s === 'L' ? X.x + fx : W - X.x - w + fx, y, dir === 'back' ? rows.map((r) => r.replace(/T/g, 'B')) : rows, P, s === 'R']);
  }
  for (const id in parts) {
    if (/^up/.test(id) ? !up : up && /^arm/.test(id)) continue;
    if (parts.tailW && (id === 'tail' ? sp.go : id === 'tailW' && !sp.go)) continue;
    const [ch, z, x, y, rows] = parts[id], fires = sp.fire && ch === (dir === 'front' ? 'armL' : 'armR'), near = ch === 'arm' || ch === 'pad';
    let ox = dx, oy = bob;
    if (ch === 'armL' || ch === 'armR') { ox += (ch === 'armL' ? -1 : 1) * (q.out || 0); oy += (q.armDy || 0) - (fires || (q.up && !up) ? 1 : 0); }
    if (near) { ox -= sp.fire ? 1 : 0; oy += q.armDy || 0; if (ch === 'arm') ox += (sp.sw || 0) + (q.hand || 0); else if (q.up) oy -= 1; }
    add(z, [x + ox, y + oy, rows, P]);
  }
  const zs = [0], c = g.c, p = g.p;
  for (const [z, arts] of jobs.sort((m, n) => m[0] - n[0])) { zs.push(z); g.part(z); for (const a of arts) g.art(...a); }
  // where a nearer part covers a farther one, the farther one takes its shadow
  const cut = [], each = (fn) => { for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (c[i]) fn(i); } };
  each((i) => { for (let k = 0; k < 4; k++) { const j = i + N8[k]; if (c[j] && zs[p[j]] > zs[p[i]]) { cut.push(i); return; } } });
  for (const i of cut) c[i] = shadow(c[i], R.seam);
  // NO LONE TEXELS: one that is like none of its eight neighbours joins the closest of them (eyes, lamps and visors are left alone)
  const v = new Int32Array(W * H).fill(-1), own = [P.E, P.O, P.A, P.K].map((q) => (q ? num(q) : -2)); each((i) => { v[i] = num(c[i]); });
  for (let n = 0, moved = true; moved && n < 6; n++) {
    moved = false;
    each((i) => {
      if (own.includes(v[i])) return;
      let best = -1, bd = 1e9;
      for (let k = 0; k < 8; k++) { const j = i + N8[k]; if (v[j] < 0) continue; const d = dist(v[j], v[i]); if (d < 54) return; if (d + (k > 3 ? 40 : 0) < bd && !own.includes(v[j])) { bd = d + (k > 3 ? 40 : 0); best = j; } }
      if (best >= 0) { c[i] = c[best]; v[i] = v[best]; moved = true; }
    });
  }
  return g.finish({ outline: '#06070a', seam: 0 });
}
function sheet(R) {
  const D = ['front', 'back', 'side'], T = (d) => (d === 'side' ? SD : FB), out = [];
  for (const d of D) out.push(frame(R, d, T(d).idle), ...T(d).walk.map((s) => frame(R, d, s)), frame(R, d, T(d).fire));
  for (const d of D) for (const p in POSE) out.push(frame(R, d, POSE[p].brace ? { ...T(d).fire, fire: 0 } : T(d).idle, p));
  for (const d of D) out.push(...T(d).strafe.map((s) => frame(R, d, s)));
  return out;
}
export const sheets = { 'ro-rif-R': () => sheet(RIF), 'ro-gun-R': () => sheet(GUN), 'ro-mrk-R': () => sheet(MRK), 'ro-rif-E': () => sheet(RIFE), 'ro-gun-E': () => sheet(GUNE), 'ro-mrk-E': () => sheet(MRKE) };
