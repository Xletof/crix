// Z1 — THE SUPER, AIMED. The shipped preview is a flat red wedge, as heavy as an enemy's danger zone. This is the same wedge
// (same origin, spread and reach, from the same numbers), drawn as what will leave the gun: five lanes of plasma, one for each
// pellet, running out from the muzzle; a light red floor between them; one bright line round the whole of it.
import { PLAYER } from '../config.js';

const C = 4;

/** The preview as things to lay on the grid (cells.js): [0 filled | 1 line, points, width, colour, alpha], in cells of the world. */
export function superAim(P, clock) {
  const x = P.x / C, y = P.y / C, a = P.superAim, spread = (PLAYER.superSpreadDeg * Math.PI) / 180, n = PLAYER.superPellets, R = PLAYER.superRange / C, r0 = (PLAYER.radius + 14) / C, out = [];
  const at = (b, r) => [x + Math.cos(b) * r, y + Math.sin(b) * r], arc = (r, from, to) => { const p = []; for (let i = 0; i <= 14; i++) p.push(at(from + ((to - from) * i) / 14, r)); return p; }, lo = a - spread / 2, hi = a + spread / 2;
  out.push([0, [...arc(r0, lo, hi), ...arc(R, hi, lo)], 0, 0xb00c1c, 0.2], [0, [...arc(r0, lo, hi), ...arc(R * 0.45, hi, lo)], 0, 0xd8142a, 0.22]);
  // the lanes: bolts of light a dozen cells apart, running out, whiter and thicker near the gun
  const run = (clock * 0.075) % 14;
  for (let i = 0; i < n; i++) {
    const b = lo + (spread * i) / Math.max(1, n - 1);
    for (let r = r0 + run - 14; r < R; r += 14) {
      const s = Math.max(r0, r), e = Math.min(R - 1, r + 7); if (e <= s) continue; const u = s / R, w = u < 0.35 ? 2.2 : 1;
      out.push([1, [at(b, s), at(b, e)], w, u < 0.3 ? 0xff4a54 : u < 0.65 ? 0xff2a36 : 0xd00c20, 1], [1, [at(b, Math.max(s, e - 3)), at(b, e)], 1, u < 0.5 ? 0xffffff : 0xffa6ac, 1]);
    }
  }
  out.push([1, [at(lo - 0.012, r0 + 3), ...arc(R, lo - 0.012, hi + 0.012), at(hi + 0.012, r0 + 3)], 1, 0xff2a36, 0.8]);
  return out;
}
