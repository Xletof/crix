// ROUNDS: the shots filmed for the film, all landscape. Same rig, same rules as reel.mjs; `shoot.mjs --reel=film/shots.mjs`.
const c = (id, title, room, take, o = {}) => ({ id, slug: take, section: 'FILM', title, room, take, shot: 'rounds', ref: 'HEAD', look: 'w2', formats: ['wide'], ss: 1, kind: 'directed', ...o });
const BOTH = { formats: ['wide', 'tall'] };   // these are framed again for the vertical cut: --format=wide for the film, --format=tall for the other
export const REEL = [
  c('R01', 'Planet, lip, droid, boots: one take', 'hangar', 'open', BOTH),
  c('R03', 'The far gate opens', 'hangar', 'gate'),
  c('R04', 'The first round', 'hangar', 'first', BOTH),
  c('R05', 'The hammer', 'hangar', 'hammer', BOTH),
  c('R15', 'Down the lane', 'hangar', 'run', BOTH),
  c('R08', 'One goes, they all go', 'hangar', 'chain', BOTH),
  c('R09', 'Out of the fire', 'corridor', 'heart'),
  c('R10', 'The ring, uncut, with its bars and numbers', 'corridor', 'ring', { shot: 'gameplay', kind: 'gameplay', seed: 4253, view: { clean: false } }),
  c('R11', 'The Super on the ring', 'corridor', 'ringSuper'),
  c('R12', 'Along the cells, into the light', 'detention', 'cells'),
  c('R13', 'The droid at the sill', 'detention', 'sill'),
  c('R14', 'From the door to the dais', 'vader', 'nave', BOTH),
  c('R16', 'The shove', 'vader', 'shove', BOTH),
  c('R17', 'The thrown blade', 'vader', 'thrown'),
  c('R22', 'Blade to blade', 'vader', 'clash'),
  c('R18', 'Lights out', 'vader', 'dark', BOTH),
  c('R19', 'The Super in the dark', 'vader', 'answer', BOTH),
  c('R20', 'Lights on', 'vader', 'after'),
  c('R21', 'The title', 'hangar', 'title'),
  c('R23', 'The title, upright', 'hangar', 'titleUp', { formats: ['tall'] }),
  ...[['e74def1', 'default'], ['017cf36', 'default'], ['8a106bb', 'default'], ['3990ad5', 'default'], ['848224d', 'default']].map(([ref, look], i) => c(`E${i + 1}`, `Echo ${i + 1}`, null, `echo${i + 1}`, { ref, look, kind: 'driven' })),
  c('E6', 'Echo 6: the shipped look', 'vader', 'echo6', { look: 'default', late: true, kind: 'driven' }),
  c('E7', 'Echo 7: the approved look', 'vader', 'echo7', { look: 'flagship', late: true, kind: 'driven' }),
];
