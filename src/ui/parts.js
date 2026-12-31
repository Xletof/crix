// Pieces more than one screen uses: the ledger of flat true lines, and the sound and picture settings.
import { VIEW } from '../config.js';
import { SFX, getSFXVolume, getMusicVolume, setSFXVolume, setMusicVolume, isMuted, setMuted, isLowQuality, setLowQuality } from '../systems/FX.js';
import { words, box, Lid, Row, C } from './kit.js';

/** Lines of a name and a number, each on its own worn stripe. rows: [name, value, colour of the value]. Returns the objects and the end. */
export function ledger(scene, y, rows, o = {}) {
  const x = o.x ?? 60, w = o.w ?? VIEW.width - 120, step = o.step ?? 56, d = o.depth ?? 3, objs = [];
  rows.forEach(([name, value, color], i) => { const Y = y + i * step; objs.push(box(scene, x, Y + 20, w, 4, C.steel, 0.28, d), words(scene, x, Y, name, { cell: 2, color: C.steel, ox: 0, depth: d }), words(scene, x + w, Y - 2, value, { cell: 3, color: color || C.pale, ox: 1, depth: d }).fit(w * 0.6, 3, 2)); });
  return { objs, end: y + rows.length * step };
}

/** Sound and picture, the same wherever they are offered. */
export function settings(scene, y, o = {}) {
  const d = o.depth ?? 3, x = 120, objs = [], cx = VIEW.width / 2, keep = [];
  const row = (Y, name, get, set) => { const t = words(scene, x, Y - 44, name, { cell: 2, color: C.steel, ox: 0, depth: d }), r = new Row(scene, { x, y: Y, n: 10, pitch: 48, scale: 8, value: get(), depth: d, onChange: (v) => { set(v); if (isMuted() && v > 0) { setMuted(false); sound.setLamp(true); } }, onRelease: () => SFX.uiClick?.() }); objs.push(t, ...r.cells, r.zone); keep.push(r); return r; };
  row(y + 44, 'MUSIC', getMusicVolume, setMusicVolume); row(y + 148, 'EFFECTS', getSFXVolume, setSFXVolume);
  const sound = new Lid(scene, { x: cx - 122, y: y + 250, w: 232, h: 72, label: 'SOUND', lamp: !isMuted(), lx: cx - 146, depth: d, onPress: () => { setMuted(!isMuted()); sound.setLamp(!isMuted()); SFX.uiClick?.(); } });
  const fine = new Lid(scene, { x: cx + 122, y: y + 250, w: 232, h: 72, label: 'FULL FX', lamp: !isLowQuality(), lx: cx + 98, depth: d, fit: 172, onPress: () => { setLowQuality(!isLowQuality()); fine.setLamp(!isLowQuality()); } });
  return { objs: [...objs, ...sound.objs, ...fine.objs], sound, fine, rows: keep, end: y + 300 };
}
export const clock = (ms) => { if (!ms) return '-'; const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}M ${s % 60}S`; };
