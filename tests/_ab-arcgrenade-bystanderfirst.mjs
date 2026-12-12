// THE ARC GRENADE — PHASE B.2.2, STRUCTURAL ONLY.
//
// IT ASSERTS NOTHING ABOUT TASTE. Whether the field reads as Shock Captain
// technology, whether the throw is satisfying, whether it changes the player's
// route — those are handset questions, and this project has already frozen one
// opinion into a passing check and protected a rejected actor with it.
//
// What it protects is what this class can lose invisibly:
//   - the grenade is a REAL TRAVELLING OBJECT, not a field that appears on the
//     floor: it has a flight, it has altitude, and it hurts nobody until it is
//     live
//   - the visual bound and the hit test agree — nothing outside the drawn
//     radius is ever inside `contains`
//   - it cleans up on expiry, on the Captain's death, and on a room change,
//     and all three are idempotent
//   - the movement penalty cannot leak into the run
//   - one at a time, on a cooldown, and never in a normal Endless room
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';

const BASE = 'http://localhost:5173/';
const CHROME = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';

const fail = (m) => { console.error(`FAIL: ${m}`); process.exit(1); };
const checks = [];
const check = (ok, label, detail) => { checks.push({ ok, label, detail }); };

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required'],
});

async function run(query, fn) {
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
  page.on('pageerror', (e) => fail(`page error (${query}): ${e}`));
  await page.goto(BASE + query);
  await page.waitForTimeout(4500);
  await page.mouse.click(360, 640);
  await page.waitForTimeout(800);
  await page.evaluate(() => window.game.scene.getScene('Title').scene.start('Game', { mode: 'endless', seed: 5150 }));
  await page.waitForFunction(() => !!window.game?.scene?.getScene('Game')?.player, null, { timeout: 20000 });
  await page.waitForTimeout(2200);
  const out = await fn(page);
  await page.close();
  return out;
}

// ── 1. THE CHAIN, SAMPLED FROM INSIDE THE PAGE ─────────────────────────────
// A `page.evaluate` poll costs 200-400ms a round trip and the whole flight is
// 620ms, so a polled instrument would miss the phase it is asking about.
const chain = await run('?nodlg=1&champdbg=1', async (page) => page.evaluate(async () => {
  const gs = window.game.scene.getScene('Game');
  const { setGodMode } = await import('/src/systems/debug.js');
  setGodMode(true);
  gs.lives = 9999;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  gs.enemies.getChildren().filter((e) => e.alive && !e.isChampion)
    .forEach((e) => e.destroy());
  gs.arenaActive = false;

  let c = gs.enemies.getChildren().find((e) => e.alive && e.isChampion);
  if (!c) c = gs.spawnChampion(gs.player.x + 400, gs.player.y, 'captain');
  c.die = () => { c.hp = Math.max(c.hp, c.hpMax * 0.5); };
  // ── PUT HIM IN THE BAND, AND DO NOT TIME THE CHASE ──────────────────────
  // A wave-spawned Captain arrives wherever the gate put him, and this rig
  // used to wait a FIXED 9 SECONDS for the real AI to decide to throw.
  // Measured, the median separation over that window was 1231px against a
  // `maxRange` of 680 — so the whole of it was spent WALKING, exactly ONE
  // frame ever satisfied `_canThrow`, and whether the checks passed came down
  // to how far away the wave happened to drop him. Three of the six
  // downstream checks then read `phases: []` and reported a working grenade as
  // absent. Same family as a fixed sleep against a Phaser timer: the rig was
  // measuring the approach, not the signature. Stage the engagement instead,
  // and wait on the CONDITION below rather than on a clock.
  c.setPosition(gs.player.x + 430, gs.player.y);
  c.setVelocity(0, 0);

  const L = {
    phases: [], states: [], thrown: 0, live: 0,
    // Is `contains` ever true before the field is live? That is the whole
    // "a thrown object is not a hazard" claim.
    earlyContains: 0, containsOutsideRadius: 0, maxContainRadius: 0,
    altitudes: [], flightPositions: [], hadWindup: false, hadThrow: false,
    dragSeen: 0, dragValues: [],
  };
  let nade = null;
  gs.events.on('champion-arc-grenade', (cap, g) => { L.thrown++; nade = g; });
  gs.events.on('arc-field-live', () => { L.live++; });

  const hook = () => {
    if (c._cap === 'windup') L.hadWindup = true;
    if (c._cap === 'throw') L.hadThrow = true;
    if (L.states[L.states.length - 1] !== c._cap) L.states.push(c._cap);
    const g = nade;
    if (!g || g.dead) return;
    const ph = g.phase;
    if (L.phases[L.phases.length - 1] !== ph) L.phases.push(ph);
    if (ph !== 'field') {
      // A point at the dead centre of the landing site: if THAT is not inside
      // during flight or arming, nothing is.
      if (g.contains(g.x, g.y)) L.earlyContains++;
    } else {
      // THE SHAPE IS THE HIT TEST. Walk a ring just outside the drawn radius
      // at eight bearings: none of it may be claimed.
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        const r = g.radius + 2;
        if (g.contains(g.x + Math.cos(a) * r, g.y + Math.sin(a) * r)) L.containsOutsideRadius++;
      }
      L.maxContainRadius = g.radius;
    }
    const p = gs.player;
    if (p._envDrag !== undefined && p._envDrag < 1) { L.dragSeen++; L.dragValues.push(p._envDrag); }
  };
  gs.events.on('postupdate', hook);

  // Arm it and let the REAL AI decide to use it — the debug path clears a
  // cooldown and nothing else, so the throw that is measured is a throw a
  // player could have caused.
  c._nadeCd = 0;
  // POLL FOR THE CONDITION, BOUNDED. The field's own life is 1900ms and the
  // chain before it is ~1750ms, so this leaves room for a slow container
  // without ever measuring one.
  const deadline = performance.now() + 14000;
  while (performance.now() < deadline && !(L.thrown && L.live && L.phases.includes('field'))) {
    await wait(120);
  }
  await wait(400);
  gs.events.off('postupdate', hook);

  const g = nade;
  return {
    ...L,
    threw: L.thrown,
    cooldownAfter: Math.round(c._nadeCd),
    cfgCooldown: c.def.grenade.cooldownMs,
    landedAway: g ? Math.round(Math.hypot(g.x - g.x0, g.y - g.y0)) : 0,
    radius: g?.radius ?? 0,
    stillLive: !!(g && !g.dead),
  };
}));

check(chain.threw >= 1, 'the real AI chooses to throw once the cooldown is clear',
  `${chain.threw} throws`);
check(chain.hadWindup && chain.hadThrow,
  'the body performs it — a wind-up state and a release state, not a spawn',
  `windup=${chain.hadWindup} throw=${chain.hadThrow}`);
check(chain.phases[0] === 'flight',
  'it begins in FLIGHT: a real travelling object before it is ever a field',
  `phases ${chain.phases.join(' -> ')}`);
check(chain.phases.includes('arm') && chain.phases.includes('field'),
  'it lands, arms with a tell, and only then goes live',
  `phases ${chain.phases.join(' -> ')}`);
check(chain.earlyContains === 0,
  'nothing is dangerous before the field is live — not the flight, not the arming',
  `${chain.earlyContains} frames claimed ground early`);
check(chain.containsOutsideRadius === 0,
  'the hit test never claims ground outside the drawn radius',
  `${chain.containsOutsideRadius} claims outside r=${chain.radius}`);
check(chain.landedAway > 60,
  'it travels — the landing point is not the hand it left',
  `${chain.landedAway}px`);
check(chain.live >= 1, 'the field announces itself when it opens', `${chain.live} activations`);
check(chain.dragSeen === 0 || chain.dragValues.every((v) => v >= 0.5),
  'the movement penalty is restrained — a slow, never a root',
  `min ${Math.min(1, ...chain.dragValues)}`);

// ── 2. IT DIES WITH ITS OWNER, AND IT DIES WITH THE ROOM ───────────────────
const sweep = await run('?nodlg=1&champdbg=1', async (page) => page.evaluate(async () => {
  const gs = window.game.scene.getScene('Game');
  const { setGodMode } = await import('/src/systems/debug.js');
  setGodMode(true);
  gs.lives = 9999;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const spawn = async () => {
    const c = gs.spawnChampion(gs.player.x + 380, gs.player.y, 'captain');
    c._nadeCd = 0;
    for (let i = 0; i < 90 && !c._nade; i++) await wait(120);
    return c;
  };

  // (a) the owner dies mid-flight.
  // OWNERSHIP, NOT POPULATION (repaired EFI-2, 2026-12-11). This page runs `?champdbg=1`, which also injects a
  // wave Captain who is alive and throws on his own cooldown; when his grenade happened to be in the 200 ms window,
  // the old count of EVERY live hazard read 1 and failed a correct game on both builds (12 of 12 probes: the dead
  // Captain's own field was always gone; docs/evidence/efi/raw/run-all-reruns/README.md). The contract is that HIS
  // field dies with him: the object he threw is destroyed, and nothing on the hazard list still names him as owner.
  const c1 = await spawn();
  const hadFlight = !!c1._nade;
  const nade1 = c1._nade;
  const before = gs._hazards.length;
  const preDeath = new Set(gs._hazards);
  c1.hp = 1; c1.damage(99999, null);
  await wait(200);
  const ownDead = !!nade1 && nade1.dead === true;
  const afterDeath = gs._hazards.filter((h) => !h.dead && h.owner === c1).length;
  // EFI-2 review finding 4: a hazard his death CREATES and that no living actor owns (an owner-less death discharge,
  // say) is his field outliving him too; the owner filter above would not see it.
  const bornOrphans = gs._hazards.filter((h) => !h.dead && !preDeath.has(h) && !(h.owner && h.owner !== c1 && h.owner.alive)).length;
  const popAfterDeath = gs._hazards.filter((h) => !h.dead).length;   // diagnostic only: what the old check counted

  // (a2) ...and ONLY his: a death must not sweep another Captain's live field. Both throw through the real
  // `_throwGrenade` at the same instant (no AI timing), so the bystander's field is certainly live in the window.
  gs.clearHazards();
  const bystander = gs.spawnChampion(gs.player.x + 360, gs.player.y + 60, 'captain');
  const victim = gs.spawnChampion(gs.player.x + 360, gs.player.y - 60, 'captain');
  bystander._throwGrenade(gs.player); victim._throwGrenade(gs.player);
  const keep = bystander._nade, gone = victim._nade;
  victim.hp = 1; victim.damage(99999, null);
  await wait(200);
  const discrim = { bothThrew: !!keep && !!gone, victimFieldDead: !!gone && gone.dead === true, bystanderFieldLive: !!keep && keep.dead === false,
    pop: gs._hazards.filter((h) => !h.dead).length };
  bystander._dropGrenade(); bystander.destroy();
  // Killing twice must not throw: every teardown route is idempotent.
  let doubleOk = true;
  try { c1._dropGrenade(); c1._dropGrenade(); } catch (e) { doubleOk = false; }

  // (b) the room changes while a field is live.
  // WHAT THE SWEEP OWES, NOT THE ROOM'S POPULATION (repaired EFI-2, 2026-12-12, the same defect as (a)): the old
  // check counted every live hazard 120 ms after the sweep, so the `champdbg` wave Captain's NEW grenade, thrown on
  // his own cooldown inside that window, failed a correct game (2 of 20 runs of the repaired file; the 91cc253
  // file shares the check). The contract is that the sweep reaches every hazard: everything live BEFORE it, his
  // field included, is dead after it, AND the sweep leaves nothing behind. In the game the room change is one
  // synchronous call (`_clearRoomEntities`: hazards, then every enemy), so a hazard born after it is a leak unless
  // a LIVING actor other than the two Captains under test made it: here only the `champdbg` wave Captain can (c2
  // is on a 9 s cooldown; c1 is dead). Review of the first version (reviews.md §8): it let a residual made by the
  // sweep itself pass as "born after".
  // FIXTURE (EFI-2 AB9, not a suite): the champdbg wave Captain throws BEFORE c2, so his grenade is listed first
  const waveCap0 = gs.enemies.getChildren().find((e) => e.alive && e.isChampion && e !== c1 && typeof e._throwGrenade === 'function');
  if (waveCap0) waveCap0._throwGrenade(gs.player);
  const c2 = await spawn();
  const hadSecond = !!c2._nade;
  const nade2 = c2._nade;
  const preClear = gs._hazards.filter((h) => !h.dead);
  const firstListed = (() => { const g = gs._hazards.find((h) => !h.dead && h.constructor?.name === 'ArcGrenade'); return !g ? 'none' : g.owner === c2 ? 'c2' : (g.owner && g.owner.alive) ? 'bystander' : 'dead owner'; })();
  const frame0 = gs.game.loop.frame;
  gs.clearHazards();
  // THE SWEEP IS SYNCHRONOUS, SO ITS RESULT IS READ BEFORE ANY TICK (review 2, AB7): no actor can act between
  // `clearHazards` returning and this line, so ANY live hazard on the list here was left or made by the sweep,
  // whoever it names as owner. v2 read only after the wait and exempted living owners, and a residual copied from
  // a bystander's field escaped it.
  const atSweep = gs._hazards.filter((h) => !h.dead);
  const atSweepWho = atSweep.map((h) => ({ cls: h.constructor?.name, phase: h.phase, listedBefore: preClear.includes(h), owner: h.owner === c2 ? 'c2' : h.owner === c1 ? 'c1' : h.owner ? (h.owner.alive ? 'another live actor' : 'a dead actor') : 'none', ownerType: h.owner?.championType ?? h.owner?.constructor?.name ?? null }));
  await wait(120);
  // TICKS, NOT WALL TIME (review 3): at 6-20 fps 120 ms can hold no tick, and a residual deferred by one tick would
  // be born after this reading. Wait for at least 3 game steps.
  for (let i = 0; i < 100 && gs.game.loop.frame < frame0 + 3; i++) await wait(20);
  const ticksAfterSweep = gs.game.loop.frame - frame0;
  const sweptMissed = preClear.filter((h) => !h.dead).length;
  const nade2Dead = !!nade2 && nade2.dead === true;
  const bornAfter = gs._hazards.filter((h) => !h.dead && !preClear.includes(h));
  const leftBySweep = bornAfter.filter((h) => !(h.owner && h.owner.alive && h.owner !== c2 && h.owner !== c1 && h.owner._nade === h)).length;   // legitimate only as a living bystander's own current throw
  const nade2Listed = !!nade2 && preClear.includes(nade2);
  const afterClear = gs._hazards.filter((h) => !h.dead).length;   // diagnostic: what the old check counted
  const clearWho = bornAfter.map((h) => ({ cls: h.constructor?.name, phase: h.phase, owner: h.owner === c2 ? 'c2' : h.owner === c1 ? 'c1' : h.owner ? (h.owner.alive ? 'another live actor' : 'a dead actor') : 'none', ownersThrow: !!h.owner && h.owner._nade === h, ownerType: h.owner?.championType ?? h.owner?.constructor?.name ?? null }));
  let clearTwiceOk = true;
  try { gs.clearHazards(); nade2?.destroy(); } catch (e) { clearTwiceOk = false; }

  // (c) THE DRAG CANNOT LEAK. `Player.preUpdate` resets it every frame, so a
  // field removed mid-slow leaves the player at full speed within one frame.
  gs.player._envDrag = 0.4;
  await wait(200);
  const dragAfter = gs.player._envDrag;
  const moveMult = gs.player.moveMult;

  return { firstListed, hadFlight, before, ownDead, afterDeath, bornOrphans, popAfterDeath, discrim, doubleOk, hadSecond, afterClear, clearWho, preClearN: preClear.length, sweptMissed, nade2Dead, leftBySweep, nade2Listed,
    atSweepN: atSweep.length, atSweepWho, ticksAfterSweep, clearTwiceOk, dragAfter, moveMult };
}));
check(sweep.hadFlight && sweep.ownDead && sweep.afterDeath === 0 && sweep.bornOrphans === 0,
  "the Captain's death takes his own field with it",
  `his grenade ${sweep.ownDead ? 'destroyed' : 'STILL LIVE'}, ${sweep.afterDeath} live hazards still owned by him, ${sweep.bornOrphans} made at his death owned by no living actor (room total ${sweep.popAfterDeath})`);
check(sweep.discrim.bothThrew && sweep.discrim.victimFieldDead && sweep.discrim.bystanderFieldLive,
  "and ONLY his: another Captain's live field survives that death",
  JSON.stringify(sweep.discrim));
check(sweep.doubleOk, 'tearing it down twice is a no-op, not an error');
check(sweep.hadSecond && sweep.nade2Listed && sweep.nade2Dead && sweep.ticksAfterSweep >= 3 && sweep.atSweepN === 0 && sweep.sweptMissed === 0 && sweep.leftBySweep === 0,
  'a room change sweeps it — it is on the hazard list, not a private object',
  `his field ${sweep.nade2Listed ? 'listed' : 'NOT ON THE LIST'} and ${sweep.nade2Dead ? 'swept' : 'STILL LIVE'}; ${sweep.atSweepN} live on the list as the sweep returned ${JSON.stringify(sweep.atSweepWho)}; ${sweep.sweptMissed} of ${sweep.preClearN} hazards live before the sweep survived it; ${sweep.leftBySweep} born after it and not a living bystander's; born after it: ${JSON.stringify(sweep.clearWho)} (room total ${sweep.afterClear}; ${sweep.ticksAfterSweep} ticks after the sweep)`);
console.log(`PROBE first live grenade on the list before the sweep: ${sweep.firstListed}; ${sweep.preClearN} live before the sweep`);
check(sweep.clearTwiceOk, 'the room sweep and the object sweep can both run, in any order');
check(sweep.dragAfter === 1,
  'the movement penalty cannot leak — it is reset every frame by the consumer',
  `_envDrag ${sweep.dragAfter}`);
check(sweep.moveMult === 1,
  'and it never touches the permanent upgrade multiplier',
  `moveMult ${sweep.moveMult}`);

// ── 3. NOT IN A NORMAL RUN ─────────────────────────────────────────────────
const off = await run('?nodlg=1', async (page) => page.evaluate(async () => {
  const gs = window.game.scene.getScene('Game');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  gs._startWave(0);
  await wait(3000);
  return {
    champions: gs.enemies.getChildren().filter((e) => e.alive && e.isChampion).length,
    arcFields: gs._hazards.filter((h) => !h.dead && h.radius !== undefined
      && typeof h.phase === 'string').length,
  };
}));
check(off.champions === 0 && off.arcFields === 0,
  'normal Endless still has no Champion, and so no Arc Grenade',
  `${off.champions} champions, ${off.arcFields} fields`);

await browser.close();
for (const c of checks) {
  console.log(`  ${c.ok ? 'ok  ' : 'FAIL'}  ${c.label}${c.ok || !c.detail ? '' : ' — ' + c.detail}`);
}
const failed = checks.filter((c) => !c.ok);
if (failed.length) fail(`${failed.length} of ${checks.length} checks failed: ${failed.map((f) => f.label).join('; ')}`);
console.log(`PASS: ${checks.length} checks — thrown, travelled, landed, armed, bounded, and swept`);
