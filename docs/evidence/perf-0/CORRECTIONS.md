# PERF-0 — corrections to the interpretation (Engineering Foundation Initiative, 2026-12-10)

PERF-0's raw evidence (`raw/`, `tables.md`, `history.md`, the README's numbers) is **preserved unchanged**. This file
corrects how some of it was read. Each entry names the PERF-0 claim, what is wrong or unproven about its reading, the
evidence for the correction, and what still stands. The instruments behind the corrections are the EFI lab
(`tests/lab/`, `docs/evidence/efi/`). They are also container instruments: none of them measures a phone.

## A. The eight review findings

**1. The render-isolation cells were not the same fight (PERF-0 §4.2, §4.1 "hiding all Graphics").**
- PERF-0 claim: hiding a category "for the render pass only" leaves the fight unchanged.
- Correction: it did not. Two mechanisms couple the fight to rendering in `diag-perf0.mjs`:
  - (a) Phaser's `TweenManager` advances on `Date.now()` (wall clock, `lagSkip` 33 ms, `maxLag` 500 ms), not on
    the step delta. A cell that renders less runs faster in wall time, so every tween-driven value differs.
    Measured: without a pinned clock, two runs of the same E fire cell diverged in state at tick 92.
  - (b) Anything gated on the camera's `worldView` (nemesis tells, motes) depends on `Camera.preRender`.
- Evidence: `tests/lab/lab.mjs` pins `Date.now` to step time before the Game starts. With that pin, a run
  with the renderer and a run without it are identical tick for tick (`sim-render-independence.mjs`: 10/10
  cells, A/E × fire / super / boss / dense / melee, 400 ticks).
- Still stands: where cost sits (Graphics, HUD, ADD layers) as a ranking hint. The §4.2 deltas are not
  same-workload measurements, and the step-mean-with-raster figures are SwiftShader's in any case.

**2. Sampled allocation attribution is broader than triangulation (§4.1 "96% inside Phaser's Graphics WebGL path").**
- The 96% counts every sampled allocation whose self frame lies in that path: `GraphicsWebGLRenderer`,
  `batchLine`, `batchFillPath`, `batchStrokePath`, Earcut. That is wider than "re-triangulating unchanged points".
- Measured directly: the isolated geometry cache (`tests/lab/proto/gfxCache.mjs`) removes path construction and
  Earcut for unchanged command buffers and nothing else. It cuts allocation **58% (A fire) and 73% (E fire)**:
  3.02 → 1.27 and 2.42 → 0.65 MB/frame, by V8 GC-trace accounting, with identical fights.
- So re-tessellation of unchanged Graphics is the largest single source, but not 96%.

**3. Churn is not retained memory (§4.1 soak "5.5 GB churned").**
- The soak figure is allocation churn. Retained growth is a different quantity.
- Measured separately: forced-GC heap after each Pause-menu restart grows **0.17 MB/restart (A)** and **0.33
  MB/restart (E)** (`docs/evidence/efi/raw/lifecycle-lc31.txt`), with no live timers left behind.
- Nothing measured here is a leak of the 5.5 GB kind.

**4. A synchronous texture upload can include GPU wait (§4.3 P1 banner, 1.1 s).**
- PERF-0 says so in part. To be explicit: the ~1.1 s inside `texImage2D` is the main thread waiting for
  SwiftShader's queue to drain, not the upload's own cost. The hitch-free probe run shows it.
- What stands: a large text canvas is uploaded synchronously mid-game at room start.

**5. Audio node counts need normalisation (§4.4 "3–10 nodes per frame").**
- Per-frame counts in a stepped harness depend on how many frames the harness renders per second of game time.
- Nodes should be stated per second of game time, per action (per shot, per Super) and as concurrency (live
  nodes), and compared across configurations on the same fight. See `docs/evidence/efi/README.md` (audio).

**6. Historical flag comparisons are not source comparisons (§5).**
- Commit-pinned bundles run with each era's flags exercise different code. A difference between them is a
  configuration difference, not a source-level attribution.
- The source-level form of the question is a cross-build identity check: the new build with every candidate
  OFF against the previous build, judged on state, GL stream and pixels (`verify-candidate.mjs --vs-base`).

**7. Software rendering is not a mobile GPU (throughout).**
- Every render and raster figure is SwiftShader's.
- JavaScript-side quantities (allocation, GC count, update CPU, upload counts, listener counts) transfer to a
  phone more plausibly than raster costs. Even they transfer as ratios, not as milliseconds.
- No figure here is a device threshold.

**8. Small-sample intermittent-failure matching is not causality (TEST-0 §4).**
- Matching which suites failed in a handful of chain runs shows co-occurrence only.
- This initiative hit the same trap itself: a pixel difference first appeared to follow one candidate. Repeated
  controlled runs then showed run-to-run variation in the render path of unmodified builds (section C).

## B. New corrections found by the lab

- **Allocation was under-counted by about 40%.**
  - PERF-0 measured allocation as `usedJSHeapSize` deltas between GCs. V8's GC trace events give
    Σ(heap before GC − heap after the previous GC): bytes actually allocated.
  - On the same cells the trace figure is ~70% higher than the heap-delta figure (A fire: 3.02 vs ~1.8 MB/frame).
  - Relative comparisons within PERF-0 are unaffected; absolute MB/frame figures are low.
- **Plain `headlessStep` is not the rendered fight.**
  - `Game.headlessStep` skips `Camera.preRender`, so `worldView` and the scroll clamp go stale.
  - RNG draws gated on the view then differ. Measured: A melee kills 20 vs 16, E melee 10 vs 20 against the
    rendered run, in every cell tested.
  - The B-series parity suites compare headless with headless, so their internal comparisons hold. But a
    headless fight is not the fight a player sees. The lab's `sim` step keeps `preRender` and the scene render
    events and drops only the renderer (SIM = RENDER, 10/10 cells).
- **Stepped harnesses freeze `game.loop`, and it carries wall-clock time into the run.**
  - When a rig sleeps the loop and calls `game.step()` itself, `game.loop.delta`, `rawDelta`, `time` and `now`
    keep the values of the title screen's last real frame.
  - TimeStep smooths `delta` over real frames, so the frozen value depends on how long the title ran: 15 ms after
    4–5 real frames, the machine's real frame interval after ~80. Under load the title takes longer to become
    active, so the value varies between runs of the same cell.
  - Game code reads `game.loop.delta`: the weapon-pickup magnet, B1's fallback, and `Enemy.js`'s Demolisher swipe
    cooldown, which is gameplay.
  - In `diag-perf0.mjs`, and in the B-series suites' stepped parity fights, those values are therefore neither the
    shipped timing nor guaranteed equal between two boots. No suite failure has been shown to come from this. It
    is a latent hazard for any stepped parity check whose fight includes a pickup magnet or a Demolisher swipe.
    The suites are release gates and were not changed.
  - The lab now advances `game.loop` each step as TimeStep does at a steady 60 fps (`tests/lab/lab.mjs`,
    commit `519de02`). Proof: `tests/lab/probes/titlewait.mjs`.
- **Per-object render times include flush stalls (§4.1 `--attr`).**
  - A Graphics object's render time includes whichever pipeline flush it triggered, and therefore SwiftShader
    back-pressure. Rank Graphics by counts (commands, points, Earcut calls: `tests/lab/gfx-census.mjs`), not by
    their milliseconds.
- **The restart listener count (§4.5) was incomplete in E.**
  - E adds a ninth listener per restart: `b2Flagship.js` `scene.events.once('destroy', teardown)`.
  - It is in the HUMAN-approved B2 package and was left untouched. Changing it needs its own HUMAN gate.
- **`tests/smoke-stuck-audit.mjs` fails on HEAD** with a stale guard: it expects ≤8 files changed since `04cd882`
  and finds 37. It is not in `run-all`. It is noted, not altered.

## C. Resolved: run-to-run variation in the render path

- What was seen: a stepped, seeded, `Date.now`-pinned run of one build occasionally produced a GL stream and pixels
  that differed from other runs of the same build, near frame 527–530, while the fight (state digest) stayed
  identical. It first looked like an effect of the `hudtext` candidate, then of `lc31`. Repeated controlled runs
  showed neither: the E fire cell differed between `lc31` on and off, although in that workload `lc31` executes
  no different code.
- Cause: the frozen `game.loop.delta` above.
  - At frame 527 the weapon-choice pickup is inside the player's magnet radius, and `WeaponPickup.checkPickup`
    moves it by `game.loop.delta`.
  - With the title held 0 ms vs 4000 ms before stepping, the pickup sat at (600.213, 369.297) vs
    (600.237, 369.219). Pickups are not in the state digest, so only the GL and pixel judges saw it.
  - It occurred under load because the title then ran more real frames.
- Proof:
  - Before the fix, arms differing only in title duration differed at frame 527 in every repeat.
  - After it, they are identical on state, GL and pixels (E fire ×2, A regen).
  - Evidence: `docs/evidence/efi/raw/render-variance/`.
- Consequence: candidate verdicts that showed a difference at frames 527–530 were re-run on the fixed lab. See
  `docs/evidence/efi/README.md` for the final gates.
