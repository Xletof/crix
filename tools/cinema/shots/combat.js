// COMBAT. The enemies are the game's own, with their own minds; where they stand when the camera rolls is staged, and so is the hand on
// the controls. The hero cannot die here. Damage, speed, effects, light and sound are the game's.
import { makeBot } from '../page/bot.js';
export const takes = {};
const PI = Math.PI;
/** Empty the room, put him in place, bring these in. */
const stage = (x, y, f, list = [], o = {}) => (c) => { c.hush(); if (!o.keep) c.bare(); c.put(x, y, f); c.mem.e = list.map(([t, X, Y, m]) => c.spawn(t, X, Y, m)); c.P.superCharge = o.super ?? 0; o.more?.(c); };
const bot = (o) => (c) => { c.mem.bot = makeBot(c, o); };
const both = (...f) => (c) => { for (const q of f) q(c); };
/** more of them, by the clock: [[tick, type, x, y], ...] */
const waves = (list) => (c, k) => { for (const [t, type, x, y] of list) if (t === k) c.spawn(type, x, y); };
const foe = (c) => c.mem.bot?.target?.active ? c.mem.bot.target : c.near() || c.P;
const pair = (c, a = 1.3, b = 1) => c.cam.between([c.cam.hero, a], [foe, b]);

// 1. The launch lane: three kinds of trooper, he strafes along the lane and wears them down.
const laneIn = waves([[120, 'grunt', 1240, 640], [150, 'bomber', 1300, 760], [230, 'shooter', 1200, 540], [260, 'grunt', 1250, 760], [340, 'shielded', 1240, 700], [400, 'grunt', 160, 640], [420, 'shooter', 1180, 620], [500, 'bomber', 1240, 720]]);
takes.lane = { ticks: 660, pre: 30, set: both(stage(420, 700, 0, [['shooter', 900, 610], ['grunt', 1040, 760], ['shielded', 1120, 680], ['shooter', 1180, 760]], { super: 4 }), bot({ seed: 5, stay: [640, 690, 260], range: 330 })),
  beat(c, k) { laneIn(c, k); c.mem.bot.tick(k); }, cam: { tall: (c) => c.cam.follow(pair(c), { px: 6, lag: 0.5, box: [360, 500, 1240, 900] }), wide: (c) => c.cam.follow(pair(c), { px: 7, lag: 0.55, box: [560, 170, 1040, 1100] }) } };

// 2. The Super, whole: hold, light gathers, five slugs of plasma up the ring, bodies thrown.
takes.superRing = { ticks: 330, pre: 20, set: stage(700, 1000, -PI / 2, [['shooter', 640, 560], ['shooter', 780, 580]], { super: 4 }),
  beat(c, k) { const T = c.thumbs; if (k === 10) { c.spawn('shielded', 700, 520); c.spawn('grunt', 590, 440); c.spawn('grunt', 810, 440); } if (k >= 50 && k < 128) T.super(-PI / 2); if (k === 128) T.fire(); if (k > 205) { const e = c.near(); T.aim(e ? c.to(e) : null); T.move(k < 250 ? -0.5 : null, 0.7); } },
  cam: { tall: (c) => c.cam.keys([[120, 700, 780, 8], [180, 700, 730, 8]]), wide: (c) => c.cam.keys([[120, 700, 790, 8], [170, 700, 690, 8]]) } };

// 3. The same weapon over Vader's black mirror, close to the deck.
takes.superMirror = { ticks: 320, pre: 20, set: stage(690, 1240, -1.1, [['shooter', 880, 860], ['shooter', 760, 830]], { super: 4 }),
  beat(c, k) { const T = c.thumbs, a = Math.atan2(900 - 1240, 830 - 690); if (k === 6) { c.spawn('grunt', 900, 780); c.spawn('shielded', 830, 860); } if (k >= 45 && k < 118) T.super(a); if (k === 118) T.fire(); if (k > 185 && k < 330) { const e = c.near(); T.aim(e && Math.hypot(e.x - c.P.x, e.y - c.P.y) < 460 ? c.to(e) : null); } },
  cam: { tall: (c) => c.cam.keys([[110, 790, 1080, 9], [165, 800, 1010, 9]]), wide: (c) => c.cam.still(800, 1010, 6) } };

// 4. Detention: the whole block, then in close where he works, then out again. The fight never stops for the camera.
const blockIn = waves([[100, 'grunt', 300, 700], [150, 'shooter', 330, 560], [210, 'grunt', 1150, 700], [260, 'swarmling', 420, 900], [270, 'swarmling', 460, 920], [300, 'grunt', 350, 700], [380, 'shooter', 1120, 640], [430, 'shielded', 330, 720], [480, 'grunt', 1160, 760], [540, 'shooter', 360, 560]]);
takes.block = { ticks: 780, pre: 40, set: both(stage(780, 720, PI, [['shielded', 420, 760], ['sniper', 330, 560], ['grunt', 420, 900], ['shooter', 480, 640]], { super: 3 }), bot({ seed: 23, stay: [720, 700, 170], range: 260 })),
  beat(c, k) { blockIn(c, k); c.mem.bot.tick(k); },
  cam: (c) => { const w = c.cam.follow(pair(c, 1.6, 1), { px: 6, lag: 0.7, box: [360, 490, 1240, 860] }), t = c.cam.follow(c.cam.hero, { px: 10, lag: 0.16 }); return c.cam.blend(c.cam.blend(w, t, 170, 300), w, 500, 640); } };

// 5. Vader: the shove he telegraphs, the dash out of it, the combo after.
const duel = (x, y, mech, n = 1) => (c) => { stage(x, y + 330, -PI / 2)(c); const v = c.mem.v = c.vader(x, y, { encounter: n }); v._mechanics = mech; v._moveCd = 1e9; c.steps(70); c.put(x, y + 330, -PI / 2); };
takes.vader = { ticks: 560, set: duel(800, 620, ['reflect']),
  beat(c, k) { const T = c.thumbs, v = c.mem.v, a = c.to(v); v._moveCd = 1e9; if (k === 50) c.gs._castBossMove(v, 'forcepush'); if (k === 290) c.gs._castBossMove(v, 'sabercombo');
    T.aim((k > 8 && k < 56) || (k > 170 && k < 275) || k > 440 ? a : null); T.move(k > 60 && k < 130 ? 0.9 : k > 180 && k < 270 ? 3.0 : k > 304 && k < 334 ? 3.0 : k > 420 && k < 470 ? -0.5 : null); if (k === 84) T.dash(); },
  cam: { tall: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1], [(q) => q.mem.v, 1.1]), { px: 7, lag: 0.35, box: [320, 500, 1280, 1060] }), wide: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1], [(q) => q.mem.v, 1]), { px: 8, lag: 0.45, box: [480, 300, 1120, 1320] }) } };
// The lights go out: only the blade, the bolts and what they touch.
takes.dark = { ticks: 530, set: (c) => { duel(800, 700, ['blackout', 'afterimages', 'reflect'], 3)(c); c.gs._blackoutT = 0; c.spawn('grunt', 560, 860); c.spawn('shooter', 1040, 760); },
  beat(c, k) { const T = c.thumbs, v = c.mem.v, a = c.to(v); v._moveCd = 1e9; if (k === 100 || k === 330) c.gs.requestLightsOut('blackout'); if (k === 170) c.gs._castBossMove(v, 'saberthrow'); if (k === 400) c.gs._castBossMove(v, 'sabercombo'); if (k === 250) { c.spawn('grunt', 1080, 900); c.spawn('grunt', 540, 780); }
    const e = k % 200 > 110 ? c.near() : v; T.aim(k > 60 && k < 620 && e && !(k > 160 && k < 230) ? c.to(e) : null); const w = [null, 2.6, 0.3, null, -0.4, 2.9, 0.6, null][Math.floor(k / 80) % 8]; T.move(k > 40 ? w : null, 0.8); if (k === 205 || k === 440) T.dash(); },
  cam: { tall: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1], [(q) => q.mem.v, 1.1]), { px: 7, lag: 0.4, box: [320, 500, 1280, 1060] }), wide: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1], [(q) => q.mem.v, 1]), { px: 6, lag: 0.4, box: [640, 240, 960, 1240] }) } };

// 6. Demolishers: one shot down in the middle of the rest.
takes.chain = { ticks: 330, pre: 10, set: stage(330, 700, 0, [['bomber', 930, 690], ['bomber', 1000, 740], ['grunt', 960, 630], ['grunt', 1010, 690], ['shooter', 1060, 700]], { super: 0 }),
  beat(c, k) { const T = c.thumbs, e = c.near(); T.aim(e && k > 42 ? c.to(e) : null); T.move(k > 60 && k < 105 ? PI : k > 170 && k < 215 ? -0.9 : null, 0.7); },
  cam: { tall: (c) => c.cam.keys([[60, 560, 700, 8], [180, 520, 690, 8]]), wide: (c) => c.cam.still(600, 690, 8) } };

// 7. A nemesis raises his hammer on the lip of the bay, the planet below: the zone, the dash out, then the storm.
takes.nemesis = { ticks: 560, async warm(c) { c.hush(); c.mem.n = await c.nemesis('shooter', ['armored', 'swift'], 640, 1080); }, set(c) { c.bare(); const n = c.mem.n; n.body.reset(620, 1180); c.put(940, 1160, PI); c.P.superCharge = 0; c.steps(30); n.body.reset(620, 1180); c.put(940, 1160, PI); },
  beat(c, k) { const T = c.thumbs, n = c.mem.n; n._moveCd = 1e9; if (k === 50) c.gs._castNemesisMove(n, 'slidesmash'); if (k === 270) c.gs._castNemesisMove(n, 'spiral'); const a = c.to(n); T.aim((k > 8 && k < 66) || (k > 170 && k < 268) || k > 300 ? a : null); T.move(k > 70 && k < 125 ? 0.15 : k > 280 && k < 520 ? (Math.floor(k / 42) % 2 ? 2.7 : 0.1) : null, 0.9); if (k === 92) T.dash(); },
  cam: { tall: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1], [(q) => q.mem.n, 1]), { px: 7, lag: 0.55, dy: 60 }), wide: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1], [(q) => q.mem.n, 1]), { px: 8, lag: 0.5, dy: 40, box: [480, 270, 1000, 1500] }) } };

// 8. The blade: they close in, three strokes.
takes.blade = { ticks: 240, set: stage(700, 780, 0, [['grunt', 1080, 700], ['grunt', 1100, 830], ['grunt', 1150, 760], ['swarmling', 1050, 900], ['swarmling', 1080, 640]], { super: 0 }),
  beat(c, k) { const T = c.thumbs, e = c.near(), d = e ? Math.hypot(e.x - c.P.x, e.y - c.P.y) : 999; T.aim(e && d > 170 && k > 14 && k < 40 ? c.to(e) : null); if (k > 78 && e && d < 150) { if (!c.mem.cut) c.P.meleeCharge = 3; if (k > (c.mem.next || 0)) { c.P.facing = c.P.aim = c.to(e); T.melee(); c.mem.cut = (c.mem.cut || 0) + 1; c.mem.next = k + 17; if (c.mem.cut % 3 === 0) c.mem.cut = 0; } } },
  cam: (c) => c.cam.follow(c.cam.hero, { px: 12, lag: 0.4, dead: 14, dx: 40, dy: -20 }) };

// 9. Over the edge: the new trench is no wall for a dash.
takes.gap = { ticks: 280, pre: 20, set: stage(1240, 1090, PI, [['shooter', 760, 1080], ['grunt', 600, 960], ['shooter', 800, 1180]], { super: 4 }),
  beat(c, k) { const T = c.thumbs, e = c.near(); T.aim((k > 20 && k < 90 && e) || (k > 132 && k < 250 && e) ? c.to(e) : null); T.move(k > 76 && k < 128 ? PI : k > 150 && k < 200 ? -1.4 : null); if (k === 98) T.dash(); },
  cam: (c) => c.cam.follow(c.cam.hero, { px: 8, lag: 0.4, dx: -40, lead: 0.1 }) };
