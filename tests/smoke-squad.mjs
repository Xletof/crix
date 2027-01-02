// THE SQUAD (`?gunners=g2`, src/squad/): Gunners and Riflemen find a way round cover, work in pairs, push a player who hides and fall
// back when hurt; every shot is announced. docs/engineering/enemies.md, "The squad".
//
// Every staged claim is asked of the game without the flag in the same run: where it says "today's game fails this", a pass there is
// a failure here. Section 7 plays seeded fights against a server of the build before (`--old=`, default :5174; 570c798).
// usage: node tests/smoke-squad.mjs [--only=1,2,3,4,5,6,7] [--old=URL]      about two minutes; side by side by section, under one
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { CHROME, bootPage } from './diag-stuck-audit.mjs';
import { installTac } from './diag-tactical-engagement.mjs';
import { Q } from './diag-integrated-r0.mjs';
import { fight as watched } from './diag-squad.mjs';
import { lookOf, resolveLook } from '../src/systems/look.js';

const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const only = opt('only', '1,2,3,4,5,6,7').split(','), OLD = opt('old', 'http://localhost:5174/'), ROOMS = ['hangar', 'corridor', 'detention', 'vader'];
let ok = 0, bad = 0; const check = (n, p, note = '') => { p ? ok++ : bad++; console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${note !== '' ? `  (${typeof note === 'string' ? note : JSON.stringify(note)})` : ''}`); };
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-setuid-sandbox'] }), errs = [];
const open = async (room, flags) => { const p = await bootPage(browser, { q: `encdbg=1&room=${room}&sector=1`, seed: 77, baseline: null, plain: true, flags }); p.on('pageerror', (e) => errs.push(e.message)); await installTac(p); await p.evaluate(() => {
  const gs = window.__gs, P = gs.player, T = window.__tac; window.__headless = true; const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const size = (tr) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of tr) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return Math.hypot(x1 - x0, y1 - y0); };
  /** men [[type, x, y, elite]] and a player who stands at `at` (or a pilot's name). Times in s. */
  window.__play = ({ men, at, pilot, ticks, seed = 1, hurt }) => {
    T.stage({ seed, fire: 0, player: pilot ? { mode: pilot } : { mode: 'stand', x: at[0], y: at[1] }, actors: men.map(([type, x, y, elite]) => ({ type, x, y, elite })) }); if (gs.__squad) { gs.__squad.hide = 0; gs.__squad.push = false; } if (pilot) P.body.reset(at[0], at[1]);
    const es = gs.enemies.getChildren().filter((e) => e._v22), R = es.map(() => ({ first: null, tr: [], box: 0, phases: [], shots: 0 })), out = { two: null, twoShare: 0, unseen: 0, push: 0, dist: [] }; let blind = 0; const on = (s) => { const i = es.indexOf(s); if (i >= 0) { R[i].shots++; if (R[i].phases.at(-1) === 'back') out.shotOnTheRun = true; } }; gs.events.on('shooter-fire', on);
    for (let i = 0; i < ticks; i++) {
      P.hp = P.hpMax; if (!pilot) P.body.reset(at[0], at[1]); if (hurt && i === hurt[0]) es[0].damage(es[0].hpMax * hurt[1], 0, -1); T.step(); const b = [];
      es.forEach((e, k) => { const r = R[k]; if (!e.alive) return; if (e._man && r.phases.at(-1) !== e._man.phase) r.phases.push(e._man.phase); if (e.canSee(P)) { r.first ??= +(i / 60).toFixed(2); r.tr.length = 0; b.push(Math.atan2(e.y - P.y, e.x - P.x)); } else { r.tr.push([e.x, e.y]); if (r.tr.length % 6 === 0) while (r.tr.length > 1 && size(r.tr) > 40) r.tr.splice(0, 6); r.box = Math.max(r.box, r.tr.length); } });
      if (b.some((x) => b.some((y) => Math.abs(wrap(x - y)) >= Math.PI / 3))) { out.two ??= +(i / 60).toFixed(2); out.twoShare++; } blind = b.length ? 0 : blind + 1; out.unseen = Math.max(out.unseen, blind); if (gs.__squad?.push) out.push++; if (i % 30 === 0) out.dist.push(Math.round(Math.hypot(es[0].x - P.x, es[0].y - P.y)));
    }
    gs.events.off('shooter-fire', on); return { ...out, twoShare: +(out.twoShare / ticks).toFixed(2), unseen: +(out.unseen / 60).toFixed(1), push: +(out.push / ticks).toFixed(2), men: R.map((r) => ({ first: r.first, box: +(r.box / 60).toFixed(2), phases: r.phases, shots: r.shots })) };
  };
}); return p; };
const play = (p, o) => p.evaluate((o) => window.__play(o), o);
const needs = ['2', '4', '5'].some((s) => only.includes(s)), [OFF, ON] = needs ? await Promise.all([open('hangar', ''), open('hangar', 'gunners=g2')]) : [];

if (only.includes('1')) { console.log('\n1. who gets it');
  const P = (s) => new URLSearchParams(s); check('the flag does not decide the look: with it the link is still the full look', lookOf(P('gunners=g2')) === 'full' && resolveLook(P('gunners=g2')).get('feel') === 'f1');
  const who = async (flags) => { const p = await bootPage(browser, { q: 'encdbg=1&room=hangar&sector=1', baseline: null, plain: true, flags }); const r = await p.evaluate(() => { const gs = window.__gs, r = {}; for (const [k, t, s] of [['shooter', 'shooter', {}], ['shooterE', 'shooter', { elite: true }], ['grunt', 'grunt', {}], ['gruntE', 'grunt', { elite: true }], ['nemesis', 'shooter', { legacyArt: true }], ['nemesisR', 'grunt', { legacyArt: true }], ['swarmling', 'swarmling', {}], ['sniper', 'sniper', {}], ['shielded', 'shielded', {}], ['bomber', 'bomber', {}]]) r[k] = !!gs.spawnEnemyAt(t, 300, 300, s)._man; return Object.keys(r).filter((k) => r[k]).join(); }); await p.close(); return r; };
  const [a, ...no] = await Promise.all(['gunners=g2', '', 'gunners=g1', 'gunners=g2&baseline=legacy', 'gunners=g2&move=v2', 'gunners=1'].map(who));
  check('with it: Gunner and Rifleman, Regular and Elite, and nobody else (swarmlings stay a swarm, a nemesis stays himself)', a === 'shooter,shooterE,grunt,gruntE', a); check('a plain link, g1, the older movements, another value: nobody', no.every((x) => x === ''), no);
}
if (only.includes('2')) { console.log('\n2. the recording: one above the container, the player right below it, 20 s');
  for (const type of ['grunt', 'shooter']) for (const elite of [false, true]) { const rows = []; let never = 0; for (const [ex, ey, px, py] of [[1320, 385, 1320, 520], [1300, 385, 1330, 520], [1340, 385, 1310, 530]]) { const o = { men: [[type, ex, elite ? ey - 20 : ey, elite]], at: [px, py], ticks: 1200 }; rows.push((await play(ON, o)).men[0]); if (type === 'grunt' && !elite) never += (await play(OFF, o)).men[0].first === null; }
    const n = `${elite ? 'Elite ' : ''}${type === 'grunt' ? 'Rifleman' : 'Gunner'}`; check(`${n}: sees him within 1.5 s, is never boxed in for half a second, and shoots`, rows.every((r) => r.first !== null && r.first <= 1.5 && r.box < 0.5 && r.shots >= 8), rows.map((r) => [r.first, r.box, r.shots])); if (type === 'grunt' && !elite) check('    today\'s game fails this: he never sees him', never === 3, never); }
}
if (only.includes('3')) { console.log('\n3. any place to any place, in all four rooms');
  await Promise.all(ROOMS.map(async (room) => { const p = await open(room, 'gunners=g2'); const r = await p.evaluate(async () => {
    const { Nav } = await import('/src/squad/nav.js'), gs = window.__gs, { w, h } = gs.roomSpec.bounds, rects = gs.losRects.map((q) => ({ x: q.x, y: q.y, r: q.right, b: q.bottom })), pits = gs.__pits?.r || [], out = { sight: 0, walks: 0, lost: 0, cut: 0, long: 0, rows: [] };
    let sd = 99; const rnd = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; }, navs = { 22: new Nav(rects, pits, w, h, 22), 42: new Nav(rects, pits, w, h, 42) };
    const probe = gs.spawnEnemyAt('sniper', w / 2, 100, {}); for (let i = 0; i < 60000; i++) { const g = i % 3 ? 1 : 10, a = Math.round(rnd() * w / g) * g, b = Math.round(rnd() * h / g) * g, c = i % 5 ? Math.round(rnd() * w / g) * g : a, d = i % 7 ? Math.round(rnd() * h / g) * g : b; if (probe._hasLOS(a, b, c, d) !== navs[22].sight(a, b, c, d)) out.sight++; }
    // the walks against a plain search over every corner, none left out
    for (const r of [22, 42]) { const n = navs[r], N = n.n, G = new Float64Array(N * N).fill(Infinity); for (let i = 0; i < N; i++) { G[i * N + i] = 0; for (let j = 0; j < i; j++) if (n.clear(n.X[i], n.Y[i], n.X[j], n.Y[j])) G[i * N + j] = G[j * N + i] = Math.hypot(n.X[i] - n.X[j], n.Y[i] - n.Y[j]); } for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) G[i * N + j] = Math.min(G[i * N + j], G[i * N + k] + G[k * N + j]);
      for (let t = 0; t < 1200; t++) { let ax, ay, bx, by; do { ax = rnd() * w; ay = rnd() * h; } while (!n.free(ax, ay)); do { bx = rnd() * w; by = rnd() * h; } while (!n.free(bx, by)); let best = n.clear(ax, ay, bx, by) ? Math.hypot(ax - bx, ay - by) : Infinity; const to = []; for (let j = 0; j < N; j++) to.push(n.clear(bx, by, n.X[j], n.Y[j]) ? Math.hypot(bx - n.X[j], by - n.Y[j]) : Infinity); for (let i = 0; i < N; i++) if (n.clear(ax, ay, n.X[i], n.Y[i])) { const d = Math.hypot(ax - n.X[i], ay - n.Y[i]); for (let j = 0; j < N; j++) best = Math.min(best, d + G[i * N + j] + to[j]); }
        out.walks++; const way = n.from(ax, ay).way(bx, by); if (!way) { if (best < Infinity) out.lost++; continue; } let L = 0, x = ax, y = ay; for (let i = 0; i < way.length; i += 2) { if (!n.clear(x, y, way[i], way[i + 1])) out.cut++; L += Math.hypot(way[i] - x, way[i + 1] - y); x = way[i]; y = way[i + 1]; } out.long = Math.max(out.long, L - best); } }
    for (let n = 0; n < 24; n++) { const type = n % 2 ? 'shooter' : 'grunt', elite = n % 4 > 1, nav = navs[elite ? 42 : 22]; let ex, ey, px, py; do { ex = rnd() * w; ey = rnd() * h; px = rnd() * w; py = rnd() * h; } while (!nav.free(ex, ey) || !navs[22].free(px, py) || nav.sight(ex, ey, px, py) || Math.hypot(ex - px, ey - py) > 650); const m = window.__play({ men: [[type, ex, ey, elite]], at: [px, py], ticks: 420 }).men[0]; out.rows.push([m.first, m.box]); }
    return out; }); await p.close();
    check(`${room}: what a man sees is what the frozen sight test says, 60,000 lines`, r.sight === 0, r.sight); check(`${room}: ${r.walks} random walks for both bodies: always a way, never through anything, never over 3 px longer than the shortest there is`, !r.lost && !r.cut && r.long < 3, [r.lost, r.cut, +r.long.toFixed(2)]);
    const f = r.rows.map((x) => x[0]); check(`${room}: 24 men put down out of sight of a player anywhere: all find him within 5 s, none boxed in for 0.6 s`, f.every((x) => x !== null && x <= 5) && r.rows.every((x) => x[1] < 0.6), [Math.max(...f.map((x) => x ?? 99)), Math.max(...r.rows.map((x) => x[1]))]); }));
}
if (only.includes('4')) { console.log('\n4. teamwork: one holds him, another comes from the side');
  for (const [n, men, at, by, old] of [['two Riflemen from the same side, in the open', [['grunt', 760, 250], ['grunt', 860, 250]], [820, 640], 1.6, null], ['two Gunners and a Rifleman from the same side, in the open', [['shooter', 760, 250], ['shooter', 860, 250], ['grunt', 800, 220]], [820, 640], 2.6, null], ['a Rifleman and a Gunner at the recorded container', [['grunt', 1300, 380], ['shooter', 1340, 370]], [1320, 520], 1.6, true]]) {
    const o = [1, 2, 3].map((seed) => ({ men, at, ticks: 720, seed })), b = []; for (const x of o) b.push(await play(ON, x)); check(`${n}: he is under fire from two sides within ${by} s`, b.every((r) => r.two !== null && r.two <= by), b.map((r) => [r.two, r.twoShare])); if (old) { const a = await play(OFF, o[0]); check('    today\'s game fails this: never in 12 s', a.two === null, a.two); } }
  const far = (await play(ON, { men: [['shooter', 760, 250], ['shooter', 860, 250], ['grunt', 800, 220]], at: [820, 640], ticks: 720 })).men; check('and all of them shoot', far.every((m) => m.shots >= 5), far.map((m) => m.shots));
}
if (only.includes('5')) { console.log('\n5. reactions');
  const hide = { men: [['shooter', 800, 280]], at: [800, 760], pilot: 'hide', ticks: 1800 }, h = await play(ON, hide), h0 = await play(OFF, hide); check('a player who keeps the cover between them is pushed: closer than a Gunner ever comes by himself', h.push > 0.3 && Math.min(...h.dist.slice(12)) < 205, [h.push, Math.min(...h.dist.slice(12))]); check('    and is never out of sight as long as today', h.unseen <= 4 && h0.unseen > 8, [h.unseen, h0.unseen]);
  const still = await play(ON, { men: [['shooter', 760, 400], ['grunt', 860, 400]], at: [820, 640], ticks: 900 }); check('a player in the open is not pushed', still.push === 0, still.push);
  for (const [type, far] of [['grunt', 150], ['shooter', 200]]) { const duo = [[type, 760, 420], ['shooter', 900, 380]], r = await play(ON, { men: duo, at: [820, 640], ticks: 600, hurt: [90, 0.55] }), ph = r.men[0].phases; check(`a ${type === 'grunt' ? 'Rifleman' : 'Gunner'} brought under half while his mate has the player runs for cover, once, and comes back to fight`, ph.filter((x) => x === 'back').length === 1 && Math.max(...r.dist.slice(3, 9)) > far && ['fight', 'leg', 'go'].includes(ph.at(-1)) && r.men[0].shots > 3, [ph.slice(0, 9).join(' '), r.dist.slice(2, 12)]); check('    and does not shoot on the run', !r.shotOnTheRun);
    const light = await play(ON, { men: duo, at: [820, 640], ticks: 300, hurt: [90, 0.3] }); check('    a lighter wound does not send him off', !light.men[0].phases.includes('back')); const alone = await play(ON, { men: duo.slice(0, 1), at: [820, 640], ticks: 300, hurt: [90, 0.55] }); check('    nor does the last man run', !alone.men[0].phases.includes('back')); }
}
await OFF?.close(); await ON?.close();
if (only.includes('6')) { console.log('\n6. whole fights: nobody freezes and every shot is announced');
  const cells = [['p_hangar_s2w1', 'hide'], ['p_corridor_s3w1', 'handset'], ['p_detention_s6w2', 'hide'], ['p_corridor_s14w3', 'circle']]; await Promise.all(cells.map(async ([cell, pilot]) => { const r = await watched(browser, { cell, pilot, seed: 1001, flags: 'gunners=g2', ticks: 1800 }); check(`${cell}, ${pilot}: no man boxed in for 2 s (a breath behind cover is one), none fires from one spot for 4`, r.boxed < 2 && r.parked < 4, [r.boxed, r.parked]); check('    every gun was lit the tick before it fired', r.dark === 0 && r.shots > 20, [r.dark, r.shots]); if (r.errs) errs.push(...r.errs); }));
  const old = await watched(browser, { cell: 'p_detention_s6w2', pilot: 'hide', seed: 1001, flags: '', ticks: 1800 }); check('    today\'s game fails both', old.boxed > 5 && old.dark > 0, [old.boxed, old.dark]);
}
if (only.includes('7')) { console.log(`\n7. without the flag the fights are the previous build's (${OLD})`);
  const fight = async (base, q, seed, mode, flags) => { const p = await bootPage(browser, { ...(base ? { base } : {}), q, seed, baseline: null, plain: !flags, flags }); await installTac(p); const r = await p.evaluate(({ seed, mode }) => { window.__headless = true; const T = window.__tac; T.begin({ seed, pilot: { mode }, fire: 7 }); for (let i = 0; i < 1500; i++) T.step(); return { t: T.trace.map((x) => x.join()).join(' '), h: T.hits.length, d: window.__draws }; }, { seed, mode }); await p.close(); return r; };
  const up = await fetch(OLD).then((r) => r.ok, () => false); check('the previous build answers', up, OLD);
  if (up) for (const [q, seed, mode, flags, n] of [['p_detention_s6w2', 1001, 'hide', '', 'plain link, Detention'], ['p_corridor_s14w3', 8920, 'handset', '', 'plain link, Junction'], ['p_hangar_s2w1', 1001, 'hide', 'look=r1', 'look=r1, Hangar'], ['p_detention_s6w2', 1001, 'hide', 'baseline=legacy', 'baseline=legacy, Detention'], ['p_hangar_s2w1', 1001, 'hide', 'gunners=g1', 'gunners=g1, Hangar']]) { const [a, b] = await Promise.all([fight(OLD, Q[q], seed, mode, flags), fight('', Q[q], seed, mode, flags)]); check(`${n}: 1500 ticks the same, draws too`, a.t === b.t && a.d === b.d && a.t.length > 1000, [a.d, b.d, a.h, b.h]); }
}
check('no errors on any page', errs.length === 0, errs.slice(0, 3));
await browser.close(); console.log(`\n${ok} of ${ok + bad} passed`); process.exit(bad ? 1 : 0);
