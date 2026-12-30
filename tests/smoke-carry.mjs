// THE STREAM RIDES WITH HIM (`&carry=c1`, src/systems/carry.js) AND HIS GUN MOVES WITH HIS STRIDE (`&motion=m1`).
//   node tests/smoke-carry.mjs [--part=pure|same|stream|walls|gun] [--base=http://localhost:5173/] [--prev=<previous build>] [--fault=<name>]
// pure    no browser: the gun's ride and the hands on it, frame by frame; nothing draws from the fight or keeps a timer
// same    without the flag nothing of it is installed. With --prev: a seeded fight is that build's fight, tick for tick
// stream  the gap between rounds however he runs, no round passing another, reach, hit circle, auto-aim, and what is not touched
// walls   the fastest round does not step over the thinnest wall; running into a wall adds nothing; new runs leave nothing behind
// gun     the gun as drawn: rides the stride in every view, hangs low when he is not shooting, up at once, home when he stands;
//         every round leaves the barrel where the barrel is and flies the line he aimed
// --fault serves one of the modules with a mistake put in (see FAULTS): the part named there must then fail
import { readFileSync } from 'node:fs';
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { bootPage } from './diag-stuck-audit.mjs';
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `=${d}`).split('=').slice(1).join('='), part = arg('part', 'all'), base = arg('base', 'http://localhost:5173/'), prev = arg('prev', '');
let pass = 0, fail = 0; const ok = (c, name, more = '') => { if (c) pass++; else fail++; console.log(`${c ? '  ok  ' : ' FAIL '} ${name}${more !== '' ? ` — ${more}` : ''}`); return !!c; };
const on = (p) => part === 'all' || part === p;
const LOOK = 'visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1&motion=m1&model=s1&shots=f1&zones=z1';
const FAULTS = {
  birth: ['stream', 'systems/carry.js', 'const u = this.speedOf(r.speed, r.ux, r.uy);', 'const u = (r.u ??= this.speedOf(r.speed, r.ux, r.uy));'],   // his speed only once, as the round leaves
  late: ['stream', 'systems/carry.js', 'me.firing = false; me.adopt(); me.push();', 'me.firing = false;'],                                       // the first step at the old speed
  lead: ['stream', 'systems/carry.js', 'return me.speedOf(own, Math.cos(a), Math.sin(a));', 'return own;'],            // the speed a round used to have
  drift: ['stream', 'systems/carry.js', 'b.body.velocity.set(r.ux * u, r.uy * u);', 'b.body.velocity.set(r.ux * r.speed + this.vx, r.uy * r.speed + this.vy);'],
  thin: ['walls', 'systems/carry.js', 'if (best <= 1) {', 'if (best <= -1) {'],
  leak: ['walls', 'systems/carry.js', 'for (const f of this.off.splice(0).reverse()) f();', ''],
  still: ['gun', 'systems/m1RunPoses.js', 'const RIDE_Y = [-1, -1, 0, -1, -2, -1, 1, 0]', 'const RIDE_Y = [0, 0, 0, 0, 0, 0, 0, 0]'],
  aim: ['gun', 'systems/m1Motion.js', 'to = run && !hot ? 1 : 0', 'to = run ? 1 : 0'],
  join: ['gun', 'shots/hero.js', 'if (!tip) return 0;', 'return 0;'],
  line: ['gun', 'shots/hero.js', 'Phaser.Math.Clamp(1 - d / JOIN, 0, 1)', '1'],
}, fault = FAULTS[arg('fault', '')];

if (on('pure')) {
  const { RUN, gunRide, gunTip } = await import('../src/systems/m1RunPoses.js'), K = [0, 1, 2, 3, 4, 5, 6, 7], span = (a) => Math.max(...a) - Math.min(...a);
  for (const v of ['side', 'down', 'front', 'up', 'back']) {
    const g = K.map((k) => gunRide(v, k)), tip = K.map((k) => gunTip(v, k)), step = K.map((k) => Math.abs(g[(k + 1) % 8][1] - g[k][1]));
    ok(span(g.map((q) => q[1])) === 3 && span(g.map((q) => q[0])) === 2 && span(tip) === 2 && Math.max(...step) <= 2, `${v}: the gun rides 3 cells up and down and 2 across, its muzzle 2 steps, and never jumps`, g.map((q) => q.join()).join(' '));
    const down = K.filter((k) => g[k][1] > g[(k + 7) % 8][1] && g[k][1] >= g[(k + 1) % 8][1]); ok(down.length === 2, `${v}: it drops twice in a stride, once for each foot`, down.join(' '));
    const off = []; for (const d of K) for (const gun of [false, true]) { const at = K.map((k) => { const o = RUN(v, d, k, gun), h = o.hand || (o.arms && [o.arms.rhx, o.arms.rhy]); return h && (v === 'back' ? null : [h[0] - g[k][0], h[1] - g[k][1]].join()); }).filter(Boolean); if (new Set(at).size > 1) off.push(`${d}${gun ? 'g' : ''}: ${at.join(' ')}`); }
    ok(!off.length, `${v}: his hand stays on it, whichever way he runs`, off.slice(0, 2).join(' | '));
  }
  const src = readFileSync('src/systems/carry.js', 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  ok(!/Math\.random|Date\.now|setTimeout|delayedCall|addEvent|tweens|setScale|setCircle|\.damage|\.kill\(/.test(src), 'carry.js: no draw from the fight, no timer, no hand on a hit circle or a round’s damage');
}

const browser = part === 'pure' ? null : await chromium.launch();
const open = async (flags, at = base, q = 'room=hangar') => {
  const b = fault ? { newPage: async (o) => { const p = await browser.newPage(o); await p.route(`**/src/${fault[1]}*`, async (r) => { const res = await r.fetch(), t = await res.text(); if (!t.includes(fault[2])) { console.error('fault: text not found'); process.exit(2); } await r.fulfill({ response: res, body: t.replace(fault[2], fault[3]) }); }); return p; } } : browser;
  const p = await bootPage(b, { base: at, flags: `nodlg=1&${flags}`, baseline: null, q, viewport: { width: 360, height: 640 } }); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  await p.evaluate(async () => { window.__headless = true; const gs = window.__gs, { ROOMS } = await import('/src/data/rooms.js'); gs._roomModifier = null; gs.loadRoom(ROOMS.find((x) => x.id === 'hangar')); window.__adv(200);
    const P = gs.player, hud = gs.game.scene.getScene('HUD'); window.__cx = gs.roomSpec.bounds.w / 2; window.__cy = gs.roomSpec.bounds.h / 2; window.__B2 = !!gs._b2;
    window.__open = () => { P.damage = P.takeDamage = () => {}; for (const w of gs.walls.getChildren()) if (w.body.width < 400 && w.body.height < 400) { w.body.enable = false; w.active = false; } };
    window.__clear = () => { gs._spawnQueue = []; for (const e of gs.enemies.getChildren().slice()) gs._destroyEnemyFully(e); for (const g of gs.hostileBullets) for (const q of g.getChildren()) if (q.active) q.kill(); };
    /** Nobody but him: a wave that was already on its way still arrives, and auto-aim turns to it. */
    window.__lone = (e) => { gs._spawnQueue = []; for (const o of gs.enemies.getChildren().slice()) if (o !== e) gs._destroyEnemyFully(o); };
    window.__rounds = () => [...gs.playerBullets.getChildren(), ...gs.playerRifleBullets.getChildren()].filter((q) => q.active);
    /** One tick with the thumbs where they are said to be. `aim` null: not shooting. */
    window.__tick = (mx, my, aim, dash) => { if (gs._b2) { gs._b2.state.mag = 40; gs._b2.state.reloadLeft = 0; } else P.ammo = 6; P.setMoveInput({ x: mx, y: my, force: mx || my ? 1 : 0 }); if (dash != null) P.tryDash(dash); const f = hud.fireStick; f.active = aim != null; f.vec = aim != null ? { x: Math.cos(aim), y: Math.sin(aim), force: 1 } : { x: 0, y: 0, force: 0 }; P.aiming = aim != null; if (aim != null) P.aim = aim; window.__t = (window.__t || 0) + 1; if (!gs._b2 && aim != null && window.__t % 12 === 0) P.tryFire(aim); window.__adv(1); };
  });
  return p;
};
const shut = async (p) => { const e = p.errs; await p.close(); return e; };

if (on('same')) {
  const run = async (flags, at) => { const p = await open(flags, at), r = await p.evaluate(async () => { const gs = window.__gs, P = gs.player, log = []; (await window.__mod(/systems\/debug\.js/)).setGodMode(false); window.__seed(4711); gs.arenaActive = true; P.body.reset(window.__cx, window.__cy); window.__adv(5);
      for (let i = 0; i < 260; i++) { if (i % 52 === 0) ['grunt', 'shooter', 'shielded'].forEach((t, j) => gs.spawnEnemyAt(t, P.x + Math.cos(j * 2 + i) * 260, P.y + Math.sin(j * 2 + i) * 240, { behavior: 'swarm', alerted: true }));
        const a = (i / 40) % 6.28; for (let k = 0; k < 4; k++) window.__tick(Math.cos(a), Math.sin(a), i % 26 < 18 ? a * 1.7 : null, i % 60 === 40 && !k ? a : null); P.hp = Math.max(P.hp, P.hpMax * 0.7);
        let h = (window.__draws * 31 + Math.round(P.x * 64) + Math.round(P.y * 64) * 3 + Math.round(P.hp * 4)) % 1e9; for (const e of [...gs.enemies.getChildren(), ...window.__rounds()]) h = (h * 31 + Math.round(e.x * 64) + Math.round(e.y * 64) * 7 + Math.round((e.hp || 0) * 4)) % 1e9; log.push(h); }
      return { log, on: !!window.__crixCarry || !!gs.__c1armed, kd: gs._b2 ? Object.getOwnPropertyDescriptor(gs._b2.K, 'speed') : { value: 0 }, own: Object.prototype.hasOwnProperty.call(gs, 'firePlayerRifle') }; }); r.errs = await shut(p); return r; };
  await Promise.all([['the full look', LOOK], ['the shipped game', '']].map(async ([name, f]) => { const [a, b] = await Promise.all([run(f, base), prev ? run(f, prev) : null]);
    ok(!a.on && 'value' in a.kd && !a.errs.length, `${name}: without the flag nothing of it is there`, a.errs.join(' '));
    if (b) { const at = a.log.findIndex((v, i) => v !== b.log[i]); ok(at < 0, `${name}: the seeded fight is the previous build’s, tick for tick, gun and all`, at < 0 ? `${a.log.length * 4} ticks` : `differs at tick ${at * 4}`); } }));
}

if (on('stream')) {
  const gaps = async (flags) => { const p = await open(flags); const r = await p.evaluate(() => { const gs = window.__gs, P = gs.player, out = {}, { __cx: X, __cy: Y } = window; window.__open();
      const run = (name, move, aim, ticks, x0 = X) => { window.__clear(); for (const q of window.__rounds()) q.kill(); P.body.reset(x0, Y); window.__adv(40); const G = [], c = Math.cos(aim), s = Math.sin(aim), last = new Map(); let passed = 0, off = 0;
        for (let i = 0; i < ticks; i++) { window.__clear(); const [mx, my, d] = move(i), px = P.x, py = P.y; window.__tick(mx, my, aim, d);
          // (counted from tick 58: by then the rounds fired as he set off have landed)
          // where along his line, and how far to the side of the line each was fired on
          const R = window.__rounds().map((q) => ({ q, id: q, g: q._gen, d: (q.x - P.x) * c + (q.y - P.y) * s, side: q.y * Math.cos(q.rotation) - q.x * Math.sin(q.rotation) })).sort((a, b) => a.d - b.d);
          for (const r of R) { const w = last.get(r.id); if (w && w.g === r.g) off = Math.max(off, Math.abs(w.side - r.side)); last.set(r.id, w && w.g === r.g ? w : { g: r.g, side: r.side, n: window.__t }); }
          if (i > 58) for (let j = 1; j < R.length; j++) { G.push(R[j].d - R[j - 1].d); if (last.get(R[j].id).n > last.get(R[j - 1].id).n) passed++; } }
        out[name] = { lo: Math.min(...G), hi: Math.max(...G), n: G.length, passed, off }; };
      const w = Math.SQRT1_2; run('standing', () => [0, 0], 0, 90); run('running at them', () => [1, 0], 0, 100, X - 350); run('backing away', () => [-1, 0], 0, 100, X + 350); run('sideways', () => [0, 1], 0, 70); run('on a diagonal', () => [w, w], Math.PI / 4, 85, X - 250); run('back and forth', (i) => [(i / 21 | 0) % 2 ? 1 : -1, 0], 0, 170);
      run('a dash at them', (i) => [1, 0, i === 60 ? 0 : null], 0, 105, X - 420); run('a dash away', (i) => [-1, 0, i === 60 ? Math.PI : null], 0, 105, X + 420); return out; }); r.errs = await shut(p); return r; };
  const hits = async (flags) => { const p = await open(flags); const r = await p.evaluate(() => { const gs = window.__gs, P = gs.player, { __cx: X, __cy: Y } = window, out = {}; window.__open(); window.__clear(); const e = gs.spawnEnemyAt('grunt', X + 200, Y, { behavior: 'swarm', alerted: true }); let dir = 1, turns = false; e.preUpdate = function () { if (turns && this.y > Y + 170) dir = -1; if (turns && this.y < Y - 170) dir = 1; this.body?.setVelocity(0, 230 * dir); };
      // he runs 380 px at the man, or away from him, or stands; the man crosses his line, straight or turning back on himself; six passes, each from another point
      for (const t of [false, true]) for (const [n, vx, from] of [['standing', 0, 340], ['running at him', 1, 560], ['backing away', -1, 160]]) { let h = 0, sh = 0; turns = t; for (let k = 0; k < 6; k++) { dir = k % 2 ? -1 : 1; for (const q of window.__rounds()) q.kill(); P.body.reset(X + 200 - from, Y); e.body.reset(X + 200, t ? Y - 150 + k * 55 : Y - dir * (150 + k * 8)); window.__adv(12); const hit = () => h++, s0 = gs._b2.stats.shots; gs.events.on('enemy-hit', hit); for (let i = 0; i < 84; i++) { window.__lone(e); gs._b2.state.mag = 40; gs._b2.state.reloadLeft = 0; P.setMoveInput({ x: vx, y: 0, force: vx && i < 60 ? 1 : 0 }); e.hp = e.hpMax = 1e6; if (e.x !== X + 200) { e.x = X + 200; e.body.position.x = X + 200 - e.body.halfWidth; } gs.cursors.space.isDown = i < 60; window.__adv(1); } gs.events.off('enemy-hit', hit); sh += gs._b2.stats.shots - s0; } out[t ? `${n}, he turns` : n] = [h, sh]; }
      return out; }); r.errs = await shut(p); return r; };
  // where a round will pass a man crossing at 90 px/s, from the two of them as it leaves (B2 leads by 70 px at most: a faster man hides a wrong lead)
  const lead = async (flags) => { const p = await open(flags); const r = await p.evaluate(() => { const gs = window.__gs, P = gs.player, { __cx: X, __cy: Y } = window, out = {}; window.__open(); window.__clear(); const e = gs.spawnEnemyAt('grunt', X + 200, Y, { behavior: 'swarm', alerted: true }); let dir = 1; e.preUpdate = function () { this.body?.setVelocity(0, 90 * dir); };
      for (const [n, vx, from] of [['standing', 0, 400], ['running at him', 1, 600], ['backing away', -1, 160]]) { const miss = []; for (let k = 0; k < 4; k++) { dir = k % 2 ? -1 : 1; for (const q of window.__rounds()) q.kill(); P.body.reset(X + 200 - from, Y); e.body.reset(X + 200, Y - dir * 50); window.__adv(12); const seen = new Set();
          for (let i = 0; i < 60; i++) { window.__lone(e); gs._b2.state.mag = 40; gs._b2.state.reloadLeft = 0; P.setMoveInput({ x: vx, y: 0, force: vx ? 1 : 0 }); e.hp = e.hpMax = 1e6; if (e.x !== X + 200) { e.x = X + 200; e.body.position.x = X + 200 - e.body.halfWidth; } gs.cursors.space.isDown = true; window.__adv(1);
            for (const q of window.__rounds()) { const id = `${gs.playerBullets.getChildren().indexOf(q)}/${q._gen}`; if (seen.has(id)) continue; seen.add(id); if (i < 20 || gs._b2.state.target !== e) continue; const x = e.x - q.x, y = e.y - q.y, u = -q.body.velocity.x, w = 90 * dir - q.body.velocity.y, t = -(x * u + y * w) / (u * u + w * w); miss.push(Math.hypot(x + u * t, y + w * t)); } } gs.cursors.space.isDown = false; window.__adv(30); } out[n] = [Math.max(...miss), miss.length]; }
      return out; }); r.errs = await shut(p); return r; };
  // what a round is: reach, circle, scale, damage; and the fire that is not carried
  const facts = async (flags) => { const p = await open(flags); const r = await p.evaluate(async () => { const gs = window.__gs, P = gs.player, { __cx: X, __cy: Y } = window, out = {}; window.__open(); window.__clear(); P.body.reset(X - 420, Y); window.__adv(40);
      const seen = new Map(); for (let i = 0; i < 95; i++) { window.__clear(); window.__tick(1, 0, 0); for (const q of window.__rounds()) seen.set(`${q._gen}/${gs.playerBullets.getChildren().indexOf(q)}`, { r: q.body.halfWidth, sx: q.scaleX, dmg: q.damage, range: q.range, far: q.traveled }); } const S = [...seen.values()]; out.round = [...new Set(S.map((q) => [q.r, q.sx.toFixed(3), q.dmg, q.range].join('/')))].join(' '); out.far = Math.round(Math.max(...S.map((q) => q.far)));
      const sp = (g) => g.getChildren().filter((q) => q.active).map((q) => Math.round(Math.hypot(q.body.velocity.x, q.body.velocity.y))); P.body.reset(X - 300, Y); for (let i = 0; i < 30; i++) window.__tick(1, 0, null);
      for (const [k, g] of [['super', gs.playerSuperBullets], ['enemy', gs.enemyBullets]]) { g.fire(P.x + 40, P.y - 220, 0, 700, 1, 900, {}); for (let i = 0; i < 4; i++) { P.setMoveInput({ x: 1, y: 0, force: 1 }); window.__adv(1); } out[k] = sp(g).join(' '); for (const q of g.getChildren()) if (q.active) q.kill(); }
      P.body.reset(X - 300, Y); window.__adv(5); for (let i = 0; i < 30; i++) window.__tick(1, 0, null); gs.firePlayerRifle(0); out.rifle = sp(gs.playerRifleBullets).join(' '); return out; }); r.errs = await shut(p); return r; };
  const [a, b, la, lb, ha, hb, fa, fb] = await Promise.all([gaps(LOOK), gaps(`${LOOK}&carry=c1`), lead(LOOK), lead(`${LOOK}&carry=c1`), hits(LOOK), hits(`${LOOK}&carry=c1`), facts(LOOK), facts(`${LOOK}&carry=c1`)]);
  const s = (q) => `${Math.round(q.lo)} to ${Math.round(q.hi)} px`;
  for (const k of ['standing', 'running at them', 'backing away', 'sideways', 'on a diagonal']) ok(b[k].n > 40 && b[k].lo > 97 && b[k].hi < 103, `${k}: the rounds are 100 px apart, all of them`, `${s(b[k])}; without: ${s(a[k])}`);
  ok(a['running at them'].hi < 70 && a['backing away'].lo > 130, 'without the flag it is what the human saw: bunched one way, spread the other');
  ok(b['back and forth'].lo > 78 && b['back and forth'].hi < 122, 'turning back and forth: never far from it', `${s(b['back and forth'])}; without: ${s(a['back and forth'])}`);
  ok(b['a dash at them'].lo > 45 && b['a dash away'].hi < 160, 'a dash either way keeps them apart and together', `${s(b['a dash at them'])}, ${s(b['a dash away'])}; without: ${s(a['a dash at them'])}, ${s(a['a dash away'])}`);
  ok(Object.values(b).every((q) => !q.passed), 'no round ever passes the one before it'); ok(Object.values(b).every((q) => !(q.off > 1)), 'every round stays on the line it was fired on', Object.values(b).map((q) => (q.off || 0).toFixed(1)).join(' '));
  for (const k of ['standing', 'running at him', 'backing away']) ok(hb[k][1] > 30 && hb[k][0] / hb[k][1] >= ha[k][0] / ha[k][1] - 0.04, `${k}: auto-aim hits a man crossing at 230 px/s`, `${hb[k].join(' of ')}, without ${ha[k].join(' of ')}; when he keeps turning back ${hb[`${k}, he turns`].join(' of ')}, without ${ha[`${k}, he turns`].join(' of ')}`);
  for (const k of ['standing', 'running at him', 'backing away']) ok(lb[k][1] > 10 && lb[k][0] < 12, `${k}: auto-aim leads by the speed the round really has`, `at worst it would pass ${lb[k][0].toFixed(1)} px from his middle, without the flag ${la[k][0].toFixed(1)}`);
  ok(fa.round === fb.round && !fb.round.includes(' '), 'a round is the same round: circle, stretch, damage and reach', fb.round); ok(Math.abs(fa.far - fb.far) < 40, 'and dies as far from where it was fired', `${fb.far} px; without: ${fa.far}`);
  ok(fa.super === fb.super && fa.enemy === fb.enemy && fb.super && fb.enemy, 'the Super and the enemies’ fire fly as they did', `${fb.super} / ${fb.enemy}`); ok(+fb.rifle > +fa.rifle + 330 && +fb.rifle < +fa.rifle + 400, 'the rifle pickup’s rounds are carried too', `${fb.rifle}; without: ${fa.rifle}`);
  const errs = [a, b, la, lb, ha, hb, fa, fb].flatMap((q) => q.errs); ok(!errs.length, 'no errors', errs.slice(0, 2).join(' '));
}

if (on('walls')) {
  const p = await open(`${LOOK}&carry=c1`); const r = await p.evaluate(() => { const gs = window.__gs, P = gs.player, { __cx: X, __cy: Y } = window, out = { through: 0, shots: 0 }, C = window.__crixCarry; window.__open(); window.__clear();
    const w = gs.walls.getChildren().find((q) => !q.active), box = (x, y, bw, bh) => { w.active = true; w.body.enable = false; w.body.width = bw; w.body.height = bh; w.body.x = x; w.body.y = y; };
    // the narrowest thing in any room is 20 px; every offset of a 27 px step against it
    for (let k = 0; k < 27; k++) for (const q of window.__rounds()) q.kill();
    for (let k = 0; k < 27; k++) { P.body.reset(X - 300, Y); window.__adv(2); box(X + k, Y - 200, 20, 400); C.vx = 950; const real = C.step; C.step = () => {}; const b = gs.playerBullets.fire(X - 100, Y, 0, 1000, 1, 450, { owner: 'player' }) || window.__rounds().pop(); C.adopt(); C.push(); out.shots++; for (let i = 0; i < 14; i++) { C.vx = 950; C.push(); window.__adv(1); } if (b.active && b.x > X + k + 20) out.through++; for (const q of window.__rounds()) q.kill(); C.step = real; } out.caught = C.stats.thin; w.active = false;
    // pushing against the edge of the room he goes nowhere, and neither do his rounds any faster
    P.body.reset(gs.roomSpec.bounds.w - 60, Y); for (let i = 0; i < 90; i++) window.__tick(1, 0, null); out.stuck = Math.round(C.vx); out.px = Math.round(P.body.velocity.x);
    const G = gs.game, K0 = gs._b2.K, ears = () => ['update', 'postupdate'].reduce((n, e) => n + gs.events.listenerCount(e), 0), tick = () => { for (let i = 0; i < 6; i++) window.__adv(1); }, old = C, count = [];
    for (let k = 0; k < 4; k++) { gs.scene.start('Game', { mode: 'endless', seed: 5 + k }); tick(); count.push(ears()); } out.count = count; out.fresh = window.__crixCarry !== old && window.__crixCarry.scene === gs; out.old = old.rounds.size + old.off.length; out.k = 'value' in Object.getOwnPropertyDescriptor(K0, 'speed'); out.k2 = !('value' in Object.getOwnPropertyDescriptor(gs._b2.K, 'speed')); return out; }); r.errs = await shut(p);
  ok(r.shots === 27 && r.through === 0 && r.caught > 3, 'a round at 1600 px/s never steps over a 20 px wall', JSON.stringify([r.shots, r.through, r.caught])); ok(Math.abs(r.stuck) < 25, 'running against a wall adds nothing to a round', `${r.stuck} px/s`);
  ok(r.fresh && r.old === 0 && r.k && r.k2 && r.count.every((n) => n === r.count[0]), 'four new runs: one layer, nothing left of the old ones', JSON.stringify(r)); ok(!r.errs.length, 'no errors', r.errs.slice(0, 2).join(' '));
}

if (on('gun')) {
  const WAY = ['right', 'down-right', 'down', 'down-left', 'left', 'up-left', 'up', 'up-right'];
  const go = async (list) => { const p = await open(`${LOOK}&carry=c1`); const r = await p.evaluate((list) => { const gs = window.__gs, P = gs.player, { __cx: X, __cy: Y } = window, out = []; window.__open(); const H = window.__crixShots.layer.hero, w = () => gs._p2a.loadout.view, ev = gs.game.events, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
      const see = () => { ev.emit('prerender'); const v = w(), o = { x: Math.round((v.x - P.x) / 4), y: Math.round((v.y - P.y) / 4), rot: v.rotation, gun: H.gun.visible, tip: H.at && { ...H.at } }; ev.emit('postrender'); return o; };
      for (const [d, q] of list) { const a = (d * Math.PI) / 4, t = (q * Math.PI) / 4, c = Math.cos(t), s = Math.sin(t), o = { d, q, low: [], hot: [] }; window.__clear(); P.body.reset(X - c * 240, Y - s * 150); P.facing = a; P.aim = a; for (let i = 0; i < 30; i++) window.__tick(0, 0, null); P.facing = a; window.__tick(0, 0, null);
        const same = d === q; if (same) { for (let i = 0; i < 52; i++) { window.__clear(); window.__tick(c, s, null); if (i >= 28) { const g = see(); o.low.push([g.x, g.y, wrap(g.rot - a), g.gun]); } } o.up = null; }
        for (let i = 0; i < 44; i++) { window.__clear(); window.__tick(c, s, a); const g = see(); if (same && o.up === null && Math.abs(wrap(g.rot - a)) < 0.2 && window.__rounds().length) o.up = i; if (i >= 20) o.hot.push([g.x, g.y, wrap(g.rot - a), g.gun]); }
        for (let i = 0; i < 70; i++) { window.__clear(); window.__tick(0, 0, null); } const g = see(); o.home = [g.x, g.y, wrap(g.rot - P.facing)]; o.still = []; for (let i = 0; i < 20; i++) { window.__tick(0, 0, null); const k = see(); o.still.push(`${k.x},${k.rot.toFixed(2)}`); } o.still = new Set(o.still).size; out.push(o); }
      return out; }, list); r.errs = await shut(p); return r; };
  // the rounds as drawn: how far each is off the barrel when it appears, and off its own line later
  const leave = async () => { const p = await open(`${LOOK}&carry=c1`); const r = await p.evaluate(() => { const gs = window.__gs, P = gs.player, { __cx: X, __cy: Y } = window, H = window.__crixShots.layer.hero, ev = gs.game.events, first = [], later = [], bare = []; window.__open(); const f = H._round;
      H._round = function (o, st, ph, low, tip) { const c = Math.cos(o.rotation), s = Math.sin(o.rotation), im = this.shots._im, me = this; let img = null; this.shots._im = function (...a) { return (img = im.apply(this, a)); }; try { f.call(this, o, st, ph, low, tip); } finally { this.shots._im = im; } if (!img || !tip) return; const side = (x, y) => (y * c - x * s), d = (o.x - tip.x) * c + (o.y - tip.y) * s, raw = side(o.x, o.y) - side(tip.x, tip.y), turning = Math.abs(Math.sin(tip.rot - o.rotation)) > 0.12, got = side(img.x + img.displayWidth / 2, img.y + img.displayHeight / 2); if (turning) return; if (d < 40) { first.push(Math.abs(got - side(tip.x, tip.y))); bare.push(Math.abs(raw)); } else if (d > 190) later.push(Math.abs(got - side(o.x, o.y))); };
      for (const [mx, my, a] of [[1, 0, 0], [-1, 0, 0], [0.7, 0.7, Math.PI / 4], [0, 1, Math.PI / 2]]) { window.__clear(); P.body.reset(X - mx * 260, Y - my * 160); for (let i = 0; i < 70; i++) { window.__clear(); window.__tick(mx, my, a); ev.emit('prerender'); ev.emit('postrender'); } } const mean = (l) => l.reduce((x, y) => x + y, 0) / l.length; return { n: first.length, first: mean(first), bare: mean(bare), m: later.length, later: Math.max(...later), worst: Math.max(...first), worstBare: Math.max(...bare) }; }); r.errs = await shut(p); return r; };
  const all = WAY.map((_, d) => [d, d]), cross = WAY.flatMap((_, d) => [[d, (d + 4) % 8], [d, (d + 2) % 8]]);
  // in pieces: a wave with nobody in it is over after 1300 ticks and the draft opens over him
  const [A, A2, B, C, L] = await Promise.all([go(all.slice(0, 4)), go(all.slice(4)), go(cross.slice(0, 8)), go(cross.slice(8)), leave()]), span = (l, i) => Math.max(...l.map((q) => q[i])) - Math.min(...l.map((q) => q[i])), deg = (r) => (r * 180) / Math.PI, turns = (l) => new Set(l.map((q) => Math.round(deg(q[2]) / 5.625))).size;
  for (const o of [...A, ...A2]) { const n = WAY[o.d], mean = o.low.reduce((s, q) => s + Math.abs(deg(q[2])), 0) / o.low.length;
    ok(o.low.every((q) => q[3]) && span(o.low, 1) >= 2 && span(o.low, 0) >= 1 && turns(o.low) >= 2, `${n}, not shooting: the gun rides his stride`, `${span(o.low, 1)} up and down, ${span(o.low, 0)} across, ${turns(o.low)} angles`); ok(mean > 8 && mean < 50, `${n}: and hangs off the aim`, `${mean.toFixed(0)}°`);
    ok(o.up !== null && o.up <= 8, `${n}: up on the aim as he starts to shoot`, `${o.up} ticks`); ok(o.home && Math.abs(deg(o.home[2])) < 4 && o.still <= 3, `${n}: he stands, and it is home and quiet`, `${deg(o.home[2]).toFixed(1)}°, ${o.still} pictures`); }
  for (const o of [...A, ...A2, ...B, ...C]) ok(o.hot.every((q) => q[3]) && span(o.hot, 1) >= 2 && Math.max(...o.hot.map((q) => Math.abs(deg(q[2])))) < 14, `shooting ${WAY[o.d]}, running ${WAY[o.q]}: it moves with him and stays on the aim`, `${span(o.hot, 1)} up and down, ${span(o.hot, 0)} across, up to ${Math.max(...o.hot.map((q) => Math.abs(deg(q[2])))).toFixed(0)}°`);
  ok(L.n > 8 && L.first < 3.5 && L.first < L.bare, 'a round leaves the barrel where the barrel is', `${L.n} seen, ${L.first.toFixed(1)} px off it and at worst ${L.worst.toFixed(1)}; its own line is ${L.bare.toFixed(1)}, at worst ${L.worstBare.toFixed(1)}`); ok(L.m > 20 && L.later <= 4, 'and flies the line he aimed, to the cell', `${L.later.toFixed(2)} px off`);
  const errs = [A, A2, B, C, L].flatMap((q) => q.errs); ok(!errs.length, 'no errors', errs.slice(0, 2).join(' '));
}
await browser?.close();
console.log(`\nsmoke-carry (${part}${fault ? `, fault ${arg('fault', '')}` : ''}): ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
