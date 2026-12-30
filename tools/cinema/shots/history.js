// HISTORY. `age` plays any build ever made with that build's own controls. The matched takes do the same thing at the same tick in
// front of the same camera, so two versions can be cut together or laid side by side by an editor.
export const takes = {};
const PI = Math.PI, stage = (x, y, f = 0) => (c) => { c.hush(); c.bare(); c.put(x, y, f); };
const fire = (c, e, k, r = 520) => { const ok = e && Math.hypot(e.x - c.P.x, e.y - c.P.y) < r; c.thumbs.aim(ok && k % 22 < 15 ? c.to(e) : null); };   // aim, let go: early builds fire on release, later ones while held

// The build as it was: its enemies, its guns, its rules.
// Whoever plays them walks round what is in the way, and the camera stays inside the map.
const within = (c, px) => { const b = c.gs.physics.world.bounds, W = c.view.w / c.view.k / px * 2, H = c.view.h / c.view.k / px * 2, f = (a, z, h) => (z - a < h * 2 ? [(a + z) / 2, (a + z) / 2] : [a + h, z - h]), [x0, x1] = f(b.x, b.right, W), [y0, y1] = f(b.y, b.bottom, H); return [x0, y0, x1, y1]; };
const walk = (c, k, want) => { const m = (c.mem.w ||= { x: 0, y: 0, off: 0 }); if (k % 20 === 0) { if (want !== null && Math.hypot(c.P.x - m.x, c.P.y - m.y) < 24) m.off = m.off ? -m.off : 1.5; else if (k % 60 === 0) m.off = 0; m.x = c.P.x; m.y = c.P.y; } c.thumbs.move(want === null ? null : want + m.off); };
const play = (c, k) => { const T = c.thumbs, e = c.near(), a = e ? c.to(e) : 0, d = e ? Math.hypot(e.x - c.P.x, e.y - c.P.y) : 999;
  if (k > 20) fire(c, e, k, 420); walk(c, k, k < 40 ? null : !e ? (k % 240 < 120 ? 0 : PI / 2) : d > 300 ? a + 0.15 : d < 170 ? a + PI - 0.5 : a + (k % 260 < 130 ? 1.5 : -1.5));
  if (k > 0 && (k % 330 === 150) && e) { if ('superCharge' in c.P) c.P.superCharge = 99; try { c.super(a); } catch (err) { c.note('super', String(err)); } } if (k % 170 === 100) try { c.dash(); } catch { /* no dash yet */ } };
const age = (o) => ({ ticks: o.ticks || 600, pre: o.pre || 0, through: true, set: o.set, lead(c, k) { play(c, k + o.pre); }, beat(c, k) { play(c, k + (o.pre || 0)); }, cam: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1.6], [(q) => { const e = q.near(); return e && Math.hypot(e.x - q.P.x, e.y - q.P.y) < 520 ? e : q.P; }, 1]), { px: o.px, lag: 0.6, box: within(c, o.px) }) });
takes.first = age({ px: 10, pre: 120 });                                       // the first slice: three enemies on a beach
takes.early = age({ px: 9, pre: 120 });
takes.horde = age({ px: 8, pre: 1260 });                                       // counted beforehand (`count`): the densest stretch of that seed
takes.bay = age({ px: 8, pre: 2310 });

// ARENAS: he comes in, crosses the floor and stops.
takes.hangar = { ticks: 480, pre: 30, set: stage(240, 690, 0), beat(c, k) { c.thumbs.move(k > 40 && k < 190 ? 0 : k > 300 && k < 330 ? -PI / 2 : null, 0.85); }, cam: { tall: (c) => c.cam.keys([[40, 480, 700, 6], [330, 760, 640, 6]]), wide: (c) => c.cam.keys([[40, 680, 640, 6], [330, 860, 600, 6]]) } };
takes.reactor = { ticks: 420, pre: 30, set: stage(700, 1300, -PI / 2), beat(c, k) { c.thumbs.move(k > 40 && k < 105 ? -PI / 2 : null, 0.85); }, cam: { tall: (c) => c.cam.keys([[40, 700, 820, 6], [360, 700, 640, 6]]), wide: (c) => c.cam.keys([[40, 700, 1000, 6], [360, 700, 700, 6]]) } };
takes.vader = { ticks: 420, pre: 30, set: stage(800, 1380, -PI / 2), beat(c, k) { c.thumbs.move(k > 40 && k < 130 ? -PI / 2 : null, 0.85); }, cam: { tall: (c) => c.cam.keys([[40, 760, 1000, 6], [360, 700, 700, 6]]), wide: (c) => c.cam.keys([[40, 760, 1100, 6], [360, 760, 700, 6]]) } };

// FIGHTERS: the roster walks in.
takes.roster = { ticks: 420, set(c) { stage(520, 700, 0)(c); }, beat(c, k) { [['grunt', 640], ['shooter', 760], ['shielded', 690], ['sniper', 620], ['bomber', 740], ['swarmling', 700]].forEach(([t, y], i) => { if (k === 2 + i * 4) c.spawn(t, 860 + i * 34, y + (i % 2) * 40); }); const T = c.thumbs; T.move(k > 60 && k < 150 ? PI : k > 220 && k < 280 ? -0.5 : null, 0.7); T.aim(k > 170 && k < 400 ? (c.near() ? c.to(c.near()) : 0) : null); }, cam: { tall: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1], [(q) => q.near() || q.P, 1.4]), { px: 10, lag: 0.5 }), wide: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1], [(q) => q.near() || q.P, 1.2]), { px: 10, lag: 0.5 }) } };

// THE SUPER: one cast, up the dark floor.
takes.super = { ticks: 300, set(c) { stage(700, 1000, -PI / 2)(c); c.P.superCharge = 4; c.spawn('shielded', 700, 560); }, beat(c, k) { const T = c.thumbs; if (k === 8) { c.spawn('grunt', 600, 440); c.spawn('grunt', 800, 440); } if (k >= 45 && k < 118) T.super(-PI / 2); if (k === 118) T.fire(); }, cam: { tall: (c) => c.cam.still(700, 790, 9), wide: (c) => c.cam.still(700, 800, 8) } };

// THE FIRE: three kinds of enemy bolt and his own.
takes.fire = { ticks: 420, set(c) { stage(700, 1010, -PI / 2)(c); c.spawn('shooter', 560, 640); c.spawn('sniper', 840, 560); c.spawn('shielded', 700, 640); }, beat(c, k) { const T = c.thumbs, e = c.near(); T.aim(k > 70 && k < 390 && e ? c.to(e) : null); T.move(k > 60 && k < 380 ? (Math.floor(k / 55) % 2 ? 0 : PI) : null, 0.6); if (k === 200) c.spawn('grunt', 700, 480); }, cam: { tall: (c) => c.cam.still(700, 800, 9), wide: (c) => c.cam.still(700, 810, 8) } };

// WARNINGS: Vader's shove, his combo lane, a demolisher's ring.
takes.zones = { ticks: 480, set(c) { stage(800, 1000, -PI / 2)(c); const v = c.mem.v = c.vader(800, 700, { encounter: 1 }); v._mechanics = []; v._moveCd = 1e9; c.steps(70); c.put(800, 1000, -PI / 2); }, beat(c, k) { const v = c.mem.v, T = c.thumbs; v._moveCd = 1e9; if (k === 40) c.gs._castBossMove(v, 'forcepush'); if (k === 230) c.gs._castBossMove(v, 'sabercombo'); T.move(k > 66 && k < 120 ? 1.2 : k > 262 && k < 330 ? 2.8 : null, 0.9); if (k === 80 || k === 276) T.dash(); }, cam: { tall: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1], [(q) => q.mem.v, 1.2]), { px: 8, lag: 0.5, box: [300, 480, 1300, 1140] }), wide: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1], [(q) => q.mem.v, 1.2]), { px: 8, lag: 0.5, box: [480, 300, 1120, 1320] }) } };

// SPACING: he fires along his own path, first running with his rounds, then away from them. Several rounds are always in the air.
takes.spacingLane = { ticks: 360, pre: 20, set: stage(420, 700, 0), beat(c, k) { const T = c.thumbs; if (c.gs._b2?.state) c.gs._b2.state.mag = 40; T.aim(k > 20 && k < 318 ? 0 : null); T.move(k > 70 && k < 150 ? 0 : k > 200 && k < 290 ? PI : null, 1); }, cam: (c) => c.cam.follow(c.cam.hero, { px: 8, lag: 0.12, dx: c.view.h > c.view.w ? 205 : 330 }) };

// Scouting only: how many are standing every five seconds of a long run.
takes.count = { ticks: 5400, beat(c, k) { play(c, k); (c.mem.moments ||= []); if (k % 300 === 0) c.mem.moments.push([k, c.foes().length]); }, cam: (c) => c.cam.still(800, 700, 6) };
