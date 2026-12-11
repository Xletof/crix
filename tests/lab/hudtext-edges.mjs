// LAB: `?eng=hudtext` EDGE CASES: late fonts and GPU resets (EFI-2 W2, brief §4).
//
// The candidate re-renders the hp readout only when its colour changes, while the document is loading a webfont,
// and on the first frame after any font event (status / set size / loadingdone+loadingerror count) or WebGL context
// restoration. Shipped, it re-renders every frame, so a font that lands late, or a readout canvas wiped by a GPU
// reset, is repaired on the next frame. This lab proves the candidate shows the same pixels as the shipped game in
// the ways the readout can change under a HUD that is already drawn:
//
//   late   the hp face (Rajdhani 700, /fonts/rajdhani-700.woff2) is HELD by the network until tick --release: the
//          HUD draws its first frames in the fallback face, then the real face lands between two frames. This is a
//          slow first visit on a phone (main.js waits for document.fonts.ready at most 1.5 s, and faces load lazily
//          on first use).
//   swap   a face for the hp family/weight is added and loaded BETWEEN two frames while a spare face is removed, so
//          both frames read document.fonts.status 'loaded' and the same set size: only the loadingdone count can
//          see it. A construction (the game never edits document.fonts): it isolates the event signal, which covers
//          a load that starts and ends between two frames.
//   gpureset the WebGL context is lost and, while it is lost, the readout's 2D canvas is wiped (an Android GPU reset
//          can evict 2D backing stores with the WebGL context); then the context is restored. Phaser rebuilds every
//          texture from its canvas, so the readout comes back blank unless it is re-rendered: shipped, the next
//          frame does that. A construction of the device event (WEBGL_lose_context plus clearRect).
//
// Per case and configuration: the shipped arm (flag off) and the candidate arm (`eng=hudtext`) on the same build,
// state and framebuffer digests per frame, which must be identical; and every source mutant built from that exact
// source (`hudtext-nofont`, `hudtext-noevents`, `hudtext-norestore`) in the candidate arm, which must differ where
// its signal matters.
// Preconditions checked in the shipped arm, or the case is refused: the face really was not loaded before the
// change and was after it (gpureset: the context really was lost and restored, and the wipe really blanked the
// readout), the readout's text did not change across it, and its glyph pixels did (late, swap) or were restored
// (gpureset); otherwise the case could not tell a stale readout from a fresh one.
//
// usage: node tests/lab/hudtext-edges.mjs [--base=WORKTREE|art:<id>] [--cfg=A,E] [--cases=late,swap,gpureset]
//        [--src-mutants=hudtext-nofont,hudtext-noevents,hudtext-norestore] [--release=24] [--ticks=72] [--out=…]
import { launch, boot, run, CFG, opt, openBuild, firstDiff, closeBuilds, writeJSON, openedIdentities } from './lab.mjs';

const BASE = String(opt('base', 'WORKTREE')), REL = +opt('release', 24), TICKS = +opt('ticks', 72), OUT = opt('out', null);
const cfgs = String(opt('cfg', 'A,E')).split(','), cases = String(opt('cases', 'late,swap,gpureset')).split(',');
const srcMutants = String(opt('src-mutants', 'hudtext-nofont,hudtext-noevents,hudtext-norestore')).split(',').filter(Boolean);
const FACE = '/fonts/rajdhani-700.woff2';

const base = await openBuild(BASE);
const muts = {};
for (const m of srcMutants) muts[m] = await openBuild(`mutant:${m}@${base.identity.srcHash}`);
for (const [m, b] of Object.entries(muts)) if (b.identity.baseSrcHash !== base.identity.srcHash) { console.log(`REFUSED: mutant ${m} is not derived from ${base.label}`); process.exit(3); }
console.log(`HUDTEXT EDGES @ ${base.label} | release at tick ${REL}, ${TICKS} ticks | mutants ${srcMutants.join(', ') || '(none)'}`);
const browser = await launch();

// per frame (postrender): the readout's text and a hash of its own canvas pixels
const watchHp = (page) => page.evaluate(() => {
  const g = window.__G; window.__hp = [];
  const fnv = (a) => { let h = 0x811c9dc5; for (let i = 0; i < a.length; i += 4) h = Math.imul(h ^ (a[i] | (a[i + 3] << 8)), 16777619) >>> 0; return h; };
  g.events.on('postrender', () => {
    const t = g.scene.getScene('HUD')?.hpText; if (!t) return window.__hp.push(null);
    const c = t.canvas; window.__hp.push([t.text, fnv(c.getContext('2d').getImageData(0, 0, c.width, c.height).data).toString(16)]);
  });
});
const faceStatus = (page) => page.evaluate(() => [...document.fonts].filter((f) => f.family.replace(/['"]/g, '') === 'Rajdhani' && String(f.weight) === '700').map((f) => f.status).join(',') + ` | set ${document.fonts.status}`);

async function arm(build, c, cs, flag) {
  let release = null; const held = new Promise((r) => { release = r; });
  const routes = cs === 'late' ? [[`**${FACE}`, async (route) => { await held; await route.continue(); }]] : [];
  const { ctx, page } = await boot(browser, { base: build, q: [CFG[c].q, flag].filter(Boolean).join('&'), routes });
  const pre = {};
  if (cs === 'swap') {   // a spare face in the set from the start, so the swap leaves the size unchanged
    await page.evaluate(async () => { const s = new FontFace('CrixSpare', 'url(/fonts/rajdhani-500.woff2)'); document.fonts.add(s); await s.load(); await document.fonts.ready; window.__spare = s; });
  }
  await watchHp(page);
  const r1 = await run(page, { kind: 'idle', ticks: REL, render: true, state: true, pixels: true });
  pre.before = await faceStatus(page);
  if (cs === 'late') {
    release();
    await page.waitForFunction(() => document.fonts.status === 'loaded' && [...document.fonts].some((f) => f.family.replace(/['"]/g, '') === 'Rajdhani' && String(f.weight) === '700' && f.status === 'loaded'), null, { timeout: 30000 });
  } else if (cs === 'gpureset') {
    pre.reset = await page.evaluate(async () => {
      const g = window.__G, t = g.scene.getScene('HUD').hpText, x = g.renderer.gl.getExtension('WEBGL_lose_context');
      if (!x) return { ext: false };
      const settle = async (want) => { for (let k = 0; k < 200 && g.renderer.contextLost !== want; k++) await new Promise((r) => setTimeout(r, 10)); return g.renderer.contextLost === want; };
      const fnv = (a) => { let h = 0x811c9dc5; for (let i = 0; i < a.length; i += 4) h = Math.imul(h ^ (a[i] | (a[i + 3] << 8)), 16777619) >>> 0; return h.toString(16); };
      const hash = () => fnv(t.context.getImageData(0, 0, t.canvas.width, t.canvas.height).data);
      const before = hash();
      x.loseContext(); const lost = await settle(true);
      t.context.clearRect(0, 0, t.canvas.width, t.canvas.height);   // the 2D backing store is evicted with the GPU
      const wiped = hash();
      x.restoreContext(); const restored = await settle(false);
      return { ext: true, lost, restored, before, wiped };
    });
  } else {
    pre.swap = await page.evaluate(async () => {
      const n0 = document.fonts.size, f = new FontFace('Rajdhani', 'url(/fonts/orbitron-700.woff2)', { weight: '700', style: 'normal' });
      document.fonts.delete(window.__spare); document.fonts.add(f); await f.load(); await document.fonts.ready;
      return { sizeBefore: n0, sizeAfter: document.fonts.size, status: document.fonts.status, face: f.status };
    });
  }
  pre.after = await faceStatus(page);
  const r2 = await run(page, { kind: 'idle', ticks: TICKS, render: true, state: true, pixels: true });
  const hp = await page.evaluate(() => window.__hp);
  const errs = page.__errs.slice(); await ctx.close();
  return { st: [...r1.st, ...r2.st], px: [...r1.px, ...r2.px], hp, pre, errs };
}

const report = { build: base.identity, mutants: Object.fromEntries(Object.entries(muts).map(([k, b]) => [k, b.identity])), cells: [] };
let bad = 0;
for (const c of cfgs) for (const cs of cases) {
  const off = await arm(base, c, cs, ''), on = await arm(base, c, cs, 'eng=hudtext');
  // preconditions, in the shipped arm: not loaded → loaded (late); same text, different glyphs across the change
  const hb = off.hp[REL - 1], ha = off.hp[REL + 2];
  const notLoadedBefore = cs === 'late' ? !/^loaded/.test(off.pre.before) : true;
  const loadedAfter = /loaded \| set loaded$/.test(off.pre.after) && (cs !== 'swap' || (off.pre.swap.sizeAfter === off.pre.swap.sizeBefore && off.pre.swap.face === 'loaded'));
  const sameText = !!(hb && ha && hb[0] === ha[0]);
  // late / swap: the glyphs changed across the change; gpureset: the wipe blanked the readout, and the shipped game
  // drew exactly the glyphs it had before the reset again
  const R = off.pre.reset;
  const glyphsChanged = cs === 'gpureset'
    ? !!(R?.ext && R.lost && R.restored && R.wiped !== R.before && hb && ha && hb[1] === ha[1] && ha[1] === R.before)
    : !!(hb && ha && hb[1] !== ha[1]);
  const preOk = notLoadedBefore && loadedAfter && sameText && glyphsChanged;
  const dSt = firstDiff(off.st, on.st), dPx = firstDiff(off.px, on.px);
  const pass = preOk && dSt < 0 && dPx < 0 && !off.errs.length && !on.errs.length;
  const cell = { cfg: c, case: cs, pre: { off: off.pre, notLoadedBefore, loadedAfter, sameText, glyphsChanged, hpBefore: hb, hpAfter: ha }, candidate: { st: dSt, px: dPx }, errs: [off.errs.length, on.errs.length], mutants: {} };
  console.log(`${preOk ? (pass ? 'PASS ' : 'FAIL ') : 'REFUSED (precondition)'} ${c} ${cs}: hp face ${off.pre.before} → ${off.pre.after}${cs === 'swap' ? ` (size ${off.pre.swap.sizeBefore} → ${off.pre.swap.sizeAfter})` : ''}${cs === 'gpureset' ? ` (context lost ${R?.lost}, restored ${R?.restored}, readout canvas ${R?.before} → wiped ${R?.wiped})` : ''}; readout "${hb?.[0]}" glyphs ${hb?.[1]} → ${ha?.[1]} | candidate vs shipped: state ${dSt < 0 ? '=' : '≠@' + dSt} px ${dPx < 0 ? '=' : '≠@' + dPx} | errs ${off.errs.length}/${on.errs.length}`);
  if (!pass) bad++;
  for (const [m, b] of Object.entries(muts)) {
    const mu = await arm(b, c, cs, 'eng=hudtext');
    const mPx = firstDiff(off.px, mu.px), mSt = firstDiff(off.st, mu.st);
    // which mutant must this case catch: nofont (no font or restore signal at all) fails every case; noevents only
    // the swap (late is seen by status); norestore only the GPU reset
    const must = m === 'hudtext-nofont' || (m === 'hudtext-noevents' && cs === 'swap') || (m === 'hudtext-norestore' && cs === 'gpureset');
    const caught = mPx >= 0;
    const verdict = must ? (caught ? 'REJECTED' : 'ESCAPED ') : (caught ? 'FALSE ALARM' : 'ACCEPTED (its signal is not needed here)');
    if (must !== caught) bad++;
    cell.mutants[m] = { st: mSt, px: mPx, verdict: verdict.trim(), readoutAfter: mu.hp[REL + 2] };
    console.log(`   src mutant ${m.padEnd(18)} ${verdict}: state ${mSt < 0 ? '=' : '≠@' + mSt} px ${mPx < 0 ? '=' : '≠@' + mPx} | readout glyphs after the change ${mu.hp[REL + 2]?.[1]}`);
  }
  report.cells.push(cell);
}
report.identities = openedIdentities();
console.log(bad ? `\n${bad} failure(s)` : '\nall cases PASS; every mutant caught where its signal matters');
if (OUT) writeJSON(OUT, report);
await browser.close(); await closeBuilds();
process.exit(bad ? 1 : 0);
