// COUNT: its takes. All on the newest look with every candidate on (LOOK.w2).
const SHOT = 'count';
const c = (id, take, room, o = {}) => ({ id, slug: id, title: id, take, shot: SHOT, ref: 'HEAD', look: 'w2', room, formats: ['wide', 'tall'], ss: 1, kind: 'directed', ...o });
export const REEL = [
  c('T01', 'one', 'hangar', { range: '0-300' }), c('T03', 'lives', 'hangar', { range: '0-342' }), c('T4A', 'fourA', 'hangar', { range: '0-84' }), c('T4B', 'fourB', 'corridor', { range: '0-84' }), c('T4C', 'fourC', 'detention', { range: '0-84' }), c('T4D', 'fourD', 'vader', { range: '0-84' }),
  c('T05', 'five', 'corridor', { range: '0-290', formats: ['wide'] }), c('T05', 'fiveUp', 'corridor', { range: '0-290', formats: ['tall'] }), c('T06', 'six', 'hangar', { range: '0-390' }), c('T07', 'vader', 'vader', { range: '0-300' }),
  c('T81', 'back1', 'vader', { range: '0-104' }), c('T82', 'back2', 'vader', { range: '0-104' }), c('T83', 'back3', 'vader', { range: '0-104' }), c('T84', 'back4', 'vader', { range: '0-104' }),
  c('T91', 'captain', 'hangar', { range: '0-330' }), c('T92', 'pit', 'hangar', { range: '0-130' }), c('T93', 'chain', 'hangar', { range: '0-150' }), c('T94', 'blade', 'hangar', { range: '0-160' }), c('T95', 'wall', 'vader', { range: '0-480' }), c('T96', 'zero', 'vader', { range: '0-240' }),
];
