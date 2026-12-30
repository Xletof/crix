// FIRE IN PIXEL ART (`&shots=f1`, src/shots/).
//   node tests/smoke-shots.mjs [--part=pure|same|game|big] [--base=http://localhost:5173/] [--fault=<name>]
// pure   no browser: every round, flash and strike kept to the rules of docs/engineering/shots.md; nothing in src/shots draws
//        from the fight's random stream or keeps a timer
// same   without the flag nothing of it runs; with it a seeded fight is the same fight, tick for tick, down to every round's
//        place, texture, scale and hit circle
// game   what is drawn: rounds and guns upright in whole cells, out of the drawn barrel, stopping where they strike; the
//        shipped pictures unseen while the frame is drawn and back after it; nothing left over after a restart
// big    the Super, Vader's parry, catch and orb, the sight line, the cluster pod
// --fault serves one of the modules with a mistake put in (see FAULTS): the part named there must then fail
import { readFileSync, readdirSync } from 'node:fs';
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { bootPage } from './diag-stuck-audit.mjs';
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `=${d}`).split('=').slice(1).join('='), part = arg('part', 'all'), base = arg('base', 'http://localhost:5173/');
let pass = 0, fail = 0; const ok = (c, name, more = '') => { if (c) pass++; else fail++; console.log(`${c ? '  ok  ' : ' FAIL '} ${name}${more !== '' ? ` — ${more}` : ''}`); return !!c; };
const on = (p) => part === 'all' || part === p, TAU = Math.PI * 2;
const LOOK = 'visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1&motion=m1&model=s1';
const FAULTS = {
  random: ['same', 'layer.js', 'this.stats.fired++;', 'this.stats.fired++; Math.random();'],
  scale: ['same', 'layer.js', 'this.stats.fired++;', 'this.stats.fired++; b.setScale(1.2, 1);'],
  barrel: ['game', 'tip.js', 'const d = drawnArm.get(w), b = bore(scene, d ? d.src : w.frame)', 'const d = drawnArm.get(w), b = bore(scene, w.frame)'],
  keep: ['game', 'layer.js', 'for (const o of this.undo) o.visible = true;', ''],
  leak: ['game', 'layer.js', "ge.off('prerender', draw); ge.off('postrender', back);", ''],
  pops: ['big', 'big.js', '(k === 1.1 && S.clock - me.blastAt < 160)', 'false'],
}, fault = FAULTS[arg('fault', '')];

if (on('pure')) {
  const { BOLTS, BOLT_LEN, FLASHES, HITS, FIZZ, SUPER, PARRY, POP, ORB } = await import('../src/shots/forms.js'), { PALETTE } = await import('../src/shots/palette.js');
  const at = (f, a, R, up = R) => { const c = Math.cos(a), s = Math.sin(a), o = []; for (let j = -R; j <= up; j++) for (let i = -R; i <= up; i++) { const u = i * c + j * s, v = -i * s + j * c, q = f(u, v); if (q) o.push([i, j, q, u, v]); } return o; };
  const biggest = (cells) => { const S = new Set(cells.map(([i, j]) => `${i},${j}`)); let best = 0; while (S.size) { const st = [S.values().next().value]; S.delete(st[0]); let n = 0; while (st.length) { const [x, y] = st.pop().split(',').map(Number); n++; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = `${x + a},${y + b}`; if (S.delete(k)) st.push(k); } } best = Math.max(best, n); } return best / cells.length; };
  // a round is light: at least 20 lit cells to be seen by. The pod's missile is steel, and his own
  for (const [k, f] of Object.entries(BOLTS)) {
    const L = BOLT_LEN[k], bad = []; let least = 1e9, one = 1, over = 0, core = 1;
    for (let h = 0; h < 64; h++) for (const ph of [0, 1]) { const o = at((u, v) => f(u, v, ph, L), (h / 64) * TAU, L + 6); if (o.some(([, , , u]) => u > 1.2 || u < -L - 1)) bad.push(h); least = Math.min(least, o.filter((q) => q[2] >= 3).length); one = Math.min(one, biggest(o)); const hot = o.filter((q) => q[2] === 5); if (!hot.length) core = 0;
      for (const cut of [0.7, 0.44, 0.22]) { const n = L * cut; if (at((u, v) => f(u, v, ph, n), (h / 64) * TAU, L + 6).some(([, , , u]) => u < -n - 1)) over++; } }
    ok(!bad.length && !over, `${k}: its nose is on its point and it is never longer than it is out of the barrel`, bad.length || over ? `${bad.length} headings, ${over} cuts` : `${L} cells`);
    ok(least >= (k === 'missile' ? 16 : 20) && core && one >= 0.62, `${k}: a white core, enough lit cells and one body at all 64 headings`, `${least} lit, ${(one * 100).toFixed(0)}% in one piece`);
  }
  for (const [k, F] of Object.entries({ ...FLASHES, SUPER })) { const fr = Array.from({ length: F.n }, (_, i) => at((u, v) => F.f(i, u, v), 0, F.R)), mean = (o) => o.reduce((s, q) => s + q[3], 0) / o.length; ok(fr[0].some((q) => q[2] === 5) && !fr[F.n - 1].some((q) => q[2] >= 4) && fr.every((o) => o.length && mean(o) > 0.5), `flash ${k}: white first, no white left last, thrown forward`, `${fr.map((o) => o.length).join(' ')} cells`); ok(fr.every((o) => o.every(([i, j]) => Math.max(Math.abs(i), Math.abs(j)) < F.R)), `flash ${k}: not cut off by its own box`); ok(F.ms.slice(0, F.n).reduce((a, b) => a + b, 0) <= (k === 'SUPER' ? 220 : 170), `flash ${k}: over in time to see what comes next`); }
  for (const [k, F] of Object.entries(HITS)) { const fr = Array.from({ length: F.n }, (_, i) => at((u, v) => F.f(i, u, v), 0, F.R)), mean = (o) => o.reduce((s, q) => s + q[3], 0) / o.length; ok(fr[0].some((q) => q[2] === 5) && fr.every((o) => mean(o) < 0) && !fr[F.n - 1].some((q) => q[2] >= 4), `strike ${k}: thrown back the way it came, white only at first`); }
  ok([FIZZ, PARRY, POP].every((F) => !at((u, v) => F.f(F.n - 1, u, v), 0, F.R).some((q) => q[2] >= 4)), 'a spent round, a parry and a burst end without white');
  { const fr = Array.from({ length: 8 }, (_, i) => at((u, v) => ORB.f(i, u, v), 0, ORB.R)); ok(new Set(fr.map((o) => o.join())).size === 8, 'the orb: eight different frames'); const r = fr.map((o) => Math.max(...o.filter((q) => q[3] > 4).map((q) => Math.hypot(q[3], q[4])))); ok(r.every((v) => v >= 9.4 && v <= 12.2), 'the orb: its front is as large as what it hits with (11 cells)', r.map((v) => v.toFixed(1)).join(' ')); }
  // colours: seen on every deck; green is theirs, red is danger, and the weapons told apart
  const rgb = (c) => [16, 8, 0].map((s) => (c >> s) & 255), lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), Ls = (c) => { const [r, g, b] = rgb(c), Y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); return Y <= 0.008856 ? 903.3 * Y : 116 * Math.cbrt(Y) - 16; }, hue = (c) => { const [r, g, b] = rgb(c), M = Math.max(r, g, b), d = M - Math.min(r, g, b); return ((M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60); }, apart = (a, b) => { const d = Math.abs(a - b); return Math.min(d, 360 - d); };
  const foes = ['trooper', 'needle', 'scatter', 'flak', 'lance', 'repeater', 'captain', 'returned'];
  ok(foes.every((k) => ['#1c212b', '#333a48', '#5a6478'].every((D) => Math.max(Ls(PALETTE[k][2]), Ls(PALETTE[k][3])) - Ls(parseInt(D.slice(1), 16)) >= 28 && Ls(PALETTE[k][4]) > 95)), 'every hostile colour stands off a dark, a middle and a lit deck');
  ok(foes.every((k) => { const L = PALETTE[k].map(Ls); return L.every((v, i) => !i || v > L[i - 1]); }), 'every ramp climbs from its rim to its core');
  ok([1, 2, 3].every((i) => apart(hue(PALETTE.super[i]), 356) < 9) && Ls(PALETTE.super[4]) > 99, 'the Super is red plasma round a white core, and never orange', [1, 2, 3].map((i) => hue(PALETTE.super[i]).toFixed(0)).join(' ')); ok(foes.filter((k) => apart(hue(PALETTE[k][2]), 355) < 20).join() === 'returned', 'only what Vader sends back is red'); ok(foes.every((a, i) => foes.slice(i + 1).every((b) => apart(hue(PALETTE[a][2]), hue(PALETTE[b][2])) >= 12)), 'no two hostile weapons share a colour', foes.map((k) => `${k} ${hue(PALETTE[k][2]).toFixed(0)}`).join(', '));
  const src = readdirSync('src/shots').map((f) => [f, readFileSync(`src/shots/${f}`, 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')]);
  ok(src.every(([, t]) => !/Math\.random|Date\.now|setTimeout|delayedCall|addEvent|tweens|\.setCircle|\.setVelocity|\.kill\(|Phaser\.Math\.(Between|FloatBetween|RND)/.test(t)), 'src/shots: no draw from the fight, no timer, no tween, no hand on a body', src.map((q) => q[0]).join(' '));
}

const browser = part === 'pure' ? null : await chromium.launch();
const open = async (flags, q = 'room=hangar', view = { width: 360, height: 640 }) => {
  const b = fault ? { newPage: async (o) => { const p = await browser.newPage(o); await p.route(`**/src/shots/${fault[1]}*`, async (r) => { const res = await r.fetch(), t = await res.text(); if (!t.includes(fault[2])) { console.error('fault: text not found'); process.exit(2); } await r.fulfill({ response: res, body: t.replace(fault[2], fault[3]) }); }); return p; } } : browser;
  const p = await bootPage(b, { base, flags, baseline: null, q, viewport: view }); await p.evaluate(() => { window.__headless = true; }); return p;
};

if (on('same')) {
  const run = async (flags) => { const p = await open(flags); const r = await p.evaluate(async () => { const gs = window.__gs, { ROOMS } = await import('/src/data/rooms.js'), { PLAYER } = await import('/src/config.js'); window.__seed(977); gs._roomModifier = null; gs.loadRoom(ROOMS[0]); window.__adv(3); const P = gs.player, log = [], seen = {}; P.takeDamage = () => {};
    const pools = [gs.enemyBullets, gs.captainBullets, gs.deflectedBullets, gs.bossSuperOrbs, gs.playerBullets, gs.playerRifleBullets, gs.playerSuperBullets, gs.playerFragBullets];
    P.body.reset(640, 700); window.__adv(40);
    for (let i = 0; i < 260; i++) {
      if (i % 40 === 0) { ['grunt', 'shooter', 'sniper', 'shielded', 'bomber'].forEach((t, j) => { const e = gs.spawnEnemyAt(t, P.x + Math.cos(j * 1.3 + i) * 260, P.y + Math.sin(j * 1.3 + i) * 240, { behavior: 'swarm', alerted: true }); if (e) e.hp = e.hpMax = 900; }); }
      if (i === 30) { gs.spawnChampion(P.x + 220, P.y - 220); } if (i === 90) gs.spawnBoss(); if (gs.boss?.alive && i >= 100 && i < 150) { if (i % 10 === 0) { gs.boss.body.reset(P.x + 420, P.y - 120); gs.boss.isReflecting = () => true; } if (i % 10 === 2) gs.events.emit('player-fire', Math.atan2(gs.boss.y - P.y, gs.boss.x - P.x)); if (i % 16 === 8) gs.events.emit('boss-super-return', gs.boss, 3); }
      if (i === 60 || i === 160) gs.clusterSplit(P.x, P.y - 60, 180);
      const n = gs.enemies.getChildren().find((e) => e.active && e.alive), a = n ? Math.atan2(n.y - P.y, n.x - P.x) : i; P.facing = P.aim = P.superAim = a; if (i % 2) gs.events.emit('player-fire', a); if (i % 45 === 20) { P.superCharge = PLAYER.superHitsToCharge; gs.events.emit('player-fire-super', a); }
      window.__adv(4); let h = window.__draws; for (const e of gs.enemies.getChildren()) h = (h * 31 + Math.round(e.x * 64) + Math.round(e.y * 64) * 7 + Math.round((e.hp || 0) * 4)) % 1e9;
      for (const [k, g] of pools.entries()) for (const b of g.getChildren()) if (b.active) { seen[k] = (seen[k] || 0) + 1; h = (h * 33 + Math.round(b.x * 64) + Math.round(b.y * 64) * 5 + Math.round(b.body.halfWidth * 256) + Math.round(b.scaleX * 1000) + Math.round(b.scaleY * 1000) * 3 + b.texture.key.length + (b.visible ? 1 : 0) + Math.round(b.rotation * 1000)) % 1e9; } log.push(h);
    }
    return { log, seen, on: !!window.__crixShots, objs: gs.children.list.filter((o) => String(o.name).startsWith('f1-')).length, tex: gs.textures.exists('f1'), st: window.__crixShots?.layer.stats }; }); await p.close(); return r; };
  const looks = [['with the full look', `${LOOK}&`], ['on the shipped game', '']];
  await Promise.all(looks.map(async ([name, f]) => { const [a, b] = await Promise.all([run(f), run(`${f}shots=f1`)]), at = a.log.findIndex((v, i) => v !== b.log[i]);
    ok(at < 0, `${name}: the seeded fight is the same fight, every round of it`, at < 0 ? `1040 ticks; rounds alive by pool ${JSON.stringify(a.seen)}` : `differs at tick ${at * 4}`); ok(Object.keys(a.seen).length >= 6, `${name}: and it had every kind of round in it`); ok(!a.on && !a.objs && !a.tex, `${name}: without the flag nothing of it runs`); ok(b.on && b.st.fired > 100, `${name}: with it, it does`, `${b.st.fired} rounds, ${b.st.bolts} drawn, at most ${b.st.peak} at once`); }));
}

if (on('game')) {
  const errs = [], p = await open(`${LOOK}&shots=f1`); p.on('pageerror', (e) => errs.push(e.message));
  await p.evaluate(async () => { const gs = window.__gs; gs.player.takeDamage = () => {}; gs._spawnQueue = []; window.__clear = () => { gs.enemies.getChildren().slice().forEach((e) => gs._destroyEnemyFully(e)); for (const g of gs.hostileBullets) for (const b of g.getChildren()) if (b.active) b.kill(); window.__adv(30); };
    window.__look = (fn) => { const ev = gs.game.events; ev.emit('prerender'); const r = fn(); ev.emit('postrender'); return r; }; window.__f1 = (n) => gs.children.list.filter((o) => o.name === n && o.visible); });
  // a shooter fires: the round out of the drawn barrel, in cells
  const s = await p.evaluate(async () => { const gs = window.__gs, P = gs.player, { tipOf } = await import('/src/shots/tip.js'), out = [];
    for (const type of ['grunt', 'shooter', 'sniper', 'shielded']) for (const [dx, dy] of [[210, -40], [-160, 150], [30, -230]]) { window.__clear(); const e = gs.spawnEnemyAt(type, P.x + dx, P.y + dy, { behavior: 'swarm', alerted: true }); e.body.moves = false; window.__adv(40); e.fireCd = 1e9; const a = Math.atan2(P.y - e.y, P.x - e.x); e._aim = a; if (e.weaponSprite) e.weaponSprite.rotation = a; gs.fireShooter(e, a); const b = gs.enemyBullets.getChildren().find((q) => q.active); const r = { type, dx, near: 1e9, off: 0, frames: 0, hid: true, back: true, grid: true, flash: 0 };
      for (let i = 0; i < 9 && b.active; i++) { const v = b.visible; window.__look(() => { const im = window.__f1('f1-bolt')[0], w = e.weaponSprite, m = tipOf(gs, w); if (b.visible) r.hid = false; r.flash += window.__f1('f1-splat').length ? 1 : 0; if (!im) return; r.frames++; if (im.rotation || im.scaleX !== 4 || im.scaleY !== 4 || im.x % 4 || im.y % 4) r.grid = false;
          // the end of it nearest the barrel, while it is still coming out of it
          const x0 = im.x, y0 = im.y, x1 = x0 + im.width * 4, y1 = y0 + im.height * 4, d = Math.hypot(Math.max(x0 - m.x, 0, m.x - x1), Math.max(y0 - m.y, 0, m.y - y1)); if (r.frames === 1) r.near = d; }); if (b.visible !== v) r.back = false; window.__adv(1); }
      out.push(r); } return out; });
  ok(s.every((r) => r.frames >= 4 && r.near <= 9), 'a round starts at the mouth of the drawn barrel, whoever fires and wherever to', s.map((r) => `${r.type} ${r.near.toFixed(0)}`).join(', ')); ok(s.every((r) => r.grid), 'upright, 4 px to a cell, on whole cells'); ok(s.every((r) => r.hid && r.back), 'the shipped round is unseen while the frame is drawn, and itself again after'); ok(s.every((r) => r.flash >= 2), 'every shot has its flash');
  // where rounds end
  const e = await p.evaluate(() => { const gs = window.__gs, P = gs.player, L = window.__crixShots.layer, o = {}; window.__clear(); const st = () => ({ ...L.stats.strikes }); let a = st(); gs.enemyBullets.fire(P.x + 120, P.y, Math.PI, 500, 1, 900, { owner: 'enemy' }); let near = 1e9; for (let i = 0; i < 40 && (L.stats.strikes.hero || 0) === (a.hero || 0); i++) window.__adv(1); const q = L.splats[L.splats.length - 1]; o.hero = [(L.stats.strikes.hero || 0) - (a.hero || 0), q ? Math.hypot(q.x - P.x, q.y - P.y) : 1e9]; window.__adv(20);
    a = st(); gs.enemyBullets.fire(P.x - 60, P.y - 60, -2.4, 500, 1, 90, { owner: 'enemy' }); window.__adv(1); window.__look(() => 0); window.__adv(40); o.spent = (L.stats.strikes.spent || 0) - (a.spent || 0);
    let w = null; for (const c of gs.walls.getChildren()) if (c.body?.width > 60 && c.body.height > 40 && c.body.y > 300 && (!w || c.body.width < w.body.width)) w = c; const B = w.body, wx = B.x + B.width / 2, foot = B.y + B.height; P.body.reset(wx + 260, foot + 260); window.__adv(3); a = st(); const b = gs.enemyBullets.fire(wx, foot + 80, -Math.PI / 2, 420, 1, 900, { owner: 'enemy' }), top = []; for (let i = 0; i < 30 && b.active; i++) { window.__look(() => { const im = window.__f1('f1-bolt')[0]; if (im) top.push(im.y); }); window.__adv(1); } o.wall = [(L.stats.strikes.wall || 0) - (a.wall || 0), Math.min(...top) - foot, top.length];
    return o; });
  ok(e.hero[0] === 1 && e.hero[1] < 34, 'a round that hits him strikes on his body', `${e.hero[1].toFixed(0)} px from his middle`); ok(e.spent === 1, 'a round out of reach comes apart where it ends'); ok(e.wall[0] === 1 && e.wall[1] >= -4 && e.wall[2] > 3, 'a round never reaches into the wall it breaks on', `${e.wall[1].toFixed(0)} px past its face`);
  // the hero's stream and his rifle
  const h = await p.evaluate(() => { const gs = window.__gs, P = gs.player, L = window.__crixShots.layer, v = gs._p2a.loadout.view, r = { gun: 0, hid: 0, back: 0, rot: 0, cells: 0, b2: 0, n: 0, turns0: L.hero.stats.turns }; window.__clear(); P.body.reset(640, 700);
    for (let i = 0; i < 160; i++) { const a = -1.2 + i * 0.03; P.facing = P.aim = a; if (i % 5 === 0) gs.events.emit('player-fire', a); window.__adv(1); const was = [v.visible, v.rotation, v.x, v.y, v.texture.key].join(); r.n++;
      window.__look(() => { if (L.hero.gun.visible) r.gun++; if (!v.visible) r.hid++; if (L.hero.gun.rotation) r.rot++; if (window.__f1('f1-bolt').length) r.cells++; r.b2 += gs.children.list.filter((o) => o.visible && /^b2r(\d?$|-)/.test(o.texture?.key || '')).length; }); if ([v.visible, v.rotation, v.x, v.y, v.texture.key].join() === was) r.back++; }
    r.turns = L.hero.stats.turns - r.turns0; return r; });
  ok(h.gun === h.n && h.hid === h.n && !h.rot, 'his rifle is drawn on the grid at every angle', `${h.gun} of ${h.n} frames, ${h.turns} turned pictures`); ok(h.back === h.n, 'and is the game’s own again after the frame'); ok(h.cells > 100 && h.b2 === 0, 'his stream is drawn in cells, and none of the sprites it replaces are left in the frame', `${h.b2} left`);
  // a long fight, then a new run
  const z = await p.evaluate(async () => { const gs = window.__gs, P = gs.player, L = window.__crixShots.layer; for (let r = 0; r < 6; r++) { for (const [i, t] of ['shooter', 'shooter', 'grunt', 'sniper', 'shooter', 'grunt'].entries()) gs.spawnEnemyAt(t, P.x + Math.cos(i) * 250, P.y + Math.sin(i) * 250, { behavior: 'swarm', alerted: true }); for (let i = 0; i < 60; i++) { gs.events.emit('player-fire', i / 9); window.__adv(3); } } const o = { ims: L.ims.length, gs: L.gs.length, live: L.live.length, splats: L.splats.length, dying: L.dying.length, tags: gs.fx.impactRing.name };
    const g = window.game, count = () => gs.children.list.filter((q) => String(q.name).startsWith('f1-')).length; for (let r = 0; r < 3; r++) { gs.scene.start('Game', { mode: 'endless', seed: 5 + r }); window.__adv(30); } o.after = count(); o.fresh = window.__crixShots.layer !== L; o.dead = L.ims.length + L.live.length; o.ears = g.events.listeners('prerender').length; gs.scene.start('Game', { mode: 'endless', seed: 9 }); window.__adv(30); o.ears2 = g.events.listeners('prerender').length; o.after2 = count(); o.sheet = window.__crixShots.sheet; return o; });
  ok(z.ims <= 60 && z.gs <= 60, 'its pools stay small', `${z.ims} images, ${z.gs} drawings`); ok(z.fresh && z.dead === 0 && z.after === z.after2 && z.after < 12 && z.ears === z.ears2, 'four new runs leave one layer and nothing of the old ones', `${z.after} then ${z.after2} objects, ${z.ears} then ${z.ears2} listeners`); ok(z.sheet.ms < 900 && z.sheet.w * z.sheet.h <= 512 * 640, 'its one sheet is small and painted once', `${z.sheet.w}x${z.sheet.h}, ${z.sheet.frames} frames, ${z.sheet.ms.toFixed(0)} ms`);
  ok(!errs.length, 'no errors', errs.slice(0, 2).join(' ')); await p.close();
}

if (on('big')) {
  const errs = [], p = await open(`${LOOK}&shots=f1`); p.on('pageerror', (e) => errs.push(e.message));
  const r = await p.evaluate(async () => { const gs = window.__gs, P = gs.player, S = window.__crixShots.layer, B = S.big, { PLAYER } = await import('/src/config.js'), ev = gs.game.events, o = {}; P.takeDamage = () => {}; P.damage = () => {}; gs._spawnQueue = [];
    const NEAR = (q) => !q.x || Math.hypot(q.x - P.x, q.y - P.y) < 320, OLD = /^(explosion|explosion-r4|muzzle|muzzle-r4|b2r$|b2r-|boss-force-orb|frag-missile|grenade|bullet|bullet-super|bullet-enemy|bullet-captain)/, look = (fn) => { ev.emit('prerender'); const v = fn(gs.children.list.filter((q) => q.visible)); ev.emit('postrender'); return v; }, old = (L) => L.filter((q) => OLD.test(q.texture?.key || '')).length, vector = (L, known) => L.filter((q) => q.type === 'Graphics' && NEAR(q) && q.commandBuffer.length && !known.has(q) && !/^(f1|m1)-/.test(q.name)).length;
    // the Super
    const e = gs.spawnEnemyAt('shooter', P.x + 420, P.y, { alerted: true }); e.hp = e.hpMax = 1e6; window.__adv(20); e.fireCd = 1e9; const known = new Set(gs.children.list); P.superCharge = PLAYER.superHitsToCharge; P.facing = P.aim = P.superAim = 0; window.__adv(2); gs.events.emit('player-fire-super', 0); o.sup = { old: 0, vec: 0, pellets: 0 };
    for (let i = 0; i < 30; i++) { window.__adv(1); look((L) => { o.sup.old += old(L); o.sup.vec += vector(L.filter((q) => q.depth < 1000 && q !== e.hpBar), known); o.sup.pellets = Math.max(o.sup.pellets, L.filter((q) => q.name === 'f1-bolt' && String(q.frame.name).startsWith('pellet')).length); o.sup.mirror = Math.max(o.sup.mirror || 0, L.filter((q) => String(q.frame?.name).startsWith('mirror') && q.depth < 6).length); }); } o.sup.grains = S.shine.stats.grains; o.sup.lit = S.shine.stats.lit; o.sup.blasts = B.stats.blasts; o.sup.casings = B.stats.casings; o.sup.hit = S.stats.strikes.enemy || 0; gs._destroyEnemyFully(e);
    // the sight line
    const n = gs.spawnEnemyAt('sniper', P.x + 230, P.y - 60, { behavior: 'swarm', alerted: true }); n.body.moves = false; for (let i = 0; i < 700 && !n._charging; i++) { n.fireCd = Math.min(n.fireCd ?? 0, 100); window.__adv(1); } o.line = { charging: !!n._charging, hid: true, back: true, n: S.warn.stats.lines }; for (let i = 0; i < 8; i++) { window.__adv(2); const v = n.laser.visible; look(() => { if (n.laser.visible) o.line.hid = false; }); if (n.laser.visible !== v) o.line.back = false; } o.line.n = S.warn.stats.lines - o.line.n; gs._destroyEnemyFully(n);
    // Vader
    gs.spawnBoss(); const V = gs.boss; V.body.reset(P.x + 300, P.y - 60); V.body.moves = false; window.__adv(20); const c0 = B.stats.caught, p0 = B.stats.parries; gs.fx.saberParry(P.x + 90, P.y, 0, Math.PI); gs.fx.superCaught(P.x + 90, P.y, P.x + 180, P.y - 40); o.vader = { parry: B.stats.parries - p0, caught: B.stats.caught - c0, pulls: B.pulls.length };
    P.body.reset(P.x - 200, P.y); window.__adv(12); gs.events.emit('boss-super-return', V, 3); const orb = gs.bossSuperOrbs.getChildren().find((q) => q.active); o.orb = { is: !!orb, drawn: 0, hid: true, back: true, r: orb?.body.halfWidth }; for (let i = 0; i < 10 && orb?.active; i++) { window.__adv(1); if (!orb.active) break; const d0 = B.stats.orb; look(() => { const f = gs._superOrbFx; if (orb.visible || f?.corona.visible || f?.ghosts.some((q) => q.visible)) o.orb.hid = false; }); o.orb.drawn += B.stats.orb - d0; if (!orb.visible) o.orb.back = false; } gs.boss.destroy?.(); window.__adv(3);
    // the pod
    const m0 = B.stats.missiles, t = gs.spawnEnemyAt('grunt', P.x + 150, P.y - 100, { alerted: true }); if (t) t.hp = t.hpMax = 1e6; gs.clusterSplit(P.x, P.y - 40, 160); o.pod = { old: 0, lines: 0 }; for (let i = 0; i < 40; i++) { window.__adv(1); look((L) => { o.pod.old += L.filter((q) => /^(muzzle|frag-missile)/.test(q.texture?.key || '')).length; for (const b of gs.playerFragBullets.getChildren()) if (b.active && S.tag.get(b)?.line?.visible && S.tag.get(b).line.commandBuffer.length) o.pod.lines++; }); } o.pod.drawn = B.stats.missiles - m0; return o; });
  ok(r.sup.blasts === 1 && r.sup.casings === 3 && r.sup.pellets >= 4, 'the Super: one blast, five pellets, three casings', JSON.stringify(r.sup)); ok(r.sup.mirror >= 4 && r.sup.grains > 200 && r.sup.lit > 0, 'the Super: its image and its light lie on the deck, and bodies near it catch it', `${r.sup.mirror} images, ${r.sup.grains} grains, ${r.sup.lit} edges`); ok(r.sup.old === 0 && r.sup.vec === 0, 'the Super: none of the shipped discharge is in the frame', `${r.sup.old} sprites, ${r.sup.vec} drawings`); ok(r.sup.hit >= 1, 'the Super: its strikes are drawn', String(r.sup.hit));
  ok(r.line.charging && r.line.n >= 8 && r.line.hid && r.line.back, 'the sight line is drawn in cells while he aims', JSON.stringify(r.line)); ok(r.vader.parry === 1 && r.vader.caught === 1 && r.vader.pulls === 1, 'Vader turns a bolt and swallows a pellet in cells', JSON.stringify(r.vader));
  ok(r.orb.is && r.orb.drawn >= 3 && r.orb.hid && r.orb.back && r.orb.r === 44, 'his orb: drawn anew, its hit circle untouched', JSON.stringify(r.orb)); ok(r.pod.drawn > 60 && !r.pod.old && !r.pod.lines, 'the pod’s missiles, flames and lines', JSON.stringify(r.pod)); ok(!errs.length, 'no errors', errs.slice(0, 2).join(' ')); await p.close();
}
await browser?.close();
console.log(`\nsmoke-shots (${part}${fault ? `, fault ${arg('fault', '')}` : ''}): ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
