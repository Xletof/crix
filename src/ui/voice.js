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
