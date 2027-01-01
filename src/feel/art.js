// The painted sheet of `?feel=` as a texture, once per page.
import { texture } from '../ui/kit.js';
import { paint } from './paint.js';

export const FEEL = 'crix-feel';
/** Where way-i sits, in cells from the ring's centre. */
export let AT = [];
export function art(scene) {
  if (scene.textures.exists(FEEL)) return; const s = paint(); AT = s.at; texture(scene, FEEL, s);
  const t = scene.textures.get(FEEL); for (const [k, [x, y, w, h]] of Object.entries(s.frames)) t.add(k, 0, x, y, w, h);
}
