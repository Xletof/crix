// PATCH NOTES: which build each take is filmed on.
const c = (id, ref, take, o = {}) => ({ id, slug: id, title: id, take, shot: 'devlog', ref, look: 'default', formats: ['wide', 'tall'], ss: 1, kind: 'directed', ...o });
const now = (id, take, look, room, o = {}) => c(id, 'HEAD', take, { look, room, ...o });
export const REEL = [
  c('P01', 'e74def1', 'first'), c('P02', 'af015c9', 'arms'), c('P03', '3bfce6a', 'beetle'), c('P04', '017cf36', 'west'), c('P05', '8a106bb', 'space'),
  c('P06', 'f690e8f', 'redo'), c('P07', '8d5334a', 'redo'), c('P08', 'eed90ee', 'redo'), c('P09', 'b8deb17', 'redo'), c('P10', 'c549712', 'redo'),
  c('P11', '99ff754', 'sneak'), c('P12', '3990ad5', 'swarm'), c('P13', '9d3c39d', 'mute'), c('P14', '141d2ec', 'drop'), c('PDB', '141d2ec', 'drop2'),
  c('P15', '3e6b99f^', 'shrink'), c('P16', 'b3b596b', 'pop'), c('P17', '14c0f57', 'vader'), c('P18', '913d93f^', 'twice', { view: { clean: false } }),
  c('P19', '6b600e4', 'hangar', { room: 'hangar' }), c('P20', '68a76c4', 'reactor', { room: 'corridor', late: true }), c('P21', '5ce0b43', 'cells', { room: 'detention', late: true }), c('P22', '6b600e4', 'chamber', { room: 'vader', late: true }),
  c('P23', '8cfd7ba', 'captain', { room: 'hangar' }), c('P24', '7bd6e6f', 'fitting', { room: 'hangar' }), c('P25', '803155a', 'button', { look: 'flagship', room: 'hangar' }),
  c('P26', '61333b9', 'him', { look: 'visualPilot=v2', room: 'hangar' }), now('P27', 'him', 'w2', 'hangar'), now('P28', 'alone', 'w2', 'hangar'),
];
