// DIAGNOSTIC: G1, the Gunners and Riflemen that stand still when the player hides (`?gunners=g1`, src/systems/gunnerRelease.js).
// Prints numbers, asserts nothing. The ordinary-progression cells of R0 (tests/diag-integrated-r0.mjs), where the defect was first
// measured, played by the same pilots and seeds, as today (`off`) and with the release (`on`). Observe-only: no draw, no write.
//   still      longest spell without a line in which the body does not move (under 0.5 px a tick)
//   gap        unbroken blind spells inside a warning, ms: what separates a flicker from a player who hid
//   dark       shots of a warning whose line had been cut, fired with its glow already out on the tick before (of `cutShots`)
//   stag       the same with no cut: a hit's stagger held the shot back (frozen behaviour, not G1's)
//   sight      ms of line he had had since that warning began, at the shot; the least over all shots
//   node tests/diag-gunners.mjs [--shard=0/4] [--pilots=hide,handset] [--base=URL] [--ticks=3600] [--dropMs=150] [--look=full] [--out=FILE]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { writeFileSync } from 'node:fs';
import { CHROME, bootPage } from './diag-stuck-audit.mjs';
import { installTac } from './diag-tactical-engagement.mjs';
import { Q } from './diag-integrated-r0.mjs';

const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;

/** Page side, after `installTac`: one row per Gunner / Rifleman. Read with `window.__gun()`. */
export const installGun = (page) => page.evaluate(() => {
  const gs = window.__gs, P = gs.player, T = window.__tac, M = new Map(), DT = 1000 / 60;
  const ours = (e) => (e.enemyType === 'shooter' || e.enemyType === 'grunt') && e._v22;
  gs.events.on('shooter-fire', (e) => { const r = M.get(e); if (r) { r.shots++; if (!r.glow) { if (r.cut) r.dark++; else r.stag++; } if (r.cut) r.cutShots++; r.sightMin = Math.min(r.sightMin, r.sight); } });
  const s0 = T.step;
  T.step = () => {
    for (const r of M.values()) { r.x = r.e.x; r.y = r.e.y; }
    s0();
    for (const e of gs.enemies.getChildren()) {
      if (!e.active || !e.alive || !ours(e)) continue;
      let r = M.get(e);
      if (!r) { M.set(e, r = { e, x: e.x, y: e.y, type: e.enemyType, elite: !!e._elite, still: 0, run: 0, at: 0, gaps: [], gap: 0, shots: 0, dark: 0, stag: 0, cut: 0, cutShots: 0, sight: 0, sightMin: 1e9, glow: false, warn: false, blind: 0, live: 0 }); continue; }
      const see = e.canSee(P), moved = Math.hypot(e.x - r.x, e.y - r.y) >= 0.5;
      r.live += DT; if (!see) r.blind += DT;
      r.run = !see && !moved ? r.run + DT : 0; if (r.run > r.still) { r.still = r.run; r.at = T.tick; }
      const w = e._warnFlashed;
      if (w && !r.warn) { r.sight = 0; r.cut = 0; } if (w && !see) r.cut += DT;
      if (w && see) { r.sight += DT; if (r.gap) { r.gaps.push(Math.round(r.gap)); r.gap = 0; } } else if (w) r.gap += DT; else if (r.gap) { r.gaps.push(Math.round(r.gap)); r.gap = 0; }
      r.warn = w; r.glow = e._weaponFx ? e._weaponFx.chargeT >= 0 : e.weaponSprite?.isTinted;
    }
  };
  window.__gun = () => [...M.values()].map((r) => ({ type: r.type, elite: r.elite, still: Math.round(r.still), at: r.at, held: !!r.e.active && !!r.warn && r.run > 1000, gaps: r.gaps.concat(r.gap ? [Math.round(r.gap)] : []), shots: r.shots, dark: r.dark, stag: r.stag, cutShots: r.cutShots, sightMin: Math.round(r.sightMin), blind: Math.round(r.blind), live: Math.round(r.live), drops: r.e._gunnerRelease?.drops ?? null }));
});

export async function cell(browser, { base, q, seed, pilot, on, ticks = 3600, dropMs = 0, full = false }) {
  const p = await bootPage(browser, { ...(base ? { base } : {}), q, seed, baseline: full ? null : 'production', plain: full, flags: on ? 'gunners=g1' : '' });
  if (on && dropMs) await p.evaluate(async (d) => { (await window.__mod(/systems\/gunnerRelease\.js/)).GUNNER_RELEASE.dropMs = d; }, dropMs);
  await installTac(p); await installGun(p);
  const r = await p.evaluate(({ seed, pilot, ticks }) => {
    window.__headless = true; const T = window.__tac; T.begin({ seed, pilot: { mode: pilot }, fire: 7 });
    for (let i = 0; i < ticks; i++) T.step();
    return { guns: window.__gun(), hits: T.hits.filter((h) => h[1] === 130 || h[1] === 80).length, all: T.hits.length, draws: window.__draws, trace: T.trace };
  }, { seed, pilot, ticks });
  await p.close(); return r;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [k, n] = opt('shard', '0/1').split('/').map(Number), rows = []; let i = 0;
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const cells = opt('cells', Object.keys(Q).filter((c) => c.startsWith('p_')).join()).split(',');
  for (const c of cells) for (const pilot of opt('pilots', 'hide').split(',')) for (const seed of opt('seeds', '1001,8920').split(',').map(Number)) if (i++ % n === k) for (const on of [false, true]) {
    const t = Date.now(), r = await cell(browser, { base: opt('base', ''), q: Q[c], seed, pilot, on, ticks: +opt('ticks', '3600'), dropMs: +opt('dropMs', '0'), full: opt('look', '') === 'full' });
    const g = r.guns, sum = (f) => g.reduce((s, x) => s + (f(x) || 0), 0), row = { cell: c, pilot, seed, on, guns: g.length, still: Math.max(0, ...g.map((x) => x.still)), held: g.filter((x) => x.held).length, shots: sum((x) => x.shots), cutShots: sum((x) => x.cutShots), dark: sum((x) => x.dark), stag: sum((x) => x.stag),
      sightMin: Math.min(...g.map((x) => x.sightMin)), drops: sum((x) => x.drops), hits: r.hits, hitsAll: r.all, blind: +(sum((x) => x.blind) / sum((x) => x.live)).toFixed(3), gaps: g.flatMap((x) => x.gaps).sort((a, b) => a - b), s: +((Date.now() - t) / 1000).toFixed(1) };
    rows.push(row); console.log(JSON.stringify(row));
    if (opt('out', '')) writeFileSync(`${opt('out', '')}-${k}.json`, JSON.stringify(rows));
  }
  await browser.close();
}
