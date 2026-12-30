// F1 — WHERE A GUN'S BARREL ENDS, as drawn. The last column of the picture and the row its bore is on are read from the gun's
// own pixels, so the flash and the first cell of the bolt sit on the barrel whatever sheet the gun wears.
import { readFrame } from '../systems/m1Paint.js';
import { drawnArm } from '../models/arms.js';

const seen = new Map();
function bore(scene, fr) {
  const id = `${fr.texture.key}/${fr.name}`, was = seen.get(id);
  if (was) return was;
  const cut = fr.data.cut, s = cut.h % 4 === 0 && cut.w % 4 === 0 ? 4 : 3, g = readFrame(scene, fr.texture.key, fr.name, s);
  let r = null;
  for (let x = g.w - 1; x >= 0 && !r; x--) {
    let n = 0, y = 0;
    for (let j = 0; j < g.h; j++) { const v = g.c[j * g.w + x]; if (v && (v & 0xffffff) > 0x181818) { n++; y += j + 0.5; } }       // the dark outline is not the barrel
    if (n) r = { x: (x + 1) * s, y: (y / n) * s };
  }
  r ||= { x: cut.w, y: cut.h / 2 };
  seen.set(id, r);
  return r;
}
/** The mouth of the barrel of gun sprite `w`: { x, y, rot, depth }, in the world. */
export function tipOf(scene, w, out = {}) {
  const d = drawnArm.get(w), b = bore(scene, d ? d.src : w.frame), rot = d ? d.rot : w.rotation, x = d ? d.x : w.x, y = d ? d.y : w.y;
  const z = d ? d.k : w.scaleX, u = (b.x - (d ? d.ox : w.displayOriginX)) * z, v = (b.y - (d ? d.oy : w.displayOriginY)) * z * ((d ? d.left : w.flipY) ? -1 : 1), c = Math.cos(rot), s = Math.sin(rot);
  out.x = x + c * u - s * v; out.y = y + s * u + c * v; out.rot = rot; out.depth = w.depth;
  return out;
}
