// PROBE: what stays active after the heap lab's quiesce (EFI-2 failed-experiments 16). On config E every quiesced point
// kept 4 active members of the bullet groups. This applies the same quiesce as tests/lab/heap-retained.mjs and lists,
// per group, every member still active: its class, texture, position, velocity, body state and the fields that say who
// owns it. Read-only: it changes nothing in src/ and judges nothing.
// usage: node tests/lab/probes/quiesce-leftovers.mjs [--base=WORKTREE] [--cfg=A,E] [--flag=] [--ticks=120] [--restarts=2]
import { launch, boot, run, CFG, opt, openBuild } from '../lab.mjs';

const build = await openBuild(String(opt('base', 'WORKTREE')));
const cfgs = String(opt('cfg', 'A,E')).split(','), FLAG = String(opt('flag', '')), TICKS = +opt('ticks', 120), NR = +opt('restarts', 2);
console.log(`QUIESCE LEFTOVERS @ ${build.label} | flag ${FLAG || '(off)'} | ${TICKS} ticks fire, ${NR} restarts`);
const browser = await launch();
for (const c of cfgs) {
  const q = [CFG[c].q, FLAG].filter(Boolean).join('&');
  const { ctx, page } = await boot(browser, { base: build.url, q });
  for (let k = 0; k <= NR; k++) {
    if (k > 0) await page.evaluate(() => { const g = window.__G; g.scene.stop('HUD'); g.scene.stop('Game'); g.scene.start('Game', { mode: 'endless', seed: 4242 }); for (let i = 0; i < 600 && !(g.scene.getScene('Game')?.roomSpec && g.scene.getScene('Game')?.player); i++) window.__step(); });
    await run(page, { kind: 'fire', ticks: TICKS, render: true, state: false });
    const r = await page.evaluate(() => {
      const gs = window.__G.scene.getScene('Game');
      // the heap lab's quiesce, verbatim
      gs.arenaActive = false; gs._spawnQueue = [];
      gs.enemies.getChildren().slice().forEach((e) => gs._destroyEnemyFully(e));
      const named = [['enemyBullets', gs.enemyBullets], ['deflectedBullets', gs.deflectedBullets], ['bossSuperOrbs', gs.bossSuperOrbs], ['captainBullets', gs.captainBullets], ['playerBullets', gs.playerBullets], ['playerRifleBullets', gs.playerRifleBullets], ['playerSuperBullets', gs.playerSuperBullets]];
      const hostileSame = (gs.hostileBullets || []).every((g2) => named.some(([, n]) => n === g2));
      for (const g2 of [...(gs.hostileBullets || []), gs.playerBullets, gs.playerRifleBullets, gs.playerSuperBullets]) for (const bb of g2?.getChildren?.() || []) if (bb.active) bb.kill?.();
      for (let i = 0; i < 30; i++) window.__step();
      const r2 = (v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v);
      const out = [];
      for (const [name, g2] of named) {
        if (!g2?.getChildren) continue;
        for (const b of g2.getChildren()) {
          if (!b.active) continue;
          const own = {};
          for (const k of Object.keys(b)) if (/owner|source|from|kind|type|life|age|super|pellet|b2|spawn|_t$|timer|dead|weapon/i.test(k) && ['string', 'number', 'boolean'].includes(typeof b[k])) own[k] = r2(b[k]);
          out.push({ group: name, cls: b.constructor?.name, tex: b.texture?.key, frame: b.frame?.name, x: r2(b.x), y: r2(b.y), visible: b.visible, alpha: r2(b.alpha),
            body: b.body ? { enable: b.body.enable, vx: r2(b.body.velocity.x), vy: r2(b.body.velocity.y) } : null, hasKill: typeof b.kill === 'function', own });
        }
      }
      return { enemies: gs.enemies.countActive(), hostileSame, hostileCount: (gs.hostileBullets || []).length, left: out };
    });
    console.log(`\n${c}${FLAG ? ' ' + FLAG : ''} run ${k}: enemies ${r.enemies}, hostile pools ${r.hostileCount} (all named: ${r.hostileSame}), active members left ${r.left.length}`);
    for (const x of r.left) console.log('   ' + JSON.stringify(x));
  }
  await ctx.close();
}
await browser.close();
