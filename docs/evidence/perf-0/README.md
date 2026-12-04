# PERF-0 — performance diagnosis (and TEST-0, the testing audit)

**Status: diagnostic phase delivered for HUMAN review. No shipped source changed, no optimization was implemented,
`FRIX` was not moved.** This adds two harness tools (`tests/diag-perf0.mjs`, `tests/perf0-report.mjs`) and this
folder. B2-R10 and every frozen system are untouched. R1 is still the default.

HUMAN intent (verbatim): *"our next target is optimizing performance because on my iPhone 12 and my Samsung Galaxy
A08 the performance is not good like earlier builds."*

**Read this first.**
- Every number below comes from a 4-core x86 container that renders through **SwiftShader, a software GPU**. It is
  not an iPhone 12 or a Galaxy A08, and none of these figures is a phone frame rate.
- What the harness can do: attribute work (which code allocates, uploads, draws, hitches) and compare
  configurations and builds **relative to each other** on the same machine.
- What it cannot do: say what dominates on a phone's GPU.
- The handset protocol (`handset-protocol.md`) is how the real numbers get collected.

Contents:
1. Baseline manifest
2. The harness: what each number means
3. Configuration ladder results
4. Attribution (ranked)
5. Historical comparison
6. Optimization plan (proposed, not implemented)
7. Limitations and open questions

Appendices:
- `history.md` — historical comparison
- `handset-protocol.md` — handset protocol and links
- `test0-audit.md` — TEST-0 audit
- `tables.md` — every robust table, generated
- `raw/` — logs and per-cell JSON; `raw/attribution/` holds the dev profiles, heap samples, per-Graphics timing and
  the probes
- `tools/` — the probes (`probe-hitch`, `probe-restart`, `probe-gfx`) and the exact batch scripts that produced
  `raw/` (`run1-3.sh`, `hist-build.sh`). The scratch paths in them are this session's; edit them for a new one.

---

## 1. Baseline manifest

| item | value |
|---|---|
| canonical branch at start | `claude/relaxed-faraday-swav9o` = `7f117c3` (B2 closure); game code = `feaca08` (no `src/` change since) |
| live `FRIX` | `7239efb` (Pages #329); game code identical to `feaca08` |
| measured HEAD bundle | `npm run build` at `7f117c3`, served by `vite preview` on :4173 (production, minified, 2.44 MB JS) |
| historical bundles | `ab834f0` (2026-10-13), `7bd6e6f` (R1 rollout, 2026-11-03), `dc7d9ea` (P2-A3 approved, 2026-11-09), `d3925da` (B2-R9 deploy record, 2026-12-01). Each was built from its own isolated `git worktree`, sharing the same `node_modules`. Every one pins Phaser **3.90.0** in its own lockfile, so engine version is not a variable. |
| attribution runs | Vite dev server :5173, labelled "dev" wherever used: unminified, so function names and creation sites are readable |
| browser | Playwright Chromium 158 (headless shell), WebGL via ANGLE → SwiftShader (Vulkan, Subzero) |
| machine | 4 vCPU Intel Xeon @ 2.10 GHz, Linux 6.18, Node 22.23 |
| viewport | 390×844 CSS @ DPR 3, touch, mobile (iPhone-12-like). **The game canvas is 720×1280 whatever the DPR** (Phaser `Scale.FIT`, measured `canvas.width/height`), so render resolution does not depend on the phone's DPR. |
| seeds | `Math.random` seeded from page start (12345); endless run seed 4242 |
| god mode | not available in production; the rig refills hp each tick instead (hurt effects still run) |
| flags always on | `nodlg=1` (no dialogue card), `nofreeze=1` (hitstop muted; harness-standard, keeps the per-tick workload comparable) |

**The ladder** (exact query strings live in `tests/diag-perf0.mjs` `CFG`):

| | configuration | query |
|---|---|---|
| A | R1 production, default presentation | (none) |
| B | R1 + V2C + P1 + P2-A3 | `visualPilot=v2c&polish=p1&fxPilot=p2a3` |
| C | B1-G automatic fire | B + `b1=G` |
| D | original B2-B flagship | B + `b2=B` |
| E | full approved B2-R10 package | B + `b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1` |

On one build, A–E are **flag comparisons**: the shared code under them is HEAD's in every case. Only §5
compares historical *source*.

**Workloads** (`WORK` in the rig):
- idle, move, fire;
- dense (forced SWARM TIDE s8);
- super (a Super every 150 ticks: F held 24 ticks, then released);
- melee (three-tap Broken Wings chain every 160 ticks);
- boss (Vader spawned beside the player);
- restart (five Pause-menu-equivalent restarts);
- soak (2,400 ticks of fire, Supers and melee).

Identical input schedules per cell. **The fights still differ:**
- each configuration consumes randomness differently;
- with live audio, even the same cell is not tick-identical run to run (17 vs 21 peak enemies across repeats).

Every cell therefore records its actual workload: enemies alive and peak, bullets, particles, kills, rounds.

## 2. The harness: what each number means

Measured, not assumed (`raw/ladder.log`, `raw/batch2.log`, the probes in §4):

1. **STEPPED mode (the default):**
   - The rig puts the rAF loop to sleep and calls `game.step(t, 16.67)` itself.
   - It times `update` (Phaser `prestep → poststep`: every scene's systems, physics, AI, tweens) and `render`
     (`poststep → postrender`: display-list walk, batching, GL **command submission**).
   - Workload per tick is fixed.
2. **The GPU process lags and back-pressures the main thread:**
   - SwiftShader rasterises in Chromium's GPU process. In stepped mode it falls behind.
   - About once every 15 frames, a GL call on the main thread blocks for **0.3–1.1 s** while the queue drains.
   - Measured: `render` p50 2–5 ms against a step mean of 26–42 ms. About **85% of stepped wall time is that
     blocking.**
   - A harness-side `gl.finish()` (rig option `--finish`) does not separate the two cleanly: the finish returns
     in ~0 ms but spreads the wait over every frame.
   - The report therefore uses **robust statistics**: CPU = per-frame `update + render`, median and 90%-trimmed
     mean. *Hitches* (frames whose update alone exceeds 50 ms) are listed separately, with their tick.
   - The **step mean including stalls** is kept as a rough proxy for raster throughput. It is SwiftShader's
     pixel work, **not** a phone GPU's.
3. **REALTIME mode (`--rt`):** the browser's own rAF runs. Main-thread work per frame was **6–7 ms**, while the
   frame interval was **p50 50–67 ms** (94–96% of frames over 33 ms). **This harness is bound by the software
   rasteriser, not by game JavaScript.** That is the "6–20 fps" in `tests/README.md`.
4. **CPU-throttled stepped (`--cpu=4`):**
   - CPU per frame rises to **16–22 ms** (from ~4 ms at ×1).
   - The ×4 factor is a stand-in, not a calibrated model of either phone.
5. **Variability:**
   - Same cell, ×3: CPU p50 within ±0.2 ms at ×1 and ±1 ms at ×4.
   - Step mean incl. stalls within ±2.5 ms (31–35 ms).
   - Differences smaller than these are noise.
6. **Instrumentation and contamination:**
   - The rig's WebGL and Web Audio counters wrap prototype methods; the in-page bookkeeping is a few
     µs per frame.
   - `--profile`, `--heapprof` and `--attr` (per-Graphics timing) add measurable overhead and are used only for
     attribution, never for the ladder numbers.
   - `encdbg` (the dense workload) adds a HUD debug panel. That is why `dense` shows ~12 more HUD objects.
   - B0 is **not** on in these runs.
7. **What is not measured:**
   - GPU execution time on any real GPU;
   - mobile thermal throttling;
   - iOS Safari specifics (texture-upload paths, Web Audio implementation).

## 3. Configuration ladder results (HEAD, production, stepped ×1, 300 ticks)

Full table with every column: `tables.md` (`raw/ladder`). CPU in ms per frame (update + render submission).

| workload | A R1 | B +V2C/P1/P2-A3 | C B1-G | D B2-B | E B2-R10 |
|---|---|---|---|---|---|
| idle, CPU p50 | 3.0 | 3.4 | 5.0 | 2.8 | 2.9 |
| fire, CPU p50 | 4.5 (4.2–4.6 over 4 runs) | 4.4 | 6.7 | 4.1 | 3.9 (3.6–3.9 over 4 runs) |
| dense, CPU p50 | 5.4 | 5.7 | 8.2 | 5.6 | 5.7 |
| super, CPU p50 | 4.7 | 5.4 | 7.0 | 4.0 | 4.2 |
| fire @ CPU ×4, CPU p50 | 20.2–21.5 | – | – | – | 16.1–17.4 |
| fire, draw calls / blend changes per frame | 10.2 / 14.3 | 10.4 / 14.6 | 12.0 / 15.1 | **18.9 / 33.3** | 9.8 / 13.5 |
| fire, Web Audio nodes created per frame | 0.65 | 0.53 | 1.20 | 1.90 | **2.97** (9.9 in realtime) |
| fire, JS allocation KB per frame | 1,795 | 1,818 | **2,735** | 1,533 | 1,467 |
| fire, update hitch (one-off, >50 ms) | – | – | – | tick 156 | tick 156 (every repeat) |

Read with the noise bands of §2.5:
- **On this machine, the approved B2-R10 package does not cost more main-thread CPU per frame than R1 or the
  approved presentation.** E fire is 0.6 ms *below* A, and lower again under ×4 throttling. The new costs E does
  carry are the per-frame audio node creation, more display objects (+25–50) and the one-off banner hitch (§4.3).
- **B1-G (C) is the heaviest rung:** render +2 ms and ~50% more allocation. It is a reference here, not a shipped
  candidate.
- **The original B2-B (D) doubled draw calls and blend switches. The approved package (E) does not:** its R4 skin
  and later rungs are back at B's draw count.
- Everything above sits on a floor that is **the same in all five rungs**: ~1.3–2.9 MB of JavaScript garbage per
  frame and ~9–13 draw calls. §4.1 is that floor.

## 4. Attribution, ranked (measured evidence first, hypotheses labelled)

### 4.1 MEASURED — Phaser `Graphics` objects are re-tessellated every frame; they are the main source of per-frame garbage

- **Dev heap sampling, E fire:** 2.1 MB allocated per tick, **96% inside Phaser's Graphics WebGL path**. The top
  sites:
  - `GraphicsWebGLRenderer` 483 KB/tick
  - `batchLine` 361 KB/tick
  - `earcut` + `isEarHashed` + `earcutLinked` ~728 KB/tick
  - `batchFillPath` 200 KB/tick
  - `batchStrokePath` 123 KB/tick
- **Why:** Phaser 3.90 re-walks every visible Graphics' command buffer on every render. Each `fillPath`
  (circles, rounded rectangles, polygons) is re-triangulated with `Earcut` from **local-space points that do not
  change** (`MultiPipeline.batchFillPath`: the points are pushed untransformed, triangulated, then transformed).
- **The live Graphics** (40–57 per frame across the ladder, `--attr` probe):
  - Every enemy: its threat ring (`Enemy.js:138`, 34 commands, re-tessellated every frame) and hp bar.
  - The health orb (`GameScene.spawnHealthOrb`, **392 commands**, 0.43 ms/tick on its own in dev).
  - HUD panels (`HUD.js` 30/37/69/85/86/146: 44–120 commands each, every frame).
  - Each touch button.
  - Pickups, terminals, the player ring.
- **Hiding all Graphics for the render pass** (diagnostic isolation, the fight unchanged):
  - CPU p50 3.6 → 2.6 ms;
  - allocation 1,455 → 783 KB/frame;
  - GC drops 74 → 33 per 300 frames;
  - step mean incl. raster 32 → 22.5 ms.
- **The soak** (2,400 ticks, E): 2.3 MB/frame, **5.5 GB churned**, 464 heap drops.
- **This cost is in every rung, A included.** It is not a B2 cost.
- **Why it matters on a phone (HYPOTHESIS, not measured here):** sustained allocation at this rate forces
  frequent minor GCs, and mobile JS engines pause longer for them than this Xeon does. GC pauses are a classic
  cause of uneven frame pacing rather than low average FPS.

### 4.2 MEASURED (software raster) — fill work: the HUD, Graphics and additive layers

Render-only isolation on E fire, so the workload is identical. Step mean incl. raster (proxy, ±2.5 ms noise):

| hidden for the render pass | step mean | Δ vs full (~32 ms) | draw / blend per frame |
|---|---|---|---|
| nothing (×3 repeats) | 29.8 / 33.5 / 33.4 | – | 9.8 / 13.4 |
| the whole Game world | 13.6 | **−18** | 3.4 / 1.9 |
| the HUD scene | 23.2 | **−9** | 7.8 / 12.0 |
| every Graphics | 22.5 | **−10** | 9.9 / 13.7 |
| every ADD-blend object | 26.3 | −6 | 5.3 / 1.5 |
| particle emitters | 35.5 | ~0 | 9.8 / 13.4 |

- **Large, always-on layers:**
  - a full-screen, camera-locked **additive** rectangle at depth 9000: the Endless sector tint,
    `GameScene._applySectorTint`, alpha 0.05–0.20;
  - the 2.24 MP arena backdrop image and the 2.24 MP floor-decal RenderTexture (both culled to the view by
    the GPU);
  - the HUD's full-width panels, drawn as Graphics.
- The canvas is a fixed 720×1280 (0.92 MP). Each full-screen layer costs one full-screen blend.
- **HYPOTHESIS:** a weak tile-based GPU (the A08 class) is likelier to feel fill and overdraw than the
  iPhone 12's GPU. SwiftShader's costs are not proportional to either phone's.

### 4.3 MEASURED — one-off hitches from mid-game texture uploads

- **The P1-A room banner** (`p1Banner.applyPlan` → `Text.setText` / `setFontSize` → canvas redraw → `texImage2D`):
  - The dev CPU profile of the hitch frame (`tools/probe-hitch.mjs`) shows 1,090 ms of a 1,103 ms update inside
    `texImage2D`, called from `showBannerP1`. A second capture showed 1,240 of 1,263 ms
    (`raw/attribution/probe-hitch-E-run3.txt`). One of three probe runs had no hitch frame
    (`…-run2-nohitch.txt`): a synchronous upload blocks only when it meets a full GPU queue.
  - It appears at tick 156 in every repeat of every configuration with P1 (B idle, D fire/dense, E fire ×3,
    E dense), and never in A.
  - In this harness the upload waits behind the queued software raster, so the 1.1 s is not its cost on a phone.
  - What is measured is *that* a synchronous upload of a large text canvas happens mid-game, at the room's start.
- **Every frame, the HUD re-renders and re-uploads its hp text:**
  - `HUD.update` (`HUD.js:1093–1104`) calls `hpText.setColor(...)` and `setScale(...)` unconditionally each
    frame. Phaser's `TextStyle.setColor` always calls `updateText()`: a canvas redraw plus a texture upload.
  - The `--attr` probe counts **1.00 HUD text update per tick from that line**. It is most of the ~1.4
    texture uploads per frame seen in every rung.
- **Lazy textures on first use:**
  - A boss: cast #1 uploaded **9.2 MB** of texture within 40 frames.
  - Textures grow 218 → 250 over the soak.
  - Restarts hitch 0.1–1.5 s while the room rebuilds.
- **HYPOTHESIS:** texture uploads are a known source of stutter on mobile browsers, iOS Safari included. Whether
  they matter on these two phones is exactly what the handset timeline (frames over 100 ms against
  room-start / Super events) can show.

### 4.4 MEASURED — Web Audio node churn in the B2 package

- E creates **3–10 audio nodes per frame** while firing (realtime: 9.9), against 0.5–3 in A/B, and 136–348 nodes
  in the 40 frames after a Super.
- Main-thread cost in the dev profile is small: `createBiquadFilter` ~1 ms, the `b2Audio` noise source ~1 ms
  over a hitch window.
- **HYPOTHESIS:** the audio-thread load on a low-end Android (the A08) is unknown and is not visible from a
  frame-time trace. The game's mute only zeroes the master gain, so the nodes are still created and processed.
  Mute is **not** a clean audio-off test.

### 4.5 MEASURED — lifecycle: listeners accumulate on every restart (correctness and retention, not per-frame)

- Each Pause-menu-equivalent restart adds one listener to the Game scene's events for `destroy`, `pause`,
  `resume`, `hack-start`, `hack-success`, `hack-fail` and `hack-cancel`. It also adds one each for the HUD's
  `shutdown` and `resume`.
- Counts: +7 per restart in A, +8 in E (`raw/batch2.log` restarts; `probe-restart` diff).
- Sources:
  - `Terminal` constructor `scene.events.on('hack-*')`, removed only in the Terminal's own teardown;
  - `juice.js` `on('pause'|'resume')` and `once('destroy')`;
  - `HUD.create` `this.events.on('shutdown'|'resume')`.
- Phaser reuses the scene instance, so those closures, and what they reference, survive every restart.
- Not a frame-rate cost. It is a slow retention hazard and a stale-handler correctness hazard. `smoke-restart`
  (16 checks) does not cover these events.

### 4.6 MEASURED — startup

The JS bundle grew from 2.09 MB (Oct) to 2.44 MB (+17%) through the B-series (`dist-*`). That costs parse and
compile time on load, not in-game frame time.

### 4.7 Not found to matter (in this harness)

- Particle populations: hiding every emitter changed nothing measurable.
- B2's own post-update (0.27 ms in the B2-1 record) is consistent with E's update p50 of ~1.0 ms against A's
  ~0.8 ms.
- B0's overhead (30 µs per frame).

## 5. Historical comparison (commit-pinned production bundles)

Full write-up: `history.md`. Five commit-pinned production bundles (2026-10-13 → HEAD), two interleaved rounds:

- **No measurable per-frame regression** on this machine:
  - in the R1 default across all five builds: A fire CPU p50 4.2–5.2 ms, allocation ~1.7–1.9 MB per frame,
    ~10 draw calls per frame;
  - in the approved presentation (B) from `dc7d9ea` on.
- **The per-frame floor of §4.1 and the ~8.7 MB cold first-fire texture upload predate every recent phase.**
- This does not clear the phones:
  - a GPU, audio-thread or Safari-specific regression would not show here;
  - the HUMAN's recent links carry the B2 configuration (E), which is a configuration change from the older A/B
    links, not a code regression of A or B.
- No regression commit or root cause is named.

## 6. Optimization plan (proposed, NOT implemented; each needs a HUMAN brief)

Ranked by evidence, then by risk. "Exact" means the frame's pixels and the fight are unchanged.

| # | change | what it touches | exact? | evidence it should help | risk | acceptance evidence |
|---|---|---|---|---|---|---|
| 1 | **HUD hp text: call `setColor`/`setScale` only when the value changes** | `HUD.js` `update` (not a frozen system's design; the HUD look is unchanged) | yes: same strings, colours and scales on every frame | one canvas redraw + texture upload per frame removed (§4.3) | very low | per-frame texture uploads drop from ~1.4 to ~0.4 (rig); HUD screenshots pixel-identical in normal and regen states; smoke-restart, smoke-controls |
| 2 | **Engine-level Graphics tessellation cache**: reuse a Graphics' path build and Earcut indices while its command buffer is unchanged (a wrapper around Phaser's Graphics WebGL renderer, installed at boot, no game-file change) | Phaser's render path for every Graphics (threat rings, hp bars, HUD, buttons, orb) | expected yes: Earcut runs on local points, so cached indices give byte-identical vertices; must be proven per frame | the 96% allocation share and ~1 ms CPU of §4.1 | medium (engine internals; Graphics cleared and redrawn each frame must miss the cache, never hit it stale) | pixel-identical frames A–E across a seeded fight (render-only, so the fight is unchanged by construction; verify tick for tick anyway); allocation and GC drop in the rig; full suite at closure |
| 3 | **Pre-warm text and lazy textures** at room load or on the title (the P1 banner canvas at its max size, the first-Super, Vader and room textures) | P1-A banner (frozen), lazy texture painters | output yes; *when* work happens changes | the tick-156 hitch, 9.2 MB first-boss upload, restart hitches (§4.3) | low–medium; P1-A is frozen, so even a timing-only change needs the HUMAN's say | the hitch is absent at tick 156; banner frames pixel-identical; handset long-frame count at room start |
| 4 | **Fix the restart listener accumulation** (`Terminal`, `juice`, `HUD`) | three files; `Enemy.js` not involved | yes | correctness and retention (§4.5) | low | listener counts flat across N restarts (new probe check), smoke-restart, smoke-progress |
| 5 | **Static Graphics → baked textures** (threat ring, orb, HUD panels, buttons) | roster visuals (frozen), `Enemy.js` (frozen; would need a seam), HUD look | **not guaranteed**: anti-aliasing and sub-pixel placement can differ | removes Graphics CPU *and* some raster (§4.1–4.2) | high: changes the pixels of approved systems | HUMAN handset verdict, after pixel diffs |
| 6 | **Audio node pooling or concurrency caps in the B2 voices** | approved, frozen B2 audio (R6/R8 kits) | no: changes the sound graph | only if the handset A/B implicates audio (§4.4) | high: frozen audio | HUMAN verdict |
| 7 | **Sector tint and full-screen layers** | approved Endless presentation | no | only if the handset implicates fill rate (§4.2) | high | HUMAN verdict |

Nothing in this plan changes a gameplay value, a frame cap, the resolution or a default. Rows 5–7 alter approved
presentation or audio and are listed for completeness, not proposed for the next brief. The smallest useful next
step is **1 + 4** (exact, low risk), then **2** with its pixel-identity proof, then the handset runs decide 3, 6
and 7.

**FPS gains are not claimed** for any row. The isolation runs remove work in the harness, which shows where cost
sits, not what a phone gains.

## 7. Limitations and open questions

- **No handset number exists yet.** The handset protocol (`handset-protocol.md`) collects the first ones. Until
  then nothing here says what an iPhone 12 or an A08 does.
- **The software rasteriser dominates the container's wall time** (~85% stepped; realtime is GPU-bound at 15–20
  fps). Raster figures are SwiftShader's. The ranking of fill costs on a mobile GPU may differ.
- **The `--cpu=4` throttle is not a phone model.** A08-class and A14-class CPUs differ from this Xeon in ways a
  single factor does not capture.
- **Same-seed fights diverge across configurations, and across repeats when audio is live.** Workload is
  recorded per cell, not assumed equal.
- **The last smooth build is unknown.** The HUMAN has not named one, so §5 measures four dated points and says
  what changed between them. It does not name a regression commit.
- **Open for the HUMAN:**
  1. Run the handset protocol (three links, about 15 minutes per phone).
  2. Authorize, or not, the opt-in `?perf=1` recorder (handset-protocol §5).
  3. Authorize, or not, a side deploy of a historical build for a handset A/B.
  4. Brief the first optimization round (plan rows 1 + 4, then 2).
  5. Decide the TEST-0 tiers (`test0-audit.md` §6).

## Reproduce

```bash
npm ci && npm run build && npx vite preview --port 4173 --strictPort
node tests/diag-perf0.mjs --cfg=A,B,C,D,E --work=idle,fire,dense,super --ticks=300 --out=docs/evidence/perf-0/raw/ladder --tag=head
node tests/diag-perf0.mjs --cfg=E --work=fire --hide=gfx --ticks=300        # render-only isolation
node tests/diag-perf0.mjs --base=http://localhost:5173/ --cfg=E --work=fire --attr --profile --heapprof   # dev attribution
node tests/perf0-report.mjs docs/evidence/perf-0/raw/ladder
```

Historical bundles: `git worktree add --detach <dir> <sha>`, symlink `node_modules`, `npx vite build --outDir
<dist>`, then `vite preview --outDir <dist> --port <p>` and `--base=http://localhost:<p>/`. One browser cell at a
time: the harness is load-sensitive. The commands used are in `raw/*.log` headers and below each table in
`tables.md`.
