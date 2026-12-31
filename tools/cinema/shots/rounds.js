// ROUNDS, the film (tools/cinema/film). Landscape only. The errand droid is the game's own; here its route is given to it, and the
// title is painted into the lane's floor with the deck's own stencil, wear and light. Both live in the page's memory while a take is filmed.
import { makeBot } from '../page/bot.js';
export const takes = {};
const PI = Math.PI, W = () => window.__crixWorld;
const stage = (x, y, f = 0, o = {}) => (c) => { c.hush(); if (!o.keep) c.bare(); c.put(x, y, f); c.P.superCharge = o.super ?? 0; if (o.life) c.lifeTo(o.life); };
const live = (id) => W()?.built?.get(id)?.live || [];
const hash = (x, y = 0, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, s = 0) => { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(xi, yi, s) * (1 - a) + hash(xi + 1, yi, s) * a) * (1 - b) + (hash(xi, yi + 1, s) * (1 - a) + hash(xi + 1, yi + 1, s) * a) * b; };

// CRIX, cut like the lane's own "327": strokes eight texels wide, a stencil bridge through each letter, the deck's wear and its light.
const STENCIL = { C: ['111111', '111111', '110000', '110000', '110000', '110000', '110000', '110000', '111111', '111111'], R: ['111111', '111111', '110011', '110011', '111111', '111110', '111100', '110110', '110011', '110011'], I: ['11', '11', '11', '11', '11', '11', '11', '11', '11', '11'] };
// The X is two true diagonals, one texel across for every two down.
const cross = (u, v) => { const d = Math.floor(v / 2); return (u >= d && u < d + 9) || (u >= 19 - d && u < 28 - d); };
export const TITLE = { x: 178, y: 155, k: 4, gap: 8 };
function paintTitle(d) {
  if (!d || d.__titled) return; d.__titled = true; const { y, k, gap } = TITLE;
  for (const pic of [d.base, d.dark]) { let x = TITLE.x; for (const ch of 'CRIX') { const G = STENCIL[ch], w = G ? G[0].length * k : 28; for (let v = 0; v < 10 * k; v++) for (let u = 0; u < w; u++) {
    if (!(G ? G[Math.floor(v / k)][Math.floor(u / k)] === '1' : cross(u, v)) || v === 5 * k) continue;
    const X = x + u, Y = y + v, q = noise(X * 0.23, Y * 0.23, 12) * 0.62 + hash(X, Y, 12) * 0.38; if (q > 0.8) continue;
    const m = (q > 0.7 ? 0.4 : 0.92) * (ch === 'I' ? 1.18 : 1), i = ((Y - pic.y) * pic.w + X - pic.x) * 4; [1.89, 1.86, 1.71].forEach((g, j) => { pic.px[i + j] = Math.min(255, pic.px[i + j] * (1 + (g - 1) * m)); });
  } x += w + gap; } }
}
/** Give the room's droids their routes (texels) and enter the room again, so each starts at the head of its own. null = as the game has it, [] = away. */
const routes = (id, ...paths) => async (c) => { const d = live(id).filter((a) => a.t === 'droid'); paths.forEach((p, i) => { if (d[i] && p) d[i].path.splice(0, 99, ...(p.length ? p : [[-60, -60], [-61, -60]])); }); c.mem.route = d.map((a) => a.path); await c.room(id); c.steps(2); };
const away = routes('hangar', [], []);
/** the droid's picture: whatever stands at the head of its route */
const droidIn = (c, n = 0) => { const [x, y] = c.mem.route[n][0]; return W().view().objs.filter((o) => o.visible && o.scrollFactorX === 1 && o.width < 24 && Math.abs(o.x / 4 - x) < 10 && Math.abs(o.y / 4 + 9 - y) < 8).sort((p, q) => Math.abs(p.x / 4 - x) - Math.abs(q.x / 4 - x))[0]; };
const ofDroid = (c) => () => c.mem.d && { x: c.mem.d.x + 24, y: c.mem.d.y + 20 };
const log = (c, k) => { const a = c.P.anims?.currentFrame, f = a && `${c.P.anims.currentAnim?.key}:${a.index}`; if (f !== c.mem.f) { c.mem.f = f; (c.mem.moments ||= []).push(['walk', k, f]); } if (k % 6 === 0) (c.mem.moments ||= []).push([k, Math.round(c.mem.d?.x / 4), Math.round(c.mem.d?.y / 4), Math.round(c.life()?.t || 0), Math.round(c.P.x), Math.round(c.P.y), c.foes().length]); };
const gate = (id, ms) => { const g = W().view().gates.find((q) => q.id === id); if (g) { g.want = 1; g.hold = ms; } };
const waves = (list) => (c, k) => { for (const [t, type, x, y] of list) if (t === k) c.spawn(type, x, y); };

/** Send a parked droid on its way: [first, then, ...] in texels. */
const go = (c, ...p) => { const r = c.mem.route[0], [x, y] = r[0]; r.splice(0, 99, [x, y], p[0], p[0], ...p.slice(1)); };
const parked = (x, y) => [[x, y], [x + 1, y]];
const near2 = (P, p) => Math.hypot(P.x - p.x, P.y - p.y);

// ── I. THE STATION, BEFORE HIM
takes.open = { ticks: 1140, warm: routes('hangar', parked(176, 345), []), set: (c) => { stage(800, 690, PI / 2, { life: 13100 })(c); c.mem.d = droidIn(c); }, beat(c, k) { if (k === 430) go(c, [234, 345], [234, 183], [217, 183], [218, 183], [217, 183], [218, 183]); log(c, k); },
  cam: (c) => c.cam.blend(c.cam.keys([[240, 930, 1690, 8], [640, 930, 1230, 8]]), c.cam.blend(c.cam.follow(ofDroid(c), { px: 16, lag: 0.6, lead: 0.1 }), c.cam.still(836, 662, 16), 850, 1010), 470, 760) };
takes.glass = { ticks: 300, warm: away, set: stage(300, 1200, 0, { life: 9000 }), cam: (c) => c.cam.still(1300, 36, 12) };
takes.gate = { ticks: 300, warm: away, set: stage(800, 690, 0), beat(c, k) { if (k === 30) gate('g2', 3400); [['shielded', 800], ['shooter', 740], ['shooter', 860], ['grunt', 800], ['grunt', 760]].forEach(([t, x], i) => { if (k === 48 + i * 24) c.spawn(t, x, 34); }); }, cam: (c) => c.cam.still(800, 104, 12) };
takes.first = { ticks: 260, warm: routes('hangar', parked(217, 183), []), set: (c) => { stage(800, 690, PI / 2)(c); c.mem.d = droidIn(c); c.steps(40); }, beat(c, k) { const T = c.thumbs; if (k === 20) c.mem.e = c.spawn('shooter', 1230, 640); if (k > 82) T.aim(c.mem.e?.alive ? c.to(c.mem.e) : k < 190 ? c.P.aim : null); if (k === 97) go(c, [20, 183], [20, 184]); log(c, k); }, cam: (c) => c.cam.still(836, 662, 16) };

// ── II. HIS ROUNDS
takes.lane = { ticks: 720, warm: away, set: (c) => { stage(700, 690, 0, { super: 0 })(c); [['shooter', 1130, 610], ['grunt', 1200, 760], ['shielded', 1300, 690], ['shooter', 1400, 740]].forEach((e) => c.spawn(...e)); c.mem.bot = makeBot(c, { seed: 5, stay: [760, 690, 200], range: 330, crowd: 9 }); },
  beat(c, k) { waves([[90, 'grunt', 1540, 700], [150, 'bomber', 1540, 660], [230, 'shooter', 1540, 720], [300, 'grunt', 1540, 690], [380, 'shielded', 1540, 690], [450, 'shooter', 1540, 660], [520, 'grunt', 1540, 720]])(c, k); c.mem.bot.tick(k); },
  cam: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1.4], [(q) => q.mem.bot.target?.active ? q.mem.bot.target : q.P, 1]), { px: 8, lag: 0.6, box: [480, 560, 1120, 820] }) };
const frail = (e, n = 2) => { if (e) { e.hp = Math.min(e.hp, n * 26); } return e; };
takes.run = { ticks: 300, warm: away, set: (c) => { stage(330, 716, 0)(c); for (const e of [['grunt', 860, 700], ['shooter', 1010, 660], ['grunt', 1060, 770], ['shooter', 1230, 720], ['grunt', 1310, 670], ['grunt', 1400, 750]]) frail(c.spawn(...e)); }, beat(c, k) { const T = c.thumbs, e = c.near(); T.move(k > 6 && c.P.x < 1200 ? 0.06 * Math.sin(k / 14) : null, 0.66); T.aim(e && k > 14 ? c.to(e) : null); }, cam: (c) => c.cam.follow(c.cam.hero, { px: 10, lag: 0.5, dx: 110, dy: -10, box: [480, 560, 1300, 800] }) };
takes.leap = { ticks: 280, warm: away, set: (c) => { stage(850, 1110, 0)(c); c.spawn('shooter', 1330, 1090); c.spawn('grunt', 1400, 1000); c.spawn('shooter', 1300, 1210); }, beat(c, k) { const T = c.thumbs, e = c.near(); T.aim((k > 16 && k < 84 && e) || (k > 128 && e) ? c.to(e) : null); T.move(k > 66 && k < 124 ? 0 : k > 150 && k < 200 ? -1.9 : null); if (k === 92) T.dash(); }, cam: (c) => c.cam.blend(c.cam.keys([[70, 990, 1120, 10], [150, 1120, 1120, 10]]), c.cam.follow(c.cam.hero, { px: 10, lag: 0.4 }), 130, 200) };
takes.blade = { ticks: 260, warm: away, set: (c) => { stage(820, 700, 0)(c); for (const e of [['grunt', 1160, 640], ['grunt', 1190, 740], ['grunt', 1240, 690], ['swarmling', 1120, 780], ['swarmling', 1150, 620]]) c.spawn(...e); }, beat(c, k) { const T = c.thumbs, e = c.near(), d = e ? Math.hypot(e.x - c.P.x, e.y - c.P.y) : 999; T.aim(e && d > 170 && k > 14 && k < 40 ? c.to(e) : null); if (k > 60 && e && d < 150) { if (!c.mem.cut) c.P.meleeCharge = 3; if (k > (c.mem.next || 0)) { c.P.facing = c.P.aim = c.to(e); T.melee(); c.mem.cut = (c.mem.cut || 0) + 1; c.mem.next = k + 17; if (c.mem.cut % 3 === 0) c.mem.cut = 0; } } }, cam: (c) => c.cam.follow(c.cam.hero, { px: 14, lag: 0.4, dead: 14, dx: 60, dy: -10 }) };
takes.hammer = { ticks: 260, async warm(c) { await away(c); c.hush(); c.mem.n = await c.nemesis('shooter', ['armored', 'swift'], 640, 1080); }, set(c) { c.bare(); const n = c.mem.n, set = () => { n.body.reset(610, 1130); c.put(930, 1150, PI); }; set(); c.P.superCharge = 0; c.steps(30); set(); },
  beat(c, k) { const T = c.thumbs, n = c.mem.n; n._moveCd = 1e9; if (k === 40) c.gs._castNemesisMove(n, 'slidesmash'); const a = c.to(n); T.aim((k > 6 && k < 54) || k > 186 ? a : null); T.move(k > 58 && k < 112 ? 0.12 : null, 0.9); if (k === 82) T.dash(); }, cam: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1], [(q) => q.mem.n, 1]), { px: 10, lag: 0.45, dy: 10, box: [384, 270, 1216, 1500] }) };
takes.chain = { ticks: 330, warm: away, pre: 10, set: (c) => { stage(560, 700, 0)(c); for (const e of [['bomber', 1130, 690], ['bomber', 1190, 740], ['grunt', 1150, 640], ['grunt', 1210, 690], ['shooter', 1260, 700]]) c.spawn(...e); }, beat(c, k) { const T = c.thumbs, e = c.near(); T.aim(e && k > 42 ? c.to(e) : null); T.move(k > 60 && k < 105 ? PI : null, 0.7); }, cam: (c) => c.cam.keys([[44, 780, 690, 9], [90, 600, 684, 14]]) };

// ── III. THE FIRE
takes.heart = { ticks: 480, set: stage(700, 1012, -PI / 2, { life: 3000 }), beat(c, k) { waves([[200, 'shooter', 1330, 700], [215, 'shielded', 1330, 740], [230, 'grunt', 1330, 660], [240, 'grunt', 70, 700], [255, 'shooter', 70, 740], [275, 'grunt', 70, 660]])(c, k); if (k === 185) { gate('exit', 2500); gate('in', 2500); } }, cam: (c) => c.cam.keys([[20, 700, 640, 24], [330, 700, 800, 6]]) };
takes.ringSuper = { ticks: 330, pre: 20, set: (c) => { stage(420, 975, 0, { super: 4 })(c); c.spawn('shooter', 1040, 950); }, beat(c, k) { const T = c.thumbs; if (k === 8) { c.spawn('shielded', 1090, 990); c.spawn('grunt', 1130, 930); c.spawn('grunt', 1140, 1040); } if (k === 40) { c.spawn('shooter', 1130, 960); c.spawn('grunt', 1100, 1010); } if (k >= 50 && k < 128) T.super(0); if (k === 128) T.fire(); const e = c.near(); if (k > 192 && e && Math.hypot(e.x - c.P.x, e.y - c.P.y) < 150 && k >= (c.mem.next || 0)) { c.P.meleeCharge = 3; c.P.facing = c.P.aim = c.to(e); T.melee(); c.mem.next = k + 17; } }, cam: (c) => c.cam.keys([[166, 700, 850, 8], [206, 560, 960, 12]]) };

// ── IV. THE CELLS: he goes up into the light of the far door; the droid comes as far as the sill
takes.cells = { ticks: 780, warm: routes('detention', [[70, 28], [186, 28], [187, 28]], []), set: (c) => { stage(400, 176, 0)(c); c.mem.d = droidIn(c); }, beat(c, k) { if (k === 330) gate('g0', 9000); const p = c.P; c.thumbs.move(k > 20 && p.x < 796 && !c.mem.up ? 0 : k > 372 ? -PI / 2 : null, 0.42); if (p.x >= 796) c.mem.up = 1; if (k === 560) go(c, [96, 28], [96, 29]); log(c, k); }, cam: (c) => c.cam.blend(c.cam.follow(c.cam.hero, { px: 10, lag: 0.5, lead: 0.15, box: [0, 96, 1216, 118] }), c.cam.still(800, 96, 10), 200, 380) };

takes.sill = { ticks: 330, warm: routes('detention', parked(172, 40), []), set: (c) => { stage(300, 1200, 0)(c); gate('g0', 1100); c.steps(20); c.mem.d = droidIn(c); }, beat(c, k) { if (k === 70) go(c, [20, 40], [20, 41]); log(c, k); }, cam: (c) => c.cam.still(780, 98, 14) };

// ── V. THE CHAMBER
/** Vader keeps his mark until he is told to do something. */
const hold = (v) => { v._moveCd = v.cooldown = v._comboT = 1e9; if (!v._activeMove || v._activeMove.phase === 'done') { v._performing = true; v._moveAnim = true; v.setVelocity(0, 0); } };
const cast = (c, id) => { const v = c.mem.v; v._performing = false; return c.gs._castBossMove(v, id); };
const duel = (x, y, hx, hy, n = 1) => (c) => { stage(hx, hy, Math.atan2(y - hy, x - hx))(c); const v = c.mem.v = c.vader(x, y, { encounter: n }); v._mechanics = []; c.gs.bossSpawnMinions = () => {}; for (let i = 0; i < 70; i++) { hold(v); c.steps(1); } v.body.reset(x, y); c.put(hx, hy, Math.atan2(y - hy, x - hx)); };
const pair = (px, w = 1) => (c) => c.cam.follow(c.cam.between([c.cam.hero, 1], [(q) => q.mem.v, w]), { px, lag: 0.5, box: [480, 300, 1120, 1320] });
takes.nave = { ticks: 900, set: (c) => { stage(800, 96, PI / 2)(c); gate('g0', 1500); }, beat(c, k) { c.thumbs.move(k > 30 && c.P.y < 1010 ? PI / 2 : null, 0.5); if (k === 552) { c.mem.v = c.vader(800, 560, { encounter: 1 }); c.mem.v._mechanics = []; c.gs.bossSpawnMinions = () => {}; } if (k >= 528 && k <= 570) W().view().setPower(k < 531 ? 0.7 : k < 534 ? 0.15 : k < 561 ? 1 : k < 564 ? 0.4 : k < 567 ? 0.8 : 0); if (c.mem.v) hold(c.mem.v); if (k === 640) c.P.facing = c.P.aim = -PI / 2; log(c, k); }, cam: (c) => c.cam.keys([[60, 800, 160, 6], [430, 800, 770, 6]]) };
takes.shove = { ticks: 260, set: duel(800, 600, 800, 940), beat(c, k) { const T = c.thumbs, v = c.mem.v; hold(v); if (k === 40) cast(c, 'forcepush'); T.aim(k > 4 && k < 46 ? c.to(v) : null); T.move(k > 50 && k < 130 ? 0.4 : null); if (k === 84) T.dash(); }, cam: pair(9, 1.1) };
takes.thrown = { ticks: 300, set: duel(520, 880, 1000, 920), beat(c, k) { const T = c.thumbs, v = c.mem.v; hold(v); if (k === 30) cast(c, 'saberthrow'); T.aim((k > 8 && k < 32) || (k > 112 && k < 146) ? c.to(v) : null); T.move(k > 58 && k < 92 ? -1.35 : k > 150 && k < 210 ? 2.2 : null, 0.9); if (k === 66) T.dash(); }, cam: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1], [(q) => q.mem.v, 1]), { px: 8, lag: 0.7, box: [480, 300, 1120, 1320] }) };
takes.clash = { ticks: 200, set: duel(740, 900, 890, 910), beat(c, k) { const T = c.thumbs, v = c.mem.v; hold(v); if (k === 12) cast(c, 'sabercombo'); const a = c.to(v); if (k === 44 || k === 66 || k === 90) { c.P.meleeCharge = 3; c.P.facing = c.P.aim = a; T.melee(); } }, cam: (c) => c.cam.still(815, 890, 15) };
takes.dark = { ticks: 300, set: duel(560, 900, 1040, 900, 3), beat(c, k) { const T = c.thumbs, v = c.mem.v; if (k === 40) { c.gs.requestLightsOut('blackout'); c.gs._lightsEndEv?.remove?.(); } hold(v); if (k === 136) cast(c, 'vanishslash'); T.aim(k > 88 && k < 118 ? c.to(v) : null); log(c, k); }, cam: pair(10) };
takes.answer = { ticks: 330, set: (c) => { duel(1010, 900, 470, 900, 3)(c); c.P.superCharge = 4; c.gs.requestLightsOut('blackout'); c.gs._lightsEndEv?.remove?.(); c.steps(40); c.spawn('grunt', 900, 810); c.spawn('shooter', 930, 990); c.spawn('grunt', 1080, 800); c.put(470, 900, 0); }, beat(c, k) { const T = c.thumbs; hold(c.mem.v); if (k >= 12 && k < 78) T.super(0); if (k === 78) T.fire(); }, cam: (c) => c.cam.keys([[70, 480, 890, 14], [112, 740, 890, 9, 'out']]) };
takes.after = { ticks: 480, set: (c) => { stage(700, 880, 0)(c); for (const e of [['grunt', 880, 800], ['shooter', 940, 960], ['shielded', 1010, 860], ['grunt', 1040, 1000]]) c.spawn(...e); c.steps(20); for (const e of c.foes()) c.kill(e, 0); c.steps(60); }, beat(c, k) { W().view().setPower([1, 1, 0.2, 0.9, 0.5, 0.15, 0][Math.max(0, Math.min(6, Math.floor((k - 60) / 4)))]); c.thumbs.move(k > 200 ? PI / 2 : null, 0.4); log(c, k); }, cam: (c) => c.cam.still(800, 890, 8) };

// ── VI. THE TITLE
takes.title = { ticks: 960, async warm(c) { paintTitle(W().built.get('hangar')); await routes('hangar', parked(132, 182), [])(c); }, set: (c) => { stage(960, 950, PI / 2)(c); for (const e of [['grunt', 660, 700], ['shooter', 1180, 640], ['shielded', 1200, 780], ['grunt', 790, 800]]) c.spawn(...e); c.steps(10); for (const e of c.foes()) c.kill(e, e.x > 900 ? 0 : PI); c.steps(30); c.mem.d = droidIn(c); }, beat(c, k) { if (k === 10) go(c, [236, 182], ...Array.from({ length: 24 }, (_, i) => [236 + (i + 1) % 2, 182])); if (k === 600) go(c, [20, 182], [20, 183]); if (k >= 600) c.thumbs.aim(PI / 2); log(c, k); },
  cam: (c) => c.cam.blend(c.cam.follow(ofDroid(c), { px: 16, lag: 0.6, lead: 0.1 }), c.cam.still(928, 700, 12), 150, 440) };

// ── VII. WHAT HE WAS: the game's own earlier builds, one pose. He stands in the middle and fires to the right.
const clear = (c) => { const B = [...c.gs.physics.world.staticBodies.entries], w = c.gs.physics.world.bounds, d = (x, y) => Math.min(...B.map((b) => Math.hypot(Math.max(b.x - x, 0, x - b.right), Math.max(b.y - y, 0, y - b.bottom))), x - w.x - 180, w.right - x - 180, y - w.y - 80, w.bottom - y - 80); let best = [c.P.x, c.P.y], q = -1e9; for (let x = w.x + 250; x < w.right - 250; x += 30) for (let y = w.y + 150; y < w.bottom - 150; y += 30) { const e = Math.min(d(x, y), d(x + 90, y), 260); if (e > q) { q = e; best = [x, y]; } } return best; };
const echo = (px, o = {}) => ({ ticks: 110, pre: o.pre ?? 30, set(c) { c.hush(); c.bare?.(); const [x, y] = o.x ? [o.x, o.y] : clear(c); c.put(x, y, 0); for (const [t, dx, dy] of o.foes || [['grunt', 400, 0]]) c.spawn(t, x + dx, y + dy); }, beat(c, k) { c.thumbs.aim(o.held || k % 22 < 15 ? 0 : null); }, cam: (c) => c.cam.follow(c.cam.hero, { px, lag: 0.05 }) });
takes.echo1 = echo(26); takes.echo2 = echo(26); takes.echo3 = echo(26); takes.echo4 = echo(22); takes.echo5 = echo(22); takes.echo6 = echo(20, { x: 470, y: 900 }); takes.echo7 = echo(18, { x: 470, y: 900, held: 1 });

// ── THE VERTICAL CUT: the same takes tick for tick, framed again for a phone held upright (film/vertical.json). Height is depth here, so he looks up at what he faces.
const upright = (name, cam) => { takes[name].cam = { wide: takes[name].cam, tall: cam }; };
upright('first', (c) => c.cam.still(846, 676, 14));
upright('run', (c) => c.cam.follow(c.cam.hero, { px: 8, lag: 0.5, dx: 120, dy: -30, box: [300, 480, 1300, 800] }));
upright('hammer', (c) => c.cam.follow(c.cam.between([c.cam.hero, 1], [(q) => q.mem.n, 1]), { px: 8, lag: 0.45, dy: -20, box: [300, 480, 1300, 1400] }));
upright('chain', (c) => c.cam.keys([[44, 740, 690, 8], [90, 610, 684, 12]]));
upright('nave', (c) => c.cam.keys([[60, 800, 480, 8], [430, 800, 800, 8]]));
upright('shove', (c) => c.cam.follow(c.cam.between([c.cam.hero, 1], [(q) => q.mem.v, 1.1]), { px: 10, lag: 0.5 }));
upright('dark', (c) => c.cam.still(1060, 890, 12));
upright('answer', (c) => c.cam.keys([[70, 480, 880, 14], [112, 740, 880, 7, 'out']]));
upright('title', (c) => c.cam.blend(c.cam.follow(ofDroid(c), { px: 16, lag: 0.6, lead: 0.1 }), c.cam.still(928, 700, 9), 150, 440));
