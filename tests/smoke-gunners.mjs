// G1, THE PLANTED-SHOT RELEASE (`?gunners=g1`, src/systems/gunnerRelease.js): a Gunner or Rifleman who loses his line inside the
// warning drops that shot, walks on, and warns in full before the next. docs/engineering/enemies.md, "The planted shot".
//
// Every staged claim is asked of the game without the flag in the same run: where it says "today's game fails this", a pass there is
// a failure here. Section 5 plays seeded fights against a server of the build before (`--old=`, default :5174; 9835ab3).
// usage: node tests/smoke-gunners.mjs [--only=1,2,3,4,5] [--old=URL]      about a minute
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { CHROME, bootPage } from './diag-stuck-audit.mjs';
import { installTac } from './diag-tactical-engagement.mjs';
import { Q } from './diag-integrated-r0.mjs';
import { lookOf, resolveLook } from '../src/systems/look.js';

const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const only = opt('only', '1,2,3,4,5').split(','), OLD = opt('old', 'http://localhost:5174/');
let ok = 0, bad = 0; const check = (n, p, note = '') => { p ? ok++ : bad++; console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${note !== '' ? `  (${typeof note === 'string' ? note : JSON.stringify(note)})` : ''}`); };
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
const ROLES = [['shooter', false], ['shooter', true], ['grunt', false], ['grunt', true]], name = ([t, e]) => `${e ? 'Elite ' : ''}${t === 'shooter' ? 'Gunner' : 'Rifleman'}`;

// A bare floor, one man 210 px from a player who stands still, and a box round the player that cuts every line while it is up.
const stage = async (flags) => { const p = await bootPage(browser, { q: 'encdbg=1&room=hangar&sector=1', seed: 77, baseline: null, plain: true, flags }); await p.evaluate(() => {
  const gs = window.__gs, P = gs.player; window.__headless = true; gs.arenaActive = false; gs._spawnQueue = [];
  const sweep = () => { for (const e of gs.enemies.getChildren().slice()) gs._destroyEnemyFully(e); for (const g of gs.hostileBullets) for (const b of g.getChildren()) if (b.active) b.kill?.(); };
  for (const w of gs.walls.getChildren().slice()) w.destroy(); const B = gs.physics.world.bounds, X = B.centerX, Y = B.centerY;
  const rect = (x, y, w, h) => { const r = gs.player.getBounds(); r.setTo(x, y, w, h); return r; }, box = [rect(X - 50, Y - 50, 100, 8), rect(X - 50, Y + 42, 100, 8), rect(X - 50, Y - 50, 8, 100), rect(X + 42, Y - 50, 8, 100)];
  /** cut: [ms left on the shot when the line goes, ms it stays gone]; null: never. Runs until the first shot after it, or `max` ticks. */
  window.__scene = ({ type, elite, cut, dt = 1000 / 60, max = 400, seed = 5, far = 210 }) => {
    sweep(); gs.losRects = []; P.body.reset(X, Y); window.__seed(seed); window.__draws = 0;
    const e = gs.spawnEnemyAt(type, X + far, Y, { elite }), g = window.game, out = { trace: [], shots: [] }; let t = 0, gone = -1, warnAt = -1, lit = 0, fired = false, cutAt = null, x0 = 0, y0 = 0;
    const glow = () => (e._weaponFx ? e._weaponFx.chargeT >= 0 : !!e.weaponSprite?.isTinted), on = (s) => { if (s === e) fired = true; }; gs.events.on('shooter-fire', on);
    for (let i = 0; i < max; i++) {
      const w0 = e._warnFlashed;
      if (cut && gone < 0 && e._leg?.mode === 'pocket' && w0 && e.fireCd <= cut[0]) { gone = 0; gs.losRects = box; cutAt = e.fireCd; x0 = e.x; y0 = e.y; }
      if (gone >= 0 && gs.losRects.length && gone >= cut[1]) { gs.losRects = []; out.backWarned = e._warnFlashed; out.walked = Math.round(Math.hypot(e.x - x0, e.y - y0)); }
      const g0 = glow(); P.body.reset(X, Y); window.__t += dt; g.headlessStep(window.__t, dt); t += dt; if (gone >= 0) gone += dt;
      if (e._warnFlashed && !w0) { warnAt = t; lit = 0; } if (e._warnFlashed && glow()) lit += dt;
      out.trace.push([+e.x.toFixed(3), +e.y.toFixed(3), +e.fireCd.toFixed(3), window.__draws].join());
      if (fired) { fired = false; out.shots.push({ i, warned: Math.round(t - warnAt), lit: Math.round(lit), litBefore: g0, afterBack: gone >= 0 ? Math.round(gone - cut[1]) : null }); if (gone >= 0 && !gs.losRects.length) break; }
    }
    gs.events.off('shooter-fire', on); out.cutAt = cutAt; out.drops = e._gunnerRelease?.drops ?? null; gs.losRects = []; return out;
  };
}); return p; };
const run = (p, o) => p.evaluate((o) => window.__scene(o), o);

const needStage = ['2', '3', '4'].some((s) => only.includes(s)), [OFF, ON] = needStage ? await Promise.all([stage(''), stage('gunners=g1')]) : [];

if (only.includes('1')) { console.log('\n1. who gets it');
  const P = (s) => new URLSearchParams(s); check('the flag does not decide the look: with it the link is still the full look', lookOf(P('gunners=g1')) === 'full' && resolveLook(P('gunners=g1')).get('feel') === 'f1');
  const who = async (flags) => { const p = await bootPage(browser, { q: 'encdbg=1&room=hangar&sector=1', baseline: null, plain: true, flags }); const r = await p.evaluate(() => { const gs = window.__gs, r = {}; for (const [k, t, s] of [['shooter', 'shooter', {}], ['shooterE', 'shooter', { elite: true }], ['grunt', 'grunt', {}], ['gruntE', 'grunt', { elite: true }], ['nemesis', 'shooter', { legacyArt: true }], ['nemesisR', 'grunt', { legacyArt: true }], ['swarmling', 'swarmling', {}], ['sniper', 'sniper', {}], ['shielded', 'shielded', {}], ['bomber', 'bomber', {}]]) r[k] = !!gs.spawnEnemyAt(t, 300, 300, s)._gunnerRelease; return Object.keys(r).filter((k) => r[k]).join(); }); await p.close(); return r; };
  const [a, b, c, d, e] = await Promise.all(['gunners=g1', '', 'gunners=g1&baseline=legacy', 'gunners=g1&move=v2', 'gunners=1'].map(who));
  check('with it: Gunner and Rifleman, Regular and Elite, and nobody else', a === 'shooter,shooterE,grunt,gruntE', a); check('a plain link: nobody', b === '', b); check('never on the older movements (baseline=legacy, move=v2), nor for another value', c === '' && d === '' && e === '', [c, d, e]);
}
if (only.includes('2')) { console.log('\n2. the line goes for good: he stands / he walks on, and the next warning is whole');
  for (const r of ROLES) for (const left of [130, 250]) { const o = { type: r[0], elite: r[1], cut: [left, 3000] }, a = await run(OFF, o), b = await run(ON, o), A = a.shots.at(-1), B = b.shots.at(-1), n = `${name(r)}, ${Math.round(b.cutAt)} ms left`;
    check(`${n}: the shot is dropped and he walks on`, b.drops >= 1 && b.backWarned === false && b.walked > 40, [b.drops, b.walked]); if (left === 130) check('    today\'s game fails this: he stands where he was', a.backWarned && a.walked < 12, a.walked);
    check(`${n}: when the player shows himself the next shot comes after a whole warning, lit to the end`, B.afterBack >= 299 && B.warned >= 299 && B.lit >= 283 && B.litBefore, B); check('    today\'s game fails this: unlit, and sooner', !A.litBefore && A.afterBack < left + 40, A); }
  for (const dt of [1000 / 30, 1000 / 120]) { const b = await run(ON, { type: 'shooter', cut: [130, 2000], dt, max: 900 }), B = b.shots.at(-1); check(`the same at ${Math.round(1000 / dt)} frames a second`, b.drops >= 1 && b.walked > 30 && B.afterBack >= 299 && B.litBefore, [b.walked, B]); }
  const two = await run(ON, { type: 'shooter', cut: [130, 170] }), T = two.shots.at(-1); check('gone for 170 ms: dropped, and the warning begins again the moment the line is back', two.drops === 1 && T.afterBack >= 299 && T.afterBack <= 340, T);
}
if (only.includes('3')) { console.log('\n3. a flicker of the line does not touch him');
  for (const r of ROLES) for (const gap of [33, 80, 130]) { const o = { type: r[0], elite: r[1], cut: [130, gap] }, a = await run(OFF, o), b = await run(ON, o); check(`${name(r)}, ${gap} ms: every step and the shot are today's`, b.drops === 0 && a.trace.join(' ') === b.trace.join(' ') && a.shots.length === b.shots.length && b.cutAt != null); check('    and the gun is lit until it fires', b.shots.at(-1).litBefore, b.shots.at(-1)); }
}
if (only.includes('4')) { console.log('\n4. while he can see the player nothing changes');
  for (const r of ROLES) for (const far of [210, 520]) { const o = { type: r[0], elite: r[1], cut: null, max: 1500, far, seed: 31 }, a = await run(OFF, o), b = await run(ON, o); check(`${name(r)} from ${far} px: 25 s of steps, cooldowns, shots and random draws are today's`, a.trace.join(' ') === b.trace.join(' ') && a.shots.length > 5 && JSON.stringify(a.shots) === JSON.stringify(b.shots), `${a.shots.length} shots`); }
}
await OFF?.close(); await ON?.close();
if (only.includes('5')) { console.log(`\n5. without the flag the fights are the previous build's (${OLD})`);
  const fight = async (base, q, seed, mode, flags) => { const p = await bootPage(browser, { ...(base ? { base } : {}), q, seed, baseline: null, plain: !flags, flags }); await installTac(p); const r = await p.evaluate(({ seed, mode }) => { window.__headless = true; const T = window.__tac; T.begin({ seed, pilot: { mode }, fire: 7 }); for (let i = 0; i < 1500; i++) T.step(); return { t: T.trace.map((x) => x.join()).join(' '), h: T.hits.length, d: window.__draws }; }, { seed, mode }); await p.close(); return r; };
  const up = await fetch(OLD).then((r) => r.ok, () => false); check('the previous build answers', up, OLD);
  if (up) for (const [q, seed, mode, flags, n] of [['p_detention_s6w2', 1001, 'hide', '', 'plain link, Detention'], ['p_corridor_s14w3', 8920, 'handset', '', 'plain link, Junction'], ['p_hangar_s2w1', 1001, 'hide', 'look=r1', 'look=r1, Hangar'], ['p_detention_s6w2', 1001, 'hide', 'baseline=legacy', 'baseline=legacy, Detention']]) { const [a, b] = await Promise.all([fight(OLD, Q[q], seed, mode, flags), fight('', Q[q], seed, mode, flags)]); check(`${n}: 1500 ticks the same, draws too`, a.t === b.t, [a.d, b.d, a.h, b.h]); }
}
await browser.close(); console.log(`\n${ok} of ${ok + bad} passed`); process.exit(bad ? 1 : 0);
