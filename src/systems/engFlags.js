// ENGINEERING CANDIDATES — `?eng=<token>[,<token>...]` (Engineering Foundation Initiative, opt-in, NOT a default).
//
// Each token switches on ONE independently reversible engineering candidate: a lossless optimization or a
// resource-lifecycle correction whose behaviour has been shown equivalent to the shipped game in the lab
// (tests/lab/, docs/evidence/efi/). Candidates never change gameplay values, presentation, audio or timing.
// With the parameter ABSENT every candidate is off and the game runs exactly the shipped code paths: nothing is
// constructed, wrapped or listened to. Promotion of any token to the default is a HUMAN decision.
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
//              (systems/texRaster.js). Its own token, NOT part of `efi2`: no handset has measured it.
//   nofx     — Phaser's PreFX / PostFX pipelines, which nothing here uses, are not built at boot (systems/leanBoot.js).
//   floor    — the next room's floor is painted ahead of time in a Web Worker by the same painters
//              (systems/floorAhead.js); loadRoom paints as shipped whenever one is not ready.
//
// PACKAGES name a FIXED set of tokens, so a link's meaning never changes when later candidates arrive:
//   efi2     — lc31 + hudtext + gfx (the EFI-2 engineering performance candidate)
// Tokens and packages combine (`?eng=efi2` or `?eng=gfx,hudtext`, `?eng=efi2,b2td`). Unknown tokens are ignored.
const KNOWN = new Set(['lc31', 'hudtext', 'gfx', 'b2td', 'tex', 'nofx', 'floor']);
const PACKAGES = { efi2: ['lc31', 'hudtext', 'gfx'] };
let eng = new Set();

export function setEng(raw) {
  const toks = String(raw || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  eng = new Set(toks.flatMap((t) => PACKAGES[t] || [t]).filter((s) => KNOWN.has(s)));
}
export function isEng(token) { return eng.has(token); }
export function engTokens() { return [...eng]; }
// What a link asked for and what it got, for the PERF export (EFI-2 integrated review, finding 3): every `eng`
// parameter as given (only the FIRST is read), the tokens in force, and the requested tokens that switched nothing
// on (unknown names, or a `+` / `;` that made one unknown token). A mistyped link is visibly a reference session.
export function engReport(params) {
  const requested = params ? params.getAll('eng') : [];
  const toks = String(requested[0] || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  return { requested, active: [...eng], ignored: toks.filter((t) => !PACKAGES[t] && !KNOWN.has(t)), extraParamsIgnored: requested.length > 1 };
}
