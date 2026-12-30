// S1 — THE GUNS (`&model=s1`), on the canvases, pivots and muzzle columns of the shipped ones: the bolt, the flash and the
// charging lens are placed by those numbers. What changed: a barrel was one near-black texel between two black outlines,
// which at an angle is two scratches with a gap. Every barrel here is two texels of metal, lit above and dark below, and
// every gun has one bright top edge, so its line can be followed over a dark coat. Left is the grip, right the muzzle.
import { grid } from './kit.js';

const K = '#06070a';                                                  // the shipped keyline: `turn` strips and redraws it
const P = {
  L: '#a2abbe', M: '#4c5261', D: '#2d313c', S: '#1b1e26', W: '#eef2f8',        // metal: lit edge, body, under, recess, glint
  g: '#3dff6e', G: '#1f9e45', c: '#9fd4ea', p: '#ff4fd8', q: '#ffc4f2', v: '#9468cc', V: '#5f3f8c',
  a: '#c3d0ea', b: '#93a5c9', d: '#64779c', e: '#46536f',                      // the bulwark's sleeve
  r: '#ff7f7f', o: '#ff9a2e', y: '#ffe24a', u: '#3fa9ea', U: '#a6e2ff', l: '#dcffd8', R: '#8a3b34', O: '#8c4a1c', B: '#1f567e', C: '#4fc3ff',
};
// `pad`: one texel of margin for the outline, as the roster's guns have; the nemesis guns fill their canvas and get theirs
// when they are turned
const gun = (w, h, pad, rows) => () => { const g = grid(w, h); g.part(1); g.art(pad, pad, rows, P); if (pad) g.finish({ outline: K, seam: 0 }); return [g]; };

export const sheets = {
  // RIFLEMAN — a short carbine: stock, receiver, magazine, a stub of barrel
  'ro-w-rif-R': gun(17, 8, 1, [
    '....LLc........',
    '..LLLLLLL......',
    'DDMMMMMMMLLLLLW',
    'DSMMMMMMMMMDDDD',
    '...D.MD........',
    '.....DD........']),
  'ro-w-rif-E': gun(19, 8, 1, [
    '....LWLc.........',
    '..LLLLLLLLL....LL',
    'DDMMMMMMMMMLLLLMW',
    'DSMMMMMMMMMDDDDMM',
    '...D.MDMMD.....DD',
    '.....DD..........']),
  // GUNNER — a heavy repeater: long body, a drum under it, his green cell
  'ro-w-gun-R': gun(21, 10, 1, [
    '...................',
    '...................',
    'DDLLLLLLLLLLLLLL...',
    'DDMMMMMMMMggMMMMLLW',
    'SSMDDDDDDMMMDDDDDDD',
    '...DLLLLD..........',
    '...DMMMMS..........',
    '....SSSS...........']),
  'ro-w-gun-E': gun(23, 10, 1, [
    '.....................',
    '........LLLLLLLL.....',
    'DDLLLLLLMMMMMMLM..LL.',
    'DDMMMMMMMMggMMLMLLMMW',
    'SSMDDDDDDMMMDDLMDDMMM',
    '...DggggD.....LM..DD.',
    '...DMMMMS............',
    '....SSSS.............']),
  // MARKSMAN — the longest line on the field: a scope, then nothing but barrel
  'ro-w-mrk-R': gun(25, 7, 1, [
    '.....LMMMMp............',
    'LLL.LLLLLLL............',
    'MMMDMvvMMMMLLLLLLLLLLLW',
    'DMMDDDDMMDDDDDDDDDDDDDD',
    'DD......D..............']),
  'ro-w-mrk-E': gun(27, 7, 1, [
    '.....LMWWqp............',
    'LLL.LLLLLLLL...........LL',
    'MMMDMvvMMMMLLLLLLLLLLLLMW',
    'DMMDDDDMMDDDDDDDDDDDDDDMM',
    'DD......D................']),
  // BULWARK — a pistol at the end of an armoured forearm
  'ro-w-blw-R': gun(15, 7, 1, [
    '......LLLLLLL',
    'aaaaadMMMMMMS',
    'bbbbbeSSMD...',
    'dddddeSS.....',
    '.............']),
  'ro-w-blw-E': gun(17, 7, 1, [
    '........LLLLLLL',
    'aaaaaaadMMMMMMS',
    'bbbbbbbeSSMD...',
    'dddddddeSS.....',
    '...............']),
  // NEMESIS — each says what it fires: a flared mouth, a fat tube with a drum, a needle with a coil, two barrels
  // THE SHOCK CAPTAIN — his approved rifle without the two notches that broke its light: long, slab-sided, his blue cell in it
  'wpn-captain': gun(22, 8, 0, [
    '......................',
    '...LLLLLLL............',
    'LLLMMMMMMMLLLLLLLLLLLW',
    'MMMMMWCCCMMMMMMMMMMMMW',
    'DDDDDDDDDDDDDDDDDDDDD.',
    'DDDDDDDDDD............',
    '.......DDD............',
    '......................']),
  // the plain rifle of a nemesis that rolled no weapon of its own
  'wpn-enemy-rifle': gun(18, 8, 0, [
    '....LLLL..........',
    '..LLMMMMLLLLLLLLL.',
    'LLMMMMMMMMMMMMMMM.',
    'MMMMMMMMMMMMMMMMMl',
    'DDMMMMMMMDDDDDDDDl',
    'SDDDDDDDD.........',
    '...DD.MM..........',
    '......DD..........']),
  'wpn-nem-scatter': gun(16, 10, 0, [
    '..............LL',
    '..........LLLLMM',
    '...LLLLLLLMMMMMM',
    'DDDMMMMMMMMMMMMr',
    'DMMMMMRRMMMMMMMr',
    'DMMMMMRRMMMDDDMr',
    'SDDDDDDDDDDDDDMr',
    '..DDS.....DDDDMM',
    '..DS..........DD',
    '................']),
  'wpn-nem-flak': gun(16, 10, 0, [
    '................',
    '...LLLL......LLL',
    '..LMMMMLLLLLLLMM',
    '.LMMOOMMMMMMMMMy',
    'DMMOooOMMMMMMMMy',
    'DMMOooOMDDDDDDMy',
    'DDMMOOMMDDDDDDMy',
    '..DMMMMDSSSSSDMM',
    '...DDDD......DDD',
    '................']),
  'wpn-nem-lance': gun(24, 8, 0, [
    '........................',
    '...LLLLL.............LL.',
    '..LMuuuML...........LMMU',
    'DDMuUUuuMLLLLLLLLLLLLMMU',
    'DDMuUUuuMDDDDDDDDDDDDMMU',
    'SSDBuuuBD...........DMMU',
    '...DDDDD.............DD.',
    '........................']),
  'wpn-nem-repeater': gun(18, 10, 0, [
    '..................',
    '...LLLLLLLLLLLLLL.',
    '..LMMMMMMMMMMMMMMl',
    '..MMMMMMMMMMMMMMM.',
    'DDMMMOOMMDDDDDDDD.',
    'DDMMMOOMMLLLLLLLL.',
    'SDMMMMMMMMMMMMMMMl',
    '..DDDDDDDDDDDDDDD.',
    '...DDDD...........',
    '..................']),
};
