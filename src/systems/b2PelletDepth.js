// B2-R7 — SUPER PELLETS IN THE ACTORS' DEPTH SORT (`&b2pf=1`, opt-in; HUMAN-authorized investigation
// 2026-11-30; NOT approved, NOT a default).
//
// THE DEMONSTRATED DEFECT (docs/evidence/b2-r7/): every Bullet is drawn at the fixed depth 26
// (entities/Bullet.js `fire`), while enemies, the hero and the room's props are y-sorted (depth = y,
// in the hundreds). So a Super pellet is drawn UNDER every enemy sprite on screen, wherever it is.
// In a crowd the pellets are physically alive and flying (the lifecycle diagnostic, `&b2pd=1`) but
// invisible for up to half their life behind the bodies they pierce, under the hit flashes and sparks:
// "super projectiles can disappear after hitting enemy".
//
// THE CORRECTION: each frame, after the simulation and before the render, a live Super pellet takes
// the depth rule of B2's HUMAN-approved rifle streaks (systems/b2Feel.js: depth = y + 3). It is then
// drawn over what stands north of it and behind what stands south of it, as the hero, the enemies,
// the props and the rifle's own rounds are. The pellet's texture, scale, rotation, position, body,
// motion and lifetime are not touched; nothing draws `Math.random`; the fight is the same fight.
// Reversible: remove the flag (or this install) and the pellets are back at 26.
export function installB2PelletDepth(scene) {
  const grp = scene.playerSuperBullets;
  if (!grp) return null;
  const stats = { frames: 0, sorted: 0 };
  const onPost = () => {
    stats.frames++;
    for (const b of grp.getChildren()) if (b.active) { b.setDepth(b.y + 3); stats.sorted++; }
  };
  scene.events.on('postupdate', onPost);
  return {
    stats,
    destroy() { scene.events.off('postupdate', onPost); for (const b of grp.getChildren()) { try { b.setDepth(26); } catch (_) { /* */ } } },
  };
}
