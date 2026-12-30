// A SCRIPTED PLAYER for the longer takes. It sees what is in the room (bodies, rounds in the air, warning zones) and answers through the
// phone's own controls (thumbs.js): it strafes at rifle range, slips rounds, dashes out of trouble, spends the Super on a crowd.
// It is not a person and the clips say so. Everything it decides comes from the room and a seeded number line of its own.
export function makeBot(c, o = {}) {
  const T = c.thumbs, gs = c.gs, P = gs.player, B = { side: 1, turn: 0, a: 0, aim: 0, target: null, keep: 0, dashIn: 0, superT: -1, superA: 0, next: 60, meleeIn: 0, log: [] };
  let s = (o.seed ?? 77) >>> 0; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const want = o.range ?? 300, R = 24, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const boxes = () => gs.walls.getChildren().filter((w) => w.active && w.body).map((w) => [w.body.x - R, w.body.y - R, w.body.x + w.body.width + R, w.body.y + w.body.height + R]);
  const blocked = (bs, x, y) => { const b = gs.roomSpec.bounds; if (x < 50 || y < 60 || x > b.w - 50 || y > b.h - 50) return true; if (window.__crixWorld?.pits()?.inside(x, y, 14)) return true; for (const q of bs) if (x > q[0] && x < q[2] && y > q[1] && y < q[3]) return true; return false; };
  const sight = (bs, x, y, X, Y) => { const n = Math.ceil(Math.hypot(X - x, Y - y) / 30); for (let i = 1; i < n; i++) { const u = x + (X - x) * i / n, v = y + (Y - y) * i / n; for (const q of bs) if (u > q[0] + R && u < q[2] - R && v > q[1] + R && v < q[3] - R) return false; } return true; };
  B.tick = (k) => {
    const foes = [...c.foes(), gs.boss].filter((e) => e?.active && e.alive !== false && e.body), bs = (k % 60 === 0 || !B.bs) ? (B.bs = boxes()) : B.bs, px = P.x, py = P.y;
    const seen = foes.map((e) => ({ e, d: Math.hypot(e.x - px, e.y - py), see: sight(bs, px, py, e.x, e.y) }));
    // who: the nearest in sight, held on to for a while
    if (--B.keep <= 0 || !B.target?.active || B.target.alive === false) { const l = seen.slice().sort((a, b) => (a.see ? 0 : 500) + a.d - (b.see ? 0 : 500) - b.d); B.target = l[0]?.e || null; B.keep = 25 + rnd() * 30; }
    const t = B.target, d = t ? Math.hypot(t.x - px, t.y - py) : 1e9;
    // where: sixteen ways to go, each judged by what it runs into
    if (--B.turn <= 0) { B.turn = 35 + rnd() * 60; if (rnd() < 0.45) B.side = -B.side; }
    const zones = (gs._telegraphs || gs.telegraphs || []).filter((z) => z && z.contains && !z.done), shots = []; for (const g of gs.hostileBullets) for (const b of g.getChildren()) if (b.active && b.body) { const rx = b.x - px, ry = b.y - py, r = Math.hypot(rx, ry); if (r < 380) shots.push({ x: b.x, y: b.y, vx: b.body.velocity.x, vy: b.body.velocity.y, r }); }
    let best = null, bv = -1e9; const cx = gs.roomSpec.bounds.w / 2, cy = gs.roomSpec.bounds.h / 2;
    for (let i = 0; i < 17; i++) {
      const a = i / 16 * Math.PI * 2, go = i < 16 ? 1 : 0, ux = Math.cos(a) * go, uy = Math.sin(a) * go; let v = go ? 0 : -0.35;
      for (const q of [30, 70, 130]) if (blocked(bs, px + ux * q, py + uy * q)) { v -= q === 30 ? 6 : q === 70 ? 2.5 : 0.8; break; }
      const nx = px + ux * 110, ny = py + uy * 110;
      if (t) { const nd = Math.hypot(t.x - nx, t.y - ny); v -= Math.abs(nd - want) / 160; const ta = Math.atan2(t.y - py, t.x - px); v += 0.7 * (ux * Math.cos(ta + B.side * 1.5) + uy * Math.sin(ta + B.side * 1.5)); if (!sight(bs, nx, ny, t.x, t.y)) v -= 0.9; }
      for (const f of foes) { const nd = Math.hypot(f.x - nx, f.y - ny); if (nd < 150) v -= (150 - nd) / 55; }
      for (const b of shots) { let m = 1e9; for (let q = 1; q <= 9; q++) { const tt = q * 0.05; m = Math.min(m, Math.hypot(b.x + b.vx * tt - px - ux * 380 * tt, b.y + b.vy * tt - py - uy * 380 * tt)); } if (m < 58) v -= (58 - m) / 18; }
      for (const z of zones) try { if (z.contains(nx, ny)) v -= 3.5; else if (z.contains(px + ux * 50, py + uy * 50)) v -= 1.5; } catch { /* another build's shape */ }
      v += 0.75 * (ux * Math.cos(B.a) + uy * Math.sin(B.a)); v -= Math.hypot(nx - cx, ny - cy) / 1500; if (o.stay) v -= Math.hypot(nx - o.stay[0], ny - o.stay[1]) / (o.stay[2] || 300); v += rnd() * 0.12;
      if (v > bv) { bv = v; best = go ? a : null; }
    }
    if (best === null) T.move(null); else { B.a = best; T.move(best); }
    // the trigger
    if (t) { const lead = Math.min(0.35, d / 1000), ta = Math.atan2(t.y - 12 + (t.body.velocity.y - 0) * lead - py, t.x + t.body.velocity.x * lead - px); B.aim += wrap(ta - B.aim) * 0.22; }
    const near = seen.some((q) => q.see && q.d < 470); if (near) B.hot = 24; else B.hot = Math.max(0, (B.hot || 0) - 1);
    if (B.superT < 0) T.aim(B.hot && t ? B.aim : null);
    // the dash: a round about to land, a zone underfoot, a body too close
    B.dashIn--; const danger = shots.some((b) => { for (let q = 1; q <= 4; q++) { const tt = q * 0.045; if (Math.hypot(b.x + b.vx * tt - px - P.body.velocity.x * tt, b.y + b.vy * tt - py - P.body.velocity.y * tt) < 30) return true; } return false; }), under = zones.some((z) => { try { return z.contains(px, py) && z.elapsed > z.windupMs * 0.45; } catch { return false; } }), crowd = seen.filter((q) => q.d < 85).length > 1;
    if (B.dashIn <= 0 && B.superT < 0 && (under || crowd || (danger && rnd() < (o.dodge ?? 0.35)))) { T.dash(); B.dashIn = 70 + rnd() * 50; B.log.push([k, 'dash']); }
    // the Super: held for a beat, dragged onto the thickest part of the room, let go
    const full = P.superCharge >= 4; if (B.superT < 0 && full && k > B.next) { const in6 = seen.filter((q) => q.see && q.d < 520); if (in6.length >= (o.crowd ?? 2) || (in6.length && k > B.next + 240)) { let ba = 0, bn = 0; for (const q of in6) { const a = Math.atan2(q.e.y - py, q.e.x - px), n = in6.reduce((m, w) => m + (Math.abs(wrap(Math.atan2(w.e.y - py, w.e.x - px) - a)) < 0.27 ? 1 : 0), 0) + (400 - q.d) / 900; if (n > bn) { bn = n; ba = a; B.superE = q.e; } } B.superT = 0; B.superA = ba; T.aim(null); B.log.push([k, 'super']); } }
    if (B.superT >= 0) { B.superT++; const e = B.superE; if (e?.active) B.superA = Math.atan2(e.y - py, e.x - px); T.super(B.superA); if (B.superT > (o.hold ?? 30)) { T.fire(); B.superT = -1; B.next = k + (o.superEvery ?? 420); } }
    // the blade, when something is inside arm's reach
    B.meleeIn--; if (P.meleeReady && B.meleeIn <= 0 && B.superT < 0 && seen.some((q) => q.d < (o.reach ?? 110))) { T.melee(); B.meleeIn = 22; B.log.push([k, 'melee']); }
  };
  return B;
}
