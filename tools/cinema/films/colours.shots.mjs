// COLOURS: its takes.
const SHOT = 'colours';
const c = (id, take, room, o = {}) => ({ id, slug: id, title: id, take, shot: SHOT, ref: 'HEAD', look: 'w2', room, formats: ['wide', 'tall'], ss: 1, kind: 'directed', ...o });
export const REEL = [
  c('C01', 'white', 'hangar', { range: '0-340' }), c('C02', 'green', 'hangar', { range: '0-230' }), c('C31', 'red1', 'hangar', { range: '0-170' }), c('C32', 'red2', 'hangar', { range: '0-120' }), c('C33', 'red3', 'hangar', { range: '0-100' }), c('C34', 'red4', 'hangar', { range: '0-224' }), 
  c('C04', 'orange', 'hangar', { range: '0-210' }), c('C05', 'blue', 'hangar', { range: '0-150' }), c('C06', 'blue2', 'hangar', { range: '0-190' }), c('C07', 'purple', 'hangar', { range: '0-252' }), c('C08', 'grey', 'hangar', { range: '0-300' }), c('C09', 'black', 'vader', { range: '0-360' }),
  c('C11', 'saber1', 'vader', { range: '0-100' }), c('C12', 'saber2', 'vader', { range: '0-110' }), c('C13', 'saber3', 'vader', { range: '0-110' }), c('C14', 'saber4', 'vader', { range: '0-110' }), c('C15', 'saber5', 'vader', { range: '0-110' }), c('C16', 'quiz', 'vader', { range: '0-500' }),
];
