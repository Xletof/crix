// THE DEFAULT LOOK (HUMAN, 2026-12-31: "lock motion and make the full look default for everyone").
//
// Every part of the approved look is an opt-in switch of its own (systems/debug.js). This decides, once per page load,
// which of them a link gets. No part changed to do this: a plain link simply reads as the long one always did.
//
//   plain link                      the full look: FULL below, over the R1 gameplay baseline
//   names a part (`&world=w1`, …)   literal: R1 plus exactly what the link names, as before 2026-12-31. Old comparison
//                                   links, the evidence pages and the test rigs keep their meaning.
//   `?baseline=legacy|production`   literal too: the pre-R1 game, or bare R1
//   `?look=r1` (or off / 0)         bare R1, the default from 2026-11-03 to 2026-12-31
//   `?look=full&world=w1`           the full look with the parts the link names put in their place
// `feel` (the move stick, his feet, the two Super keys; live since 2027-01-01) is part of FULL but does not decide the look: `?feel=off` is the full
// look with the controls from before, `?feel=f2` the full look with the other lead. A literal link has the old controls unless it names `feel`.
// Anything else in the link (`eng`, `perf`, `nodlg`, `encdbg`, `room`, `duel`, `m1snd`, …) does not decide the look.
export const FULL = 'visualPilot=v2c&polish=p1&fxPilot=p2a3'
  + '&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1'
  + '&motion=m1&world=w2&model=s1&shots=f1&zones=z1&carry=c1&feel=f1';

const PARTS = ['visualPilot', 'polish', 'fxPilot', 'muzzle', 'motion', 'world', 'model', 'shots', 'zones', 'carry', 'b0', 'b1', 'b2',
  'baseline', 'roster', 'gait', 'bulwarkStuck', 'marksmanStuck', 'marksmanAngle', 'bulwarkAngle'];
const MOVES = new Set(['v2', 'v21', 'v22', 'off', 'legacy', '0', 'false', 'none', '']); // `?duel=…&move=slidesmash` names a nemesis move

/** 'full' | 'literal' for a URLSearchParams. */
export function lookOf(params) {
  const l = String(params.get('look') ?? '').toLowerCase();
  if (l === 'full') return 'full';
  if (l === 'r1' || l === 'off' || l === '0') return 'literal';
  if (PARTS.some((k) => params.has(k))) return 'literal';
  return params.has('move') && MOVES.has(params.get('move')) ? 'literal' : 'full';
}

/** The link as the game reads it: a copy, with the full look filled in where it applies. */
export function resolveLook(params) {
  const out = new URLSearchParams(params);
  if (lookOf(params) === 'full') for (const [k, v] of new URLSearchParams(FULL)) if (!out.has(k)) out.set(k, v);
  return out;
}
