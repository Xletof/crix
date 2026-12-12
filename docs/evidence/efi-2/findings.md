# EFI-2 findings: measured results

Every figure here was measured on the final source, `7c21830` (artifact `7c21830fb66f`, src hash `6f4e0c4455bc`),
unless a line names another build. Raw output is in `raw/`; each section names its files. Hypotheses are kept in
§9, apart from the measurements.

All measurements come from the lab: desktop Chromium, SwiftShader (software GL), a seeded and stepped game with
`Date.now` pinned. **The lab is not a phone.** No figure here is a handset figure, and none is a handset budget.
"CPU" means time spent in the game's update and render JavaScript on the lab's CPU. It is not GPU time and not
frame-to-frame wall time.

The three judges used throughout:

- **state:** the per-tick game state trace;
- **GL:** the stream of WebGL calls;
- **px:** the rendered pixels, read every 24 ticks.

A cell is EQUIVALENT only if every judge it names reports no difference on every tick. gfx alone leaves the GL
stream identical: it replays the same pipeline calls. hudtext changes the GL stream by design, because it skips
texture uploads. Cells that carry hudtext (the `efi2` package) are judged on state and pixels, and their GL figures
are reported as costs.

## 1. Flag-off: no EFI regression was established

With no `?eng` and no `?perf`, the candidate source was compared with the builds before EFI-2. Every cell is
EQUIVALENT on all three judges.

| Comparison | Cells | Result | File |
|---|---|---|---|
| vs `91cc253` (EFI's close) | configs A, E × fire, super, restart | 6/6 EQUIVALENT, state + GL + px | `raw/w7/flagoff-final.txt` |
| vs `feaca08` (`SCOPE_END`, B2-R10 as approved) | configs A, E × fire, super, restart | 6/6 EQUIVALENT, state + GL + px | `raw/w7/flagoff-final.txt` |
| historical flags vs `91cc253` | configs C, D, H1–H6 × fire | 8/8 EQUIVALENT, state + GL + px | `raw/w7/flagoff-historical.txt` |
| recorder on vs off (`perf=2`, `perf=1`) | configs A, E × fire, super, restart | 12/12 EQUIVALENT, state + GL + px | `raw/w3/recorder-judges-final.txt` |

The historical configurations are the HUMAN's comparison flags:

- H1 `baseline=legacy`;
- H2 V2C + P1 + P2-A;
- H3 V2C + P1 + P2-A2;
- H4 V2B;
- H5 P2-A3 with `muzzle=current`;
- H6 B2-R9 without `b2ud`.

A and E are the PERF-0 ladder's ends: A is R1, the production default, and E is the approved B2-R10 link.

These runs establish no EFI regression in the lab. They are not a proof of absence. They cover the workloads named
here, on this renderer.

## 2. Graphics geometry cache (`?eng=gfx`)

### What it does

Phaser re-tessellates every `Graphics` object every frame, even when its command buffer has not changed. The cache:

- keys each Graphics object's command buffer;
- compiles a buffer only after it has stayed the same across a frame boundary;
- replays the compiled triangles through the same pipeline calls.

It falls back to the original renderer in each of these cases:

- a custom pipeline;
- a buffer over `MAX_CMDS`;
- an unknown opcode;
- a non-numeric operand;
- a pipeline change;
- a second install.

Each fallback is counted. The renderer still uploads the same vertex bytes: `buffer uploads` per frame is unchanged
in every bench cell. The saving is the JavaScript tessellation and the garbage it makes.

### Safety

- **State and pixels:** EQUIVALENT in every cell run:
  - A, E × fire, super, restart: 6/6 on all three judges (`raw/w7/final-gfx-6cells.txt`);
  - A, E × boss, melee, dense: 6/6 (`raw/w7/final-gfx-frozen-workloads.txt`);
  - regen (redraw-heavy), under the MobilePipeline with an Android UA, and across WebGL context loss and restore
    (`raw/w1/mobile-pipeline-and-context-loss.txt`);
  - the 1200-tick `cycle`: Pause, hack, room change, restart (`raw/w2/cycle-verify.txt`);
  - the historical flags in the candidate (§4).
- **Fallbacks:** zero pipeline fallbacks, zero oversize buffers and zero unsettled entries in every workload of the
  shipped game. The `cycle` workload declines 4 operands, and those take the original path.
- **Mutation:** 10 source mutants. 8 are REJECTED by the judges: `gfx-stale`, `-prefix`, `-alpha`, `-droptri`,
  `-eps`, `-save`, `-pipeline` and `-strokeguard`. Two are declared EQUIVALENT with reasoning and are never counted
  as coverage (`reviews.md` §1):
  - `gfx-negzero` (signed zero) escapes, as declared;
  - `gfx-noframe` is cost-only: more compiles, identical output.

  Files: `raw/w1/boundary-and-src-mutants.txt` and `raw/w1/gfxbound-src-mutants.txt`.
- **Lab-only boundary workload:** `gfxbound` exercises redraw-within-a-frame, alpha, prefix buffers, stroke and
  save/restore. It is EQUIVALENT on all three judges.

### Gains

Interleaved bench, 3 repetitions per arm, 600 ticks plus 60 warm-up frames. The workload is identical in every run
of every cell. The package (`efi2,b2td`) is shown first, then gfx alone. File: `raw/bench/`.

| Cell | Frame p50 (CPU), off → on | Allocation MB/frame | Cache hit rate |
|---|---|---|---|
| A fire | 3.3 → 1.8 ms (−45.5%) | 3.01 → 1.28 (−57.5%) | 0.796 |
| E fire | 3.1 → 1.6 ms (−48.4%) | 2.41 → 0.65 (−73.1%) | 0.889 |
| A late | 4.7 → 2.3 ms (−51.1%) | 4.29 → 1.53 (−64.3%) | 0.718 |
| E late | 3.8 → 1.9 ms (−50.0%) | 3.32 → 0.89 (−73.2%) | 0.784 |
| A super | 3.8 → 2.0 ms (−47.4%) | 3.52 → 1.26 (−64.4%) | 0.841 |
| E super | 3.2 → 1.6 ms (−50.0%) | 2.65 → 0.68 (−74.3%) | 0.895 |
| A restart | 2.1 → 1.2 ms (−42.9%) | 1.85 → 0.87 (−52.7%) | 0.846 |
| E restart | 1.6 → 0.9 ms (−43.8%) | 1.12 → 0.43 (−62.1%) | 0.887 |
| E dense | 4.0 → 1.8 ms (−55.0%) | 3.69 → 0.95 (−74.2%) | 0.901 |
| E boss | 3.7 → 2.0 ms (−45.9%) | 2.98 → 0.92 (−68.9%) | 0.865 |
| E fire, CPU throttled ×4 | 13.4 → 6.4 ms (−52.2%) | 2.42 → 0.66 (−72.8%) | 0.889 |
| E late, CPU throttled ×4 | 18.1 → 8.9 ms (−50.8%) | 3.31 → 0.89 (−73.1%) | 0.784 |
| E fire, sustained 3000 ticks (2 reps) | 3.2 → 1.3 ms (−59.4%) | 2.84 → 0.52 (−81.6%) | 0.888 |
| **gfx alone:** E fire | 2.8 → 1.6 ms (−42.9%) | 2.42 → 0.65 (−72.9%) | 0.889 |
| **gfx alone:** A fire | 3.4 → 2.0 ms (−41.2%) | 3.01 → 1.28 (−57.6%) | 0.796 |

In the sustained run, minor GCs fall from 191 to 47 per 1000 frames.

Draw calls and vertex-buffer bytes are unchanged in every cell. The texture-upload drop in the package rows
(about −1.0 per frame) is hudtext's, not gfx's (§3).

**Same build against itself (noise floor, `raw/bench/same-build.txt`):** E fire frame −8.8%, A fire −2.9%,
allocation ±0.3%. The frame p50 is quantized to 0.1 ms, and a 0.1 ms step is 3% at these sizes. Only gains well
outside that floor are claimed.

## 3. Package members (`?eng=efi2` = lc31 + hudtext + gfx; `b2td` is its own token)

### hudtext

The HUD's HP readout no longer re-uploads its canvas texture every frame. It re-renders only on:

- a colour change;
- a font-load event (a late font);
- a face-set change;
- a WebGL restore.

| Measure | Result |
|---|---|
| E fire texture uploads | 1.55 → 0.55 per frame |
| Cold-start uploads (first 60 frames) | 75 → 15 |
| Frame p50 | −3.3%, inside the noise floor |

Edge cases are in `raw/w2/hudtext-edges.txt` and `hudtext-fonts.txt`. Each one is PASS against the shipped build on
state and pixels, and each has a mutant that must fail there:

- a font still loading at boot (`late`): REJECTED by `hudtext-nofont`;
- a face-set swap: REJECTED by `hudtext-nofont` and `hudtext-noevents`;
- a WebGL context loss and restore (`gpureset`): REJECTED by `hudtext-nofont` and `hudtext-norestore`.

### lc31 (register #31, listener accumulation per restart)

Census v3 identifies each handler on every emitter the game uses, plus DOM listeners through CDP. Files:
`raw/w2/census-v3.txt`, `lc31-listener-census.txt` and `lc31-restart-verify.txt`.

| Measure | Result |
|---|---|
| Stale handlers per run, off | A: 0 → 12 → 21 → 30 → 39; E: 0 → 13 → 23 → 33 → 43 |
| Stale handlers per run, on | 0 at every run |
| Legitimate listeners | none removed: run 0 equals the shipped run 0 except 3 declared substitutions |
| Order | every run's handler sequences equal run 0's |
| DOM listeners | the shipped arm's |
| Per-frame cost | none measurable: A and E restart within ±0.1 ms, allocation +0.3% |

### b2td (the B2 teardown exception)

On config E, B2 subscribed one `destroy` handler per restart.

- **b2td alone** removes exactly that subscription. lc31 and b2td are independent: per event, what each removes adds
  up to what both remove (census v3).
- **With `lc31,b2td`** the stale handler count is 0 → 77 → 77 → 77 → 77. 77 is the stale count after the first
  restart, and it does not grow afterwards ("growth per restart: none").
- **Behaviour:** `cycle` is EQUIVALENT on all three judges.
- **Cost:** no per-frame cost (E restart 1.7 → 1.7 ms).
- **The one difference:** at game destroy, which play never reaches, earlier runs' teardowns no longer re-run there
  (`reviews.md` §2).

### Combined configuration and the handset link

Combined figures come from the same interleaved runs, never from summed percentages. They are the package rows of
the §2 table.

| Comparison | Cells | Result | File |
|---|---|---|---|
| Candidate `efi2,b2td` vs off | A, E × fire, super, restart | EQUIVALENT on state and px | `raw/w7/final-candidate-cells.txt` |
| Candidate `efi2,b2td` vs off | 1200-tick `cycle`, A and E | EQUIVALENT on state and px; the pause, hack, room-change and restart paths were each seen | `raw/w7/final-candidate-cells.txt` |
| Candidate under historical flags | B, C, D, H1–H6 × fire | 9/9 EQUIVALENT on state and px; uploads −1.00 per frame, GL calls −12 per frame, cache hit 82–89% | `raw/w7/candidate-historical-flags.txt` |
| Handset link (AP/EP + `eng=efi2,b2td`) vs AP/EP | fire, super, cycle | 6/6 EQUIVALENT on state and px | `raw/w7/final-handset-link.txt` |

The `late` cells in `final-candidate-cells.txt` and `final-gfx-frozen-workloads.txt` were run with a broken workload
query and measured the fire workload (`failed-experiments.md` 7b). They were re-run with the fixed workload:
`raw/w7/final-late-cells.txt`.

## 4. Recorder (`?perf=1` overlay, `?perf=2` silent) and the in-game export

- **Flow:** Play → Pause or game over → Export JSON. Export uses Share where the browser offers it and falls back to
  a download.
- **Constraints:**
  - the B0 schema is preserved;
  - no network;
  - sessions are bounded;
  - with no flag there is no DOM, no listener and no state.
- **Report contents:**
  - context tags;
  - `meta.eng`: the tokens requested, active and ignored;
  - `gfxCache` counters per session and per page.

| Check | Result | File |
|---|---|---|
| `perf-recorder-check` | 36/36 PASS | `raw/w3/recorder-check-final.txt` |
| Recorder mutants | 15/15 REJECTED | `raw/w3/recorder-mutants-final.txt` |
| Equivalence: recorder on vs off | 12/12 EQUIVALENT on state, GL and px (§1) | |
| Export button over the stick | hidden synchronously on resume; checked inside one synchronous evaluate | |

Recorder overhead, E fire, frame p50, recorder on vs off:

| Recorder mode | CPU ×1 | CPU ×4 | CPU ×6 |
|---|---|---|---|
| `perf=2` (silent) | 0% | −3.6% | −0.4% |
| `perf=1` (overlay) | 0% | −10.2% | −2.0% |

Allocation moved ±0.8%. All of these are inside the noise floor: the recorder's cost is not measurable in the lab.
The overlay is a DOM layer that a phone compositor may treat differently, so handset comparisons use `perf=2`.

Known cost, not measured: `store()` writes the session on Pause. That is one hitch at a moment the game is
paused.

## 5. Retained memory (register #31 and room transitions)

Heap lab v2 measures at quiesced points: spawning stopped, enemies and bullets cleared, 30 steps, 3 GCs. It takes
separate series for:

- V8;
- Blink (Oilpan);
- backing stores;
- DOM nodes;
- JS listeners.

It always runs the shipped arm as a control and reports slopes and half-slopes with no threshold verdict.

### 30 restarts (`raw/w4/heap-v2-30-restarts.txt`, no snapshots)

V8 heap growth, MB per restart: the overall slope, then the slope over the first and second halves.

| Arm | Slope | First half → second half |
|---|---|---|
| A off | 0.060 | 0.105 → 0.029 |
| A `lc31` | 0.043 | 0.090 → 0.012 |
| A `efi2,b2td` | 0.045 | 0.094 → 0.012 |
| E off | 0.129 | 0.183 → 0.100 |
| E `lc31` | 0.119 | 0.177 → 0.083 |
| E `efi2,b2td` | 0.056 | 0.107 → 0.030 |

- **Other series:** Blink, backing stores, DOM nodes and JS listeners are flat (slope 0.000) in all six arms, with
  no page errors.
- **Stabilization:** on A, growth falls to about 0.01–0.03 MB per restart in the second half, in every arm. With the
  package on E it falls to 0.030 by the second half. With the package off it is still 0.100.

### What the growth is (`raw/w4/heap-v2-quiesced-snapshots.txt`, three snapshots, unminified build)

The snapshots are taken after restarts 2, 6 and 10. They rank classes by self-size growth and trace the owners of
objects born between S1 and S2 that are still alive at S3.

| Arm | Self-size growth per restart | What keeps it |
|---|---|---|
| A off | `(code)` ≈ 132 KB; about 12 `ParticleEmitter`s (with their configs, 55 owners) | each restart's `fx.casings` emitter, held through a closure context on a scene event emitter |
| A `lc31` | `(code)` ≈ 132 KB, then compiler metadata (`WeakArrayList`, object shapes) | the game-object retention is gone |
| A `efi2,b2td` | the same as A `lc31` | |
| E off | `(code)` ≈ 163 KB, plus retained game objects: about 12 `ParticleEmitter`s, 13 `StaticBody`s, about 150 `Vector2`s, `Image._crop`, and about 490 `EE.fn` listener records | |
| E `lc31` | about the same as E off | lc31 alone does not free B2's retained objects |
| E `efi2,b2td` | `(code)` ≈ 166 KB; every game class under 1 KB | the game-object retention is gone |

`(code)` is V8's compiled code: JIT tiers and deoptimization data. In these snapshots it is held by the functions
themselves, not by game objects.

**Room transitions** (8 per arm): V8 grows about 0.12 MB per room on A and about 0.19 MB on E, in every arm. Blink
grows about 0.32 MB per room on A and 0.43 MB on E. The Blink growth is the text shaper's `FrameShapeCache`: a
hash table keyed by string and text direction, and its `PlainTextNode`s. JS-side survivors per room are led by
`CurtainField._cand` and `TextStyle` properties. No EFI-2 token changes the per-room figures, and none was meant to.

**Quiesce caveat** (`failed-experiments.md` 16): on config E, every quiesced point still had 4 active members of the
bullet groups. They are constant, not growing. They are identified in §5.1.

### 5.1 The 4 constant active bullets on config E

Source: `tests/lab/probes/quiesce-leftovers.mjs`, output in `raw/w4/quiesce-leftovers.txt`. The probe applies the heap
lab's quiesce verbatim and lists every member left active.

- **Config A**, runs 0–2: nothing is left.
- **Config E**, off and `efi2,b2td`, every run: exactly 4 members of `playerBullets` are left.
  - They are the player's own bullets (`owner: player`, damage 65), with their bodies enabled and moving.
  - Within a run, all 4 share one velocity and lie about 100 px apart along that heading, which is the weapon's
    cadence. They were therefore fired during the quiesce's 30 settle steps, after every bullet had been killed.
  - Their base `Image` is invisible because B2's feel layer (`b2Feel.js`) draws the bolt.
  - The candidate's arm leaves the same 4 at the same positions as the shipped arm.

These are fresh shots from a weapon that kept firing during the settle steps, not retained objects. That is why the
count is constant and cannot produce a per-restart slope. The E slopes in §5 therefore stand. Stopping the player's
fire during the quiesce would empty config E as well; the lab does not do so, and the measured series are left as
recorded.

## 6. Lifecycle

- **Census v3** (`raw/w2/census-v3.txt`): all checks PASS for A and E × off, lc31, b2td and lc31,b2td. Details are
  in §3.
- **`cycle` workload** (`raw/w2/cycle-verify.txt`): flag-off vs the pre-change build is EQUIVALENT on all three judges
  for A and E. gfx on is EQUIVALENT on state and px, with 4 declined operands taking the original path.
- **Integrated review finding 7:** lc31 changes the order of shutdown handlers. The census shows the change is
  harmless: run 0's sequence is identical, and only stale copies are gone. The cycle shows no behavioural
  difference.

## 7. Workload families and provisional container references

Workloads (`tests/lab/lab.mjs` `WORK`) are seeded, stepped and identical across arms. "Workload identical" is printed
for every bench cell.

| Family | Workloads | What it stresses |
|---|---|---|
| Ordinary | `fire`, `move`, `idle` | the R1 / B2-R10 game under steady fire |
| Dense | `dense` (swarm tide, hangar, sector 8), `late` (the authored sector-8 hangar composition) | population and draw count |
| Abilities | `super`, `melee` | the B2-R10 Super and melee combo |
| Boss | `boss` | Vader with the Super |
| Transitions | `restart`, `cycle` | restart, Pause, hack, room change |
| Sustained | `soak`, the 3000-tick bench | steady state over a long run |
| Lab-only stress | `gfxbound`, `regen` | cache boundaries and redraw-heavy Graphics; not game workloads |

The bench separates:

- **steady state** (frame p50 and trim90 after 60 warm frames) from **initialization** (the cold-start window: the
  first 60 frames);
- **fixed work** (GL draws and buffer bytes, which are the same in every arm) from **natural variation** (CPU time,
  shown per repetition).

Every run prints the build's artifact id and src hash, the flags, ticks, repetitions, CPU throttle and a timestamp.

**Provisional container references.** These are the lab's own numbers, to compare later lab runs against. They are
not handset budgets.

| Config | Workload | Frame p50 (CPU), off | Frame p50 (CPU), candidate |
|---|---|---|---|
| E | fire | about 3.1 ms | about 1.6 ms |
| E | late | about 3.8 ms | about 1.9 ms |
| E | fire, CPU ×4 | about 13.4 ms | about 6.4 ms |

The same-build noise floor is up to about ±9% on frame p50.

## 8. Instrumentation overhead and variability

- **Recorder:** not measurable (§4).
- **Lab tracing:** the three judges' recording runs only in the verify tools, never in the bench. The bench records
  Chrome trace events for its GC and allocation figures, and it does so identically in both arms.
- **Same-build variability:** §2. Repetitions within one bench cell agree to about ±0.1 ms on frame p50 and to about
  ±1% on allocation.

## 9. Hypotheses (not measured)

- **The handset gain:** the CPU saving should matter more on a phone than in the lab, because a phone's CPU is
  slower: the ×4 throttle rows scale about linearly. The phone's GPU and compositor are not in the lab. Only the
  handset protocol can show whether frame pacing improves.
- **`(code)` growth:** expected to level off once V8's tiers settle. The A half-slopes support this. On E with the
  package off it had not levelled off by restart 30.
- **Per-room Blink growth:** expected to be bounded by the number of distinct strings the HUD and terminals shape.
  Not tested beyond 8 rooms.
