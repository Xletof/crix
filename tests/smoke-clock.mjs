// ONE GAME SPEED (engine fix `clock`, systems/frameClock.js; HANDOVER register #38).
//
// A = `?eng=off` (Phaser's own frame clock), B = the link a player opens. The defect: for 120 frames after boot and after every
// return to the page Phaser caps a frame at 16.67 ms, so a phone below 60 fps starts in slow motion and then jumps to full speed.
//
//   1  fed by hand, as the browser would: what the game is given over what was real, right after a return to the page
//   2  a steady game is untouched: after those 120 frames, with no hitch, the value is Phaser's own
//   3  live, on a slowed-down page: the first seconds after boot run at real speed (A: they do not)
//
// usage: node tests/smoke-clock.mjs [--base=URL]        four pages; under a minute
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';

const BASE = (process.argv.find((a) => a.startsWith('--base=')) || '').slice(7) || 'http://localhost:5173/';
const FLAGSHIP = 'visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1&motion=m1';
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`); };
const near = (x, y, d) => Math.abs(x - y) <= d;

// one browser per page: pages of one origin share a renderer thread
async function run(q, slow) {
  const br = await chromium.launch({ args: ['--no-sandbox'] });
  const p = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  if (slow) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: slow });
  await p.goto(`${BASE}?${q}`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.game?.scene?.isActive('Title'), null, { timeout: 60000, polling: 20 });
  const r = slow ? await p.evaluate(async () => {
    // into a fight, then the page is "returned to": Phaser starts its 120 frames again. Every real frame of the next 80 is logged
    const L = window.game.loop, S = window.game.scene;
    S.getScene('Title').scene.start('Game', { mode: 'endless' });
    const until = async (f) => { while (!f()) await new Promise((k) => setTimeout(k, 50)); };
    await until(() => S.getScene('Game')?.player?.active); await new Promise((k) => setTimeout(k, 1500));
    const log = [], cb = L.callback; L.focus(); L.callback = function (t, d) { log.push([L.rawDelta, d]); return cb.apply(this, arguments); };
    await until(() => log.length >= 80); L.callback = cb;
    const f = log.slice(10).filter((x) => x[0] < 200), sum = (k) => f.reduce((s, x) => s + x[k], 0);
    return { frames: f.length, ms: sum(0) / f.length, speed: sum(1) / sum(0) };
  }) : await p.evaluate(() => {
    const L = window.game.loop, T = 1000 / 60, feed = (list) => list.map((d) => L.smoothDelta(d)), of = (n, d) => new Array(n).fill(d), sum = (l) => l.reduce((x, y) => x + y, 0), out = {};
    window.game.loop.sleep();
    out.own = L.smoothDelta === Object.getPrototypeOf(L).smoothDelta;
    const back = () => { L.inFocus = true; L.focus(); }, fresh = () => { back(); feed(of(400, T)); back(); };
    for (const ms of [T, 25, 33.4, 50]) { fresh(); const real = of(60, ms); out[`at${Math.round(1000 / ms)}`] = sum(feed(real)) / sum(real); }
    fresh(); feed(of(400, T)); const h = feed([180, ...of(20, T)]); out.hitch = Math.max(...h) / T; out.after = h[20] / T;
    fresh(); feed(of(400, T)); out.long = Math.max(...feed([900, ...of(20, T)])) / T;
    fresh(); feed(of(400, T)); feed(of(30, 100)); out.slow = sum(feed(of(20, 100))) / 2000;
    fresh(); feed(of(400, T)); out.steady = feed(Array.from({ length: 300 }, (_, i) => 8 + ((i * 7919) % 410) / 10));      // 8 to 49 ms, uneven, no hitch
    return out;
  });
  await br.close(); return r;
}

const [a, b, m] = await Promise.all([run('eng=off'), run(''), run(FLAGSHIP)]), show = ({ steady, ...x }) => JSON.stringify(x, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v));
for (const [n, r] of [['the default game', b], ['the flagship with M1', m]]) {
  check(`${n}: at 60, 40, 30 and 20 fps the game runs at real speed from the first frame`, near(r.at60, 1, 0.01) && near(r.at40, 1, 0.05) && near(r.at30, 1, 0.08) && near(r.at20, 1, 0.12), show(r));
  check(`${n}: a hitch is dropped: no step after it is over 1.25 frames, and ten frames later it is forgotten`, r.hitch <= 1.25 && r.long <= 1.25 && near(r.after, 1, 0.001));
  check(`${n}: a phone that is slow all the time is followed, not slowed`, near(r.slow, 1, 0.02), r.slow.toFixed(3));
  check(`${n}: a steady game gets Phaser's own value`, r.steady.length === 300 && r.steady.every((v, i) => near(v, a.steady[i], 1e-9)));
}
check('`eng=off` is Phaser’s own clock, and it has the defect: half speed at 30 fps, twice the speed after a hitch', a.own && !b.own && !m.own && a.at30 < 0.55 && a.at20 < 0.4 && a.hitch > 1.8, show(a));
const [la, lb] = await Promise.all([run('eng=off&nodlg=1', 4), run('nodlg=1', 4)]);
check('live, on a slowed-down page: real speed (A: slow motion)', lb.ms > 25 && la.ms > 25 && near(lb.speed, 1, 0.12) && la.speed < 0.75, `B ${show(lb)} A ${show(la)}`);

const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} passed${bad.length ? ` — FAILED: ${bad.map((x) => x.name).join(' | ')}` : ''}`);
process.exit(bad.length ? 1 : 0);
