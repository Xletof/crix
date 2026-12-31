// CRIX PERFORMANCE LAB — shared core (harness only; nothing here ships).
//
// One library for every lab rig: boots a served build (dev :5173 or a production bundle) in a seeded, STEPPED
// page and drives fixed workloads. It provides three INDEPENDENT judges a candidate must pass, plus counters:
//
//   1. SIM STATE  — a per-tick digest of the fight (player, enemies, bullets, camera, RNG draws, score). Two runs
//      of one build must agree tick for tick; a lossless candidate must agree with its baseline.
//   2. GL STREAM  — a per-frame digest of EVERY WebGL call the page makes (name, every argument, the bytes of every
//      typed-array argument, canvas/ImageData pixels for uploads, WebGL objects by creation order). If two builds
//      submit a byte-identical command stream, every GPU renders identical pixels. This is the strongest judge for
//      CPU-side optimizations (caches, allocation removal) and needs no tolerance.
//   3. PIXELS     — the framebuffer read back after each frame (FNV digest). Used for candidates that legitimately
//      remove redundant GL work (an identical texture re-upload), where judge 2 must differ by construction.
//
// Determinism: Math.random is seeded at page start and counted; the game's AudioContext is NOT created unless
// `audio: true` (the music scheduler draws Math.random on the audio clock, which is not tick-stable). Gameplay
// reads no wall clock (grep: only B0/B2 stats code does), so a silent stepped run is reproducible.
//
// Measurement mode (no digests): per-frame update / render split (Phaser prestep→poststep→postrender), WebGL
// submission counters, Web Audio node counters, Graphics census, and optional CDP tracing of V8 GC events.
// The container renders through SwiftShader; see docs/evidence/perf-0/README.md §2 for what each clock means.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { ART_DIR, buildArtifact, buildPatched, serveArtifact, startDevServer, requireIdentity, verifyArtifact, IdentityError, short } from '../exp/identity.mjs';
import { SRC_MUTANTS } from './src-mutants.mjs';

// Legacy names kept for callers; both now resolve through openBuild (identity-checked).
export const DEV = 'dev';
export const PROD = 'WORKTREE';
export const VIS = 'visualPilot=v2c&polish=p1&fxPilot=p2a3';
export const B2CLOSE = 'b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE';
// The PERF-0 ladder, unchanged (diag-perf0.mjs CFG).
export const CFG = {
  // since 2026-12-31 bare R1 has a name (src/systems/look.js); older builds ignore it. PL is what a player gets.
  A: { name: 'R1 (look=r1)', q: 'look=r1' },
  PL: { name: 'the plain link: the full look', q: '' },
  B: { name: 'R1 + V2C + P1 + P2-A3', q: VIS },
  C: { name: 'B1-G held trigger', q: `${VIS}&b1=G` },
  D: { name: 'B2-B flagship (original)', q: `${VIS}&b2=B` },
  E: { name: 'B2-R10 approved package', q: `${VIS}&${B2CLOSE}&b2tb=1&b2ti=1&b2ud=1` },
  // Historical flags the HUMAN keeps for comparison (CLAUDE.md, Human gates). A candidate must stay compatible
  // with them (EFI-2 §3); added after the ladder, which is unchanged.
  H1: { name: 'pre-R1 baseline', q: 'baseline=legacy' },
  H2: { name: 'V2C + P1 + P2-A', q: 'visualPilot=v2c&polish=p1&fxPilot=p2a' },
  H3: { name: 'V2C + P1 + P2-A2', q: 'visualPilot=v2c&polish=p1&fxPilot=p2a2' },
  H4: { name: 'Visual V2B', q: 'visualPilot=v2b' },
  H5: { name: 'P2-A3 with the current muzzle', q: `${VIS}&muzzle=current` },
  H6: { name: 'B2-R9 (before b2ud)', q: `${VIS}&${B2CLOSE}&b2tb=1&b2ti=1` },
  // The handset protocol's measured sessions: the reference links with the recorder (perf=2). The candidate link is
  // EP + `eng=efi2,b2td`, judged against EP itself (integrated review finding 2).
  AP: { name: 'R1 reference + perf=2 (handset)', q: 'look=r1&perf=2' },
  EP: { name: 'B2-R10 reference + perf=2 (handset)', q: `${VIS}&${B2CLOSE}&b2tb=1&b2ti=1&b2ud=1&perf=2` },
};
export const WORK = {
  idle: { enc: '' }, move: { enc: '' }, fire: { enc: '' }, gfxbound: { enc: '' },
  dense: { enc: 'encdbg=swarmTide&room=hangar&sector=8' },
  // late: the AUTHORED composition of a deep run (hangar, sector 8): no debug encounter forced (EFI-2 §9). The game
  // honours room= / sector= only with encdbg (debug.js parseEncDebugParams); `encdbg=1` is "overlay only, no forcing".
  // Without it (3faea43 to 7c21830) this workload was silently the ordinary fire workload (failed-experiments.md).
  late: { enc: 'encdbg=1&room=hangar&sector=8' },
  super: { enc: '' }, melee: { enc: '' }, boss: { enc: '' }, restart: { enc: '' }, soak: { enc: '' }, regen: { enc: '' },
  // cycle: the lifecycle paths a run goes through (EFI-2 W2 review): per 600 ticks, the Pause menu (open 30 ticks),
  // a terminal hack opened and failed, a room transition, a Pause-menu-style restart
  cycle: { enc: '' },
};
export const SEG = [[0, 160, ''], [160, 260, 'A'], [260, 380, 'W'], [380, 480, 'D'], [480, 600, 'S'], [600, 700, ''], [700, 820, 'A'], [820, 940, 'D'], [940, 1040, 'S'], [1040, 1200, ''], [1200, 1320, 'W'], [1320, 1440, 'A'], [1440, 1560, 'D'], [1560, 99999, '']];

// ── BUILDS UNDER TEST (EFI-2, tests/exp/identity.mjs) ───────────────────────────────────────────────────────────
// Every lab tool measures a build it can name. `--base=` (and `--vs-base=`) accept:
//   WORKTREE      a production artifact of the current working tree (the default: immutable, minified, like Pages)
//   <rev>         a production artifact of a commit, built from a clean worktree (e.g. feaca08, HEAD~2)
//   dev           a fresh in-process Vite dev server on this repository (unbundled modules: readable profiles)
//   http://…      an external server, accepted only if it reports its identity
//   mutant:<name> the working tree with a deliberately broken source patch (tests/lab/src-mutants.mjs);
//   <rev>+nomin   the same, built unminified (readable names for heap snapshots; never for timing)
//   art:<id>      an artifact already in tests/lab/.artifacts (pins an experiment while the tree moves on)
//   mutant:<name>@<srcHash> that patch applied to the given base source (a prebuilt artifact, or the tree if it still is)
// Servers run in this process on their own ports and die with it. A server that cannot say what it serves is
// refused. recheck() after the measurement confirms the build did not change while it was measured.
const opened = new Map();
let nextPort = 4301;
async function freePortServe(fn) {
  for (let tries = 0; tries < 50; tries++) {
    const port = nextPort++;
    try { return await fn(port); } catch (e) { if (!(e instanceof IdentityError && /already in use/.test(e.message))) throw e; }
  }
  throw new IdentityError('no free port for a lab server');
}
export async function openBuild(spec = 'WORKTREE') {
  spec = String(spec);
  if (opened.has(spec)) return opened.get(spec);
  for (const b of opened.values()) if (b.url === spec) return b;   // a URL this process already serves and identified
  let b;
  if (/^https?:/.test(spec)) b = { url: spec, identity: await requireIdentity(spec, { fresh: true }), close: async () => {} };
  else if (spec === 'dev') { const d = await freePortServe((port) => startDevServer({ port })); b = { url: d.url, identity: await requireIdentity(d.url, { fresh: true }), close: d.close }; }
  else if (spec.startsWith('art:')) {
    // an artifact already built (e.g. `art:wt-c5dfcf73665f`): pins an experiment to it while the tree moves on
    const dir = path.join(ART_DIR, spec.slice(4)), f = path.join(dir, 'identity.json');
    if (!fs.existsSync(f)) throw new IdentityError(`no artifact ${spec.slice(4)} in ${ART_DIR}`);
    const art = { dir, dist: path.join(dir, 'dist'), identity: JSON.parse(fs.readFileSync(f, 'utf8')) }; verifyArtifact(art);
    const sv = await freePortServe((port) => serveArtifact(art, { port })); b = { url: sv.url, identity: art.identity, art, close: sv.close };
  } else if (spec.startsWith('mutant:')) { const [mn, mbase] = spec.slice(7).split('@'); const m = SRC_MUTANTS[mn]; if (!m) throw new IdentityError(`unknown source mutant ${spec}`); const art = await buildPatched(mn, m.patches, { base: mbase || null }); const sv = await freePortServe((port) => serveArtifact(art, { port })); b = { url: sv.url, identity: art.identity, art, close: sv.close }; }
  else { const nomin = spec.endsWith('+nomin'); const art = await buildArtifact(spec.replace(/^rev:/, '').replace(/\+nomin$/, ''), { minify: !nomin }); const sv = await freePortServe((port) => serveArtifact(art, { port })); b = { url: sv.url, identity: art.identity, art, close: sv.close }; }
  b.spec = spec; b.label = short(b.identity);
  console.error(`[lab] ${spec} → ${b.label} at ${b.url}`);
  opened.set(spec, b);
  for (const [k, o] of opened) if (k !== spec && o.url === b.url) throw new IdentityError(`${spec} and ${k} resolve to the same server`);
  return b;
}
export async function recheck(b) {
  if (b.art) verifyArtifact(b.art); else await requireIdentity(b.url, { fresh: true, srcHash: b.identity.srcHash });
  return true;
}
export async function closeBuilds() { for (const b of opened.values()) await b.close(); opened.clear(); }
// A comparison of two named builds must compare two builds: refuse when both name the same source.
export function requireDistinct(a, b, sameOk = false) {
  if (!sameOk && a.identity.srcHash === b.identity.srcHash) throw new IdentityError(`baseline "${b.spec}" and candidate "${a.spec}" are the same source (${a.identity.srcHash.slice(0, 12)}): a historical comparison would silently measure the current build`);
}

export const opt = (k, d) => { const a = process.argv.find((x) => x === `--${k}` || x.startsWith(`--${k}=`)); if (!a) return d; const v = a.split('=').slice(1).join('='); return v === '' ? true : v; };

export async function launch({ precise = true, extra = [] } = {}) {
  const args = ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', ...(precise ? ['--enable-precise-memory-info'] : []), ...extra];
  const browser = await chromium.launch({ args });
  // Closing the browser ends the measurement: confirm every build it measured is still the build it opened (an
  // artifact's dist still hashes to its manifest; a dev server saw no source change), then stop the servers.
  const close = browser.close.bind(browser);
  browser.close = async () => {
    await close();
    const bad = [];
    for (const b of opened.values()) { try { await recheck(b); } catch (e) { bad.push(`${b.spec}: ${e.message}`); } }
    await closeBuilds();
    if (bad.length) { console.error(`INVALID MEASUREMENT — a build changed while it was measured:\n  ${bad.join('\n  ')}`); process.exit(3); }
  };
  return browser;
}
export const openedIdentities = () => Object.fromEntries([...opened].map(([k, b]) => [k, b.identity]));

// ── PAGE INIT (runs before any game code) ──────────────────────────────────────────────────────────────────────
// Everything optional is keyed off `o`. Installers for isolated prototypes are pushed onto window.__labOnPhaser
// by later init scripts and run the moment Phaser assigns its global, before the Game is constructed.
export const LAB_INIT = (o) => {
  let s = o.seed >>> 0; window.__draws = 0;
  window.__reseed = (n) => { s = (n >>> 0) || 1; };
  Math.random = () => { window.__draws++; s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const C = window.__pc = { draw: 0, verts: 0, tex: 0, texBytes: 0, buf: 0, bufBytes: 0, blend: 0, prog: 0, bindTex: 0, fb: 0, glCalls: 0, aNodes: 0, aStart: 0, aBuf: 0 };
  const protos = [window.WebGLRenderingContext?.prototype, window.WebGL2RenderingContext?.prototype].filter(Boolean);
  const wrap = (proto, name, f) => { const orig = proto[name]; if (typeof orig !== 'function') return; proto[name] = function (...a) { f(a, this); return orig.apply(this, a); }; };
  if (o.counters !== false) for (const P of protos) {
    wrap(P, 'drawArrays', (a) => { C.draw++; C.verts += a[2] | 0; });
    wrap(P, 'drawElements', (a) => { C.draw++; C.verts += a[1] | 0; });
    wrap(P, 'texImage2D', (a) => { C.tex++; const src = a[a.length - 1]; C.texBytes += (src && src.width && src.height) ? src.width * src.height * 4 : ((a[3] | 0) * (a[4] | 0) * 4); });
    wrap(P, 'texSubImage2D', (a) => { C.tex++; const src = a[a.length - 1]; C.texBytes += (src && src.width && src.height) ? src.width * src.height * 4 : ((a[4] | 0) * (a[5] | 0) * 4); });
    wrap(P, 'bufferData', (a) => { C.buf++; C.bufBytes += a[1]?.byteLength ?? (typeof a[1] === 'number' ? a[1] : 0); });
    wrap(P, 'bufferSubData', (a) => { C.buf++; C.bufBytes += a[2]?.byteLength ?? 0; });
    for (const n of ['blendFunc', 'blendFuncSeparate', 'blendEquation', 'blendEquationSeparate']) wrap(P, n, () => { C.blend++; });
    wrap(P, 'useProgram', () => { C.prog++; });
    wrap(P, 'bindTexture', () => { C.bindTex++; });
    wrap(P, 'bindFramebuffer', () => { C.fb++; });
  }
  const AC = window.BaseAudioContext?.prototype;
  if (AC) {
    for (const n of Object.getOwnPropertyNames(AC)) if (/^create(?!Buffer$|PeriodicWave$)/.test(n) && typeof AC[n] === 'function') wrap(AC, n, () => { C.aNodes++; });
    wrap(AC, 'createBuffer', () => { C.aBuf++; });
  }
  if (window.AudioScheduledSourceNode) wrap(window.AudioScheduledSourceNode.prototype, 'start', () => { C.aStart++; });

  // ── JUDGE 2: GL STREAM DIGEST ──
  if (o.glDigest) {
    const ids = new WeakMap(); let nextId = 1;
    const idOf = (x) => { let v = ids.get(x); if (!v) { v = nextId++; ids.set(x, v); } return v; };
    const f64 = new Float64Array(1), u32 = new Uint32Array(f64.buffer);
    const D = window.__gld = { h1: 0x811c9dc5, h2: 0x9747b28c, calls: 0, log: null, canvasCache: new WeakMap() };
    const W = (w) => { D.h1 = Math.imul(D.h1 ^ w, 16777619) >>> 0; D.h2 = Math.imul(D.h2 ^ w, 0x5bd1e995) >>> 0; D.h2 ^= D.h2 >>> 15; };
    const str = (t) => { for (let i = 0; i < t.length; i++) W(t.charCodeAt(i)); W(0xfffe); };
    const bytes = (view) => {
      const b = new Uint8Array(view.buffer, view.byteOffset, view.byteLength), n4 = b.byteLength >> 2;
      if ((b.byteOffset & 3) === 0) { const w = new Uint32Array(b.buffer, b.byteOffset, n4); for (let i = 0; i < n4; i++) W(w[i]); }
      else for (let i = 0; i < n4; i++) W(b[i * 4] | (b[i * 4 + 1] << 8) | (b[i * 4 + 2] << 16) | (b[i * 4 + 3] << 24));
      for (let i = n4 * 4; i < b.byteLength; i++) W(b[i]);
      W(b.byteLength);
    };
    const pix = (src) => {
      // a canvas / image upload: hash the pixels the GPU will receive
      try {
        if (src instanceof ImageData) { bytes(src.data); return; }
        if (src instanceof HTMLImageElement) { str('img:' + src.src.replace(/^.*\//, '')); W(src.naturalWidth); W(src.naturalHeight); return; }
        const w = src.width, h = src.height; W(w); W(h);
        // Never read one of the game's canvases back directly: Chrome may move a 2D canvas that is read back
        // repeatedly from GPU to software rasterisation, and the instrument would then change what it judges.
        // Copy it into a private canvas and read that. (This was a suspected cause of the hudtext regen pixel
        // residual; it is NOT the cause: the residual also occurs with the digest off. See docs/evidence/efi.)
        if ((src instanceof HTMLCanvasElement || (window.OffscreenCanvas && src instanceof OffscreenCanvas)) && w && h) {
          const aux = D.aux || (D.aux = document.createElement('canvas'));
          const actx = D.actx || (D.actx = aux.getContext('2d', { willReadFrequently: true }));
          if (aux.width !== w || aux.height !== h) { aux.width = w; aux.height = h; }
          actx.globalCompositeOperation = 'copy'; actx.drawImage(src, 0, 0);
          bytes(actx.getImageData(0, 0, w, h).data); return;
        }
        str('src:' + (src.constructor?.name || '?'));
      } catch (e) { str('srcerr'); }
    };
    const arg = (v) => {
      if (v === null) { W(0xa0); return; }
      switch (typeof v) {
        case 'number': f64[0] = v; W(u32[0]); W(u32[1]); return;
        case 'boolean': W(v ? 0xb1 : 0xb0); return;
        case 'undefined': W(0xa1); return;
        case 'string': str(v); return;
        case 'object':
          if (ArrayBuffer.isView(v)) { bytes(v); return; }
          if (v instanceof ArrayBuffer) { bytes(new Uint8Array(v)); return; }
          if (Array.isArray(v)) { W(0xa2); W(v.length); for (const x of v) arg(x); return; }
          if (v instanceof ImageData || v instanceof HTMLCanvasElement || v instanceof HTMLImageElement || (window.ImageBitmap && v instanceof ImageBitmap) || (window.OffscreenCanvas && v instanceof OffscreenCanvas)) { pix(v); return; }
          str(v.constructor?.name || 'obj'); W(idOf(v)); return;
        default: str(typeof v);
      }
    };
    for (const P of protos) for (const name of Object.getOwnPropertyNames(P)) {
      const d = Object.getOwnPropertyDescriptor(P, name);
      if (!d || typeof d.value !== 'function' || name === 'constructor') continue;
      const orig = d.value;
      P[name] = function (...a) {
        D.calls++; str(name); W(a.length); for (const x of a) arg(x);
        if (D.log) D.log.push((D.h1 >>> 0).toString(16) + ' ' + name + '(' + a.map((x) => (typeof x === 'number' ? +x.toFixed(4) : ArrayBuffer.isView(x) ? `${x.constructor.name}[${x.length}]` : typeof x === 'object' && x ? (x.constructor?.name || 'o') + '#' + idOf(x) : String(x))).join(',') + ')');
        const r = orig.apply(this, a);
        if (r && typeof r === 'object' && !ArrayBuffer.isView(r)) idOf(r);   // created objects get ids in call order
        return r;
      };
    }
  }

  let PH;
  Object.defineProperty(window, 'Phaser', { configurable: true, get() { return PH; }, set(v) {
    PH = v;
    for (const fn of window.__labOnPhaser || []) { try { fn(v); } catch (e) { (window.__labErr = window.__labErr || []).push(String(e && e.stack || e)); } }
    try { const st = v.Game.prototype.step; v.Game.prototype.step = function (t, d) { if (!window.__g) window.__g = this; return st.call(this, t, d); }; } catch (_) {}
    try { const hs = v.Game.prototype.headlessStep; v.Game.prototype.headlessStep = function (t, d) { if (!window.__g) window.__g = this; return hs.call(this, t, d); }; } catch (_) {}
  } });
};

// Inject an isolated prototype: `installer` is a self-contained function (Phaser, opts) => void; it is serialised
// and runs inside the page when Phaser loads. Nothing in src/ is touched.
export async function addProto(ctx, installer, opts = {}) {
  await ctx.addInitScript({ content: `(window.__labOnPhaser = window.__labOnPhaser || []).push((P) => (${installer.toString()})(P, ${JSON.stringify(opts)}));` });
}

// ── BOOT ─────────────────────────────────────────────────────────────────────────────────────────────────────
// Returns { ctx, page }. The game is in the Game scene, stepped (rAF asleep), 30 ticks after the room is built.
// ua: a user-agent string, or 'android' / 'iphone'. Phaser picks MobilePipeline as the default pipeline when its
// Device.os says "not desktop" (the handsets); the lab's HeadlessChrome UA otherwise reads as desktop (MultiPipeline).
export const UA = {
  android: 'Mozilla/5.0 (Linux; Android 14; SM-A085F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1',
};
export async function boot(browser, { base = DEV, q = '', seed = 12345, runSeed = 4242, glDigest = false, audio = false, protos = [], vp = [390, 844, 3], init = {}, titleWaitMs = 0, ua = null, routes = [], start = true, bare = false } = {}) {
  const [VW, VH, DPR] = vp;
  // The engine fixes are on by default since 2026-12-29. A lab arm that names no `eng` is the REFERENCE, the game
  // without them, as it was when these tools were written: say so in the link. `bare` leaves the link alone (what a
  // player gets); `eng=on` asks for the defaults by name.
  if (!bare && !/(^|&)eng=/.test(q)) q = [q, 'eng=off'].filter(Boolean).join('&');
  const build = typeof base === 'object' ? base : await openBuild(base);
  base = build.url;
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DPR, hasTouch: true, isMobile: true, ...(ua ? { userAgent: UA[ua] || ua } : {}) });
  await ctx.addInitScript(LAB_INIT, { seed, glDigest, ...init });
  for (const [fn, o] of protos) await addProto(ctx, fn, o);
  // routes: [[pattern, handler]] installed before the first request (e.g. hold a font file: hudtext-edges.mjs)
  for (const [pat, fn] of routes) await ctx.route(pat, fn);
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  page.__errs = errs;
  page.__identity = build.identity;
  const url = `${base}?${['nodlg=1', 'nofreeze=1', q].filter(Boolean).join('&')}`;
  page.__url = url;
  await page.goto(url);
  await page.waitForFunction(() => { const g = window.__g || window.game; return g?.scene?.getScene('Title')?.sys?.isActive(); }, null, { timeout: 120000 });
  // Builds before 2026-12-29 start loading the web fonts only when the Title first draws with them (main.js waited on
  // document.fonts.ready with nothing asked for). A lab run starts the fight the moment the Title is up, faster than any
  // player can tap, so whether the HUD baked in Orbitron or the fallback was a race: 3 of 28 boots with a faster boot,
  // 0 of 28 without (perf-tex). Wait for them, except when a test holds the font files back on purpose (routes).
  if (!routes.length) await page.waitForFunction(() => document.fonts.status === 'loaded' && [...document.fonts].every((f) => f.status !== 'loading'), null, { timeout: 10000 });
  // `eng=floor`: the first floor is painted in a worker while the Title is up; wait for it so that a run's first room
  // load always finds it (a player's tap takes longer than the paint; the lab's start does not)
  await page.evaluate(async () => { const F = window.__crixFloor; if (F) { for (let i = 0; i < 200 && !F.ready().length && !F.stats.failed && !F.stats.lastError; i++) await new Promise((r) => setTimeout(r, 25)); await F.idle(); } });
  // titleWaitMs: let the title screen run on the real rAF loop this long before the loop is put to sleep (default 0:
  // as soon as it is active). Used to test whether pre-fight wall-clock time leaks into the stepped run.
  if (titleWaitMs > 0) await page.waitForTimeout(titleWaitMs);
  await page.evaluate(({ runSeed, audio, start }) => {
    const g = window.__g || window.game; window.__G = g;
    if (audio) window.dispatchEvent(new Event('pointerdown'));
    g.loop.sleep();
    // Phaser >= 3.60 drives EVERY tween from Date.now() (TweenManager.getDelta: wall clock, lagSkip 33 ms,
    // maxLag 500 ms), not from game.step's delta. Unpinned, tween progress depends on how long each harness step
    // took in wall time, so render cost changes tween-driven presentation and gameplay. Pin it to step time
    // BEFORE the Game/HUD scenes start (TweenManager.start reads it). The B2 suites do the same.
    let t = 1e5; window.__t = () => t; Date.now = () => t;
    // Three ways to advance one tick:
    //   true / 'render'  game.step: update + render (WebGL submission, software raster in this container)
    //   'headless'       game.headlessStep: update only. Camera.preRender never runs, so camera.worldView and the
    //                    scroll clamp go stale; GameScene reads worldView (motes, nemesis tells) and the tells gate
    //                    Math.random draws, so the fight can diverge (measured: A boss, player diverges).
    //   false / 'sim'    game.step minus the renderer: the same events in the same order, and the render-phase
    //                    STATE effects (depthSort, scene prerender/render events, Camera.preRender), but no
    //                    renderWebGL and no GL call. Must reproduce 'render' tick for tick (lab proof).
    const simStep = (time, delta) => {
      if (g.pendingDestroy || g.isPaused) return g.headlessStep(time, delta);
      const ev = g.events;
      ev.emit('prestep', time, delta); ev.emit('step', time, delta);
      g.scene.update(time, delta);
      ev.emit('poststep', time, delta);
      ev.emit('prerender', g.renderer, time, delta);
      for (const sc of g.scene.scenes) {
        const sys = sc.sys, st = sys.settings;
        if (!(st.visible && st.status >= 1 && st.status < 7)) continue;   // SceneManager.render: LOADING <= status < SLEEPING
        sys.displayList.depthSort();
        sys.events.emit('prerender', g.renderer);
        for (const cam of sys.cameras.cameras) if (cam.visible && cam.alpha > 0) cam.preRender();
        sys.events.emit('render', g.renderer);
      }
      g.scene.isProcessing = false;
      ev.emit('postrender', g.renderer, time, delta);
    };
    // game.loop is NOT advanced by game.step(): with the rAF loop asleep, loop.delta / rawDelta / now / time keep the
    // values of the title screen's last REAL frame (TimeStep smooths delta over real frames, so it depends on how
    // long the title ran: 15 after 4 frames, the machine's real frame interval after ~80). Game code reads
    // loop.delta (WeaponPickup's magnet, Enemy.js's Demolisher swipe cooldown, B1's fallback), so an unadvanced
    // loop leaked wall-clock time into the stepped run (measured: pickup position at frame 527 differed with the
    // title held 0 vs 4000 ms; GL stream and pixels differed, the state digest did not). Advance it as TimeStep.step
    // does, at a steady 60 fps: the shipped game's values at that frame rate.
    const advanceLoop = (time, dt) => { const L = g.loop; L.now = time; L.rawDelta = dt; L.time += dt; L.delta = dt; L.lastTime = time; L.frame++; };
    window.__step = (mode = true) => { t += 1000 / 60; advanceLoop(t, 1000 / 60); if (mode === true || mode === 'render') g.step(t, 1000 / 60); else if (mode === 'headless') g.headlessStep(t, 1000 / 60); else simStep(t, 1000 / 60); };
    // start: false leaves the Title up and the loop asleep, with __step ready; window.__startGame() does the rest
    window.__startGame = () => {
      g.scene.getScene('Title').scene.start('Game', { mode: 'endless', seed: runSeed });
      for (let i = 0; i < 600 && !(g.scene.getScene('Game')?.roomSpec && g.scene.getScene('Game')?.player); i++) window.__step();
      for (let i = 0; i < 30; i++) window.__step();
    };
    if (start) window.__startGame();
  }, { runSeed, audio, start });
  return { ctx, page };
}

// ── IN-PAGE WORKLOAD + JUDGES ────────────────────────────────────────────────────────────────────────────────
// run(page, { kind, ticks, render, state, gl, pixels, timing, census, sample })
// Returns per-tick arrays the caller compares or summarises.
export async function run(page, o) {
  return page.evaluate(async ({ kind, ticks, seg, render = true, state = true, gl = false, pixels = false, timing = false, census = false, sample = 30, glLogAt = null, rawAt = null, pxDumpAt = null, ctxLoss = null, hideFloor = false }) => {
    const g = window.__G, PC = window.__pc, D = window.__gld;
    const gsOf = () => g.scene.getScene('Game');
    const fnv = (str) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0; return h; };
    const f = (v) => (Math.round(v * 1000) / 1000).toString();
    const stateStr = (i) => {
      const gs = gsOf(); const P = gs?.player; if (!gs || !P) return `${i}|noscene|d${window.__draws}`;
      const cam = gs.cameras.main;
      let s2 = `${i}|${f(P.x)},${f(P.y)},${f(P.hp)},${P.shieldHp},${P.alive},${f(P.superCharge)},${f(P.meleeCharge)}|${f(cam.scrollX)},${f(cam.scrollY)}|${f(gs.time.timeScale)}|k${gs.runKills}|s${gs.score ?? ''}|w${gs._waveIdx ?? ''}|${gs.sector ?? ''}|${gs.roomSpec?.id ?? ''}|q${gs._spawnQueue?.length ?? ''}|`;
      for (const e of gs.enemies.getChildren()) if (e.active) s2 += `${e.enemyType}:${f(e.x)},${f(e.y)},${Math.round(e.hp)},${e.state};`;
      for (const g2 of [...(gs.hostileBullets || []), gs.playerBullets, gs.playerRifleBullets, gs.playerSuperBullets]) for (const bb of g2?.getChildren?.() || []) if (bb.active) s2 += `b${f(bb.x)},${f(bb.y)},${bb.damage};`;
      return s2 + `|d${window.__draws}`;
    };
    // ── the workload (identical to diag-perf0.mjs, so PERF-0 cells stay comparable) ──
    const isB = () => !!(gsOf()._b2 || gsOf()._b1);
    let superDown = -1;
    const firing = (i) => (kind === 'idle' || kind === 'move' || kind === 'regen') ? false : (i % 300 < 260);
    const restarts = [], cycle = [];
    const input = (i) => {
      const gs = gsOf(); const P = gs?.player; if (!P) return;
      const k = gs.keys, cur = kind === 'idle' ? '' : seg.find(([a, b]) => i >= a && i < b)[2];
      if (k) { k.A.isDown = cur.includes('A'); k.D.isDown = cur.includes('D'); k.W.isDown = cur.includes('W'); k.S.isDown = cur.includes('S'); }
      const fi = firing(i);
      if (isB()) { gs.cursors.space.isDown = fi; } else if (fi && i % 7 === 0) P.keyboardFire();
      const kb = gs.input.keyboard;
      if ((kind === 'super' || kind === 'boss' || kind === 'soak') && i % 150 === 100) { P.superCharge = 99; kb.emit('keydown-F', { repeat: false }); superDown = i; }
      if (superDown >= 0 && i === superDown + 24) { kb.emit('keyup-F', {}); superDown = -1; }
      if ((kind === 'melee' || kind === 'soak') && (i % 160 === 40 || i % 160 === 52 || i % 160 === 64)) { P.meleeCharge = 99; P.tryMeleeCombo(); }
      if (kind === 'boss' && i === 5 && !gs.boss) gs.spawnBoss(P.x + 300, P.y, { encounter: 1 });
      // regen: an empty arena and a wounded player, re-wounded mid-regen, so the HUD hp readout crosses
      // normal -> regenerating -> normal several times (no per-tick refill in this workload)
      if (kind === 'regen' && (i === 2 || i % 400 === 330)) {
        gs.arenaActive = false; gs._spawnQueue = [];
        gs.enemies.getChildren().slice().forEach((e) => gs._destroyEnemyFully(e));
        for (const g2 of [...(gs.hostileBullets || []), gs.playerBullets, gs.playerRifleBullets, gs.playerSuperBullets]) for (const bb of g2?.getChildren?.() || []) if (bb.active) bb.kill?.();
        P.hp = Math.max(1, P.hp - P.hpMax * 0.3); P.lastHurtAt = gs.time.now; gs.events.emit('player-hp-changed');
      }
      if (kind === 'gfxbound') gfxBound(i);
      if (kind === 'restart' && i > 0 && i % Math.floor(ticks / 6) === 0 && restarts.length < 5) {
        restarts.push(i); g.scene.stop('HUD'); g.scene.stop('Game'); g.scene.start('Game', { mode: 'endless', seed: 4242 });
      }
      if (kind === 'cycle' && i > 0) {
        const ph = i % 600;
        if (ph === 100) { g.scene.getScene('HUD').scene.launch('Pause', { game: gs }); g.scene.pause('Game'); g.scene.pause('HUD'); cycle.push(['pause', i]); }
        if (ph === 130) { g.scene.stop('Pause'); g.scene.resume('Game'); g.scene.resume('HUD'); }
        if (ph === 200 && gs.terminals?.length) { gs._hackPromptTarget = gs.terminals[0]; gs.requestHack(); cycle.push(['hack', i, gs.terminals.length, !!gs._activeHackTarget]); }
        if (ph === 240) gs.events.emit('hack-fail');
        if (ph === 300) { gs._transitionToNext(); cycle.push(['room', i, gs.roomSpec?.id]); }
        if (ph === 400) cycle.push(['roomNow', i, gs.roomSpec?.id]);
        if (ph === 500) { cycle.push(['restart', i, gs.roomSpec?.id]); g.scene.stop('HUD'); g.scene.stop('Game'); g.scene.start('Game', { mode: 'endless', seed: 4242 }); }
      }
    };
    // ── gfxbound: BOUNDARY CASES for the Graphics geometry cache (EFI-2 W1). Lab-only objects added to the Game
    // scene: static, alternating, every-frame-dynamic, signed-zero toggles, SAVE/RESTORE, gradients, animated alpha,
    // a transformed Container, a second camera with alpha, a geometry mask, empty buffers, create/destroy churn, a
    // custom pipeline overriding batchFillPath, an over-limit buffer, an unknown opcode and a non-numeric operand.
    // Deterministic (no Math.random). Both arms run it identically; only the renderer path differs.
    const GB = {};
    const gfxBound = (i) => {
      const gs = gsOf(); if (!gs?.player) return;
      const P = window.Phaser, px = gs.player.x, py = gs.player.y;
      if (i === 2) {
        const MP = P.Renderer.WebGL.Pipelines.MultiPipeline;
        class LabFill extends MP { batchFillPath(path, cm, pm) { return super.batchFillPath(path.map((q) => ({ x: q.x, y: q.y + 3, width: q.width })), cm, pm); } }
        if (!g.renderer.pipelines.has('LabFill')) g.renderer.pipelines.add('LabFill', new LabFill({ game: g, name: 'LabFill' }));
        // a pipeline that keeps MultiPipeline's batchFillPath but rewrites the stroke path IN PLACE (EFI-2 review finding 1)
        class LabStroke extends MP { batchStrokePath(path, lw, open, cm, pm) { for (const q of path) q.x += 2; return super.batchStrokePath(path, lw, open, cm, pm); } }
        if (!g.renderer.pipelines.has('LabStroke')) g.renderer.pipelines.add('LabStroke', new LabStroke({ game: g, name: 'LabStroke' }));
        const mk = (x, y, sf = 1) => gs.add.graphics({ x, y }).setScrollFactor(sf).setDepth(5000);
        GB.stat = mk(px - 120, py - 160); GB.stat.fillStyle(0x3366cc, 0.8).fillRoundedRect(0, 0, 80, 40, 10).lineStyle(3, 0xffffff, 0.9).strokeCircle(40, 20, 18);
        GB.alt = mk(px + 40, py - 160); GB.dyn = mk(px - 120, py + 120); GB.negz = mk(0, 0, 0); GB.save = mk(px + 40, py + 120);
        GB.grad = mk(px - 200, py); GB.alpha = mk(px + 120, py); GB.alpha.fillStyle(0xffcc00, 1).fillCircle(0, 0, 22).lineStyle(4, 0x00ffff, 1).strokeEllipse(0, 0, 60, 30);
        GB.grad.fillGradientStyle(0xff0000, 0x00ff00, 0x0000ff, 0xffffff, 1, 0.5, 0.8, 0.2).fillRect(0, 0, 60, 60).lineGradientStyle(4, 0xff00ff, 0x00ffff, 0xffff00, 0x000000, 0.9).strokeRect(-4, -4, 68, 68);
        GB.cont = gs.add.container(px, py - 60).setDepth(5000); const cg = gs.make.graphics({ x: 10, y: 0 }, false); cg.fillStyle(0x88ff88, 0.7).fillTriangle(0, 0, 30, 10, 5, 25).lineStyle(2, 0xffffff, 1).strokeTriangle(0, 0, 30, 10, 5, 25).fillPoints([{ x: 0, y: 30 }, { x: 20, y: 40 }, { x: 10, y: 60 }, { x: -10, y: 45 }], true); GB.cont.add(cg);
        GB.maskShape = gs.make.graphics({}, false); GB.maskShape.fillStyle(0xffffff, 1).fillCircle(px, py, 70);
        GB.masked = mk(px - 90, py - 90); GB.masked.fillStyle(0xaa22ff, 0.6).fillRect(0, 0, 180, 180); GB.masked.setMask(GB.maskShape.createGeometryMask());
        GB.custom = mk(px + 150, py - 120); GB.custom.setPipeline('LabFill'); GB.custom.fillStyle(0xff8800, 0.9).fillCircle(0, 0, 16).fillRoundedRect(20, -10, 40, 20, 6);
        GB.stroke = mk(px + 150, py - 60); GB.stroke.setPipeline('LabStroke'); GB.stroke.lineStyle(3, 0x00ff88, 1).strokeCircle(0, 0, 14).strokeRoundedRect(20, -10, 37, 21, 5);
        GB.huge = mk(px - 40, py + 200); GB.huge.lineStyle(1, 0x999999, 0.3); for (let k = 0; k < 1400; k++) GB.huge.strokeCircle((k % 40) * 3, Math.floor(k / 40) * 3, 2);
        GB.odd = mk(px + 200, py + 60); GB.odd.fillStyle(0x66ccff, 1).fillCircle(0, 0, 10); GB.odd.commandBuffer.push(12); GB.odd.fillCircle(20, 0, 8);
        GB.str = mk(px + 230, py + 60); GB.str.fillStyle(0xcc66ff, 1); GB.str.commandBuffer.push(1, 5, '0', '0', 4, '20', '0', 4, '10', '15', 8);
        GB.cam = gs.cameras.add(20, 120, 160, 200).setAlpha(0.6).setZoom(0.5).setName('labcam'); GB.cam.startFollow?.call(GB.cam, gs.player);
      }
      if (!GB.stat) return;
      // alternating buffer (A for 10 frames, then B)
      if (i % 10 === 0) { GB.alt.clear(); if ((i / 10) % 2) GB.alt.fillStyle(0x22cc88, 0.9).fillCircle(20, 20, 18); else GB.alt.fillStyle(0xcc2288, 0.9).fillRoundedRect(0, 0, 40, 40, 8); }
      // dynamic: changes every frame
      GB.dyn.clear(); GB.dyn.fillStyle(0xffffff, 0.5).fillCircle(0, 0, 6 + (i % 40)).lineStyle(2, 0xff0000, 1).lineBetween(0, 0, i % 50, 25);
      // redrawn identically every frame (clear + same commands)
      GB.stat.clear(); GB.stat.fillStyle(0x3366cc, 0.8).fillRoundedRect(0, 0, 80, 40, 10).lineStyle(3, 0xffffff, 0.9).strokeCircle(40, 20, 18);
      // signed zero: the same geometry with -0 / +0 operands, toggling every 7 frames; at the screen origin, no scroll
      { const z = Math.floor(i / 7) % 2 ? -0 : 0; GB.negz.clear(); GB.negz.fillStyle(0xffffff, 1).fillTriangle(z, z, 40, z, z, 40).lineStyle(4, 0xff0000, 1).beginPath().moveTo(z, z).lineTo(z, 60).strokePath().fillStyle(0x00ff00, 1).fillRect(z, z, 8, 8); GB.negz.arc(z, z, 20, z, Math.PI / 2, false); GB.negz.fillPath(); }
      // SAVE / RESTORE (declined by the cache): transform inside, a draw after the restore
      if (i % 20 === 0) { GB.save.clear(); GB.save.fillStyle(0xffffff, 0.8); GB.save.save(); GB.save.translateCanvas(20 + (i % 60) / 3, 0); GB.save.rotateCanvas(0.3); GB.save.fillRect(0, 0, 20, 10); GB.save.restore(); GB.save.fillRect(0, 20, 20, 10); }
      GB.alpha.setAlpha(0.2 + 0.8 * ((i % 60) / 60));
      GB.cont.setRotation(i * 0.03).setScale(1 + 0.3 * Math.sin(i * 0.05));
      if (i % 25 === 0) { GB.empty?.destroy(); GB.empty = null; }
      if (i % 25 === 5) { GB.empty = gs.add.graphics({ x: px - 60, y: py + 60 }).setDepth(5000); GB.empty.fillStyle(0x00ffaa, 0.7).fillCircle(0, 0, 9); }
      if (GB.empty && i % 25 === 15) GB.empty.clear();   // an empty buffer for the rest of its life
    };
    const after = () => { const P = gsOf()?.player; if (kind === 'regen') return; if (P) { P.hp = P.hpMax; if (!P.alive) { P.alive = true; P.setActive(true).setVisible(true).setAlpha(1); } } };
    // ── per-frame instruments ──
    let tA = 0, tB = 0, tC = 0;
    const onPre = () => { tA = performance.now(); };
    const onPost = () => { tB = performance.now(); };
    const onRen = () => { tC = performance.now(); };
    if (timing) { g.events.on('prestep', onPre); g.events.on('poststep', onPost); g.events.on('postrender', onRen); }
    const glc = g.renderer?.gl;
    let pixBuf = null;
    if (hideFloor) window.__hideFloor = () => { const G2 = gsOf(); if (!G2.__hf) { G2.__hf = true; const add = G2.add; const im = add.image; add.image = function (x, y, k, ...a) { const o = im.call(this, x, y, k, ...a); if (typeof k === 'string' && k.startsWith('backdrop-')) o.setVisible(false); return o; }; } for (const o of G2.children.list) if (o.texture?.key?.startsWith?.('backdrop-') && o.visible) o.setVisible(false); };
    const out = { st: [], gl: [], glCalls: [], px: [], upd: [], ren: [], pc: [], heap: [], census: [], restarts, cycle };
    const pc0 = () => ({ ...PC });
    // ctxLoss [loseAt, restoreAt]: a real WebGL context loss and restoration (WEBGL_lose_context) between two ticks.
    // The browser delivers both events asynchronously, so the stepped loop yields until Phaser has seen each one.
    const loseExt = ctxLoss && glc ? glc.getExtension('WEBGL_lose_context') : null;
    out.ctx = ctxLoss ? { ext: !!loseExt, lost: null, restored: null } : undefined;
    const settle = async (want) => { for (let k = 0; k < 100 && g.renderer.contextLost !== want; k++) await new Promise((r) => setTimeout(r, 10)); return g.renderer.contextLost === want; };
    for (let i = 0; i < ticks; i++) {
      if (loseExt && i === ctxLoss[0]) { loseExt.loseContext(); out.ctx.lost = await settle(true); }
      if (loseExt && i === ctxLoss[1]) { loseExt.restoreContext(); out.ctx.restored = await settle(false); }
      input(i);
      // eng=floor: a floor being painted in the worker is given the wall time to arrive (a stepped loop never yields)
      if (window.__crixFloor) await window.__crixFloor.idle();
      // hideFloor: the room's backdrop image is not drawn, in any arm (an eng=floor floor has its own random scuffs)
      if (hideFloor) window.__hideFloor();
      const before = pc0();
      // glLogAt: one frame (number) or an inclusive range [from, to]; a range returns out.glLogs = { frame: [calls] }
      const logThis = glLogAt !== null && (Array.isArray(glLogAt) ? i >= glLogAt[0] && i <= glLogAt[1] : i === glLogAt);
      if (D) { D.h1 = 0x811c9dc5; D.h2 = 0x9747b28c; D.calls = 0; D.log = logThis ? [] : null; }
      window.__step(render);
      if (D) { out.gl.push(D.h1.toString(16) + D.h2.toString(16)); out.glCalls.push(D.calls); if (D.log) { if (Array.isArray(glLogAt)) (out.glLogs = out.glLogs || {})[i] = D.log; else out.glLog = D.log; } D.log = null; }
      if (pixels && (render === true || render === 'render') && glc) {
        const w = glc.drawingBufferWidth, h = glc.drawingBufferHeight;
        if (!pixBuf || pixBuf.length !== w * h * 4) pixBuf = new Uint8Array(w * h * 4);
        glc.readPixels(0, 0, w, h, glc.RGBA, glc.UNSIGNED_BYTE, pixBuf);
        const u = new Uint32Array(pixBuf.buffer); let h1 = 0x811c9dc5; for (let k = 0; k < u.length; k++) h1 = Math.imul(h1 ^ u[k], 16777619) >>> 0;
        out.px.push(h1.toString(16));
        if (pxDumpAt === i) { out.pxDump = { w, h, data: Array.from(pixBuf) }; }
      } else if (pixels && (render === true || render === 'render') && !g.renderer.gl) {
        // Phaser's Canvas renderer (--no3d: WebGL unavailable): the game canvas itself
        const cv = g.canvas, d = g.renderer.gameContext.getImageData(0, 0, cv.width, cv.height).data, u = new Uint32Array(d.buffer); let h1 = 0x811c9dc5; for (let k = 0; k < u.length; k++) h1 = Math.imul(h1 ^ u[k], 16777619) >>> 0;
        out.px.push(h1.toString(16));
      }
      after();
      if (timing) { out.upd.push(+(tB - tA).toFixed(3)); out.ren.push(+(tC - tB).toFixed(3)); out.heap.push(performance.memory?.usedJSHeapSize || 0); }
      const d = {}; for (const k in PC) d[k] = PC[k] - before[k]; out.pc.push(d);
      if (state) { const ss = stateStr(i); out.st.push(fnv(ss)); if (rawAt && i >= rawAt[0] && i <= rawAt[1]) (out.raw = out.raw || []).push(ss); }
      if (census && i % sample === 0) {
        const gs = gsOf(); const hud = g.scene.getScene('HUD');
        let gfx = 0, gfxCmds = 0, objs = 0, vis = 0, listeners = 0;
        const walk = (l) => { for (const x of l) { objs++; if (x.visible) vis++; if (x.type === 'Graphics') { gfx++; gfxCmds += x.commandBuffer?.length || 0; } if (x.list && x.type === 'Container') walk(x.list); } };
        walk(gs?.children?.list || []); walk(hud?.children?.list || []);
        const ev = gs?.events; if (ev) for (const n of ev.eventNames()) listeners += ev.listenerCount(n);
        out.census.push({ i, objs, vis, gfx, gfxCmds, listeners, enemies: gs?.enemies?.getChildren?.().filter((e) => e.active).length || 0, tweens: gs?.tweens?.getTweens?.().length ?? null, textures: Object.keys(g.textures.list).length, heapMB: +((performance.memory?.usedJSHeapSize || 0) / 1048576).toFixed(2) });
      }
    }
    if (timing) { g.events.off('prestep', onPre); g.events.off('poststep', onPost); g.events.off('postrender', onRen); }
    const gs = gsOf();
    out.workload = { kills: gs?.runKills ?? null, sector: gs?.sector ?? null, room: gs?.roomSpec?.id ?? null, draws: window.__draws };
    out.labErr = window.__labErr || null;
    return out;
  }, { seg: SEG, ...o });
}

// ── COMPARISON HELPERS ───────────────────────────────────────────────────────────────────────────────────────
export const firstDiff = (a, b) => { const n = Math.max(a.length, b.length); for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i; return -1; };
export const pct = (arr, p) => { if (!arr.length) return null; const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
export const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
export const trimMean = (a, q = 0.9) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y).slice(0, Math.max(1, Math.floor(q * a.length))); return mean(s); };
export const sum = (a) => a.reduce((x, y) => x + y, 0);

// V8 GC events from a CDP trace: count and total pause, by kind. `events` = Tracing.dataCollected values.
export function gcFromTrace(events) {
  const out = { minor: { n: 0, ms: 0 }, major: { n: 0, ms: 0 }, other: { n: 0, ms: 0 } };
  for (const e of events) {
    if (e.ph !== 'X' || !e.dur) continue;
    const nm = e.name;
    if (nm === 'MinorGC' || nm === 'Scavenger' || nm === 'V8.GC_SCAVENGER' || nm === 'MinorMS') { out.minor.n++; out.minor.ms += e.dur / 1000; }
    else if (nm === 'MajorGC' || nm === 'V8.GC_MARK_COMPACTOR' || nm === 'V8.GCFinalizeMC') { out.major.n++; out.major.ms += e.dur / 1000; }
  }
  return out;
}

export async function traceStart(page, categories = 'disabled-by-default-devtools.timeline,devtools.timeline,v8,disabled-by-default-v8.gc') {
  const cdp = await page.context().newCDPSession(page);
  const events = [];
  cdp.on('Tracing.dataCollected', (m) => { for (const e of m.value) events.push(e); });
  await cdp.send('Tracing.start', { categories, transferMode: 'ReportEvents' });
  return { cdp, events };
}
export async function traceStop(t) {
  const done = new Promise((r) => t.cdp.once('Tracing.tracingComplete', r));
  await t.cdp.send('Tracing.end'); await done; return t.events;
}

export function writeJSON(file, obj) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(obj)); }
