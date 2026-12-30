// THE PLAYER'S HANDS. Every movement, shot, dash, Super and strike of a filmed fight goes through the phone's own controls: touch
// events on the canvas, where the sticks and buttons of that build stand. In the view with the interface you see them move.
export function makeThumbs(S) {
  const cv = window.game.canvas, live = new Map(); let ids = 1; const hud = () => window.game.scene.getScene('HUD');
  const at = (x, y, identifier) => { const r = cv.getBoundingClientRect(), g = window.game.scale.gameSize, X = r.left + x / g.width * r.width, Y = r.top + y / g.height * r.height; return new Touch({ identifier, target: cv, clientX: X, clientY: Y, pageX: X, pageY: Y }); };
  const say = (type, t) => cv.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, changedTouches: [t], touches: [...live.values()].map((q) => q.t), targetTouches: [] }));
  const T = {
    down(name, x, y) { if (live.has(name)) return T.drag(name, x, y); const id = ids++, t = at(x, y, id); live.set(name, { id, t, x, y }); say('touchstart', t); },
    drag(name, x, y) { const q = live.get(name); if (!q) return T.down(name, x, y); if (Math.hypot(q.x - x, q.y - y) < 0.4) return; q.x = x; q.y = y; q.t = at(x, y, q.id); say('touchmove', q.t); },
    up(name) { const q = live.get(name); if (!q) return; live.delete(name); say('touchend', q.t); },
    held: (name) => live.has(name), release() { for (const n of [...live.keys()]) T.up(n); },
    /** The left stick: a direction in radians, or null to let go. A thumb travels, it does not jump. */
    move(a, f = 1) { stick('move', hud()?.moveStick, a, f, 0.45); },
    /** The right stick: aim and hold the trigger. */
    aim(a, f = 0.95) { stick('aim', hud()?.fireStick, a, f, 0.4); },
    tap(btn, name = btn) { const b = hud()?.[btn]; if (b) { T.down(name, b.x, b.y); T.later.push([3, () => T.up(name)]); } },
    dash() { T.tap('dashButton', 'dash'); }, melee() { T.tap('meleeButton', 'melee'); },
    /** Press the Super, drag it toward `a`, let go when `fire()` is called. */
    super(a) { const b = hud()?.superButton; if (!b) return; const r = b.dragRadius * 0.9; if (!live.has('super')) T.down('super', b.x, b.y); if (a != null) { const q = live.get('super'), X = b.x + Math.cos(a) * r, Y = b.y + Math.sin(a) * r; T.drag('super', q.x + (X - q.x) * 0.3, q.y + (Y - q.y) * 0.3); } },
    fire() { T.up('super'); }, later: [],
    tick() { T.later = T.later.filter((q) => { if (--q[0] > 0) return true; q[1](); return false; }); },
  };
  const pos = {};
  function stick(name, s, a, f, k) {
    if (!s) return; if (a == null) { T.up(name); delete pos[name]; return; }
    const R = s.radius * f, hx = s.homeX, hy = s.homeY; if (!live.has(name)) { T.down(name, hx, hy); pos[name] = [0, 0]; }
    const p = pos[name], tx = Math.cos(a) * R, ty = Math.sin(a) * R; p[0] += (tx - p[0]) * k; p[1] += (ty - p[1]) * k; T.drag(name, hx + p[0], hy + p[1]);
  }
  return T;
}
