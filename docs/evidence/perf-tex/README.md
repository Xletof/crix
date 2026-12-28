# The big one: pixel art stored at 16 times its size (2026-12-28)

**The HUMAN's brief:** a friend says "there's an obvious 10x–100x performance improvement hiding in here". Find it. The
game must look, sound, play and feel the same.

**Status:** three opt-in candidates, `?eng=tex`, `?eng=nofx`, `?eng=floor`. Nothing is a default and nothing is
approved. **No phone has measured any of this.** Every time in this file is a CONTAINER time (desktop CPU, software GL)
unless it says phone. Counts and byte sizes are exact and do not depend on the machine.

## The answer

Every sprite is painted in code at 4×4 canvas pixels per art pixel, one `fillRect` per art pixel.

| On the way to the Title (B2-R10 link) | Shipped | True resolution |
|---|---|---|
| `fillRect` calls on a canvas | about 210,000 | kept as numbers, written straight into memory |
| Texels of the recorded sprites | 13.7 million | 0.85 million: **16 times fewer** |

- 50.8 of the 58.2 MB of texture at the Title is 4×4 blocks of a single colour. The renderer samples with NEAREST, so a
  texture 16 times smaller on the same quad shows the same pixels.
- Phaser uploads every canvas twice: blank when it is created, then painted.
- That is the hidden 10x: 16 times fewer texels, and about 10 times fewer bytes uploaded for the Title frame. It does
  not make the game 10 times faster. The Title frame is about 1.7 times faster in the container, because running the
  painters' own JavaScript is now most of what is left.

Two more costs turned up on the way:

- **Restarts repaint a floor.** `loadRoom` paints a 1600×1400 floor on the main thread every time. A restart always
  starts in the Hangar, so every restart paints the Hangar again: about half of its worst frame.
- **Phaser builds effects nobody uses.** 20 of the 31 shader programs, and 58.5 MB of framebuffers, belong to Phaser's
  PreFX / PostFX. Nothing under `src/` uses one. This happens before the recorder exists, so no export ever showed it.

## The candidates

| Token | What it does | File |
|---|---|---|
| `tex` | Records opaque whole-pixel rectangles, stores each texture at its true resolution, uploads each canvas at most once per frame. Anything else a painter does falls back to a real full-size canvas, as shipped. | `src/systems/texRaster.js` |
| `nofx` | Switches off Phaser's unused effect pipelines at boot, with Phaser's own setting. | `src/systems/leanBoot.js` |
| `floor` | Paints the next floors ahead of time in a Web Worker, with the same painters and fresh random scuffs. `loadRoom` paints as shipped whenever one is not ready. | `src/systems/floorAhead.js`, `floorWorker.js` |

No frozen file changed. `main.js`, `GameScene.js`, the painters and the B2 files are untouched.

## Container times

B2-R10 link, no `eng` token against `eng=efi2,b2td,tex,nofx,floor`. The longest single frame of each phase, median of 3,
both arms run side by side (`raw/hitch-*.json`).

| Phase | WebGL | | Uploads in the phase | Canvas renderer | |
|---|---|---|---|---|---|
| Page load | 497 → 292 ms | 1.7x | 219 → 55 MB | 244 → 155 ms | 1.6x |
| First run start | 118 → 84 ms | 1.4x | 62 → 27 MB | 84 → 70 ms | 1.2x |
| First restart | 123 → 62 ms | 2.0x | 45 → 18 MB | 73 → 14 ms | 5.1x |
| Later restarts | 86–93 → 22 ms | about 4x | 45 → 18 MB | 49–57 → 9 ms | about 6x |
| Room change | 35 → 24 ms | 1.5x | 35 → 16 MB | 17.5 → 16.6 ms | none |
| Last clear of a sector | 10.1 → 11.2 ms | none | 7.3 → 2.0 MB | 5.5 → 5.5 ms | none |

- The page-load bytes include Phaser's own framebuffers.
- `efi2,b2td` are in the "after" arm; they do not touch these stalls.
- Ordinary play frames are not the subject: the stalls are.

## Is it the same game?

**Off:** a link without the new tokens is identical to `d1803e0` in state, in the complete WebGL command stream and in
pixels: A fire / boss / cycle, E super / restart, H1 fire, and E fire with `eng=efi2,b2td` in both arms.

**On:** state and every frame's pixels identical in all of these (`raw/verify/`):

- all three together with `efi2,b2td` (`all-*`, `fl-*`, `gl-*`): fire, super, melee, dense, late, regen, boss,
  restart, cycle, gfxbound and soak workloads; the historical flags H1–H6; the handset links; an Android device string
  with a WebGL context lost and restored;
- in the Canvas renderer (`cv-*`): fire, super, boss, restart, cycle.

In the `floor` runs the floor sprite is hidden in both arms, because every floor has its own random scuffs, as shipped.
The floors themselves are compared separately, given the same random values:

| Arena | Worker's floor against the main thread's |
|---|---|
| Corridor, Detention | byte-identical |
| Hangar | 15 of 2,240,000 pixels differ, by 1 level of 255 |
| Vader's chamber | would differ in 938 pixels by up to 7 levels, so it is **not** painted ahead: `loadRoom` paints it, as shipped |

The cause is Chrome: it anti-aliases `clip()` on a page canvas but not on an `OffscreenCanvas`. Safari is not checked.

**Textures one by one:** `tex-check.mjs` compares every texture's image, its pixels on the GPU, its frames and its UVs:
exact at the Title, in all four rooms and after a restart, on A and E. 400 textures drawn at random (seeded) also match.

**Can the checks fail?** Six deliberately broken builds, six caught: `tex-bgr`, `tex-demote`, `tex-stale` and
`floor-draws` by `verify-candidate`; `tex-clear` by `tex-check`; `tex-gcd` only by the random textures, because no
sprite of today exercises that line.

## Samsung Galaxy A08: is it running without WebGL?

Its export shows 0 draws and 0 uploads for a whole session. With WebGL turned off, the container's export shows exactly
the same. That fits Phaser having fallen back to its Canvas renderer. **Not confirmed on the phone.**

**Quickest check: look at the title screen.** In the Canvas renderer the red CRIX logo is about twice as big and runs
off the right edge, and the combo counter in play is oversized (`webgl-vs-canvas.png`: normal left, Canvas right, three
pairs). For certainty, a PERF export from this build says `meta.renderer: "webgl"` or `"canvas"`.

If it is Canvas:

- `floor` still works there, and it is what helps restarts. `gfx` does nothing there.
- Why the phone gives no WebGL is unknown. Check `get.webgl.org` in Samsung Internet and in Chrome on the same phone.

## Found and left alone

- **The Title draws in the wrong font on every cold load.** `main.js` waits for `document.fonts.ready`, but nothing has
  asked for Orbitron or Rajdhani yet, so the wait ends at once and all 31 Title texts are drawn in the fallback font
  (`title-font-cold-vs-return.png`: cold load left, back on the Title right; `tests/lab/font-race.mjs`). Shipped
  behaviour, not caused by this work. Fixing it changes how the Title looks, so it is the HUMAN's decision.
- The first run start is now mostly cold JavaScript spread over many small painters, half of it in the frozen B2 files.

## Reproduce

```
node tests/lab/hitch-profile.mjs --reps=3 --eng=efi2,b2td,tex,nofx,floor [--no3d] [--profile]
node tests/lab/tex-check.mjs --cfg=A,E
node tests/lab/floor-check.mjs --cfg=A,E [--no3d]
node tests/lab/texture-census.mjs
node tests/lab/verify-candidate.mjs --cfg=E --work=restart --judges=state,px --pixels --no-gl --hide-floor --flag=eng=efi2,b2td,tex,nofx,floor
```
