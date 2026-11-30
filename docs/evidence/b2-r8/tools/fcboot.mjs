// B2-R8: a seeded, stepped page with REAL touch input (CDP Input.dispatchTouchEvent on a hasTouch context)
// against the HUD Super button. Shared by fc.mjs and tests/smoke-b2r8.mjs §3.
export const TOUCH_LIB = () => {
  const g = window.game;
  const gs = () => g.scene.getScene('Game');
  const hud = () => g.scene.getScene('HUD');
  window.__btnPage = () => {   // the Super button's centre in CSS pixels (what a finger touches)
    const b = hud().superButton, r = g.canvas.getBoundingClientRect(), ds = g.scale.displayScale;
    return { x: r.left + b.x / ds.x, y: r.top + b.y / ds.y, rPage: b.radius / ds.x };
  };
  window.__pagePt = (gx, gy) => { const r = g.canvas.getBoundingClientRect(), ds = g.scale.displayScale; return { x: r.left + gx / ds.x, y: r.top + gy / ds.y }; };
  window.__cnt = { fire: 0, blast: 0, deny: 0 };
  const hook = (s) => {
    if (!s || s.__r8hook) return; s.__r8hook = true;
    s.events.on('player-fire-super', () => window.__cnt.fire++);
    s.events.on('player-super-blast', () => window.__cnt.blast++);
  };
  window.__hookScene = () => {
    const s = gs(); hook(s);
    const p = s.player; if (p && !p.__r8deny) { p.__r8deny = true; const d0 = p._denySuper; p._denySuper = function (...a) { window.__cnt.deny++; return d0?.apply(this, a); }; }
  };
  window.__hookScene();
  window.__snap = () => {
    const s = gs(), p = s?.player, si = s?._b2?.superInput, v = s?._b2?.voice?.stats?.super;
    return {
      fire: window.__cnt.fire, blast: window.__cnt.blast, deny: window.__cnt.deny,
      charge: p?.superCharge ?? null, alive: !!p?.alive,
      phase: si?.state.phase ?? null, locks: si?.state.locks.length ?? null, deadPress: !!si?.state.deadPress,
      superAiming: !!p?.superAiming, btnHeld: hud()?.superButton?.pointerId != null,
      casts: si?.stats.casts ?? null, cancels: si ? { ...si.stats.cancels } : null, stale: si?.stats.staleIgnored ?? null,
      vWind: v?.windups ?? null, vRel: v?.releases ?? null, vBlast: v?.blasts ?? null,
    };
  };
  window.__charge = () => { const p = gs().player; p.superCharge = 4; gs().events.emit('player-super-changed'); };
  window.__target = () => {   // one still, unkillable grunt in reach, so a tap has a target
    const s = gs(), P = s.player; s.arenaActive = false; s._spawnQueue = [];
    for (const e of s.enemies.getChildren().slice()) s._destroyEnemyFully(e);
    const e = s.spawnEnemyAt('grunt', P.x + 220, P.y - 40); e.hp = e.hpMax = 1e6; e.cfg = { ...e.cfg, speed: 0 }; return true;
  };
};
