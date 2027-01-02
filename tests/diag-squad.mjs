// DIAGNOSTIC: the squad (`?gunners=g2`, src/squad/) against today's Gunners and Riflemen, in whole fights. Prints numbers, asserts
// nothing. The ordinary-progression cells of R0, the full look, the T1 autopilots, the same seeds. Observe-only.
//   boxed      longest spell without a line in which a man stays inside a 40 px circle, s (a man pacing at a wall counts; `still` missed him)
//   parked     the same with or without a line: a man who fires from one spot
//   blind      share of their time without a line
//   sides      share of the time two of them have a line from bearings at least 60 degrees apart
//   shots/hits theirs, a minute; `all` every hit on the player a minute; `dark` shots whose gun was unlit on the tick before; `off` shots from off screen
//   perMan/perSight  shots a man-minute, and a man-minute with a line; `seeOff` share of their sight that is from off the screen; `alive` men at once
//   turns      about-faces (over 120 degrees within 150 ms, at speed) per man a minute
//   node tests/diag-squad.mjs [--shard=0/4] [--cells=a,b] [--pilots=hide,hop,handset,circle,stand] [--flags=,gunners=g2] [--seeds=1001] [--ticks=1800] [--out=FILE]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { writeFileSync } from 'node:fs';
import { CHROME, bootPage } from './diag-stuck-audit.mjs';
import { installTac } from './diag-tactical-engagement.mjs';
import { Q } from './diag-integrated-r0.mjs';

const opt = (k, d) => { const a = process.argv.find((v) => v.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };

export const installSquadWatch = (page) => page.evaluate(() => {
  const gs = window.__gs, P = gs.player, T = window.__tac, M = new Map(), G = window.__sq = { t: 0, sides: 0, shots: 0, dark: 0, off: 0, push: 0, back: 0, seeOff: 0, seen: 0 }, cam = gs.cameras.main;
  const ours = (e) => (e.enemyType === 'shooter' || e.enemyType === 'grunt') && e._v22, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const box = (tr) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of tr) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return Math.hypot(x1 - x0, y1 - y0); };
  gs.events.on('shooter-fire', (e) => { const r = M.get(e); if (!r) return; G.shots++; if (!r.glow) G.dark++; const hw = cam.width / 2 / cam.zoom, hh = cam.height / 2 / cam.zoom; if (Math.abs(e.x - cam.scrollX - cam.width / 2) > hw || Math.abs(e.y - cam.scrollY - cam.height / 2) > hh) G.off++; });
  const s0 = T.step;
  T.step = () => {
    s0(); G.t++; const at = []; if (gs.__squad?.push) G.push++;
    for (const e of gs.enemies.getChildren()) {
      if (!e.active || !e.alive || !ours(e)) continue;
      let r = M.get(e); if (!r) M.set(e, r = { e, tr: [], box: 0, pk: [], park: 0, blind: 0, live: 0, turns: 0, v: [], glow: false });
      const see = e.canSee(P); r.live++; if (e._man?.phase === 'back') G.back++;
      if (see) { G.seen++; if (Math.abs(e.x - cam.scrollX - cam.width / 2) > cam.width / 2 / cam.zoom || Math.abs(e.y - cam.scrollY - cam.height / 2) > cam.height / 2 / cam.zoom) G.seeOff++; r.tr.length = 0; at.push(Math.atan2(e.y - P.y, e.x - P.x)); } else { r.blind++; r.tr.push([e.x, e.y]); if (r.tr.length % 6 === 0) while (r.tr.length > 1 && box(r.tr) > 40) r.tr.splice(0, 6); r.box = Math.max(r.box, r.tr.length); }
      r.pk.push([e.x, e.y]); if (r.pk.length % 6 === 0) while (r.pk.length > 1 && box(r.pk) > 40) r.pk.splice(0, 6); r.park = Math.max(r.park, r.pk.length);
      const v = e.body.velocity; r.v.push([v.x, v.y]); if (r.v.length > 9) { const [x, y] = r.v.shift(), a = Math.hypot(x, y), b = Math.hypot(v.x, v.y); if (a > 60 && b > 60 && (x * v.x + y * v.y) / a / b < -0.5) { r.turns++; r.v.length = 0; } }
      r.glow = e._weaponFx ? e._weaponFx.chargeT >= 0 : e.weaponSprite?.isTinted;
    }
    if (at.some((a) => at.some((b) => Math.abs(wrap(a - b)) >= Math.PI / 3))) G.sides++;
  };
  window.__sqOut = () => { const a = [...M.values()], sum = (f) => a.reduce((s, r) => s + f(r), 0), min = G.t / 3600, live = sum((r) => r.live) || 1; return { men: a.length, alive: +(live / G.t).toFixed(1), perMan: +(G.shots / (live / 3600)).toFixed(1), perSight: +(G.shots / ((G.seen || 1) / 3600)).toFixed(1), seeOff: +(G.seeOff / (G.seen || 1)).toFixed(2), boxed: +(Math.max(0, ...a.map((r) => r.box)) / 60).toFixed(1), parked: +(Math.max(0, ...a.map((r) => r.park)) / 60).toFixed(1), blind: +(sum((r) => r.blind) / live).toFixed(2), sides: +(G.sides / G.t).toFixed(2), shots: Math.round(G.shots / min), dark: G.dark, off: G.off, turns: +(sum((r) => r.turns) / (live / 3600)).toFixed(1), push: +(G.push / G.t).toFixed(2), back: +(G.back / live).toFixed(3), died: a.filter((r) => !r.e.alive || !r.e.active).length }; };
});

export async function fight(browser, { cell, pilot, seed, flags, ticks = 1800, base }) {
  const p = await bootPage(browser, { ...(base ? { base } : {}), q: Q[cell] || cell, seed, baseline: null, plain: true, flags }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await installTac(p); await installSquadWatch(p);
  const r = await p.evaluate(({ seed, pilot, ticks }) => {
    window.__headless = true; const T = window.__tac, b = window.__gs.roomSpec.bounds; T.begin({ seed, pilot: { mode: pilot, x: b.w / 2, y: b.h / 2 + 30 }, fire: 7 }); for (let i = 0; i < ticks; i++) T.step();
    const H = T.hits, min = ticks / 3600; return { ...window.__sqOut(), hits: Math.round(H.filter((h) => h[1] === 130 || h[1] === 80).length / min), all: Math.round(H.length / min) };
  }, { seed, pilot, ticks });
  await p.close(); if (errs.length) r.errs = errs.slice(0, 2); return r;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [k, n] = opt('shard', '0/1').split('/').map(Number), rows = []; let i = 0;
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  for (const cell of opt('cells', Object.keys(Q).filter((c) => c.startsWith('p_')).join()).split(',')) for (const pilot of opt('pilots', 'hide,hop,handset,circle').split(',')) for (const seed of opt('seeds', '1001').split(',').map(Number)) if (i++ % n === k) for (const flags of opt('flags', ',gunners=g2').split(',')) {
    const r = { cell, pilot, seed, flags: flags || 'today', ...(await fight(browser, { cell, pilot, seed, flags, ticks: +opt('ticks', '1800'), base: opt('base', '') })) }; rows.push(r); console.log(JSON.stringify(r)); if (opt('out', '')) writeFileSync(`${opt('out', '')}-${k}.json`, JSON.stringify(rows));
  }
  await browser.close();
}
