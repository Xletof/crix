// THE DEVLOG'S TAKES. The same man, the same direction, on any build ever made: he runs to the right through the middle of the picture
// and fires, so one build can be cut into the next without losing him.
export const takes = {};
const PI = Math.PI, isTall = (c) => c.view.h > c.view.w;
/** the longest free run to the right: [x, y, length]. green: bushes are in the way too */
export const lane = (c, o = {}) => { const r = 34, w = c.gs.physics.world.bounds, B = [...c.gs.physics.world.staticBodies.entries].filter((b) => b.enable !== false).map((b) => [b.x, b.y, b.right, b.bottom]); if (o.green) for (const q of c.gs.children.list) if (q.texture?.key === 'bush') B.push([q.x - 34, q.y - 34, q.x + 34, q.y + 34]);
  let best = null; for (let y = w.y + 440; y < w.bottom - 440; y += 10) { if (o.not && Math.abs(y - o.not) < 60) continue; let x = w.x + 60; const X = B.filter((b) => b[1] - r < y && b[3] + r > y).map((b) => [b[0] - r, b[2] + r]).sort((p, q) => p[0] - q[0]); for (const [a, z] of [...X, [w.right - 60, w.right]]) { const n = Math.min(a, w.right - 440) - Math.max(x, w.x + 440); if (!best || n > best[2] + 60 || (n > best[2] - 60 && Math.abs(y - w.centerY) < Math.abs(best[1] - w.centerY))) best = [Math.max(x, w.x + 440), y, n]; x = Math.max(x, z); } } return best; };
const quietly = (c) => { c.hush(); c.bare?.(); };
/** the camera stops where the room does */
const inside = (c, px) => { const w = c.gs.physics.world.bounds, a = c.view.w / px * 2, b = c.view.h / px * 2, lim = (l, h, q) => (h - l > 2 * q ? [l + q, h - q] : [(l + h) / 2, (l + h) / 2]), X = lim(w.x, w.right, a), Y = lim(w.y, w.bottom, b); return [X[0], Y[0], X[1], Y[1]]; };
const mid = (o = {}) => { const f = (px) => (c) => c.cam.follow(c.cam.hero, { px, lag: 0.05, dx: o.dx || 0, dy: o.dy || 0, ...(o.wall ? { box: inside(c, px) } : {}) }); return { wide: f(o.px || 9), tall: f(o.tall || o.px || 9) }; };
const log = (c, ...v) => (c.mem.moments ||= []).push(v);
/** He runs to the right through the middle of the picture. go: the tick he starts; beat: how often he fires; hold: this build fires while the stick is held */
const run = (o = {}) => ({ ticks: o.ticks || 130, set(c) { quietly(c); const [x, y, n] = o.lane || lane(c, o); log(c, 'lane', x, y, n); if ('superCharge' in c.P) c.P.superCharge = 0; c.put(x + (o.x || 0), y, 0); c.steps(8); for (const [t, dx, dy, hp] of o.foes || []) { const e = c.spawn(t, x + (o.x || 0) + dx, y + dy); if (e && hp) e.hp = hp; } c.steps(o.warm ?? 12); c.put(x + (o.x || 0), y, 0); if (o.look) o.look(c); },
  beat(c, k) { const T = c.thumbs, e = c.near(), b = o.beat || 24; T.move(k >= (o.go ?? 0) && k < (o.stop ?? 1e9) ? 0 : null, o.f || 1); const at = o.at && e && Math.abs(e.x - c.P.x) < 460 ? c.to(e) : 0; if (o.fire !== false) T.aim(k >= (o.from ?? 0) && (o.hold || (k + (o.off || 0)) % b >= Math.min(8, b / 3)) ? at : k < (o.from ?? 0) && o.gaze ? o.gaze(k) : null); o.also?.(c, k); if (k % 10 === 0) log(c, k, Math.round(c.P.x), Math.round(c.P.y)); },
  cam: mid(o) });

// ── MAY ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
takes.first = run({ green: 1, ticks: 420, go: 236, from: 176, beat: 48, off: 24, gaze: (k) => (k > 60 && k < 98 ? PI : k >= 98 && k < 128 ? -PI / 2 : k >= 128 && k < 140 ? 0 : null), px: 11, tall: 10 });
takes.arms = run({ green: 1, ticks: 160, beat: 24, px: 11, tall: 10 });
takes.beetle = run({ green: 1, ticks: 160, beat: 24, px: 11, tall: 10 });
takes.west = run({ green: 1, ticks: 460, go: 150, from: 96, beat: 48, px: 10, tall: 9, foes: [['grunt', 560, 0]] });
takes.space = run({ green: 1, ticks: 230, beat: 24, px: 10, tall: 9 });
takes.redo = run({ ticks: 130, beat: 24, px: 10, tall: 9 });
// ── JULY ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** 10 July: a stealth game. He waits for the cone to pass, and goes. */
takes.sneak = { ticks: 420, set(c) { c.bare?.(); c.steps(4); log(c, c.gs.roomSpec?.id, c.foes().map((e) => [Math.round(e.x), Math.round(e.y)])); if (isTall(c)) for (const e of c.foes()) { e.body.reset(e.x, e.y + 170); e.patrolPath = (e.patrolPath || []).map((w) => ({ ...w, y: w.y + 170 })); } c.put(560, isTall(c) ? 500 : 330, 0); }, beat(c, k) { c.thumbs.move(k > 90 && k < 150 || k > 190 && k < 250 ? 0 : null, 0.4); if (k % 20 === 0) log(c, k, Math.round(c.P.x), Math.round(c.P.y), c.foes().map((e) => [Math.round(e.x), Math.round(e.y), e.state])); }, cam: mid({ px: 8, tall: 8 }) };
/** 11 July: not a stealth game. */
takes.swarm = { ticks: 420, set(c) { quietly(c); const Y = c.mem.Y = isTall(c) ? 600 : 700; c.put(800, Y, 0); for (let i = 0; i < 34; i++) { const a = i * 2.399, r = 330 + (i % 5) * 60; c.spawn(['grunt', 'swarmling', 'grunt', 'shooter'][i % 4], 800 + Math.cos(a) * r, Y + Math.sin(a) * r * 0.75); } c.steps(20); c.put(800, Y, 0); }, beat(c, k) { const Y = c.mem.Y, e = c.near(); c.thumbs.aim(e && k > 6 && k % 14 < 10 ? c.to(e) : null); const far = Math.hypot(c.P.x - 800, c.P.y - Y) > 110; c.thumbs.move(k > 30 ? (far ? Math.atan2(Y - c.P.y, 800 - c.P.x) + 0.5 : k / 22) : null, 0.7); if (k === 96 || k === 192 || k === 288) c.super(e ? c.to(e) : 0); }, cam: mid({ px: 8, tall: 8, wall: 1 }) };
/** 22 July: the music is in. Nobody can hear it. */
takes.mute = run({ ticks: 330, go: 1e9, px: 10, tall: 10, fire: false, also: (c, k) => { c.thumbs.aim(k > 70 && k < 110 ? PI : k > 130 && k < 170 ? 0 : null); } });
/** 23 July: now everybody can. */
takes.drop = run({ ticks: 220, beat: 12, px: 9, tall: 9, at: 1, foes: [['grunt', 330, -30, 40], ['grunt', 420, 40, 40], ['shooter', 520, 0, 40], ['grunt', 600, -40, 40], ['grunt', 700, 30, 40]] });
// the second bar of the drop: another lane of the same room
takes.drop2 = run({ ticks: 130, beat: 12, px: 9, tall: 9, at: 1, not: 700, wall: 1, foes: [['grunt', 250, 40, 40], ['grunt', 330, -40, 40], ['shooter', 430, 10, 40], ['grunt', 500, 50, 40]] });
/** 24 July: the Super squeezed him to 72% of himself. 26 July: it did not. */
const blast = (o) => ({ ticks: 200, set(c) { quietly(c); const [x, y] = lane(c); c.put(x + 60, y, 0); c.steps(20); for (const [t, dx, dy] of o.foes || []) c.spawn(t, x + 60 + dx, y + dy); c.steps(8); c.put(x + 60, y, 0); }, beat(c, k) { if (k === 24 || k === 120) c.super(0); }, cam: mid(o) });
takes.shrink = blast({ px: 12, tall: 12 }); takes.pop = blast({ px: 10, tall: 9, foes: [['grunt', 260, -50], ['grunt', 280, 40], ['grunt', 330, 0], ['shooter', 380, -30], ['grunt', 390, 60]] });
// ── AUGUST ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const still = (v) => { v.update = () => {}; v.setVelocity?.(0, 0); };
/** 14 August: every hit on Vader was printed twice. He stands for it. */
takes.twice = { ticks: 300, set(c) { quietly(c); c.put(560, 700, 0); c.mem.v = c.vader(840, 700, { encounter: 1 }); c.steps(8); still(c.mem.v); c.put(560, 700, 0); c.steps(20); }, beat(c, k) { const v = c.mem.v; v.setVelocity?.(0, 0); c.thumbs.aim(k > 10 && k % 24 < 18 ? c.to(v) : null); }, cam: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1], [(q) => q.mem.v, 1]), { px: 9, lag: 0.3 }) };
/** 5 August: Vader. */
takes.vader = { ticks: 260, set(c) { quietly(c); c.put(920, 720, 0); c.mem.v = c.vader(1280, 700, { encounter: 1 }); c.steps(30); c.put(920, 720, 0); }, beat(c, k) { const v = c.mem.v; c.thumbs.aim(k > 10 && k % 24 < 18 ? c.to(v) : null); c.thumbs.move(k > 40 ? c.to(v) + PI + 0.5 * Math.sin(k / 30) : null, 0.8); if (k % 90 === 70) c.dash(); }, cam: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1.2], [(q) => q.mem.v, 1]), { px: 8, lag: 0.3, box: inside(c, 8) }) };
// ── AUGUST TO DECEMBER: the floor under him ──────────────────────────────────────────────────────────────────────────────────
const deck = (o) => run({ ticks: 110, beat: 24, px: 9, tall: 8, ...o });
takes.hangar = deck({}); takes.reactor = deck({}); takes.cells = deck({}); takes.chamber = deck({});
takes.captain = { ticks: 300, set(c) { quietly(c); c.put(600, 720, 0); const e = c.mem.v = c.gs.spawnChampion(960, 690, 'captain'); c.steps(20); c.put(600, 720, 0); log(c, !!e, e?.x, e?.y); }, beat(c, k) { const v = c.mem.v || c.near(); if (!v) return; const d = Math.hypot(v.x - c.P.x, v.y - c.P.y); c.thumbs.aim(k > 10 ? c.to(v) : null); c.thumbs.move(k > 50 && k < 230 ? c.to(v) + (d < 230 ? PI - 0.6 : 1.4) : null, 0.8); if (k % 10 === 0) log(c, k, Math.round(v.x), Math.round(v.y), v._performing?.id || v._move?.id); }, cam: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1.2], [(q) => q.mem.v, 1]), { px: 9, lag: 0.3 }) };
/** October: everybody else is measured for new armour. They line up; he looks at himself. */
takes.fitting = { ticks: 240, set(c) { quietly(c); c.put(800, 860, -PI / 2); const w = c.view.h > c.view.w ? 98 : 120, at = c.mem.at = (e, i) => e.body.reset(800 + (i - 2) * w, 705); const L = c.mem.l = ['grunt', 'shooter', 'shielded', 'sniper', 'bomber'].map((t, i) => c.spawn(t, 800 + (i - 2) * w, 705)); c.steps(30); L.forEach((e, i) => e && at(e, i)); }, beat(c, k) { for (const [i, e] of c.mem.l.entries()) if (e?.active) { c.mem.at(e, i); e._cd = e._fireCd = 1e9; } for (const g of c.gs.hostileBullets || []) for (const b of g.getChildren()) if (b.active) b.kill(); if (k === 100 || k === 130) c.P.facing = c.P.aim = k === 100 ? PI / 2 : -PI / 2; }, cam: { wide: (c) => c.cam.still(800, 845, 9), tall: (c) => c.cam.still(800, 830, 8) } };
/** November: one button. */
takes.button = { ticks: 300, set(c) { quietly(c); c.put(560, 720, 0); c.P.superCharge = 4; for (const e of [['shielded', 960, 720], ['grunt', 1010, 650], ['grunt', 1020, 780], ['shooter', 1080, 720]]) c.spawn(...e); c.steps(16); c.put(560, 720, 0); }, beat(c, k) { const T = c.thumbs; if (k >= 20 && k < 100) T.super(0); if (k === 100) T.fire(); }, cam: { wide: (c) => c.cam.still(760, 720, 9), tall: (c) => c.cam.still(690, 720, 7) } };
/** 30 December: him. The same step in the old paint and in the new. */
takes.him = run({ ticks: 200, hold: 1, go: 0, px: 11, tall: 11, fire: false });
/** and at the very end he is alone on the finished deck */
takes.alone = { ticks: 480, set(c) { quietly(c); c.put(800, 720, 0); c.steps(20); log(c, c.P.body.radius, c.P.body.halfWidth, c.P.body.center.x - c.P.x, c.P.body.center.y - c.P.y); }, beat(c, k) { c.thumbs.aim(k > 60 && k < 90 ? PI : k > 120 && k < 140 ? 0 : null); }, cam: mid({ px: 11, tall: 10 }) };
export { lane as laneOf, run };
