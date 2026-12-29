# Performance: textures, uploads and stalls

**Status (2026-12-29):** all seven engine fixes are on by default (HUMAN decision); `?eng=off` runs the game without them,
`?eng=<tokens>` exactly those (`HANDOVER.md` §0). A lab arm that names no `eng` is the reference: `boot()` adds `eng=off`. Evidence: `docs/evidence/perf-tex/`,
`docs/evidence/efi-2/`.

## Invariants

- A candidate never draws `Math.random`, or draws exactly as many values at the same point as what it replaces.
- With its token absent a candidate constructs and wraps nothing. Prove it with `verify-candidate --vs-base=<previous>`.
- Container times are not phone times. Counts (calls, uploads, bytes) carry over; milliseconds do not.
- With `eng=tex` a texture's `glTexture` can be smaller than `source.width` × `source.height`. Read sizes from the
  source or the frame, pixels from `getSourceImage()`.
- Don't do main-thread work ahead of time during play to save it later: that moves a stall into the fight.

## Trap ledger

- **`document.fonts.ready` does not load fonts.** It resolves at once when nothing on the page uses them, and canvas text
  is not "the page". `main.js` asks with `document.fonts.load(...)`; a new face or weight must be added to its list.
- **A font requested before the window's `load` event delays that event**, and with it any timeout started there.
- **Chrome anti-aliases `clip()` on a page canvas and not on an `OffscreenCanvas`.** The same painter gives a different
  hairline along a slanted clip, and 1/255 rounding differences under a clip made of several rectangles.
- **Phaser's `textures.createCanvas` and `addUint8Array` call `textures.exists` themselves** (`checkKey`). A wrapper around
  `exists` is asked again from inside its own answer.
- **`GameScene.loadRoom` writes to the room spec** (`enemies[].behavior`, the first time a room loads), so a spec
  compared before and after is not equal.
- **Phaser compiles PreFX and PostFX at boot whether or not anything uses them:** 20 programs and 58.5 MB of
  framebuffers, before the first scene, where no in-game recorder can see it.
- **0 draws and 0 uploads in a PERF export means no WebGL**, not an idle GPU. `meta.renderer` names it.
- **In the Canvas renderer, Text with a resolution above 1 draws oversized** (the Title logo, the combo counter).
- **A GPU loss blanks every page 2D canvas**, `willReadFrequently` or not. `ImageBitmap` and `OffscreenCanvas` survive.
  Art painted once at boot is gone unless something repaints it. A white game area with a sad face is the browser's
  picture for a canvas whose context is lost, not a crashed page. Probe: `tests/lab/probes/gpu-loss.mjs`.
