// ENGINE FIXES — lossless optimizations and resource-lifecycle corrections, ON BY DEFAULT since 2026-12-29 (HUMAN:
// "Make fixes the default"). None of them changes gameplay values, presentation or audio. All but `clock` were shown
// equivalent to the game without them in the lab (tests/lab/, docs/evidence/efi/, efi-2/, perf-tex/); `clock` corrects how
// fast the game runs where Phaser gets it wrong, and is Phaser's own value everywhere else (tests/smoke-clock.mjs).
//
//   no `eng` parameter     all of DEFAULT below
//   `?eng=off`             none: the code paths shipped before 2026-12-29, nothing constructed, wrapped or listened to
//   `?eng=on`              the same as no parameter
//   `?eng=<token>[,…]`     EXACTLY those tokens, so links made while these were opt-in keep their meaning
//
// `?baseline=` is about gameplay and does not touch this. A new token starts opt-in (KNOWN, not DEFAULT); adding it to
// DEFAULT is a HUMAN decision.
//
//   lc31     — restart lifecycle: listeners the previous run added to the reused Game / HUD scene emitters are
//              removed at shutdown (HANDOVER register #31: Terminal hack-*, juice pause/resume/destroy, HUD
//              shutdown/resume). Shipped behaviour inside a run is unchanged.
//   hudtext  — HUD hp readout: Text.setColor only when the colour differs from the current one or the document's
//              font loading state changed (Phaser's setColor always redraws the canvas and re-uploads the texture:
//              ~1 upload per frame with identical pixels). setScale is untouched (it does not redraw).
//
//   gfx      — Graphics geometry cache (systems/gfxCache.js): the pure part of Phaser's Graphics renderer (path
//              points, Earcut triangulation) is computed once per distinct command buffer; every pipeline call is
//              re-executed exactly. WebGL command stream byte-identical to the shipped renderer (lab judge).
//   b2td     — B2 teardown subscriptions (b2Flagship.js; EFI-2's separately identified exception to the frozen B2
//              source): the run's `destroy` subscription is taken back at shutdown instead of accumulating on the
//              reused scene. Only meaningful with a B2 link (`b2=B`); a no-op elsewhere. NOT part of `efi2`.
//   tex      — pixel art rasterised and uploaded at its true resolution, uploads coalesced to one per frame
//              (systems/texRaster.js). Its own token, NOT part of `efi2`.
//   nofx     — Phaser's PreFX / PostFX pipelines, which nothing here uses, are not built at boot (systems/leanBoot.js).
//   floor    — the next room's floor is painted ahead of time in a Web Worker by the same painters
//              (systems/floorAhead.js); loadRoom paints as shipped whenever one is not ready.
//   clock    — one game speed (systems/frameClock.js): no slow motion for the first 120 frames after boot or a return to
//              the page, no burst of speed after a hitch. Default since 2026-12-30 (HUMAN: "Fix the normal game").
//   keep     — recovery from a GPU loss (systems/gpuRecovery.js): art is repainted, a run is paused, and a notice shows
//              while WebGL is away. OPT-IN, not in DEFAULT; needs `tex`. The link is `?eng=on,keep`.
//
// PACKAGES name a FIXED set of tokens, so a link's meaning never changes when later candidates arrive:
//   efi2     — lc31 + hudtext + gfx
// Tokens and packages combine (`?eng=efi2` or `?eng=gfx,hudtext`, `?eng=efi2,b2td`). Unknown tokens are ignored.
const KNOWN = new Set(['lc31', 'hudtext', 'gfx', 'b2td', 'tex', 'nofx', 'floor', 'clock', 'keep']);
const PACKAGES = { efi2: ['lc31', 'hudtext', 'gfx'] };
export const DEFAULT = ['lc31', 'hudtext', 'gfx', 'b2td', 'tex', 'nofx', 'floor', 'clock'];
let eng = new Set();

const split = (raw) => String(raw ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
// `raw` is the parameter's value, or null when the link has none.
export function setEng(raw) {
  const toks = raw === null || raw === undefined ? ['on'] : split(raw);
  eng = new Set(toks.flatMap((t) => (t === 'on' ? DEFAULT : PACKAGES[t] || [t])).filter((s) => KNOWN.has(s)));
  if (toks.includes('off')) eng.clear();
}
export function isEng(token) { return eng.has(token); }
export function engTokens() { return [...eng]; }
// What a link asked for and what it got, for the PERF export (EFI-2 integrated review, finding 3): every `eng`
// parameter as given (only the FIRST is read), whether the defaults applied because there was none, the tokens in
// force, and the requested tokens that switched nothing on (unknown names, or a `+` / `;` that made one unknown token).
export function engReport(params) {
  const requested = params ? params.getAll('eng') : [];
  const known = (t) => t === 'on' || t === 'off' || PACKAGES[t] || KNOWN.has(t);
  return { requested, byDefault: !!params && !requested.length, active: [...eng], ignored: split(requested[0]).filter((t) => !known(t)), extraParamsIgnored: requested.length > 1 };
}
