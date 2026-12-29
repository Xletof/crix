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
  not make the game 10 times faster. The Title frame is about 1.6 times faster in the container, because running the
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
both arms run side by side. WebGL is the final source (`raw/hitch-final-*`); the Canvas renderer was measured on the
source just before the last small `floor` fix (`raw/hitch-*-cv.json`).

| Phase | WebGL | | Uploads in the phase | Canvas renderer | |
|---|---|---|---|---|---|
| Page load | 483 → 300 ms | 1.6x | 219 → 55 MB | 244 → 155 ms | 1.6x |
| First run start | 112 → 87 ms | 1.3x | 62 → 27 MB | 84 → 70 ms | 1.2x |
| First restart | 100 → 31 ms | 3.2x | 45 → 18 MB | 73 → 14 ms | 5.1x |
| Later restarts | 79–93 → 23–24 ms | 3.4–3.8x | 45 → 18 MB | 49–57 → 9 ms | about 6x |
| Room change | 32 → 29 ms | 1.1x, not clear | 35 → 16 MB | 17.5 → 16.6 ms | none |
| Last clear of a sector | 9.6 → 9.5 ms | none | 7.3 → 2.0 MB | 5.5 → 5.5 ms | none |

- An earlier WebGL run (`raw/hitch-*-gl.json`) had identical bytes and similar times, except: first restart 123 → 62 ms
  (2.0x) and room change 35 → 24 ms (1.5x). Treat a room-change gain as unproven.
- The page-load bytes include Phaser's own framebuffers.
- `efi2,b2td` are in the "after" arm; they do not touch these stalls.
- Ordinary play frames are not the subject: the stalls are.

## Is it the same game?

**Off:** a link without the new tokens is identical to `d1803e0` in state, in the complete WebGL command stream and in
pixels. On the final source: A late / dense / boss, E fire / restart. Earlier in the work: A fire / cycle, E super,
H1 fire, and E fire with `eng=efi2,b2td` in both arms.

**On:** state and every frame's pixels identical in all of these (`raw/verify/`):

- all three together with `efi2,b2td`, on the final source (`fin-*`, `fl-E-cycle`, `fl-H4-restart`): fire, super, melee,
  dense, late, regen, boss, restart, cycle and gfxbound workloads; the historical flags H1 to H6; both handset links;
- the same five tokens on an earlier source of this work: a 600-tick soak, and an Android device string with a WebGL
  context lost and restored;
- in the Canvas renderer (`cv-*`, `fin-cv-*`): super, boss, restart, cycle; fire without `floor`.
- The `all-*` files are `efi2,b2td,tex,nofx` **without** `floor`, which did not exist yet.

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

**By eye:** `reference-vs-candidate.png`, live sessions of the reference link (top) and the candidate (bottom): Title, first
run, restart, next arena. Unseeded fights, so the moments differ.

**Can the checks fail?** Six deliberately broken builds, six caught: `tex-bgr`, `tex-demote`, `tex-stale` and
`floor-draws` by `verify-candidate`; `tex-clear` by `tex-check`; `tex-gcd` only by the random textures, because no
sprite of today exercises that line.

## The suites

They run without the new tokens, so they test that the shipped game has not changed.

**Full suite (`npm run smoke`, 52 suites, as three parallel streams): 44 of 52, NOT green.** The eight failures, against
the previous build `d1803e0` (`raw/suites/`):

| Suite | This build | Previous build `d1803e0` |
|---|---|---|
| `flight`, `pathing`, `champion`, `vader` | fail in the full run | fail alone, on the same checks |
| `deflect` | fails 3 of 8 alone | fails 3 of 5 alone, the same two checks |
| `captain-step` | passes 3 of 3 alone | not run |
| `vanguard-front` | the failing check fails 8 of 24 | fails 11 of 24 |
| `boss-moves` | passes 1 of 10 | passes 0 of 10 |

- The last two looked like regressions in small samples (`vanguard-front` failed 5 of 7 alone here and 1 of 6 there), so
  both were repeated 24 times per build, two pairs at a time under equal load. Neither differs: `vanguard-front` p = 0.56;
  `boss-moves` crashes 9 against 8 times and has its cast refused 1 against 5 times.
- Conclusion: no failure traced to this work. Both suites judge unseeded fights and cannot be trusted from a few runs.

**The 19 phase suites outside `npm run smoke`:** 16 pass in full, `b2r6` once its section 4 is given the old build it
compares with. The other three each fail for a reason older than this work:

- `b2r9`, `b2r10`: "every audio module is byte-identical to `803155a`". `b2Flagship.js` changed in EFI-2; not here.
- `stuck-audit`: two source-baseline checks, the same two on `d1803e0`.

`node tests/scope-sections.mjs`: 20 of 20. `perf-recorder-check`: 36 of 36.

## Samsung Galaxy A08: is it running without WebGL?

Its export shows 0 draws and 0 uploads for a whole session. With WebGL turned off, the container's export shows exactly
the same. That fits Phaser having fallen back to its Canvas renderer. **Not confirmed on the phone.**

**Quickest check: look at the title screen.** In the Canvas renderer the red CRIX logo is about twice as big and runs
off the right edge, and the combo counter in play is oversized (`webgl-vs-canvas.png`: normal left, Canvas right, three
pairs). For certainty, a PERF export from this build says `meta.renderer: "webgl"` or `"canvas"`.

If it is Canvas:

- `floor` still works there, and it is what helps restarts. `gfx` does nothing there.
- Why the phone gives no WebGL is unknown. Check `get.webgl.org` in Samsung Internet and in Chrome on the same phone.

## On the phones

| Arm | Link |
|---|---|
| B2-R10 reference | `https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1&perf=2` |
| Candidate | the same link + `&eng=efi2,b2td,tex,nofx,floor` |

Deployed: `FRIX` at `941152a`, Pages run #331, success. Both links were run on the live site from the container
(2026-12-28): build `941152a`, all tokens in force on the candidate and none on the reference, two prepared floors used,
no errors.

About 5 minutes per phone, each link in a fresh tab, reference first:

1. Wait for the Title. Start a run and play for about 30 seconds.
2. Pause menu, Restart. Five times, about 10 seconds of play after each.
3. Pause menu, **PERF DATA**, **Share JSON**.

What to read in the export: `slowFrames` around each start and restart, the `transition` category, and `meta.renderer`.
The stalls are single large frames, so five restarts per arm show a change of this size. Ordinary play frame rate needs
the longer ABBA protocol (`docs/evidence/efi-2/handset-protocol.md`).

If something looks wrong on the candidate, replace the last three tokens with one at a time: `tex`, `nofx`, `floor`.

## Found and left alone

- The first run start is now mostly cold JavaScript spread over many small painters, half of it in the frozen B2 files.

## The Title font, fixed (2026-12-29)

**HUMAN: "Fix the title font".** Shipped for everyone, no flag. Look on a phone: not confirmed yet.

- **Cause:** `main.js` waited for `document.fonts.ready`, but nothing had asked for Orbitron or Rajdhani, so the wait ended
  at once and all 31 Title texts were drawn in the fallback font (`title-font-cold-vs-return.png`).
- **Fix:** `main.js` asks for the three faces and waits for them, inside the existing 1.5 s cap. The frozen file's exact
  diff is recorded in `tests/scope-authorizations.json`.
- **Result** (container, `tests/lab/font-race.mjs`): 31 of 31 texts in the fallback before, 0 of 31 after, with the font
  files held back 0, 150 and 400 ms. Held back 3 s, the game starts at the cap, about 1.75 s, in the fallback font.
  In WebKitGTK (Safari's engine family) 70 of 70 text draws before, 0 of 70 after.
- **Look:** a cold load now equals coming back to the Title (`title-font-fixed.png`: before cold / before return / after
  cold / after return / after cold on the handset link). The tagline touches the logo's lower edge, as it always has
  after a return.
- **Cost:** the first visit waits for 42 KB of fonts before the game starts. With cached fonts the wait is a few ms.
- **Tried and dropped:** asking from `index.html`, in parallel with the game's code. A font requested before the `load`
  event delays that event, so a stalled font held the boot for the full 3 s, past the cap.
- **Gameplay:** state, GL stream and pixels identical to `941152a` on A fire and E restart; E super with all five tokens
  identical to E super without them.

- **Full suite: 47 of 52, NOT green** (`raw/title-font/`). `boss-moves`, `champion`, `pathing`, `vader` are the known
  failures. `readability` failed one check ("comes back to his hand even after he moves"); in repeats that check failed
  once on this build and once on `941152a`, and passed otherwise, so it is flaky on both. With four browsers at once
  the suite also crashes on both builds.
- **Phase suites:** `b2r10` 56/57 (the older audio-file check). `visual-pilot` and `polish-p1` compared `main.js` on the
  live tree with an old build, so the authorized edit failed them. They now measure their own closed range, like the other
  phase suites, and check everything since then with the scope ledger. The other phase suites were not re-run.

## Reproduce

```
node tests/lab/hitch-profile.mjs --reps=3 --eng=efi2,b2td,tex,nofx,floor [--no3d] [--profile]
node tests/lab/tex-check.mjs --cfg=A,E
node tests/lab/floor-check.mjs --cfg=A,E [--no3d]
node tests/lab/texture-census.mjs
node tests/lab/verify-candidate.mjs --cfg=E --work=restart --judges=state,px --pixels --no-gl --hide-floor --flag=eng=efi2,b2td,tex,nofx,floor
```
