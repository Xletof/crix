// WHAT CRIX SAYS. Short sentences that are true, each with a full stop (docs/engineering/identity.md, "The voice"). The game's own
// data and events keep their strings; what the player reads of them is said here.

/** What a card gives, what it takes, and what else there is to know. A card that is missing here shows its own description. */
export const CARDS = {
  heavyRounds: ['+25% DAMAGE.'], rapidLoader: ['-25% RELOAD TIME.'], lightFrame: ['+12% SPEED.'], extraThruster: ['+1 DASH.'], quickCharge: ['-25% DASH RECHARGE.'],
  overcharge: ['+30% SUPER CHARGE.'], armorPlating: ['+200 MAX HP.'], fieldMedic: ['HEALS 50% FASTER.'],
  glassCannon: ['+70% DAMAGE.', '-30% MAX HP.'], siegeStance: ['+45% DAMAGE.', '-20% SPEED.'], lightweightRig: ['+30% SPEED. +1 DASH.', '-15% DAMAGE.'], hairTrigger: ['-45% RELOAD TIME.', '-25% MAX HP.'],
  momentum: ['+15% DAMAGE.', '', '10% MORE FOR EVERY CARD YOU HOLD.'], lastResort: ['MORE DAMAGE.', '', 'THE LOWER YOUR MAX HP, THE MORE IT IS.'], killHeal: ['KILLS HEAL YOU.', '', 'AT FULL HP THEY SHIELD YOU.'],
};

/** The job, before a campaign: [icon, sentence]. */
export const BRIEF = [
  ['lock', 'SOMEONE IS HELD HERE. BRING THEM OUT.'],
  ['trooper', 'THEY COME IN WAVES. THE DOOR COMES AFTER.'],
  ['terminal', 'NO TERMINAL, NO DOOR. SLICE THEM ALL.'],
  ['vader', 'VADER IS BEHIND THE LAST DOOR.'],
];

// ── THE CALLS ── what the game shouts in a fight. The event keeps its string; this is how he hears it: [sentence, colour].
// Red is a warning and nothing else, green is the way out, gold is something won. A string that is missing here is said as it is.
const R = '#ff2020', G = '#3fdf6b', Y = '#ffd050', P = '#eef3fa', O = '#ff9a3c';
const CALLS = {
  'SURVIVE THE SWARM': ['THEY ARE COMING.', R], 'SLICE TERMINALS FOR SUPPORT': ['SLICE A TERMINAL. IT HELPS.', Y], 'SLICE THE TERMINALS': ['NO TERMINAL, NO DOOR.', Y],
  'GHOST — UNDETECTED': ['NOBODY SAW YOU.', Y], 'CHAMBER CLEAR': ['THAT WAS ALL OF THEM.', P], '⚠ DETECTED': ['THEY SAW YOU.', R], 'THE WAY IS OPEN': ['THE DOOR IS OPEN.', G],
  'WAVE CLEAR!': ['CLEAR.', P], 'SURGE INCOMING': ['MORE OF THEM.', R], 'ARENA SURVIVED — FINISH THEM!': ['NO MORE ARE COMING. FINISH THESE.', P], 'ARENA SURVIVED!': ['YOU ARE STILL HERE.', P],
  'SUPPORT: SHIELD CHARGED & BACTA VIAL': ['A SHIELD. AND BACTA.', P], MULTIKILL: ['SEVERAL AT ONCE.', Y],
  FRENZY: ['THEY ARE FASTER HERE.', R], 'ELITE GUARD': ['THE GOOD ONES ARE HERE.', R], DARKNESS: ['SOMEBODY CUT THE LIGHTS.', P],
  'DARTH VADER': ['VADER.', R], 'VADER APPROACHES': ['HE IS COMING.', R], 'VADER APPROACHES!': ['HE IS COMING.', R], 'HE WILL RETURN': ['HE WILL BE BACK.', R], 'ENRAGED!': ['NOW HE IS ANGRY.', R],
  'LIGHTS OUT': ['LIGHTS OUT.', R], AFTERIMAGES: ['ONLY ONE IS HIM.', R], SUPPRESSED: ['YOUR POWER IS GONE. NOT THE GUN.', R], SLAM: ['THE FLOOR. MOVE!', R], DEFLECTION: ['HE SENDS THEM BACK.', R], 'HE HAS YOUR POWER': ['HE HAS YOUR SUPER.', R],
  'SABER COMBO': ['HE CUTS.', R], 'SABER THROW': ['IT COMES BACK.', R], 'FORCE PULL': ['COME HERE.', R], VANISH: ['HE IS GONE.', R], 'FORCE PUSH': ['GO AWAY.', R],
  'MINI-BOSS': ['THIS ONE HAS A NAME.', R], PRESSING: ['IT IS ANGRY.', R], ENRAGED: ['NOW IT IS ANGRIER.', R],
  CHARGE: ['IT CHARGES.', R], 'BLINK STRIKE': ['IT BLINKS.', R], OVERHEAD: ['FROM ABOVE.', R], SPIRAL: ['SPIRAL.', R], SUMMONING: ['IT CALLS FRIENDS.', R], 'RITE BROKEN': ['NO FRIENDS.', P], 'SLIDE & SMASH': ['IT SLIDES. THEN IT SMASHES.', R],
  'TRIPLE DASH': ['THREE DASHES.', R], 'MORTAR VOLLEY': ['LOOK AT THE FLOOR.', R], MINEFIELD: ['MINES.', R], 'CHAIN DETONATION': ['THEY GO OFF IN A ROW.', R], 'PLANT & SNIPE': ['IT TAKES AIM.', R], 'SWEEPING BARRAGE': ['IT SWEEPS.', R], 'SEEKER ORB': ['IT FOLLOWS YOU.', R], 'SUPPRESSING WALL': ['A WALL OF SHOTS.', R],
  // medals
  'NEW RECORD': ['THAT IS A RECORD.', Y], 'VADER DOWN': ['VADER IS DOWN.', Y], 'VADER DRIVEN OFF': ['HE LEFT.', Y], FLAWLESS: ['NOT A SCRATCH.', Y], 'FAST CLEAR': ['THAT WAS FAST.', Y], 'ARENA CLEAR': ['ALL OF THEM.', Y],
};
/** The mechanics Vader brings, by the name the medal lane gives them. */
const BRINGS = { 'ELITE GUARD': 'HE BROUGHT GUARDS.', 'SUNDERING SLAM': 'NOW THE FLOOR IS HIS.', DEFLECTION: 'HE SENDS THEM BACK.', 'LIGHTS OUT': 'HE FIGHTS BETTER BLIND.', AFTERIMAGES: 'ONLY ONE IS HIM.', SUPPRESSED: 'HE TAKES THE POWER, NOT THE GUN.', LEGION: 'THE ROOM FILLS AS HE FALLS.', 'THE DARK': 'THEY COME WITH THE LIGHTS.' };
const RULES = [
  [/^WAVE (\d+)$/, (m) => [`WAVE ${m[1]}.`, P]], [/^SECTOR (\d+)$/, (m) => [`SECTOR ${m[1]}.`, P]], [/^SECTOR (\d+) — DARK LORD$/, (m) => [`SECTOR ${m[1]}. HE IS HERE.`, R]],
  [/^VADER — WOUND (\d+)$/, (m) => [`VADER. ${m[1]} SCAR${m[1] === '1' ? '' : 'S'}.`, R]], [/: TAKE ONE$/, () => ['TAKE ONE.', Y]], [/^OVERCHARGE: (\d+) HOT ROUNDS$/, (m) => [`${m[1]} HOT ROUNDS.`, O]],
  [/^([A-Z ]+) — .+$/, (m) => (BRINGS[m[1]] ? [BRINGS[m[1]], R] : null)],
];
/** The sentence for an emitted string, and its colour. `own` is the colour the event came with, for the names of those who have one. */
export function call(text, own) {
  const t = String(text ?? ''); if (CALLS[t]) return CALLS[t]; for (const [re, fn] of RULES) { const m = re.exec(t), r = m && fn(m); if (r) return r; }
  const s = t.replace(/ · /g, '. ').replace(/ — /g, '. ').replace(/[!…]+$/, '').trim(); return [s && !/[.?:]$/.test(s) ? s + '.' : s, own || P];
}
/** Under the beam while it lasts: what is different about this room. */
export const ODD = { FRENZY: 'THEY ARE FASTER.', 'ELITE GUARD': 'MORE ELITES.', DARKNESS: 'IT IS DARK.' };
