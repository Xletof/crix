// RINGS AND WARNING ZONES IN PIXEL ART (`&zones=z1`, src/zones/).
//   node tests/smoke-zones.mjs [--part=pure|same|game|moves] [--base=http://localhost:5173/] [--fault=<name>]
// pure   no browser: how a zone, a blow, a ring and a redrawn line are painted; nothing in src/zones draws from the fight's
//        random stream or keeps a timer
// same   without the flag nothing of it runs; with it a seeded fight is the same fight, tick for tick, warnings and all
// game   what is drawn: a zone is exactly the ground the game will hit; everything on whole cells, 4 px to a cell; the shipped
//        drawings unseen while the frame is drawn and back after it; nothing left over after a restart
// moves  every attack with a warning, thrown for real: its zone painted from first tick to blow, no smooth drawing on the deck
// --fault serves one of the modules with a mistake put in (see FAULTS): the part named there must then fail
import { readFileSync, readdirSync } from 'node:fs';
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { bootPage } from './diag-stuck-audit.mjs';
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `=${d}`).split('=').slice(1).join('='), part = arg('part', 'all'), base = arg('base', 'http://localhost:5173/');
let pass = 0, fail = 0; const ok = (c, name, more = '') => { if (c) pass++; else fail++; console.log(`${c ? '  ok  ' : ' FAIL '} ${name}${more !== '' ? ` — ${more}` : ''}`); return !!c; };
const on = (p) => part === 'all' || part === p, TAU = Math.PI * 2;
const LOOK = 'visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1&motion=m1&model=s1&shots=f1';
const FAULTS = {
  random: ['same', 'rings.js', 'this.stats.rings++;', 'this.stats.rings++; Math.random();'],
  flash: ['same', 'zones.js', 'return z.unseen(() => o.apply(this, a));', 'return undefined;'],
  small: ['game', 'field.js', 'if (e < 0) {', 'if (e < 2.5) {'],
  shift: ['game', 'zones.js', 'near(t.shape.x) + F.x', 'near(t.shape.x) + F.x + 3'],
  keep: ['game', 'layer.js', 'for (const o of this.undo) o.visible = true;', ''],
  leak: ['game', 'layer.js', "ge.off('prerender', draw); ge.off('postrender', back);", ''],
  smooth: ['moves', 'layer.js', '&& (g.depth < FLOOR', '&& (g.depth < 8'],
}, fault = FAULTS[arg('fault', '')];

if (on('pure')) {
  const { makeField, paintZone, paintFlash, rampOf } = await import('../src/zones/field.js'), { read, lay, boxOf } = await import('../src/zones/cells.js');
  const SH = { small: { kind: 'circle', r: 78 }, big: { kind: 'circle', r: 260 }, cut: { kind: 'cone', len: 130, spreadDeg: 110, angle: 0.7 }, fan: { kind: 'cone', len: 520, spreadDeg: 90, angle: -2.4 }, lane: { kind: 'lane', len: 400, width: 88, angle: 2.9 } };
  const paint = (F, t, ms = t * 900, safe = false, col = 0xff3030) => { const px = new Uint32Array(F.w * F.h); paintZone(px, F.w, F, rampOf(col, 0xff2020, safe), t, ms, { in: false, speed: 0.5 }); return px; }, A = (v) => v >>> 24, rgb = (v) => [v & 255, (v >> 8) & 255, (v >> 16) & 255], light = (v) => { const [r, g, b] = rgb(v); return 0.3 * r + 0.59 * g + 0.11 * b; };
  for (const [k, s] of Object.entries(SH)) {
    const F = makeField(s), edge = [...F.at].filter((_, i) => F.E[i] < 1), first = paint(F, 0), mid = paint(F, 0.5), end = paint(F, 1);
    ok([first, mid, end].every((p) => edge.every((o) => A(p[o]) === 255)) && [...F.cut].every((o) => A(mid[o]) > 150 && light(mid[o]) < 20), `${k}: its edge is whole from the first tick, on a dark cut all round`, `${edge.length} cells`);
    const behind = (p, t) => [...F.at].filter((o, i) => F.E[i] > 3 && F.D[i] < F.R * t - 2), ahead = (t) => [...F.at].filter((o, i) => F.E[i] > 3 && F.D[i] > F.R * t + 2);
    ok(behind(mid, 0.5).every((o) => A(mid[o]) > 140) && ahead(0.5).filter((o) => A(mid[o])).length < ahead(0.5).length * 0.45, `${k}: solid where the blow has been, the deck still seen ahead of it`);
    const got = [0.2, 0.4, 0.6, 0.8, 0.98].map((t) => { const p = paint(F, t); return [...F.at].filter((o, i) => F.E[i] > 3 && A(p[o]) > 140 && !(A(p[o]) < 220 && F.D[i] > F.R * t)).length; }); ok(got.every((n, i) => !i || n > got[i - 1]), `${k}: the heat only ever moves forward`, got.join(' '));
    const a = paint(F, 0.3, 270), b = paint(F, 0.3, 330); ok(a.some((v, i) => v !== b[i]), `${k}: the arrowheads run`);
    // the blow: three pictures, inside the zone, never a screen of white
    const fl = [0.1, 0.5, 0.9].map((u) => { const p = new Uint32Array(F.w * F.h); paintFlash(p, F.w, F, rampOf(0xff3030, 0xff2020, false), u); return p; }), inside = new Set(F.at), lit = fl.map((p) => p.filter((v) => v).length / F.at.length), white = fl.map((p) => p.filter((v) => light(v) > 215).length / F.at.length);
    ok(fl.every((p) => p.every((v, o) => !v || inside.has(o))) && lit[0] > lit[1] && lit[1] > lit[2] && lit[2] < 0.12, `${k}: the blow stays inside the zone and clears off`, lit.map((v) => v.toFixed(2)).join(' ')); ok(white[0] < (F.at.length > 4000 ? 0.4 : 0.8) && white[1] < 0.25, `${k}: and is not a sheet of white`, white.map((v) => v.toFixed(2)).join(' '));
  }
  { const F = makeField(SH.small), g = paint(F, 0.6, 500, true, 0x40ff90), hot = [...F.at].filter((o) => A(g[o]) > 140).map((o) => rgb(g[o])); ok(hot.every(([r, gg]) => gg >= r), 'a safe zone has no red in it'); const pale = makeField(SH.lane), p = paint(pale, 0.1, 90, false, 0x9ab8d8); ok([...pale.at].some((o, i) => pale.E[i] >= 1 && pale.E[i] < 2 && rgb(p[o])[0] > rgb(p[o])[2] + 60), 'a pale attacker still has the red of danger inside its edge'); }
  // a smooth drawing, redrawn
  const g = { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 }, cells = (b, over = {}) => { const L = read({ ...g, ...over, commandBuffer: b }), B = boxOf(L), px = new Uint32Array(B[2] * B[3]); lay(L, px, B[2], B[3], B[0], B[1], 1); const o = []; px.forEach((v, i) => { if (v) o.push([B[0] + (i % B[2]), B[1] + Math.floor(i / B[2]), v]); }); return o; };
  const ring = (w, a = 1) => [6, w, 0xff0000, a, 1, 0, 0, 0, 100, 0, TAU, false, 0, 9], c = cells(ring(3)); ok(c.length > 130 && c.every(([x, y]) => Math.abs(Math.hypot(x + 0.5, y + 0.5) - 25) < 1.1), 'a ring drawn 100 px wide is a ring of cells there, one cell thick', `${c.length} cells`);
  const dots = cells(ring(1, 0.3)); ok(dots.length > c.length * 0.15 && dots.length < c.length * 0.75, 'a hairline is a row of dots', `${dots.length} of ${c.length}`);
  const big = cells(ring(3), { x: 40, y: -20, scaleX: 1.5, scaleY: 1.5 }); ok(big.every(([x, y]) => Math.abs(Math.hypot(x + 0.5 - 10, y + 0.5 + 5) - 37.5) < 1.5), 'it follows where the drawing is moved and how it is scaled');
  const disc = cells([7, 0x00ff00, 0.5, 1, 0, 0, 0, 80, 0, TAU, false, 0, 8]), full = cells([7, 0x00ff00, 1, 1, 0, 0, 0, 80, 0, TAU, false, 0, 8]); ok(Math.abs(full.length / (Math.PI * 400) - 1) < 0.05 && disc.every(([, , v]) => [63, 64, 127, 128, 191].includes(v >>> 24)), 'a disc fills its circle; a faded one is steps, not a blur', `${full.length} cells`);
  ok(cells([7, 0xffffff, 1, 3, 1, 1, 1, 1]).length === 1, 'smaller than a cell is still a cell'); ok(cells([14, 16, 40, 0, 18, Math.PI / 2, 7, 0xffffff, 1, 3, 0, 0, 40, 8, 15, 3, 0, 0, 4, 4]).every(([x, y]) => (x >= 7 && x <= 10 && y >= 0 && y < 10) || (x === 0 && y === 0)), 'it keeps to a saved, moved and turned pen');
  const src = readdirSync('src/zones').map((f) => [f, readFileSync(`src/zones/${f}`, 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')]);
  ok(src.every(([, t]) => !/Math\.random|Date\.now|setTimeout|delayedCall|addEvent|tweens|\.setCircle|\.setVelocity|\.kill\(|Phaser\.Math\.(Between|FloatBetween|RND)/.test(t)), 'src/zones: no draw from the fight, no timer, no tween, no hand on a body', src.map((q) => q[0]).join(' '));
}

const browser = part === 'pure' ? null : await chromium.launch();
const open = async (flags, q = 'room=hangar', view = { width: 360, height: 640 }) => {
  const b = fault ? { newPage: async (o) => { const p = await browser.newPage(o); await p.route(`**/src/zones/${fault[1]}*`, async (r) => { const res = await r.fetch(), t = await res.text(); if (!t.includes(fault[2])) { console.error('fault: text not found'); process.exit(2); } await r.fulfill({ response: res, body: t.replace(fault[2], fault[3]) }); }); return p; } } : browser;
  const p = await bootPage(b, { base, flags: `nodlg=1&${flags}`, baseline: null, q, viewport: view }); await p.evaluate(() => { window.__headless = true; const gs = window.__gs, ev = gs.game.events; window.__look = (fn) => { ev.emit('prerender'); const r = fn(gs.children.list.filter((o) => o.visible)); ev.emit('postrender'); return r; };
    window.__nem = async (dx, dy) => { const { rollNemesis } = await import('/src/data/nemesis.js'), P = gs.player; gs._spawnMiniBoss(rollNemesis(9, { base: 'shooter', traits: ['armored', 'swift'] })); const e = gs.enemies.getChildren().filter((q) => q._nemesis).pop(); e.body.reset(P.x + dx, P.y + dy); e._summonT = e._moveCd = e.fireCd = 1e9; e.hp = e.hpMax = 1e6; return e; }; });
  return p;
};

if (on('same')) {
  const run = async (flags) => { const p = await open(flags); const r = await p.evaluate(async () => { const gs = window.__gs, { ROOMS } = await import('/src/data/rooms.js'); (await window.__mod(/systems\/debug\.js/)).setGodMode(false); window.__seed(977); gs._roomModifier = null; gs.loadRoom(ROOMS[0]); window.__adv(3); const P = gs.player, log = [], kinds = {}; let hits = 0;
    P.body.reset(640, 700); window.__adv(40); const N = ['slidesmash', 'mortar', 'sweepbarrage', 'baitslam', 'minefield', 'charge'], B = ['forcepush', 'sabercombo', 'forcepull', 'vanishslash'], n = await window.__nem(200, -90); gs.arenaActive = true;
    for (let i = 0; i < 300; i++) {
      if (i % 60 === 0) ['grunt', 'shooter', 'sniper', 'shielded'].forEach((t, j) => { const e = gs.spawnEnemyAt(t, P.x + Math.cos(j * 1.6 + i) * 250, P.y + Math.sin(j * 1.6 + i) * 230, { behavior: 'swarm', alerted: true }); if (e) e.hp = e.hpMax = 900; });
      if (i % 40 === 5 && n.active) { n._performing = false; gs._castNemesisMove(n, N[(i / 40) | 0]); } if (i === 100) gs.spawnBoss(); if (gs.boss?.alive && i > 110 && i % 45 === 20) gs._castBossMove(gs.boss, B[((i - 110) / 45) | 0]); if (i === 60) gs.spawnChampion(P.x + 220, P.y - 220); if (i % 70 === 30) gs.spawnAtGate('grunt');
      const hp = P.hp; if (i % 3 === 0) gs.events.emit('player-fire', P.aim); P.aiming = i % 50 < 20; window.__adv(4); if (P.hp < hp) hits++; P.hp = Math.max(P.hp, P.hpMax * 0.7);
      let h = (window.__draws * 31 + Math.round(P.x * 64) + Math.round(P.y * 64) * 3 + Math.round(P.hp * 4)) % 1e9; for (const e of [gs.boss, ...gs.enemies.getChildren()]) if (e) h = (h * 31 + Math.round(e.x * 64) + Math.round(e.y * 64) * 7 + Math.round((e.hp || 0) * 4)) % 1e9;
      for (const t of gs._telegraphs || []) { kinds[t.shape.kind] = (kinds[t.shape.kind] || 0) + 1; h = (h * 33 + Math.round(t.elapsed * 8) + Math.round(t.shape.x * 64) + (t.committed ? 5 : 0) + (t.gfx.visible ? 1 : 0)) % 1e9; } log.push(h);
    }
    return { log, kinds, hits, on: !!window.__crixZones, objs: gs.children.list.filter((o) => String(o.name).startsWith('z1-')).length, tex: Object.keys(gs.textures.list).filter((k) => k.startsWith('z1')).length, st: window.__crixZones?.layer.zones.stats }; }); await p.close(); return r; };
  await Promise.all([['with the full look', `${LOOK}&`], ['on the shipped game', '']].map(async ([name, f]) => { const [a, b] = await Promise.all([run(f), run(`${f}zones=z1`)]), at = a.log.findIndex((v, i) => v !== b.log[i]);
    ok(at < 0, `${name}: the seeded fight is the same fight, warnings and all`, at < 0 ? `1200 ticks; zones alive by kind ${JSON.stringify(a.kinds)}; he was hit in ${a.hits}` : `differs at tick ${at * 4}`); ok(Object.keys(a.kinds).length === 3 && a.hits > 3, `${name}: and it had every kind of zone in it, and hits`); ok(!a.on && !a.objs && !a.tex, `${name}: without the flag not one object or texture of it exists`); ok(b.on && b.st.zones >= 8 && b.st.blows >= 5, `${name}: with it the zones were painted`, JSON.stringify(b.st)); }));
}

if (on('game')) {
  const errs = [], p = await open(`${LOOK}&zones=z1`); p.on('pageerror', (e) => errs.push(e.message));
  // the zone against the game's own hit test, at odd places and angles
  const z = await p.evaluate(async () => { const gs = window.__gs, P = gs.player, L = window.__crixZones.layer, out = []; gs._spawnQueue = []; P.takeDamage = () => {};
    const S = []; for (let i = 0; i < 24; i++) { const x = P.x + 13.7 * i - 90, y = P.y - 7.3 * i + 40, a = i * 1.31; S.push(i % 3 === 0 ? { kind: 'circle', x, y, r: 60 + 9 * i } : i % 3 === 1 ? { kind: 'cone', x, y, len: 120 + 14 * i, spreadDeg: 40 + 3 * i, angle: a } : { kind: 'lane', x, y, len: 180 + 11 * i, width: 50 + 3 * i, angle: a }); }
    for (const s of S) { const t = gs.spawnTelegraph(s, { windupMs: 600, color: 0xff3030 }), r = { kind: s.kind, miss: 0, over: 0, far: 0, n: 0, hid: true, back: true, grid: true }; window.__adv(6);
      window.__look(() => { if (t.gfx.visible || t.fillGfx?.visible) r.hid = false; const im = gs.children.list.find((o) => o.name === 'z1-zone' && o.visible), q = L.slots.all.find((o) => o.im === im); if (!im) { r.n = -1; return; } r.depth = im.depth; if (im.rotation || im.scaleX !== 4 || im.scaleY !== 4 || im.x % 4 || im.y % 4) r.grid = false;
        const F = L.zones._field(t), inside = new Set(F.at); // how far a painted cell lies out of the zone, and an unpainted one in it
        const off = (x, y) => { let best = 99; for (let k = 0; k < 16; k++) for (const d of [3, 6, 9]) if (t.contains(x + Math.cos(k * 0.3927) * d, y + Math.sin(k * 0.3927) * d) !== t.contains(x, y)) best = Math.min(best, d); return best; };
        for (let j = 0; j < F.h; j++) for (let i = 0; i < F.w; i++) { const x = im.x + i * 4 + 2, y = im.y + j * 4 + 2, there = inside.has(j * F.w + i), real = t.contains(x, y); if (there) r.n++; if (there !== real) { if (off(x, y) > 6) r.far++; there ? r.over++ : r.miss++; } } });
      if (!t.gfx.visible) r.back = false; t.destroy(); window.__adv(2); out.push(r); }
    return out; });
  for (const k of ['circle', 'cone', 'lane']) { const q = z.filter((r) => r.kind === k); ok(q.every((r) => r.n > 100 && r.far === 0), `${k}: the painted ground is the ground that will be hit, to within a cell and a half`, q.map((r) => `${r.n}${r.far ? `(${r.far} wrong)` : ''}`).join(' ')); }
  ok(z.every((r) => r.grid && r.depth === 12), 'upright, 4 px to a cell, on whole cells, under every body'); ok(z.every((r) => r.hid && r.back), 'the shipped drawing is unseen while the frame is drawn and back after it');
  // rings
  const r = await p.evaluate(async () => { const gs = window.__gs, P = gs.player, L = window.__crixZones.layer, o = { hid: true, back: true, grid: true, feet: [], kinds: new Set() }; for (const e of gs.enemies.getChildren().slice()) gs._destroyEnemyFully(e);
    ['grunt', 'shooter', 'sniper', 'shielded', 'bomber', 'swarmling'].forEach((t, i) => { const e = gs.spawnEnemyAt(t, P.x - 130 + 52 * i, P.y - 120, { alerted: true }); if (i < 2) gs._makeElite?.(e); }); await window.__nem(110, 120); gs.spawnChampion(P.x - 120, P.y + 130); window.__adv(30); const all = gs.enemies.getChildren().filter((e) => e.active && e.threatRing?.visible); o.n = all.length;
    window.__look((v) => { const im = v.filter((q) => q.name === 'z1-ring' && q.frame.name === 'r0'); o.im = im.length; o.hero = im.some((q) => /hero/.test(q.texture.key)); for (const q of im) { o.kinds.add(q.texture.key.split('-')[2].split('/')[0]); if (q.scaleX !== 4 || q.rotation || q.x % 4 || q.y % 4) o.grid = false; } if (all.some((e) => e.threatRing.visible) || P.glowRing.visible) o.hid = false; for (const e of all) { const f = L.rings.feet(e), q = im.find((m) => Math.abs(m.x + m.width * 2 - e.x) < 7 && Math.abs(m.y + m.height * 2 - f) < 12); o.feet.push(!!q && q.depth < e.depth); } });
    if (all.some((e) => !e.threatRing.visible) || !P.glowRing.visible) o.back = false; o.kinds = [...o.kinds].sort(); return o; });
  ok(r.im === r.n + 1 && r.hero, 'a ring for every fighter who has one, and his', `${r.n} and the hero`); ok(r.feet.every(Boolean), 'at the soles of their boots, under their bodies'); ok(r.kinds.join() === 'champ,elite,foe,hero,nem', 'the ranks are told apart', r.kinds.join(' ')); ok(r.hid && r.back && r.grid, 'on the grid, the shipped rings unseen and given back');
  // his marks: the magazine, the lock, the Super's aim
  const m = await p.evaluate(async () => { const gs = window.__gs, P = gs.player, { PLAYER } = await import('/src/config.js'), o = {}, up = () => { P.aiming = true; }; gs.events.on('update', up); P.ammoTimers.push(PLAYER.ammoReloadMs); window.__adv(5); const vec = (v) => v.filter((q) => q.type === 'Graphics' && q.name === 'z1-cells').length; window.__look((v) => { o.lock = gs.lockGfx.commandBuffer.length > 0 && !gs.lockGfx.visible; o.load = gs.reloadGfx.commandBuffer.length > 0 && !gs.reloadGfx.visible; o.cells = vec(v); }); o.back = gs.lockGfx.visible && gs.reloadGfx.visible;
    gs.events.off('update', up); P.superCharge = PLAYER.superHitsToCharge; const s = () => { P.superAiming = true; P.superAim = 0.4; }; gs.events.on('update', s); window.__adv(6); s(); gs.drawAimCone(); window.__look((v) => { o.aim = !gs.aimGraphics.visible && v.some((q) => q.name === 'z1-copy' && q.width * 4 > 400); }); gs.events.off('update', s); P.superAiming = P.aiming = false; window.__adv(4); return o; });
  ok(m.lock && m.load && m.cells >= 2 && m.back, 'the lock and the magazine are drawn on the deck', JSON.stringify(m)); ok(m.aim, 'the Super’s aim is drawn in cells');
  // the mark at a gate, then a long fight, then new runs
  const e = await p.evaluate(async () => { const gs = window.__gs, L = window.__crixZones.layer, P = gs.player, o = {}; gs.arenaActive = true; gs.spawnAtGate('grunt'); window.__adv(8); const g = gs.children.list.find((q) => q.type === 'Graphics' && q.depth === 6 && !/^z1/.test(q.name)); window.__look(() => { o.gate = !!g && !g.visible && L.gates.live.length === 1; }); o.gback = g.visible; window.__adv(60); window.__look(() => 0); o.gone = L.gates.live.length;
    const n = gs.enemies.getChildren().find((q) => q._nemesis && q.active); for (let i = 0; i < 24; i++) { n._performing = false; gs._castNemesisMove(n, ['mortar', 'minefield', 'baitslam', 'charge'][i % 4]); for (let k = 0; k < 14; k++) { window.__adv(5); window.__look(() => 0); } } o.slots = L.slots.all.length; o.copies = L.copies.all.length; o.gs = L.gs.length; o.ims = L.rings.ims.length; o.fields = L.zones.fields.size; o.tel = gs._telegraphs.length; window.__adv(260); window.__look(() => 0); o.live = L.zones.live.size; o.busy = L.slots.all.filter((q) => q.busy).length;
    const G = window.game, mine = () => gs.children.list.filter((q) => String(q.name).startsWith('z1-')).length, tex = () => Object.keys(gs.textures.list).filter((k) => /^z1-(zone|copy)/.test(k)).length, ears = () => G.events.listenerCount('prerender') + G.events.listenerCount('postrender'), tick = () => { window.__adv(30); window.__look(() => 0); };
    for (let k = 0; k < 2; k++) { gs.scene.start('Game', { mode: 'endless', seed: 5 + k }); tick(); } const a = [mine(), tex(), ears()]; for (let k = 0; k < 3; k++) { gs.scene.start('Game', { mode: 'endless', seed: 9 }); tick(); } o.a = a; o.b = [mine(), tex(), ears()]; o.fresh = window.__crixZones.layer !== L; o.dead = L.slots.all.length + L.copies.all.length + L.rings.ims.length + L.gs.length;
    const { Telegraph } = await import('/src/systems/Telegraph.js'); o.seams = String(Telegraph.prototype._flash).length; return o; });
  ok(e.gate && e.gback && e.gone === 0, 'the mark at a gate: drawn in place of the shipped one, and gone with it'); ok(e.slots <= 24 && e.copies <= 24 && e.gs <= 16 && e.ims <= 60 && e.fields <= 41, 'its pools stay small after two dozen attacks', JSON.stringify([e.slots, e.copies, e.gs, e.ims, e.fields])); ok(e.live === 0 && e.busy === 0, 'every zone gives its picture back');
  ok(e.fresh && e.dead === 0 && Math.abs(e.a[0] - e.b[0]) < 12 && e.b[1] <= e.a[1] + 6 && e.a[2] === e.b[2], 'five new runs leave one layer and nothing of the old ones', JSON.stringify([e.a, e.b])); ok(!errs.length, 'no errors', errs.slice(0, 2).join(' ')); await p.close();
}

if (on('moves')) {
  const N = ['charge', 'blink', 'baitslam', 'slidesmash', 'tripledash', 'mortar', 'minefield', 'chaindet', 'plantsnipe', 'sweepbarrage', 'suppress', 'spiral', 'rite'], B = ['sabercombo', 'saberthrow', 'forcepull', 'vanishslash', 'forcepush'], errs = [];
  const go = async (list, boss) => { const p = await open(`${LOOK}&zones=z1`); p.on('pageerror', (e) => errs.push(e.message)); const r = await p.evaluate(async ([list, boss]) => { const gs = window.__gs, P = gs.player, L = window.__crixZones.layer, out = {}; gs._spawnQueue = []; P.takeDamage = () => {}; P.damage = () => {}; let who; if (boss) { gs.spawnBoss(); who = gs.boss; who.hp = who.hpMax = 1e6; window.__adv(40); } else who = await window.__nem(200, -80); window.__adv(30);
      for (const id of list) { for (let i = 0; i < 500 && (who._performing || gs._telegraphs?.length); i++) window.__adv(1); who.body.reset(P.x + 200, P.y - 80); who._performing = false; const o = (out[id] = { zones: 0, bare: 0, kinds: {}, smooth: {}, blows: L.zones.stats.blows, first: null }); boss ? gs._castBossMove(who, id) : gs._castNemesisMove(who, id);
        for (let i = 0; i < 190; i++) { window.__adv(1); const T = (gs._telegraphs || []).filter((t) => !t.dead); window.__look((v) => { if (T.length) { o.zones++; for (const t of T) o.kinds[t.shape.kind] = 1; if (v.filter((q) => q.name === 'z1-zone').length < T.length) o.bare++; }
          for (const g of v) if (g.type === 'Graphics' && g.commandBuffer.length && g.alpha > 0.02 && g.depth < 60 && g !== gs.visionGraphics && !/^(m1|f1|z1)-/.test(g.name)) o.smooth[`${g.depth}/${g.name}`] = 1; }); } o.blows = L.zones.stats.blows - o.blows; }
      return out; }, [list, boss]); await p.close(); return r; };
  const got = Object.assign({}, ...(await Promise.all([go(N.slice(0, 5)), go(N.slice(5, 9)), go(N.slice(9)), go(B, true)])));
  for (const [id, o] of Object.entries(got)) ok(o.bare === 0 && !Object.keys(o.smooth).length, `${id}: every tick of its warning is painted and nothing smooth is on the deck`, `${o.zones} ticks of ${Object.keys(o.kinds).join('+') || 'no zone'}, ${o.blows} blows${Object.keys(o.smooth).length ? `, SMOOTH ${Object.keys(o.smooth).join(' ')}` : ''}`);
  ok(Object.values(got).filter((o) => o.zones > 10 && o.blows > 0).length >= 13, 'and most of them did throw a zone', Object.entries(got).filter(([, o]) => !o.zones).map(([k]) => k).join(' ') + ' have none'); ok(!errs.length, 'no errors', errs.slice(0, 2).join(' '));
}
await browser?.close();
console.log(`\nsmoke-zones (${part}${fault ? `, fault ${arg('fault', '')}` : ''}): ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
