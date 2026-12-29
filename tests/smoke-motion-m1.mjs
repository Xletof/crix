// M1 — MOTION & IMPACT (`?visualPilot=v2c&polish=p1&motion=m1`) — acceptance suite.
//
// A = the same link without `motion=m1`, B = with it. Two bases: P1 (`visualPilot=v2c&polish=p1`) and E, the approved
// flagship link (P1 + P2-A3 + the whole B2 package), because M1 has to sit INSIDE those layers' wrappers.
//
//   0  FLAG: live only over P1; an ignored value or a wrong base changes nothing
//   1  TEXTURES: every A texture byte-identical in B; B adds only `m1-*` keys
//   2  SAME FIGHT: seeded replays — player / camera / enemy / bullet state and the Math.random draw count of every
//      tick — with dashes, melee chains, Supers, cluster, real damage and a player death; headless, rendered, LOW
//   3  DRAW-TIME ONLY: after M1's restore every sprite's texture, frame, origin, flip, angle, scale, crop and tint is
//      what A has at that tick (hashed over the same fights)
//   4  THE HERO: each action shows its own frames; death lies down; no full-screen flash for dash, hit or finisher
//   5  THE FALLS: per role and kind of kill a body is drawn ABOVE the floor (in A it is under it), stays, dissolves
//   6  HITS: white for two ticks, then a flinch in his own colours; no tick of the wrong facing after 140 ms
//      and his own shot: the shoulders ride the gun back, a bite goes forward; the approved muzzle tick is A's to the pixel
//   7  READABLE: a blast never draws over the player, a live enemy or a round in flight
//   8  LIFE: restarts leak no listener, object or wrapper; bodies are capped and leave with the room
//   9  NOT TOUCHED: Vader, the Shock Captain, the Super's own pops
//  10  THE PREVIOUS BUILD: without the flag, the same fight and the same frames as `--old=URL` (a server of `e94794a`)
// `--selftest` injects, in B only, one Math.random draw per frame and one un-restored pose: sections 2 and 3 must FAIL.
//
// usage: node tests/smoke-motion-m1.mjs [--only=0,2] [--ticks=N] [--selftest] [--base=URL] [--old=URL]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { bootPage, FIGHT_SEG } from './diag-stuck-audit.mjs';

const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const SELF = process.argv.includes('--selftest');
const TICKS = +opt('ticks', '1200');
const ONLY = opt('only', '') ? new Set(opt('only').split(',').map(Number)) : SELF ? new Set([2, 3]) : null;   // the faults go into live M1 pages only
const on = (n) => !ONLY || ONLY.has(n);
const P1 = 'visualPilot=v2c&polish=p1';
const E = `${P1}&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1`;
const M = '&motion=m1';
const Q = { swarm: 'encdbg=swarmTide&room=hangar&sector=3', cross: 'encdbg=crossfire&room=hangar&sector=6', bomb: 'encdbg=bomberRun&room=hangar&sector=4', room: 'room=hangar' };

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`); };
// one browser per fight: pages of one origin share a renderer thread, so two replays in one browser run no faster than one
const launch = () => chromium.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });

async function boot(flags, q = Q.room, seed = 4242, url = opt('base', 'http://localhost:5173/')) {
  const browser = await launch();
  const p = await bootPage(browser, { base: url, flags, baseline: null, q, seed });
  await p.evaluate(async ({ self, b }) => {
    const gs = window.__gs;
    window.__dbg = await window.__mod(/systems\/debug\.js/);
    window.__fxmod = await window.__mod(/systems\/FX\.js/);
    window.__m1 = await window.__mod(/systems\/m1Motion\.js/);
    window.__ctl = () => window.__m1?.motionState?.() || null;
    if (self && b) {
      const c = window.__ctl(), late = c.late.bind(c), res = c.restore.bind(c);
      c.late = (d) => { Math.random(); late(d); };
      c.restore = () => { const n = c.saved.length; res(); if (n) gs.player.angle += 1; };
    }
    window.__clear = () => {
      gs.arenaActive = false; gs._spawnQueue = [];
      gs.enemies.getChildren().slice().forEach((e) => gs._destroyEnemyFully(e));
      gs._roomModifier = null;
      for (const g of [...gs.hostileBullets, gs.playerBullets, gs.playerRifleBullets]) for (const o of g.getChildren()) if (o.active) o.kill();
    };
    window.__stage = (x, y) => { window.__clear(); window.__headless = true; window.__adv(300); window.__clear(); const P = gs.player; P.x = x; P.y = y; P.body.reset(x, y); P.dashCharges = 3; window.__adv(20); window.__headless = false; };
    window.__hurt = (n, a) => { window.__dbg.setGodMode(false); gs.player.damage(n, a); window.__dbg.setGodMode(true); };
    const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; };
    const f = (v) => (Math.round(v * 1000) / 1000).toString();
    window.__trace = ({ seed, ticks, seg, headless, low, die }) => {
      const P = gs.player, K = gs.keys, cam = gs.cameras.main;
      if (low) window.__fxmod.setLowQuality(true);
      window.__headless = headless; window.__seed(seed); window.__draws = 0;
      const state = [], looks = [];
      // sampled as an update begins, after M1's own PRE_UPDATE restore: what the game's code is about to read
      const look = (o) => (o?.scene ? [o.texture.key, o.frame.name, o.displayOriginX, o.displayOriginY, o.flipX, f(o.angle), f(o.scaleX), f(o.scaleY), o.tintFill, o.tintTopLeft, o.tintBottomRight, o.isCropped, f(o.alpha)].join() : '-');
      const onPre = () => { let s = look(P); for (const e of gs.enemies.getChildren()) if (e.alive) s += `|${look(e)}/${look(e.weaponSprite)}`; looks.push(fnv(s)); };
      gs.events.on('preupdate', onPre);
      const dashes = [90, 210, 330, 480, 640, 790, 930, 1080], melee = [300, 325, 350, 1000, 1025, 1050], sup = [560, 860], sec = [150, 420, 720];
      let hurts = 0; const onH = () => { hurts++; }; gs.events.on('player-hurt', onH);
      for (let i = 0; i < ticks; i++) {
        const cur = seg.find(([a, b]) => i >= a && i < b)[2];
        for (const k of 'WASD') K[k].isDown = cur.includes(k);
        if (i >= 60 && i % 7 === 0) P.keyboardFire();
        if (dashes.includes(i)) { P.dashCharges = 3; P.tryDash(); }
        if (sup.includes(i)) { P.superCharge = 999; P.tryFireSuper(P._autoAimAngle()); }
        if (melee.includes(i)) { P.meleeCharge = 99; P.tryMeleeCombo(); }
        if (sec.includes(i)) { P.equipSecondary('cluster'); P.tryFire(P._autoAimAngle()); }
        if (i % 97 === 50 && P.alive) window.__hurt(40, i * 0.7);
        if (P.alive && P.hp < 500) P.hp = P.hpMax;
        if (die && i === die) window.__hurt(999999, 1.1);
        window.__adv(1);
        let s = `${i}|${f(P.x)},${f(P.y)},${P.hp},${f(P.body.center.x)},${f(P.body.center.y)},${P.superCharge},${P.meleeCharge},${P.ammo},${P.alive}|${f(cam.scrollX)},${f(cam.scrollY)},${f(cam.zoom)}|${f(gs.time.timeScale)}|`;
        for (const e of gs.enemies.getChildren()) if (e.active) s += `${e.enemyType}:${f(e.x)},${f(e.y)},${Math.round(e.hp)},${f(e.body.center.x)},${f(e.body.center.y)};`;
        for (const g of [...gs.hostileBullets, gs.playerBullets, gs.playerRifleBullets, gs.playerSuperBullets]) for (const b of g?.getChildren?.() || []) if (b.active) s += `b${f(b.x)},${f(b.y)},${f(b.body.velocity.x)},${f(b.body.velocity.y)},${b.damage};`;
        state.push(fnv(`${s}|d${window.__draws}`));
      }
      gs.events.off('preupdate', onPre); gs.events.off('player-hurt', onH);
      for (const k of 'WASD') K[k].isDown = false;
      if (low) window.__fxmod.setLowQuality(false);
      return { state, looks, hurts, draws: window.__draws, stats: JSON.parse(JSON.stringify({ ...(window.__ctl()?.stats || {}), fx: window.__ctl()?.px?.stats })) };
    };
  }, { self: SELF, b: /motion=m1/.test(flags) });
  p.close = () => browser.close();
  return p;
}
const firstDiff = (a, b) => { const n = Math.max(a.length, b.length); for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i; return -1; };

// ── 0. THE FLAG ───────────────────────────────────────────────────────────
if (on(0)) {
  console.log('\n== 0. the flag');
  for (const [flags, want] of [['', false], ['motion=m1', false], [`visualPilot=v2c${M}`, false], [`visualPilot=v2b&polish=p1${M}`, false], [P1, false], [E, false], [`${P1}&motion=M1`, false], [`${P1}&motion=1`, false], [`${P1}${M}`, true], [`${E}${M}`, true], [`baseline=legacy&${P1}${M}`, true]]) {
    const p = await boot(flags);
    const r = await p.evaluate(() => ({ live: window.__dbg.isMotionM1(), inst: !!window.__ctl(), armed: !!window.__gs.__m1armed, keys: window.game.textures.getTextureKeys().filter((k) => k.startsWith('m1-')).length }));
    check(`?${flags.length > 60 ? flags.replace(E, 'E') : flags || '(no flags)'} -> M1 ${want ? 'ON' : 'off'}`, r.live === want && r.inst === want && r.armed === want && (r.keys > 0) === want, JSON.stringify(r));
    await p.close();
  }
}

// ── 1. TEXTURES ───────────────────────────────────────────────────────────
if (on(1)) {
  console.log('\n== 1. textures');
  const tex = async (flags) => {
    const p = await boot(flags);
    const t = await p.evaluate(() => {
      const out = {};
      for (const k of Object.keys(window.game.textures.list).sort()) {
        if (k.startsWith('__') || /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(k) || k.startsWith('backdrop-') || k.startsWith('hashbg-')) continue;
        const src = window.game.textures.get(k).getSourceImage(); if (!src?.width) { out[k] = 'n/a'; continue; }
        const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; const c = cv.getContext('2d'); c.drawImage(src, 0, 0);
        const d = c.getImageData(0, 0, cv.width, cv.height).data; let h = 0x811c9dc5; for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619) >>> 0;
        out[k] = `${cv.width}x${cv.height}:${h.toString(16)}:${window.game.textures.get(k).frameTotal}`;
      }
      return out;
    });
    await p.close(); return t;
  };
  const a = await tex(E), b = await tex(E + M), changed = Object.keys(a).filter((k) => a[k] !== b[k]), added = Object.keys(b).filter((k) => !(k in a));
  check(`every A texture byte-identical in B (${Object.keys(a).length})`, changed.length === 0, changed.join(' '));
  check(`B adds only m1-* keys (${added.length})`, added.length > 10 && added.every((k) => k.startsWith('m1-')), added.filter((k) => !k.startsWith('m1-')).join(' '));
}

// ── 2 + 3. SAME FIGHT, DRAW-TIME ONLY ─────────────────────────────────────
async function replay(flags, q, o = {}, url) {
  const p = await boot(flags, q, 4242, url);
  const r = await p.evaluate((x) => window.__trace(x), { seed: 9071, ticks: TICKS, seg: FIGHT_SEG, headless: true, low: false, die: 0, ...o });
  await p.close(); return r;
}
if (on(2) || on(3)) {
  console.log('\n== 2 + 3. same fight; draw-time only');
  const n = Math.min(TICKS, 600);
  const cases = [
    ['E, SWARM TIDE', E, Q.swarm, {}], ['E, CROSSFIRE', E, Q.cross, {}], ['E, BOMBER RUN', E, Q.bomb, {}], ['P1, SWARM TIDE', P1, Q.swarm, {}], ['P1 legacy baseline, CROSSFIRE', `baseline=legacy&${P1}`, Q.cross, {}],
    [`E, CROSSFIRE, ${n} RENDERED`, E, Q.cross, { headless: false, ticks: n }], [`E, SWARM TIDE, LOW quality, ${n} rendered`, E, Q.swarm, { headless: false, ticks: n, low: true }],
    ['E, CROSSFIRE, a player DEATH at 260', E, Q.cross, { ticks: 420, die: 260 }], ['E without the engine fixes (eng=off), SWARM TIDE', `${E}&eng=off`, Q.swarm, { ticks: n }],
  ];
  const jobs = cases.map(([label, base, q, o]) => async () => { const [a, b] = await Promise.all([replay(base, q, o), replay(base + M, q, o)]); return { label, a, b }; });
  const done = [];
  const worker = async () => { while (jobs.length) done.push(await jobs.shift()()); };
  await Promise.all([worker(), worker()]);
  for (const { label, a, b } of done) {
    const d = firstDiff(a.state, b.state), l = firstDiff(a.looks, b.looks), st = b.stats, ran = st.restores > 100 && Object.keys(st.hero).length >= 2 && a.hurts > 0;
    if (on(2)) check(`${label}: ${a.state.length} ticks, B identical to A (state + draws)`, d < 0 && ran, d < 0 ? `${a.draws} draws, ${a.hurts} hits taken; hero ${JSON.stringify(st.hero)} falls ${JSON.stringify(st.falls)} flinch ${st.flinch}` : `first divergent tick ${d}`);
    if (on(3)) check(`${label}: every sprite's own texture, frame, origin, tint … as in A when the update reads it`, l < 0 && st.restores > 100, l < 0 ? `${st.restores} restores, ${st.foreign} frames set by the game mid-draw` : `first divergent tick ${l}`);
  }
}

// ── 4. THE HERO ───────────────────────────────────────────────────────────
// `tape`: what is on screen each tick, by name
const TAPE = `window.__tape = (n, each) => { const gs = window.__gs, P = gs.player, N = window.__names, out = []; for (let i = 0; i < n; i++) { each?.(i); window.__adv(1); out.push({ i, f: N[P.texture.key + '/' + P.frame.name] || P.texture.key, ang: Math.round(P.angle), white: P.tintFill, dash: P.isDashing, flash: gs.cameras.main.flashEffect.isRunning }); } return out; };`;
async function stage(flags, x = 760, y = 810) {
  const p = await boot(flags);
  await p.evaluate(async ({ TAPE, x, y }) => {
    const paint = await window.__mod(/systems\/m1Paint\.js/); window.__names = {};
    for (const [n, h] of Object.entries(paint?.HERO || {})) window.__names[`${h.key}/${h.i}`] = n;
    new Function(TAPE)(); window.__stage(x, y);
  }, { TAPE, x, y });
  return p;
}
const seq = (t) => t.map((r) => r.f).filter((f, i, a) => f !== a[i - 1]);
if (on(4)) {
  console.log('\n== 4. the hero');
  const act = async (flags) => {
    const p = await stage(flags);
    const r = await p.evaluate(() => {
      const gs = window.__gs, P = gs.player, K = gs.keys, out = {};
      for (const [k, key] of [['side', 'D'], ['front', 'S'], ['back', 'W']]) {
        window.__stage(760, 800); out[`dash-${k}`] = window.__tape(40, (i) => { K[key].isDown = i < 6; if (i === 2) { P.dashCharges = 3; P.tryDash(); } });
      }
      window.__stage(760, 810); P.facing = 0; P.aim = 0;
      out.hurt = window.__tape(24, (i) => { if (i === 2) window.__hurt(120, Math.PI); });
      const edge = (n) => gs.children.list.find((o) => o.name === `m1-edge-${n}`);
      window.__stage(760, 810); window.__hurt(120, Math.PI); window.__adv(2);
      out.edge = Object.fromEntries(['left', 'right', 'top'].map((n) => [n, edge(n)?.visible ? edge(n).alpha : 0]));      // travelling left: it came from the right
      const lit = () => { const e = edge('top'); return e?.visible ? e.texture.key : null; }, fl = gs.cameras.main.flashEffect, stop = () => { fl.reset(); window.__adv(50); };
      window.__stage(760, 810); stop(); gs._onWaveCleared(0); out.wave = { flash: fl.isRunning }; window.__adv(2); out.wave.lit = lit();
      P.shieldHp = 0; window.__hurt(120, Math.PI); window.__adv(1); out.wave.then = lit(); stop();                                       // a hit outranks the reward (its 300 shield aside)
      gs.cameras.main.flash(400, 255, 0, 0, true); out.vader = fl.isRunning; stop();                                    // VADER APPROACHES! keeps its wash
      window.__stage(760, 810);
      out.melee = window.__tape(110, (i) => { if (i === 2 || i === 28 || i === 54) { P.meleeCharge = 99; P.tryMeleeCombo(0); } });
      window.__stage(760, 810); out.idle = window.__tape(100);
      window.__stage(760, 810); out.death = window.__tape(190, (i) => { if (i === 2) window.__hurt(999999, Math.PI); }); out.alive = P.alive;
      return out;
    });
    await p.close(); return r;
  };
  const [a, b] = await Promise.all([act(E), act(E + M)]);
  for (const v of ['side', 'front', 'back']) {
    const q = seq(b[`dash-${v}`]), fr = [0, 1, 2, 3].every((k) => q.includes(`dash-${v}-${k}`));
    check(`dash ${v}: launch, both flight beats and the brake are drawn, then his own frame again`, fr && q.indexOf(`dash-${v}-0`) < q.indexOf(`dash-${v}-1`) && q.lastIndexOf(`dash-${v}-3`) > q.lastIndexOf(`dash-${v}-2`) && /^(player|idle)/.test(q[q.length - 1]), q.join(' '));
  }
  check('dash: in flight he is not a rotated standing sprite (A leans him by angle, B draws upright frames)', a['dash-side'].some((r) => r.dash && Math.abs(r.ang) >= 5) && b['dash-side'].every((r) => !r.dash || r.ang === 0));
  for (const k of ['dash-side', 'hurt', 'death']) check(`${k}: no full-screen flash in B, one in A`, a[k].some((r) => r.flash) && !b[k].some((r) => r.flash));
  const fin = (t) => t.slice(54).some((r) => r.flash);
  check('melee finisher: no full-screen flash in B, one in A', fin(a.melee) && !fin(b.melee));
  check('hit: the thrown-back pose, two beats, and at most three white ticks (A: more)', ['0', '1'].every((k) => b.hurt.some((r) => /^hurt-/.test(r.f) && r.f.endsWith(k))) && b.hurt.filter((r) => r.white).length <= 3 && a.hurt.filter((r) => r.white).length > b.hurt.filter((r) => r.white).length, `white ticks A ${a.hurt.filter((r) => r.white).length} B ${b.hurt.filter((r) => r.white).length}; ${seq(b.hurt).join(' ')}`);
  check('hit: the screen edge lights on the side it came from', b.edge.right > 0.5 && b.edge.left < b.edge.right / 2 && a.edge.right === 0, JSON.stringify(b.edge));
  check('WAVE CLEAR: green edges instead of a green screen (A: the whole screen), a hit outranks it, and the boss wash is untouched', a.wave.flash && a.wave.lit === null && !b.wave.flash && b.wave.lit === 'm1-edge-h-green' && b.wave.then === 'm1-edge-h' && a.vader && b.vader, JSON.stringify([a.wave, b.wave, a.vader, b.vader]));
  const ms = seq(b.melee);
  check('melee: the first two strokes use the weight-shift poses, the finisher the somersault and the landing', ms.some((f) => /^melee-/.test(f)) && ms.filter((f) => /^flip-/.test(f)).length >= 4 && ms.includes('slam-0') && ms.includes('slam-1') && b.melee.every((r) => r.ang === 0), ms.join(' '));
  check('standing still he breathes', ['idle-side-1', 'idle-side-2', 'idle-side-3'].every((f) => seq(b.idle).includes(f)), seq(b.idle).join(' '));
  const dq = seq(b.death), first = dq.indexOf('death-0');
  check('death: thrown, bounced, down, and he lies there until the respawn (A never leaves the standing sheet)', first > 0 && [0, 1, 2, 3, 4, 5, 6].every((k) => dq[first + k] === `death-${k}`) && b.death.filter((r) => r.f === 'death-6').length > 20 && a.death.every((r) => r.f === 'player'), dq.join(' '));
  check('respawn: he lands (A: he is simply there)', dq.slice(first + 7).join(' ').startsWith('slam-0 slam-1') && b.alive, dq.slice(first + 7).join(' '));
}

// ── 5. THE FALLS ──────────────────────────────────────────────────────────
if (on(5)) {
  console.log('\n== 5. the falls');
  const kill = async (flags) => {
    const p = await stage(flags, 560, 810);
    const r = await p.evaluate(() => {
      const gs = window.__gs, out = [];
      window.__headless = true;
      const bodies = () => gs.children.list.filter((o) => o.name === 'm1-body' && o.visible);
      for (const type of ['grunt', 'shooter', 'sniper', 'shielded', 'bomber', 'swarmling']) for (const src of ['primary', 'super', 'secondary', 'melee']) {
        window.__clear(); window.__ctl()?._clearBodies(); gs.player.x = 560; gs.player.y = 810; gs.player.body.reset(560, 810); window.__adv(5);
        const e = gs.spawnEnemyAt(type, 820, 800); window.__adv(16); e.hp = 1;
        const before = { ...(window.__ctl()?.stats.falls || {}) };
        if (src === 'melee') { const P = gs.player; P.x = e.x - 130; P.y = e.y; P.body.reset(P.x, P.y); P._comboStage = 0; P.meleeCharge = 99; P.tryMeleeCombo(0); for (let i = 0; i < 30 && e.alive; i++) { e.hp = Math.min(e.hp, 1); window.__adv(1); } } else { gs._dmgSrc = src; e.damage(9999, 0); gs._dmgSrc = null; }
        window.__adv(8);
        const after = window.__ctl()?.stats.falls || {}, kind = Object.keys(after).find((k) => after[k] !== (before[k] || 0));
        const early = bodies().map((o) => o.depth), corpse = e.scene ? { depth: e.depth, vis: e.visible } : null;
        window.__adv(70); const mid = bodies().length; window.__adv(320); const end = bodies().length;
        out.push({ type, src, dead: !e.alive, kind, n: early.length, low: Math.min(...early), corpse, mid, end });
      }
      return out;
    });
    await p.close(); return r;
  };
  const [a, b] = await Promise.all([kill(E), kill(E + M)]);
  const vis = (r) => r.corpse && r.corpse.vis && r.corpse.depth > -10;
  check('A: the shipped corpse is drawn under the floor in every case (the defect this replaces)', a.every((r) => r.dead && !vis(r)), JSON.stringify(a[0].corpse));
  const want = (r) => (r.type === 'bomber' ? 'gib' : r.src === 'super' ? 'burn' : r.src === 'secondary' ? 'gib' : r.src === 'melee' ? 'cut' : 'shot');     // a Demolisher always goes up
  const wrong = b.filter((r) => !r.dead || r.kind !== want(r) || r.n < 1 || r.low < 14);
  check(`B: ${b.length} kills (6 roles x blaster, Super, blast, blade): the right fall, drawn above the floor`, wrong.length === 0, wrong.map((r) => JSON.stringify(r)).slice(0, 3).join(' ') || [...new Set(b.map((r) => r.kind))].join(' '));
  check('B: a shot or cut body is still there after 1.3 s; every body is gone after 6.6 s', b.filter((r) => ['shot', 'cut', 'gib'].includes(r.kind)).every((r) => r.mid >= 1) && b.every((r) => r.end === 0), JSON.stringify(b.map((r) => r.end)));
}

// ── 6. HITS ───────────────────────────────────────────────────────────────
if (on(6)) {
  console.log('\n== 6. hits');
  const hit = async (flags) => {
    const p = await stage(flags, 560, 810);
    const r = await p.evaluate(() => {
      const gs = window.__gs, out = [];
      window.__headless = true;
      for (const type of ['grunt', 'shooter', 'sniper', 'shielded']) {
        window.__clear(); window.__adv(5);
        const e = gs.spawnEnemyAt(type, 800, 800); window.__adv(40); e.hp = e.hpMax = 9999;
        const facing = () => (e.frame.name < 8 ? 'front' : e.frame.name < 16 ? 'back' : e.frame.name < 24 ? 'side' : 'other');
        const was = facing(), t = [];
        e.damage(40, 0);
        for (let i = 0; i < 16; i++) { window.__adv(1); t.push({ w: e.tintFill, f: facing(), bands: gs.children.list.filter((o) => o.name === 'm1-band' && o.visible).length }); }
        out.push({ type, was, white: t.filter((x) => x.w).length, wrong: was === 'front' ? 0 : t.filter((x) => x.f === 'front').length, bands: Math.max(...t.map((x) => x.bands)), late: t[15].bands });
      }
      return out;
    });
    await p.close(); return r;
  };
  const [a, b] = await Promise.all([hit(E), hit(E + M)]);
  check('white for at most three ticks in B (A: more)', b.every((r) => r.white <= 3 && r.white >= 1) && a.every((r, i) => r.white > b[i].white), `A ${a.map((r) => r.white)} B ${b.map((r) => r.white)}`);
  check('no tick facing the wrong way after a hit in B; A shows one', a.some((r) => r.wrong > 0) && b.every((r) => r.wrong === 0), `A ${a.map((r) => r.wrong)} B ${b.map((r) => r.wrong)}`);
  check('the flinch is drawn (head and trunk move off the legs)', b.every((r) => r.bands >= 2) && a.every((r) => r.bands === 0), JSON.stringify(b.map((r) => r.bands)));
}
if (on(6)) {
  const fire = async (flags) => {
    const p = await stage(flags, 560, 810);
    const r = await p.evaluate(() => {
      const gs = window.__gs, P = gs.player, out = [];
      window.__headless = true;
      for (const type of ['grunt', 'shooter', 'sniper', 'shielded', 'swarmling']) {
        window.__clear(); P.x = 560; P.y = 810; P.body.reset(560, 810); P.shieldHp = 0; P.hp = P.hpMax; window.__adv(5); window.__seed(77);
        const e = gs.spawnEnemyAt(type, type === 'swarmling' ? 640 : 900, 800); let fa = 0, at = -1; const t = [];
        for (let i = 0; i < 900 && (at < 0 || i < at + 14); i++) {
          window.__adv(1); P.hp = P.hpMax; const n = e._fireAnimTimer || 0; if (at < 0 && n > fa) at = i; fa = n;
          const w = e.weaponSprite, b = gs.children.list.filter((o) => o.name === 'm1-band' && o.visible);
          if (at >= 0) t.push({ gun: w?.active && w.visible ? `${w.x.toFixed(2)},${w.y.toFixed(2)}` : '-', body: `${e.x.toFixed(2)},${e.y.toFixed(2)}`, off: b.length ? Math.abs(b[0].x - e.x) + Math.abs(b[0].y - e.y) : 0, dox: e.displayOriginX, doy: e.displayOriginY, sx: e.scaleX });
        }
        out.push({ type, at, t });
      }
      return out;
    });
    await p.close(); return r;
  };
  const [a, b] = await Promise.all([fire(E), fire(E + M)]);
  check('every role fires or bites, at the same tick in A and B', a.every((r, i) => r.at >= 0 && r.at === b[i].at && r.t.every((x, k) => x.body === b[i].t[k].body)), a.map((r) => `${r.type}@${r.at}`).join(' '));
  check("the muzzle's own tick is A's: the gun is where the approved flash was placed", a.every((r, i) => r.type === 'swarmling' || r.t[0].gun === b[i].t[0].gun));
  check('then the shoulders ride the shot (four gun roles) and are back within 14 ticks', b.filter((r) => r.type !== 'swarmling').every((r) => r.t.slice(1, 9).some((x) => x.off >= 4) && r.t[13].off < 4) && a.every((r) => r.t.every((x) => x.off === 0)), JSON.stringify(b.map((r) => r.t.map((x) => Math.round(x.off)).join(''))));
  const S = b.find((r) => r.type === 'swarmling'), S0 = a.find((r) => r.type === 'swarmling'), mv = (r) => r.t.filter((x) => x.dox !== r.t[13].dox || x.doy !== r.t[13].doy).length;
  check('a swarmling lunges into its bite', mv(S) >= 3 && mv(S0) === 0, `B ${mv(S)} ticks, A ${mv(S0)}`);
}

// ── 7. READABLE ───────────────────────────────────────────────────────────
if (on(7)) {
  console.log('\n== 7. readable');
  const p = await stage(E + M, 760, 810);
  const r = await p.evaluate(() => {
    const gs = window.__gs, P = gs.player, bad = []; let seen = 0;
    window.__headless = true;
    for (const [dx, dy] of [[0, -40], [30, 30], [-50, 0], [0, 70]]) for (const scale of [0.8, 1.0, 2.2, 2.5]) {
      window.__clear(); window.__ctl()._clearBodies();
      const e = gs.spawnEnemyAt('grunt', P.x + 70, P.y - 30); window.__adv(20);
      gs.enemyBullets.fire?.(P.x + 60, P.y - 60, 1.2, 200, 1, 'enemy');
      gs.fx.explosion(P.x + dx, P.y + dy, scale);
      for (let i = 0; i < 40; i++) {
        window.__adv(1);
        for (const b of window.__ctl().px.blasts) {
          seen++;
          const R = b.img.displayWidth / 2, near = (o) => Math.abs(o.x - b.x) < R && Math.abs(o.y - b.y) < R;
          if (near(P) && b.img.depth >= P.depth) bad.push(`player ${b.img.depth} ${P.depth}`);
          if (e.alive && near(e) && b.img.depth >= e.depth) bad.push(`enemy ${b.img.depth} ${e.depth}`);
          for (const g of gs.hostileBullets) for (const q of g?.getChildren?.() || []) if (q.active && near(q) && b.img.depth > q.y) bad.push(`round ${b.img.depth} ${q.y}`);
        }
      }
    }
    return { seen, bad: bad.slice(0, 5), n: bad.length };
  });
  check(`a blast is never drawn over the player, a live enemy or a round in flight (${r.seen} frames)`, r.seen > 200 && r.n === 0, r.bad.join(' | '));
  await p.close();
}

// ── 8. LIFE ───────────────────────────────────────────────────────────────
if (on(8)) {
  console.log('\n== 8. life');
  const p = await stage(E + M);
  const r = await p.evaluate(async () => {
    const g = window.game, out = { snaps: [] };
    const snap = () => { const gs = window.__gs = g.scene.getScene('Game'), ev = {}; for (const n of gs.events.eventNames()) ev[String(n)] = gs.events.listenerCount(n); return { ev: JSON.stringify(ev), own: Object.keys(gs).filter((k) => typeof gs[k] === 'function').sort().join(), fx: !!gs.fx && Object.getOwnPropertyDescriptor(gs, 'fx').writable === true, m1: gs.children.list.filter((o) => /^m1-/.test(o.name || '')).length, live: !!window.__ctl()?.px }; };
    window.__headless = true;
    for (let k = 0; k < 4; k++) {
      g.scene.getScene('Game').scene.restart({ mode: 'endless', seed: 4242 }); window.__adv(2);
      const gs = window.__gs = g.scene.getScene('Game'); for (let i = 0; i < 400 && !gs.roomSpec; i++) window.__adv(1);
      window.__adv(20); out.snaps.push(snap());
      gs.player.tryDash(); window.__adv(20); gs.spawnEnemyAt('grunt', 700, 700).damage(9999, 0); window.__adv(5);
    }
    const gs = window.__gs, C = window.__ctl(); window.__clear(); C._clearBodies();
    for (let i = 0; i < 24; i++) { gs.spawnEnemyAt('grunt', 600 + (i % 6) * 60, 700 + (i % 4) * 50).damage(9999, 0); window.__adv(9); }
    window.__adv(40);
    out.bodies = C.bodies.filter((b) => !b.going).length; out.images = gs.children.list.filter((o) => o.name === 'm1-body').length;
    // the next room: a new decal layer, a clean floor
    window.__clear(); const rt = gs.decalRT; gs.loadRoom(gs.roomSpec); window.__adv(3); out.room = { changed: gs.decalRT !== rt, bodies: C.bodies.length };
    out.parts = C.px.stats;
    return out;
  });
  const [s1, , , s4] = r.snaps;
  check('four restarts: the same listeners, wrappers and objects each time, and M1 live', s1.ev === s4.ev && s1.own === s4.own && s1.m1 === s4.m1 && r.snaps.every((s) => s.live && s.fx), s1.ev === s4.ev ? `${s1.m1} m1 objects` : `${s1.ev}\n${s4.ev}`);
  check('24 kills in a row: bodies are capped (12), images pooled', r.bodies <= 13 && r.images <= 60, JSON.stringify({ bodies: r.bodies, images: r.images }));
  check('a new room starts clean', r.room.changed && r.room.bodies === 0, JSON.stringify(r.room));
  check('particles stay inside their budget (460)', r.parts.peak <= 460, JSON.stringify(r.parts));
  await p.close();
}

// ── 9. NOT TOUCHED ────────────────────────────────────────────────────────
if (on(9)) {
  console.log('\n== 9. not touched');
  const run = async (flags) => {
    const p = await stage(flags, 560, 810);
    const r = await p.evaluate(() => {
      const gs = window.__gs, out = {};
      window.__headless = true;
      const look = (o) => [o.texture.key, o.frame.name, Math.round(o.angle * 100), Math.round(o.scaleX * 1000), o.tintFill, o.tintTopLeft, o.visible, Math.round(o.depth)].join();
      window.__seed(77);
      const c = gs.spawnChampion(820, 800); window.__adv(30); const t = [];
      for (let i = 0; i < 60; i++) { if (i % 10 === 3) c.damage(20, 0); window.__adv(1); t.push(look(c)); }
      c.hp = 1; c._stagger = null; for (let i = 0; i < 6 && c.alive; i++) c.damage(99999, 0);
      for (let i = 0; i < 40; i++) { window.__adv(1); t.push(c.scene ? look(c) : '-'); }
      out.captain = t.join('|'); out.capDead = !c.alive;
      window.__clear(); window.__seed(78);
      gs.spawnBoss(900, 760); const b = gs.boss, v = [];
      for (let i = 0; i < 160; i++) { if (i % 20 === 9) b.damage?.(50, 0); window.__adv(1); v.push(look(b)); }
      out.vader = v.join('|');
      const pop = []; for (const s of [1.5, 1.1]) { const n = gs.children.list.length; gs.fx.explosion(700, 700, s); pop.push(gs.children.list.slice(n).some((o) => o.texture?.key.startsWith('explosion') && o.visible)); }
      out.pops = pop;
      return out;
    });
    await p.close(); return r;
  };
  const [a, b] = await Promise.all([run(E), run(E + M)]);
  check('the Shock Captain, standing, hit and dying: every frame as in A', a.captain === b.captain && a.capDead && b.capDead);
  check('Vader, entering, moving and hit: every frame as in A', a.vader === b.vader && a.vader.length > 1000);
  check("the Super's pops are still the approved ones", a.pops.every(Boolean) && b.pops.every(Boolean), JSON.stringify(b.pops));
}

// ── 10. THE PREVIOUS BUILD ────────────────────────────────────────────────
if (on(10) && opt('old', '')) {
  console.log('\n== 10. the previous build');
  const n = Math.min(TICKS, 600);
  for (const [label, flags, q] of [['R1, no flags, SWARM TIDE', '', Q.swarm], ['E, CROSSFIRE', E, Q.cross], ['motion=m1 without its base (ignored), CROSSFIRE', 'motion=m1', Q.cross]]) {
    const [a, b] = await Promise.all([replay(flags, q, { ticks: n, headless: false }, opt('old')), replay(flags, q, { ticks: n, headless: false })]);
    const d = firstDiff(a.state, b.state), l = firstDiff(a.looks, b.looks);
    check(`${label}: ${n} rendered ticks, state, draws and every sprite's look as in the previous build`, d < 0 && l < 0 && a.hurts > 0, `state ${d}, looks ${l}, ${a.draws} draws, ${a.hurts} hits`);
  }
}

const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} passed${bad.length ? ` — FAILED: ${bad.map((b) => b.name).join(' | ')}` : ''}`);
if (SELF) { const caught = [2, 3].filter(on).every((n) => bad.some((b) => (n === 2 ? /state \+ draws/ : /texture, frame/).test(b.name))); console.log(caught ? 'SELFTEST OK: the injected faults were caught' : 'SELFTEST FAILED: an injected fault went unnoticed'); process.exit(caught ? 0 : 1); }
process.exit(bad.length ? 1 : 0);
