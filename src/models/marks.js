// S1 — A NEMESIS'S TRAIT MARKS (`&model=s1`). Each trait hangs a small overlay on the body. The shipped ones are 18 x 14 drawings
// shown at 0.6 of the body's scale: 2.5 px a texel, on no grid, dyed by the leading trait, so a tank and a banner were the
// same small smudge. Here a trait is two drawings on the body's own grid and in its own colour: a CREST that rises behind the
// head (the first trait) and a PIECE worn on the near shoulder (the second). arms.js puts them on as the frame is drawn.
import { grid } from './kit.js';

export const TRAIT = ['armored', 'swift', 'colossal', 'regenerator', 'summoner', 'volatile'];
const P = {
  a: '#bcc8d8', b: '#738197', c: '#4b566a',                                // steel
  g: '#7dffb4', G: '#2fae6a',                                              // swift
  o: '#ffd27a', O: '#f09a24', n: '#9a5a14',                                // colossal
  W: '#c8fff4', T: '#35cdb9', t: '#1a7f7a',                                // regenerator
  p: '#d9b0ff', q: '#9a55e0', Q: '#5c2f96', w: '#f4e8ff', y: '#d9a83c',    // summoner
  r: '#ff8a5a', R: '#d8381c', k: '#a02c18', Y: '#ffd84a',                  // volatile
};
const K = '#07080c', CW = 26, CH = 19, PW = 10, PH = 10;
// a half is drawn once and mirrored; a whole one is 26 wide
const CREST = {
  armored: ['....aaaa.....', '..aaabbbb....', '.aabbbbbbc...', '.abbaabbbc...', '.abbaabbbc...', '.abbbbbbbc...', '.abbbbbbbc...', '.abbbbbbbc...', '.abbbbbbbc...', '..bbbbbbcc...', '...cccccc....'],
  swift: ['gg...........', 'Gggg.........', '.Ggggg.......', '..Gaaabb.....', '....aabbb....', 'ggg..aabbb...', 'Gggggaabbb...', '..Ggaaabbbb..', '....aaabbbb..', '.....abbbbb..', '......bbbbc..'],
  colossal: ['...........oo', '...........oO', '...o......ooO', '...oo.....oOO', '...oO.....aOn', '..ooO....aabb', '..aOn....abbb', '.aabbb..aabbb', '.abbbb..abbbb', '.abbbbb.abbbb', '.abbbbbbbbbbb', '..ccccccccccc'],
  regenerator: ['...aaaaa.....', '..aabbbbc....', '..abbbbbc....', '..aWTTTtc....', '..aWTTTtc....', '..aWTTTtcaaaa', '..aTTTTtcbbbb', '..aTTTTtccccc', '..aTTTttc....', '..aTTTttc....', '..abbbbbc....', '...ccccc.....'],
  summoner: ['............yy............', '......yyyyyyyyyyyyyy......', '......pqqqqqwwqqqqqQ......', '......pqqqqwwwwqqqqQ......', '......pqqqwwwwwwqqqQ......', '......pqqqwwwwwwqqqQ......', '......pqqqqwwwwqqqqQ......', '......pqqqqqwwqqqqqQ......', '......pqqqqqqqqqqqqQ......', '......pqqqqqqqqqqqqQ......', '......pqqqqqqqqqqqqQ......', '......pqqqqqqqqqqqqQ......', '......pqqqqqqqqqqqqQ......', '......QQ..QQQQQQ..QQ......'],
  volatile: ['....bbb....bbb....bbb.....', '...rrrRk..rrrRk..rrrRk....', '...rRRRk..rRRRk..rRRRk....', '...YYYYY..YYYYY..YYYYY....', '...YYYYY..YYYYY..YYYYY....', '...rRRRk..rRRRk..rRRRk....', '...rRRRk..rRRRk..rRRRk....', '...rRRRk..rRRRk..rRRRk....', '..ccccccccccccccccccccc...', '...rRRRk..rRRRk..rRRRk....', '...rRRRk..rRRRk..rRRRk....', '...rRRRk..rRRRk..rRRRk....', '...kkkkk..kkkkk..kkkkk....'],
};
const PIECE = {                                                                 // at most 8 x 8
  armored: ['.aaaaaa.', 'aabbbbbb', 'abbaabbc', 'abbaabbc', 'abbbbbbc', '.cccccc.'],
  swift: ['ggg.....', 'Ggggg...', '.Gaaabb.', '...aabbb', 'ggggabbb', 'Ggggabbc', '...cccc.'],
  colossal: ['...oo...', '...oO...', '..ooOn..', '.aaOnbb.', 'aabbbbbb', 'abbbbbbc', '.cccccc.'],
  regenerator: ['.aaaaa..', 'aabbbbc.', 'aWTTTtc.', 'aWTTTtc.', 'aTTTTtc.', 'aTTTttc.', 'abbbbbc.', '.ccccc..'],
  summoner: ['...pp...', '..pwwq..', '.pwwwwq.', 'pqwwwwqQ', 'pqqwwqqQ', '.qqqqqQ.', '..QqqQ..', '...QQ...'],
  volatile: ['..bbb...', '.rrRRk..', '.rRRRk..', '.YYYYY..', '.YYYYY..', '.rRRRk..', '.rRRRk..', '.kkkkk..'],
};
const crest = (t) => { const rows = CREST[t], y = CH - 1 - rows.length, g = grid(CW, CH); rows.forEach((r, j) => { g.art(0, y + j, [r], P); if (r.length <= 13) g.art(13, y + j, [r], P, true); }); return g.finish({ outline: K, seam: 0 }); };
const piece = (t) => { const r = PIECE[t], g = grid(PW, PH); g.art(1, Math.floor((PH - r.length) / 2), r, P); return g.finish({ outline: K, seam: 0 }); };
export const sheets = { 's1-crest': () => TRAIT.map(crest), 's1-piece': () => TRAIT.map(piece) };
/**
 * Where they sit on each body, by view, in texels of its own frame from the middle column: [crest x, the row its last line stands
 * on, piece x, piece's middle row]. The crest's lower half is behind the head and shoulders: that is what makes it worn.
 */
export const WEAR = {
  'nem-brute': { front: [0, 14, -10, 13], back: [0, 14, 10, 13], side: [-6, 15, -5, 14] },
  'nem-demo': { front: [0, 12, -11, 17], back: [0, 12, 11, 17], side: [-3, 12, -2, 17] },
  'nem-marks': { front: [0, 14, -8, 17], back: [0, 14, 8, 17], side: [-5, 15, -3, 18] },
};
