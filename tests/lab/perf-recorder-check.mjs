// LAB: PERFORMANCE RECORDER v2 VALIDITY (EFI-2 W3). Every check is constructed so that the defect it targets would
// fail it (the recorder reviewer's findings, docs/evidence/efi-2 §recorder). Stepped, seeded, Date.now-pinned
// (tests/lab/lab.mjs): each step is a 1000/60 ms frame interval unless a step is given another interval on purpose,
// so the expected figures are exact.
//
//   off        flag off: nothing exists (no API, no DOM, no wrapped GL / audio / input method, no storage key, no
//              listener on the Game's step events); flag on: exactly one listener on each of the four
//   rates      a known number of 60 Hz play frames → play fps is exactly 60.0, frames exact, percentiles never above
//              the observed maximum; the per-second rows report 60.0 too
//   categories steady play is "play"; Title → menu (never play); a run start → a 0.5 s transition, then play; the
//              Pause menu → paused; a restart → transition again and NOT a room change; a room transition → one
//              room change and a transition window
//   pairing    work done BETWEEN frames (a pointer event, 24 texture uploads) belongs to the record whose interval
//              contains it (closed by the next frame's start); work inside the next frame's update (12 uploads) does
//              not (v2's first cut booked between-frame work to the next frame)
//   input      the pointer handler's time and count are in that record and tagged `input`
//   context    the slow entry carries numbers (room, sector, wave index), never a game object
//   hidden     the REAL loop path: document.hidden flips, Phaser pauses and on return resets its delta (so no frame
//              interval shows the hidden time); the spanning record is excluded and the hidden seconds come from the
//              visibilitychange timestamps (v1 / the first v2 read them from an interval that Phaser had reset)
//   reset      reset() → a new session id, nothing in it; K steps later exactly K-1 records
//   ctx        a WebGL context loss + restore: the recorder still counts draws and frames
//   own time   the recorder reports its own time per record and it accounts for every record
//   export     PERF DATA only outside play (shown on the Title and in the Pause menu, hidden in play); opening the
//              Pause menu stores the session; a store with nothing new writes nothing; at most KEEP sessions, one key
//              each; Share falls back to a download where no file can be shared, and to a .txt (text/plain) where
//              only that can be shared (Android); the JSON is crix-perf/2 and parses
//   gpu log    one entry per page load with its renderer, one per context loss and recovery with the run count; it survives
//              a reload, and a context that never came back shows as a loss with no recovery
//   B0         with ?b0=1 too: both exist, and the recorder's store leaves every B0 key byte-identical
//
// usage: node tests/lab/perf-recorder-check.mjs [--base=WORKTREE]
import fs from 'node:fs';
import { launch, boot, opt, openBuild } from './lab.mjs';

const BASE = String(opt('base', 'WORKTREE'));
const build = await openBuild(BASE);
console.log(`PERF RECORDER v2 CHECK @ ${build.label}`);
const browser = await launch();
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); };
const STEP_EVENTS = ['prestep', 'poststep', 'prerender', 'postrender'];
const listeners = (page) => page.evaluate((evs) => Object.fromEntries(evs.map((e) => [e, window.__G.events.listenerCount(e)])), STEP_EVENTS);
const frames = (r) => Object.fromEntries(Object.entries(r.categories).map(([k, c]) => [k, c.frames]));
const allErrs = [];

// ── off ──
let offListeners;
{
  const { ctx, page } = await boot(browser, { base: build.url, q: '' });
  const r = await page.evaluate(() => {
    const g = window.__G, gl = g.renderer.gl, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    // the lab counts audio itself (LAB_INIT): the recorder's own factory wrapper is the one that skips offline renders
    const recorderWrapped = (f) => typeof f === 'function' && /OfflineAudioContext/.test(Function.prototype.toString.call(f));
    let keys = []; try { keys = Object.keys(localStorage).filter((k) => k.startsWith('crix-perf')); } catch (_) { keys = ['ERR']; }
    return {
      api: typeof window.__crixPerf, overlay: !!document.getElementById('crix-perf'), btn: !!document.getElementById('perf-btn'),
      gl: own(gl, 'drawArrays') || own(gl, 'drawElements') || own(gl, 'texImage2D') || own(gl, 'texSubImage2D'),
      audio: recorderWrapped(globalThis.BaseAudioContext?.prototype.createGain), input: own(g.input, 'onTouchStart') || own(g.input, 'onMouseMove'), keys,
    };
  });
  offListeners = await listeners(page);
  check('off: nothing exists without the flag', r.api === 'undefined' && !r.overlay && !r.btn && !r.gl && !r.audio && !r.input && r.keys.length === 0, JSON.stringify(r));
  allErrs.push(...page.__errs);
  await ctx.close();
}

// ── on, record-only mode ──
const { ctx, page } = await boot(browser, { base: build.url, q: 'perf=2' });
{
  const on = await listeners(page);
  check('off/on: the recorder adds exactly one listener to each step event and nothing without the flag', STEP_EVENTS.every((e) => on[e] === offListeners[e] + 1), `off ${JSON.stringify(offListeners)} on ${JSON.stringify(on)}`);
}
// every step on this page advances the loop exactly as the lab's __step does, from loop.now, so a step with a chosen
// interval (dt) keeps the clock monotonic for the steps after it
const step = (n, dt = 1000 / 60) => page.evaluate(({ n, dt }) => {
  const g = window.__G;
  for (let i = 0; i < n; i++) { const L = g.loop; const t = L.now + dt; L.now = t; L.rawDelta = dt; L.time += dt; L.delta = dt; L.lastTime = t; L.frame++; g.step(t, dt); }
}, { n, dt });
const pause = () => page.evaluate(() => { const g = window.__G, hud = g.scene.getScene('HUD'); hud.scene.launch('Pause', { game: g.scene.getScene('Game') }); g.scene.pause('Game'); g.scene.pause('HUD'); });
const resume = () => page.evaluate(() => { const g = window.__G; g.scene.stop('Pause'); g.scene.resume('Game'); g.scene.resume('HUD'); });
const rep = () => page.evaluate(() => window.__crixPerf.report());
const reset = () => page.evaluate(() => window.__crixPerf.reset());

// boot() already started a run and stepped it ~30+ frames: start a fresh session at a known point in play
await step(40);
const sidBefore = (await rep()).session.id;
await reset();
const r0 = await rep();
check('reset: a new session with nothing in it', r0.session.seconds >= 0 && Object.values(r0.categories).every((c) => c.frames === 0) && r0.slowFrames.seen === 0 && r0.perSecond.length === 0 && Object.values(r0.tags).every((t) => t.frames === 0) && r0.recorder.hookMs < 1, `session ${r0.session.id}`);
check('reset: the session id changed', sidBefore !== r0.session.id, `${sidBefore} → ${r0.session.id}`);
await step(181);
const r1 = await rep();
const pl = r1.categories.play;
check('reset: K steps after a reset record exactly K-1 frames', pl.frames + r1.categories.transition.frames === 180, `play ${pl.frames} + transition ${r1.categories.transition.frames}`);
check('rates: play fps is frames / play seconds, exactly 60.0 at 60 Hz; no percentile above the maximum', pl.fps === 60 && pl.frameMs.p50 === 16.67 && pl.frameMs.p99 === 16.67 && pl.frameMs.max === 16.67, `fps ${pl.fps} p50 ${pl.frameMs.p50} p99 ${pl.frameMs.p99} max ${pl.frameMs.max} seconds ${pl.seconds}`);
check('rates: per-second rows are normalized (60.0 at 60 Hz)', r1.perSecond.length >= 2 && r1.perSecond.every((row) => row[2] === 60), JSON.stringify(r1.perSecond.slice(0, 3)));
check('categories: steady play is "play", not transition / menu', pl.frames === 180 && r1.categories.menu.frames === 0 && r1.categories.paused.frames === 0, JSON.stringify(frames(r1)));
const ownRecords = Object.values(r1.categories).reduce((a, c) => a + c.frames, 0);
check('own time: the recorder times itself, per record, for every record', r1.recorder.perRecordUs > 0 && r1.recorder.maxRecordUs >= r1.recorder.perRecordUs && Math.abs(r1.recorder.hookMs * 1000 / r1.recorder.perRecordUs - ownRecords) <= ownRecords * 0.05 + 2, JSON.stringify(r1.recorder));

// ── what ran: the eng tokens in force and the gfx cache, per session (integrated review, findings 3 and 6) ──
{
  const rm = await page.evaluate(() => window.__crixPerf.report());
  check('meta: a reference session says so (no eng token in force; gfx not requested, not installed)', Array.isArray(rm.meta.eng?.active) && rm.meta.eng.active.length === 0 && rm.gfxCache?.requested === false && rm.gfxCache?.installed === false, JSON.stringify({ eng: rm.meta.eng, gfx: rm.gfxCache && { requested: rm.gfxCache.requested, installed: rm.gfxCache.installed } }));
  const { ctx: c6, page: p6 } = await boot(browser, { base: build.url, q: 'perf=2&eng=efi2,b2td,bogus' });
  await p6.evaluate(() => { for (let i = 0; i < 60; i++) window.__step(); window.__crixPerf.reset(); for (let i = 0; i < 20; i++) window.__step(); });
  const rc = await p6.evaluate(() => window.__crixPerf.report());
  const act = [...(rc.meta.eng?.active || [])].sort().join(',');
  check('meta: a candidate session lists the tokens in force and the ones that switched nothing on', act === 'b2td,gfx,hudtext,lc31' && JSON.stringify(rc.meta.eng.ignored) === '["bogus"]' && rc.meta.eng.requested[0] === 'efi2,b2td,bogus', JSON.stringify(rc.meta.eng));
  const gp = rc.gfxCache?.sincePageLoad, gs = rc.gfxCache?.sinceSessionStart;
  check('gfx: the cache is reported as requested and installed, its counters per session apart from per page', rc.gfxCache?.requested === true && rc.gfxCache?.installed === true && gp.hits > gs.hits && gs.hits > 0 && gs.hits + gs.misses + gs.bypass <= 20 * 400, JSON.stringify({ page: gp && gp.hits, session: gs && gs.hits }));
  allErrs.push(...p6.__errs);
  await c6.close();
  // the link a player opens: no eng parameter at all
  const { ctx: c7, page: p7 } = await boot(browser, { base: build.url, q: 'perf=2', bare: true });
  const rd = await p7.evaluate(() => window.__crixPerf.report());
  check('meta: a link with no eng parameter runs all eight engine fixes, and they are installed', !/eng=/.test(p7.__url) && rd.meta.eng.byDefault === true && [...rd.meta.eng.active].sort().join() === 'b2td,clock,floor,gfx,hudtext,lc31,nofx,tex'
    && rd.gfxCache.installed && rd.candidates.tex.installed && rd.candidates.nofx.applied && rd.candidates.floor.installed && rd.candidates.clock.installed, JSON.stringify(rd.meta.eng));
  allErrs.push(...p7.__errs);
  await c7.close();
}

// ── pairing + input + context: between-frame work vs the next frame's own work ──
await reset();
await step(5);
await page.evaluate(() => {
  const g = window.__G, hud = g.scene.getScene('HUD'), cv = g.canvas, b = cv.getBoundingClientRect();
  // BETWEEN frames (as a touch handler runs on a phone): one pointer event through Phaser's own DOM listener, and 24
  // forced texture uploads (each Text colour change re-renders and re-uploads the Text). Every frame already carries
  // ~1 upload (the shipped hp readout), so the marker is the COUNT, not the presence.
  cv.dispatchEvent(new MouseEvent('mousemove', { clientX: b.left + b.width * 0.5, clientY: b.top + b.height * 0.5, bubbles: true }));
  for (let k = 0; k < 24; k++) hud.hpText.setColor(k % 2 ? '#123456' : '#654321');
  // INSIDE the next frame's update: 12 more
  hud.events.once('update', () => { for (let k = 0; k < 12; k++) hud.hpText.setColor(k % 2 ? '#223456' : '#664321'); });
});
await step(1, 100);       // closes the record holding the between-frame work: its interval is 100 ms
await step(1, 50);        // closes the next frame's record (its update did the 12): 50 ms
await page.evaluate(() => { const hud = window.__G.scene.getScene('HUD'); hud.hpText.setColor('#90d8ff'); });
await step(3);
const r2 = await rep();
const slow = r2.slowFrames.recent;
const s100 = slow.find((x) => x.frameMs === 100), s50 = slow.find((x) => x.frameMs === 50);
check('pairing: between-frame work belongs to the record whose interval contains it (24 uploads + the pointer event in the 100 ms record)', !!s100 && s100.work.uploads >= 24 && s100.work.uploads <= 27 && s100.work.inputEvents === 1 && s100.cat === 'play', JSON.stringify(s100?.work));
check('pairing: the next frame\'s own work is in the next record (its 12 uploads in the 50 ms record, no input)', !!s50 && s50.work.uploads >= 12 && s50.work.uploads <= 15 && s50.work.inputEvents === 0, JSON.stringify(s50?.work));
check('input: the pointer handler is timed and tagged in its record', !!s100 && s100.work.inputMs >= 0 && s100.ctx.tags.includes('input') && !s50?.ctx.tags.includes('input') && r2.categories.play.inputEvents.count === 1, `${s100?.work.inputMs} ms, tags ${s100?.ctx.tags}`);
check('context: the slow entry carries the play context as plain numbers (room, sector, wave index), never a game object', !!s100 && typeof s100.ctx.enemies === 'number' && s100.ctx.tags.includes('uploads') && typeof s100.ctx.room === 'string' && typeof s100.ctx.sector === 'number' && (s100.ctx.wave === null || typeof s100.ctx.wave === 'number') && JSON.stringify(s100.ctx).length < 400, JSON.stringify(s100?.ctx));
check('pairing: unaccounted = interval − (update + render + input + recorder) of that record', !!s100 && Math.abs(s100.unaccountedMs - (100 - s100.work.updateMs - s100.work.renderMs - s100.work.inputMs - s100.work.recorderMs)) < 0.2, `${s100?.unaccountedMs}`);
check('slow log: first / worst / recent lists, worst sorted slowest first', r2.slowFrames.seen === 2 && r2.slowFrames.first.length === 2 && r2.slowFrames.worst[0].frameMs === 100 && r2.slowFrames.worst[1].frameMs === 50, `seen ${r2.slowFrames.seen}`);

// ── hidden page, through the REAL loop path ──
await reset();
await step(10);
const HIDE_MS = 700;
const hid = await page.evaluate(async (HIDE_MS) => {
  const g = window.__G, L = g.loop;
  const set = (hidden) => {
    Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
    Object.defineProperty(document, 'visibilityState', { value: hidden ? 'hidden' : 'visible', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  };
  set(true);
  const paused = typeof L._pauseTime === 'number' && performance.now() - L._pauseTime < 50;   // Phaser's onHidden ran
  await new Promise((r) => setTimeout(r, HIDE_MS));
  set(false);
  delete document.hidden; delete document.visibilityState;
  // the first frame after the return, as Phaser's loop computes it after resume() → resetDelta()
  const t = performance.now(), dt = Math.max(0, t - L.lastTime);
  return { paused, pauseDuration: L.pauseDuration, dt };
}, HIDE_MS);
await step(1, hid.dt);
await step(10);
const r3 = await rep();
check('hidden: precondition — Phaser\'s loop really paused and reset its delta (the first interval after the return is short)', hid.paused && hid.pauseDuration >= HIDE_MS - 50 && hid.dt < 50, JSON.stringify(hid));
check('hidden: the spanning record is excluded; the hidden seconds come from the visibility timestamps', r3.excluded.interrupted.intervals === 1 && r3.excluded.interrupted.seconds >= (HIDE_MS - 50) / 1000 && r3.excluded.interrupted.seconds < (HIDE_MS + 1500) / 1000 && r3.categories.play.frameMs.max < 20 && r3.categories.play.frames === 19, JSON.stringify({ ex: r3.excluded, max: r3.categories.play.frameMs.max, frames: r3.categories.play.frames }));

// ── categories across a room transition, the Pause menu and a restart ──
// the room transition comes first, so the restart below starts from a room that is NOT the run's first room: its
// first room then replaces the previous run's roomSpec ~200 ms in, which must not count as a room change
await reset();
await step(5);
const room0 = await page.evaluate(() => window.__G.scene.getScene('Game').roomSpec?.id);
const before = frames(await rep());    // the fade-out before the new room loads is play; the window opens at the load
await page.evaluate(() => window.__G.scene.getScene('Game')._transitionToNext());
let room1 = room0;
for (let k = 0; k < 20 && room1 === room0; k++) { await step(5); room1 = await page.evaluate(() => window.__G.scene.getScene('Game').roomSpec?.id); }
await step(40);
const r4b = await rep(), c4b = frames(r4b);
check('categories: a room transition counts one room change and opens a 0.5 s transition', room1 !== room0 && r4b.session.roomChanges === 1 && r4b.session.starts === 0 && c4b.transition - before.transition >= 29 && c4b.transition - before.transition <= 31, JSON.stringify({ room0, room1, roomChanges: r4b.session.roomChanges, transitionAdded: c4b.transition - before.transition }));
await reset();
await pause();
await step(20);
await resume();
await step(20);
await page.evaluate(() => { const g = window.__G; g.scene.stop('HUD'); g.scene.stop('Game'); g.scene.start('Game', { mode: 'endless', seed: 4242 }); });
await step(80);
const r4 = await rep();
const c4 = frames(r4);
const roomR = await page.evaluate(() => window.__G.scene.getScene('Game').roomSpec?.id);
check('categories: precondition — the restart left room ' + room1 + ' for the run\'s first room', roomR === room0 && roomR !== room1, `${room1} → ${roomR}`);
check('categories: Pause menu frames are "paused"; a restart opens a transition (0.5 s, renewed when its first room loads), then play; a restart is not a room change', c4.paused >= 19 && c4.paused <= 21 && c4.transition >= 30 && c4.transition <= 50 && c4.play >= 25 && r4.session.starts === 1 && r4.session.roomChanges === 0, JSON.stringify({ ...c4, starts: r4.session.starts, roomChanges: r4.session.roomChanges }));

// ── context loss + restore: the wrappers survive (same context object), draws are counted after ──
await page.evaluate(async () => {
  const g = window.__G, ext = g.renderer.gl.getExtension('WEBGL_lose_context');
  ext.loseContext(); for (let k = 0; k < 100 && !g.renderer.contextLost; k++) await new Promise((r) => setTimeout(r, 10));
  ext.restoreContext(); for (let k = 0; k < 100 && g.renderer.contextLost; k++) await new Promise((r) => setTimeout(r, 10));
  window.__crixPerf.reset();
});
await step(30);
const r5 = await rep();
check('ctx: after a context loss + restore the recorder still counts draws and frames', r5.categories.play.frames + r5.categories.transition.frames === 29 && r5.categories.play.drawsPerFrame.p50 > 0, JSON.stringify({ frames: r5.categories.play.frames, draws: r5.categories.play.drawsPerFrame }));
allErrs.push(...page.__errs);
await ctx.close();

// ── Title (menu) and the run start, PERF DATA on the Title ──
{
  const { ctx: c3, page: p3 } = await boot(browser, { base: build.url, q: 'perf=2', start: false });
  await p3.evaluate(() => { window.__crixPerf.reset(); for (let i = 0; i < 11; i++) window.__step(); });
  await p3.waitForTimeout(400);
  const t = await p3.evaluate(() => ({ r: window.__crixPerf.report(), btn: getComputedStyle(document.getElementById('perf-btn')).display }));
  const ct = frames(t.r);
  check('categories: the Title is "menu" (10 records), never play; PERF DATA shows on the Title', ct.menu === 10 && ct.play === 0 && ct.transition === 0 && ct.paused === 0 && t.btn === 'block', JSON.stringify({ ...ct, btn: t.btn }));
  await p3.evaluate(() => { window.__startGame(); for (let i = 0; i < 10; i++) window.__step(); });
  const s = await p3.evaluate(() => window.__crixPerf.report());
  const cs = frames(s);
  check('categories: a run start opens a transition, then play; it counts one start and no room change', s.session.starts === 1 && s.session.roomChanges === 0 && cs.transition >= 30 && cs.play >= 1, JSON.stringify({ ...cs, starts: s.session.starts, roomChanges: s.session.roomChanges }));
  allErrs.push(...p3.__errs);
  await c3.close();
}

// ── export (overlay mode): the button only outside play, storage, Share fallbacks, valid JSON ──
{
  const { ctx: c2, page: p2 } = await boot(browser, { base: build.url, q: 'perf=1' });
  const s2 = (n) => p2.evaluate((n) => { for (let i = 0; i < n; i++) window.__step(); }, n);
  const keys = () => p2.evaluate(() => { try { return { idx: JSON.parse(localStorage.getItem('crix-perf-v2-index') || '[]'), keys: Object.keys(localStorage).filter((k) => k.startsWith('crix-perf-v2:')).sort() }; } catch (_) { return null; } });
  await s2(60);
  await p2.waitForTimeout(400);
  const inPlay = await p2.evaluate(() => getComputedStyle(document.getElementById('perf-btn')).display);
  const overlay = await p2.evaluate(() => (document.getElementById('crix-perf')?.textContent || '').split('\n')[1] || '');
  await p2.evaluate(() => { const g = window.__G, hud = g.scene.getScene('HUD'); hud.scene.launch('Pause', { game: g.scene.getScene('Game') }); g.scene.pause('Game'); g.scene.pause('HUD'); });
  await s2(3);
  await p2.waitForTimeout(400);
  const inPause = await p2.evaluate(() => getComputedStyle(document.getElementById('perf-btn')).display);
  check('export: PERF DATA is hidden in play and shown in the Pause menu', inPlay === 'none' && inPause === 'block', `${inPlay} / ${inPause}`);
  const k1 = await keys();
  check('export: opening the Pause menu stores the session on the device, under its own key', k1?.idx.length === 1 && k1.keys.length === 1 && k1.keys[0] === 'crix-perf-v2:' + k1.idx[0], JSON.stringify(k1));
  const again = await p2.evaluate(() => window.__crixPerf.ui.store());
  await s2(2);
  const dirty = await p2.evaluate(() => window.__crixPerf.ui.store());
  check('export: a store with nothing new writes nothing; after new records it writes', again === false && dirty === true, `${again} / ${dirty}`);
  for (let k = 0; k < 5; k++) await p2.evaluate(() => { window.__crixPerf.reset(); for (let i = 0; i < 3; i++) window.__step(); window.__crixPerf.ui.store(); });
  const k2 = await keys();
  const cur = await p2.evaluate(() => window.__crixPerf.sessionId());
  check('export: at most 4 sessions are kept, one key each, the newest last', k2?.idx.length === 4 && k2.keys.length === 4 && k2.idx.at(-1) === cur && k2.idx.every((id) => k2.keys.includes('crix-perf-v2:' + id)), JSON.stringify(k2));
  await p2.click('#perf-btn');
  const shareable = await p2.evaluate(() => !!(navigator.canShare && navigator.share));
  const [dl] = await Promise.all([p2.waitForEvent('download', { timeout: 10000 }), p2.click('#perf-panel [data-a="share"]')]);
  const json = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  const status = await p2.evaluate(() => document.getElementById('perf-status')?.textContent);
  const jf = Object.values(json.categories).reduce((a, c) => a + c.frames, 0);
  check('export: Share falls back to a download where no file can be shared; the JSON is crix-perf/2, this session', !shareable && json.schema === 'crix-perf/2' && json.session.id === cur && jf > 0 && !!json.definitions.frameMs && /\.json$/.test(dl.suggestedFilename()), `${dl.suggestedFilename()} | ${status} | frames ${jf}`);
  // Android: canShare refuses application/json and accepts text/plain
  await p2.evaluate(() => {
    navigator.canShare = (d) => !!d?.files?.length && d.files.every((f) => f.type === 'text/plain');
    navigator.share = async (d) => { const f = d.files[0]; window.__shared = { name: f.name, type: f.type, text: await f.text() }; };
  });
  await p2.click('#perf-panel [data-a="share"]');
  await p2.waitForFunction(() => !!window.__shared, null, { timeout: 5000 }).catch(() => {});
  const sh = await p2.evaluate(() => window.__shared && { name: window.__shared.name, type: window.__shared.type, schema: JSON.parse(window.__shared.text).schema });
  check('export: where only text can be shared (Android), Share sends the JSON as a .txt (text/plain)', sh?.type === 'text/plain' && /\.json\.txt$/.test(sh.name) && sh.schema === 'crix-perf/2', JSON.stringify(sh));
  check('overlay: shows normalized play figures', /play \d+s \d+f/.test(overlay), overlay);
  // RESUME: the button is gone by the first play frame, before any timer tick could hide it (integrated review,
  // finding 4: up to 250 ms of a visible button over the move stick's half of the screen)
  await p2.evaluate(() => document.querySelector('#perf-panel [data-a="close"]')?.click());
  await p2.waitForTimeout(400);
  const resumed = await p2.evaluate(() => {
    const g = window.__G, btn = document.getElementById('perf-btn');
    const before = getComputedStyle(btn).display;
    g.scene.stop('Pause'); g.scene.resume('Game'); g.scene.resume('HUD');
    for (let i = 0; i < 2; i++) window.__step();       // synchronous: no timer can run inside this evaluate
    return { before, after: getComputedStyle(btn).display, running: g.scene.isActive('Game') && !g.scene.isPaused('Game') };
  });
  check('export: on resume PERF DATA is hidden by the first play frame, not by the next timer tick', resumed.before === 'block' && resumed.running && resumed.after === 'none', JSON.stringify(resumed));
  allErrs.push(...p2.__errs);
  await c2.close();
}

// ── the GPU log ──
{
  const { ctx: c5, page: p5 } = await boot(browser, { base: build.url, q: 'perf=2&eng=tex' });
  const ev = await p5.evaluate(async () => {
    const gl = window.__G.renderer.gl, x = gl.getExtension('WEBGL_lose_context'), wait = (t) => new Promise((r) => window.__G.canvas.addEventListener(t, r, { once: true }));
    let w = wait('webglcontextlost'); x.loseContext(); await w; await new Promise((r) => setTimeout(r, 50)); w = wait('webglcontextrestored'); x.restoreContext(); await w; w = wait('webglcontextlost'); x.loseContext(); await w;
    return window.__crixPerf.report().gpuLog;
  });
  await p5.reload(); await p5.waitForFunction(() => window.__crixPerf?.report().gpuLog.length >= 5, null, { timeout: 15000 }).catch(() => {});
  const after = await p5.evaluate(() => window.__crixPerf.report().gpuLog);
  check('gpu log: load, lost, restored, lost; a reload keeps them and adds its own load', ev.map((e) => e.what).join() === 'load,webglcontextlost,webglcontextrestored,webglcontextlost'
    && ev[0].renderer === 'webgl' && ev[0].eng === 'tex' && typeof ev[1].runs === 'number' && after.length === 5 && JSON.stringify(after.slice(0, 4)) === JSON.stringify(ev) && after[4].what === 'load', JSON.stringify(after.map((e) => e.what)));
  await c5.close();
}

// ── B0 + perf together: the recorder never touches B0's storage ──
{
  const { ctx: c4, page: p4 } = await boot(browser, { base: build.url, q: 'b0=1&perf=2' });
  await p4.evaluate(() => { for (let i = 0; i < 60; i++) window.__step(); });
  const b0 = () => p4.evaluate(() => { const o = {}; for (const k of Object.keys(localStorage).filter((k) => k.startsWith('crix.b0.')).sort()) o[k] = localStorage.getItem(k); return o; });
  const before = await b0();
  const stored = await p4.evaluate(() => window.__crixPerf.ui.store());
  const after = await b0();
  const both = await p4.evaluate(() => ({ perfBtn: !!document.getElementById('perf-btn'), b0Btn: !!document.getElementById('b0-btn'), play: window.__crixPerf.report().categories.play.frames }));
  check('B0: with ?b0=1 too, both instruments exist and the recorder\'s store leaves every B0 key byte-identical', stored === true && both.perfBtn && both.b0Btn && both.play > 0 && JSON.stringify(before) === JSON.stringify(after), `${Object.keys(before).length} B0 keys | ${JSON.stringify(both)}`);
  allErrs.push(...p4.__errs);
  await c4.close();
}

check('no page errors', allErrs.length === 0, allErrs.slice(0, 3).join(' | '));
await browser.close();
const nf = results.filter((x) => !x.ok).length;
console.log(nf ? `${nf} of ${results.length} checks FAILED` : `PASS: ${results.length} checks`);
process.exit(nf ? 1 : 0);
