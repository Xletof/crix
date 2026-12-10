# EFI — Engineering Foundation Initiative (2026-12-10)

**Status: engineering candidates and tooling delivered for HUMAN review.**
- Nothing here is a default.
- Flag off, the build is proven identical to `feaca08` in every measured cell. No frozen system, approved presentation, audio or gameplay value changed.
- `FRIX` was not moved, and no handset has measured anything yet.
- B3 was not started.
- **Closing `npm run smoke`: 44/52, NOT green, none of the 8 failures caused by EFI** (§4.5). Each failure is either inherited (it fails on `feaca08` too) or passes standalone.

Every claim carries one of these verification levels:

| level | meaning |
|---|---|
| **container-validated** | measured in this container: headless Chromium, SwiftShader software GL, a 4-core Xeon. Not a phone |
| **behaviourally equivalent (measured scenarios)** | the lab's judges found no difference in the listed cells (seeded, stepped, 600 ticks each): the per-tick simulation digest, the WebGL command-stream digest and the per-frame pixel digest. This is not a proof over all play |
| **handset-verified** | measured on the HUMAN's iPhone 12 / Galaxy A08. **Nothing is at this level yet** |
| **HUMAN-approved** | the HUMAN played it and approved it. **Nothing from this initiative is** |
| **production-authorized** | the HUMAN made it the default or deployed it. **Nothing from this initiative is** |

Companion documents:
- `docs/evidence/perf-0/CORRECTIONS.md`: corrections to PERF-0's interpretation (its raw evidence is untouched).
- `tests/README.md` § EFI tooling.
- `docs/engineering/testing.md` § Stepped harnesses.
- `docs/engineering/design-doctrine.md` § Outcome-driven method (PROPOSED, not adopted).

Raw evidence lives under `raw/`. Every figure below names the file it comes from. `raw/pre-fix/` holds runs made before the harness fix in §4.4; they are kept as they were and are superseded.

## 1. What was delivered

| item | kind | commits | verification |
|---|---|---|---|
| `?eng=lc31`: listener lifecycle across restarts (register #31) | opt-in candidate in game source | `9befa60` | container-validated; behaviourally equivalent in 5 cells, all three judges; post-restart fights identical over 960 ticks (A, E) |
| `?eng=hudtext`: the hp readout stops re-rendering and re-uploading an unchanged texture every frame (PERF-0 plan row 1) | opt-in candidate in game source | `10ed63d` + review fix `1c0b582` | container-validated; state and pixels identical in 15 cell runs; the GL stream differs by design (fewer uploads) |
| `?perf=1` / `?perf=2`: performance recorder for handset measurement | opt-in instrument in game source | `99277c9` + review fix `1c0b582` | container-validated; with `perf=2` on, behaviourally equivalent in 4 cell runs, all three judges; no measurable overhead (render and update medians unchanged, allocation +0.3%) |
| Graphics geometry cache (PERF-0 plan row 2) | **isolated prototype, NOT in the game** | `tests/lab/proto/gfxCache.mjs` (`687c2a8`, `5559574`) | container-validated; behaviourally equivalent in 16 cells with the **GL command stream byte-identical**; 4/4 mutants rejected; render −46 to −59%, allocation −58 to −74% |
| The lab: deterministic stepped harness, three judges, bench, lifecycle, census, allocation and audio tools | test infrastructure | `c59a642` `687c2a8` `519de02` | judge self-checks and mutants (§4) |
| Scope ledger v2 and tier 1: frozen-scope contracts in about 7 s | test infrastructure | `7167c61`, review fix `c3f5b49` | 16 ledger mutants and 7 tier-1 mutants, all verdicts right; A/B: 7 escape the v1 ledger (§4.1) |
| Impact selection: coverage map and a conservative selector | test infrastructure (an iteration aid, not a gate) | `0f513e2`, review fix `af19c8e` | rule self-test 17/17; A/B: 5 escape the v1 selector; **coverage map not yet built** (§4.2) |
| Sim conversion pilot and mutant hook | test infrastructure | `f1d3e86` | the same planted defect fails the original suite and the conversion, at the same check (§4.3) |
| PERF-0 corrections, harness traps, doctrine proposal | documentation | `61c19f1` | n/a |

Two independent review agents, each starting from a fresh context, read the candidates and the test infrastructure. Every finding was either fixed (`c3f5b49`, `1c0b582`, `af19c8e`, and `Object.is` in the prototype) or is recorded in §8 as a risk.

## 2. Optimizations, prioritised (container figures, not phone figures)

The order is readiness for a handset test first, size second.
- §2.1 and §2.2 are in the game behind opt-in flags and can be A/B-tested on a phone today.
- §2.3 is the largest saving, but it is a lab prototype that needs a separate approval before it can enter the game.

### 2.1 `?eng=hudtext`: one redundant texture upload per frame removed

- **Cause.** The HUD's `update` calls `hpText.setColor(...)` every frame. Phaser's `TextStyle.setColor` always re-renders the Text's canvas and re-uploads its texture, even when the colour is the one it already has.
- **Candidate.** Set the colour only when it differs. While any webfont is loading, redraw every frame (as shipped), and once more when loading ends. `setScale` is untouched.

| cell (600 ticks) | texture uploads / frame | GL calls / frame | judges |
|---|---|---|---|
| A fire | 1.53 → 0.53 | 188 → 176 | state =, pixels = |
| E fire | 1.46 → 0.46 | 182 → 170 | state =, pixels = |
| A / B / E regen | 1.21 → 0.22 | 137 → 125 | state =, pixels = |
| A / E restart | 1.78 → 0.78 (E 1.82 → 0.82) | 162 → 150 | state =, pixels = |

Sources: `raw/gates/4-hudtext.txt`, `5-lc31-hudtext.txt`, `6-review-fixes-hudtext.txt`.

- **CPU per frame** (`raw/bench/hudtext.txt`, interleaved A/B, 3 reps, workload proven identical):
  - update p50 0.8 → 0.6 ms (E fire) and 0.4 → 0.3 ms (E regen): the canvas text re-render ran in `update`;
  - render and allocation unchanged within noise. The GPU upload it removes cannot show on a software rasteriser.
- **Why it ranks first:** it removes a per-frame main-thread canvas text render (fill and stroke) plus a GPU upload, on every frame of every fight, with identical pixels. A software rasteriser cannot show the GPU half; a phone can.

### 2.2 `?eng=lc31`: restarts stop accumulating listeners (register #31)

- **Cause.** Phaser reuses scene instances. Three run-scoped subscriptions were never released at shutdown, so each restart stacked them on the reused emitter:
  - the HUD `on('shutdown')` teardown and its pause-resume handler;
  - `attachJuice`'s pause, resume and destroy handlers;
  - each Terminal's four `hack-*` handlers, together with the dead Terminal.
- **Candidate.** Release them at shutdown.

| | listener growth per restart, base → lc31 | retained heap slope, MB per restart (forced GC, 8 restarts) |
|---|---|---|
| A | +9 → **0** | 0.169 → 0.148 |
| E | +10 → **+1** | 0.329 → 0.326 |

Source: `raw/lifecycle-lc31.txt`; gates in `raw/gates/2-lc31.txt` and `1-flagoff-vs-feaca08.txt`.

- **E's remaining +1** is a `game.destroy` listener registered by `b2Flagship.js`, which belongs to the frozen B2 package. It is left alone and recorded.
- **The retained-heap slope is barely changed.** The listeners are not what makes the heap grow across restarts. That growth (0.15–0.33 MB per restart in the container) stays **unexplained**: register #31 is closed for listeners and open for heap.
- No live timer survives a restart in either arm.

### 2.3 Graphics geometry cache: isolated prototype (the largest win; needs separate approval)

- **Cause** (PERF-0, confirmed by `raw/alloc/E-fire-base.txt`). Phaser re-tessellates every `Graphics` object on every render. In E fire, Phaser accounts for 97.5% of sampled allocation and the Graphics path for 94.6%:
  - Earcut (`earcut`, `isEarHashed`, `earcutLinked`) 42%;
  - `GraphicsWebGLRenderer` 24%;
  - `batchLine` 13%;
  - `batchFillPath` 11%;
  - `batchStrokePath` 5%.

  Most of it redraws geometry identical to the previous frame's.
- **Prototype** (`tests/lab/proto/gfxCache.mjs`, injected by the harness, NOT in the game). It caches the pure part of a Graphics render: path points and Earcut triangle indices. A Graphics gets a compiled op list only after its command buffer has been identical for two renders. Replay calls every pipeline method with the same arguments, in the same order, as Phaser would. Tints, matrices and alpha are computed live.
- **Equivalence** (`raw/gfxcache/verify-wide-and-mutants.txt`): 16/16 cells EQUIVALENT with all three judges, and the **WebGL command stream byte-identical**, not only pixels. Cells: A and E × fire, super, boss, dense, restart, regen, melee; B fire, super. 81–93% of Graphics renders hit the cache.
- **Mutants:** four deliberately broken variants (`stale`, `alpha`, `droptri`, `eps`), all rejected. `eps` is a 1e-6 px vertex shift that only the GL-stream judge can see.

| cell (container; 3 reps per arm unless stated) | render p50 | allocation / frame | minor GC per 1k frames (pause ms) |
|---|---|---|---|
| E fire | 3.50 → 1.50 ms (−57%) | 2.42 → 0.66 MB (−73%) | 298 → 83 (175 → 71) |
| A fire | 3.90 → 2.10 ms (−46%) | 3.02 → 1.27 MB (−58%) | 286 → 139 (172 → 94) |
| E dense | 4.30 → 1.80 ms (−58%) | 3.67 → 0.95 MB (−74%) | 358 → 120 (200 → 89) |
| E super | 3.40 → 1.40 ms (−59%) | 2.63 → 0.69 MB (−74%) | 286 → 87 (173 → 82) |
| E fire, CPU throttled 4×, 2 reps | 13.6 → 6.1 ms (−55%) | 2.43 → 0.65 MB (−73%) | 303 → 83 (697 → 244) |

Sources: `raw/bench/gfxcache-*.txt`; allocation by function in `raw/alloc/E-fire-gfxcache.txt`.

- **What remains** with the cache: 0.67 MB/frame, 69% of it stroke batching (`batchLine` and `batchStrokePath`). Their join geometry depends on the live transform matrix, so it is not cacheable without changing the calls Phaser makes. A later stage could cache it in object space, but only with the same byte-identical GL proof.
- **Why it is a prototype:** integrating it replaces `Phaser.GameObjects.Graphics.prototype.renderWebGL`, a global engine modification. The brief requires separate approval for that (§9, decision 3).

## 3. Computational budget (container, E fire unless stated)

Absolute times in this container vary by about 20% between bench sessions; for example, E fire's baseline render p50 read 2.9, 3.4 and 3.5 ms in three sessions. Within a session the arms are interleaved, so the A/B deltas are sound. The absolute rows are orders of magnitude only.

| quantity | baseline (R1-equivalent build, flag off) | source |
|---|---|---|
| main thread, update (Phaser prestep → poststep) | p50 0.8–0.9 ms | `raw/bench/*.txt` |
| main thread, render (poststep → postrender, including SwiftShader) | p50 2.9–3.5 ms; 13.6 ms with the CPU throttled 4× | `raw/bench/*.txt` |
| allocation (churn, not retention) | 2.42 MB/frame (GC trace); 2.56 MB/frame sampled. 97.5% Phaser, 94.6% the Graphics path, 1.2% game code | `raw/bench/`, `raw/alloc/E-fire-base.txt` |
| garbage collection | about 300 minor GCs per 1k frames (one every 3.3 frames); 158–192 ms of pause per 1k frames; no major GC in a 600-frame run | `raw/bench/*.txt` |
| WebGL | 182 calls per frame (A 188, E boss 225); 1.46 texture uploads per frame, about 1.0 of which is the hp readout | `raw/gates/` |
| Web Audio (per second of game time) | 199.6 nodes (A fire 51.6, E super 237.1); 40.5 sources; 3.9 sounding at once on average; no unstopped source | `raw/audio/census.txt` |
| restart retention | listener growth +9 (A) / +10 (E) per restart; heap +0.17 (A) / +0.33 (E) MB per restart | `raw/lifecycle-lc31.txt` |

What each candidate takes off that budget (container):
- **`gfxCache`:** render about −2 ms per frame (−46 to −59%); allocation −1.8 MB per frame (−58 to −74%); minor GCs −70%.
- **`hudtext`:** update about −0.2 ms per frame; one texture upload per frame.
- **`lc31`:** listener growth to 0 (A) / +1 (E).
- **`perf=2`:** adds no measurable cost.

At a 4× CPU throttle, which is an indication and not a phone model, update plus render goes from 18.5 ms to 10.3 ms per frame with `gfxCache`. That is the difference between missing and holding a 16.7 ms frame.

## 4. Testing infrastructure

### 4.1 The scope ledger and tier 1

- `tests/scope-ledger.mjs` is the single authority on what may have changed under `src/` since the last closed phase (`feaca08`).
- **Historical claims.** Each one keeps its exact range, closed at `feaca08`, so it stays true forever.
- **The open phase is pinned byte for byte.** Each edited file is pinned by the sha256 of its whole content (`tests/scope-pins.json`, version 2).
- **Files that can never be pinned:**
  - `NEVER_PIN` (entities, config, data, `main.js`, the B2 package);
  - `FROZEN_LIVE`: the union of the frozen lists the B2 / P2-A suites enforced on the live tree.
- **Named exceptions.** `CANDIDATE_EXCEPTIONS` names the three formerly frozen files that carry the EFI candidates. Every run prints them (§9, decision 1).
- **Tier 1** (`node tests/scope-sections.mjs`): the scope sections of 18 phase suites, the ledger and the `Enemy.js` guard. **20/20 in about 7 s.**
- **Review.** An independent review found that ledger v1 (`7167c61`) let changes through. All of them were fixed in `c3f5b49`.
- **The self-test is now an A/B harness.** `node tests/scope-ledger-selftest.mjs` runs 16 mutants, all rejected. `--rev=61c19f1` runs the same mutants against v1's own ledger: **7 escape**. They are:
  - `/**/ code;`;
  - a `/* … */` pair switching code off;
  - a pinned line moved to another method;
  - a `git mv` out of `src/data` followed by `--pin`;
  - a frozen camera file changed and pinned;
  - a non-ASCII file pinned, then changed;
  - comment-only edits (allowed by v1's design).
- **Tier 1's own mutation mode** (`--mutants`): 7 verdicts, all right.

Sources: `raw/ledger/`.

### 4.2 Impact selection

- **What it is.** `tests/impact/` maps each suite to the `src/` functions it executes (V8 precise coverage through a preload hook; no suite edited). From that map, the selector chooses which suites a change can affect, with explicit contract owners and conservative fallbacks.
- **It is an iteration aid.** `npm run smoke` remains the release gate.
- **Review.** An independent review found five ways v1 (`0f513e2`) could miss a suite. They were fixed in `af19c8e`:
  - suites that read source text (frozen-file `git diff` lists, `readFileSync` greps, Node-side `import(new URL('../src/…'))`);
  - renames;
  - an inner function that never ran inside one that did;
  - a map built at another commit;
  - coloured diffs.
- **Self-test:** 17/17 right. `--select=0f513e2`: the 5 review cases all escape v1.
- **Not done: the coverage map is not built.** Building it means running the whole 52-suite chain under the hook, alone, for about 80 minutes or more. The brief asks for no repeated full-chain marathons. The map is only useful once the HUMAN wants the selector, so it is decision 4 in §9: `node tests/impact/collect.mjs`.

Sources: `raw/impact/`.

### 4.3 Sim conversion pilot, with mutation proof

`tests/lab/pilot-restart-sim.mjs` re-expresses `smoke-restart`'s listener contract on the deterministic stepped lab.

`tests/lab/mutant-hook.mjs` plants a named behavioural mutant into an **unedited** suite. This one adds a stale `enemy-hit` handler at each registration.

| | plain | mutant `stale-enemy-hit` | wall time |
|---|---|---|---|
| original `smoke-restart` (unedited) | PASS 16/16 | FAIL 1/16: enemy-hit handlers 2 → 6 | 138 s / 116 s |
| sim conversion | PASS 11/11 | FAIL 1/11: enemy-hit handlers 2 → 6 | 23.6 s / 25.9 s |

- **Coverage of the conversion:** 11 of the original's 16 checks. Kill scoring and the three medal-after-restart checks remain only in the original, which is unchanged and is still the gate.
- **Speed:** 5.8× faster than the original on this check.

Source: `raw/pilot-restart/`.

### 4.4 The lab's judges, and the harness defect they exposed

- **The defect.** The stepped harness advanced Phaser's step but not `game.loop`. Two things followed:
  - `loop.delta` kept the smoothing of the title screen's real frames;
  - the `WeaponPickup` magnet integrated that value, so a fight's outcome depended on how long the title had run.
- **The fix** (`519de02`) advances `game.loop` every step. A title wait of 0 ms and one of 4000 ms now give bit-identical runs.
- **The same latent hazard** exists in `diag-perf0` and the stepped B-series parity suites. They are noted in `CORRECTIONS.md` §B and not changed: they are gates, and changing them was not authorized.

Sources: `raw/render-variance/`.

### 4.5 The closing full run

`npm run smoke` at `fada6c4` (`src/` identical to the final commit), alone, 67m03s: **44/52, NOT green.** Under the standing rule a failure is a regression only if it fails standalone and does not fail on the previous build. By that rule none is caused by EFI. No `run-all` suite sets `?eng=` or `?perf=`.

| failure | classification |
|---|---|
| pathing | passes standalone (load) |
| vanguard-front | passes standalone; known intermittent on HEAD and `d3925da` (B2-R10) |
| champion, captain-visual, captain-closeout, champion-placement | fail standalone **and on `feaca08`**, at the same checks: inherited |
| arcgrenade | intermittent on both builds (HEAD 3 of 5 runs pass, `feaca08` 1 of 4). A probe shows the check counts every hazard in the room, and the extra live one is always the grenade of the second, `?champdbg=1`-injected Captain, never the dead Captain's own (12 of 12 probes) |
| captel | fails on both builds (HEAD 0 of 5, `feaca08` 1 of 4), at the same two checks recorded on `2ee948c` and in B2-R3 |

- **Server note.** The full run's dev server predated the 12:02 `src/` review fixes and had not been restarted. That breaks a CLAUDE.md rule. Every rerun used a fresh server, and the same suites failed there.
- **Proposal, not made.** Scoping `smoke-arcgrenade`'s count to the dead Captain's own grenade would make that check deterministic. Changing a gate is outside this authorization.

Sources: `raw/run-all-closing.txt`, `raw/run-all-reruns/` (HEAD and `feaca08` logs, interleaved repeats, the probe).

## 5. Performance tooling and handset links

### 5.1 The recorder

`?perf=1` shows a small text overlay outside the canvas: `pointer-events: none`, refreshed twice a second.
`?perf=2` records without the overlay.

What it records:
- frame interval;
- update and render CPU time;
- draw calls and texture uploads per frame;
- live audio nodes per second;
- JS heap, where the browser exposes it;
- each frame over 33.4 ms, with its game context: room, wave phase, live enemies, boss.

How it stays bounded and inert:
- fixed histograms and rings; no network, no storage;
- `window.__crixPerf.report()` returns JSON;
- with the flag absent, nothing exists;
- it never touches `Math.random`, game events or input.

Limitations:
- **No threshold.** It reports what it measures.
- **The overlay is a DOM layer.** A mobile compositor may treat the page differently with it, so compare builds with `?perf=1` in both arms.
- **Reading the report on a phone.** The JSON needs remote debugging (Safari Web Inspector or Chrome `chrome://inspect`); otherwise read the overlay.

### 5.2 Links for the HUMAN's handset A/B

These work only once `FRIX` contains this branch's commits. **This initiative did not move `FRIX`.** Deploying is the HUMAN's call: fast-forward `FRIX` to the canonical development branch, then let `deploy.yml` run.

| | baseline arm | candidate arm |
|---|---|---|
| R1 default | `https://xletof.github.io/crix/?perf=1` | `https://xletof.github.io/crix/?eng=lc31,hudtext&perf=1` |
| B2-R10 package | `…/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1&b0=R10&perf=1` | the same `&eng=lc31,hudtext&perf=1` |

Protocol: `docs/evidence/perf-0/handset-protocol.md`.
- Same route, same duration.
- Alternate the arm order.
- Note the overlay's `frame p95 / p99`, `>33ms` count, `upd` / `ren` p95 and `uploads/f` at the same moment in each arm.

## 6. Architecture assessment

These are recommendations; none was implemented beyond the opt-in candidates.

- **Rendering.** The per-frame CPU cost is dominated by Phaser `Graphics` objects that redraw identical geometry: re-tessellation, with arcs of about 100 points and Earcut fills. Text objects whose style setters force re-renders add to it. The lossless fixes are:
  - **cache what is pure:** geometry and indices (§2.3, a prototype);
  - **stop re-issuing identical state:** `hudtext`.
  Both preserve pixels exactly. Neither needs a global renderer change in production, though the cache patches the Graphics renderer and so needs separate approval.
- **Lifecycle.** Phaser keeps scene instances alive across restarts, so anything a run subscribes to on a scene's emitter outlives the run unless the run releases it. The pattern that would close the class: one per-run disposer that each system registers into at attach and that runs at `shutdown`.
  - `lc31` applies it to the three offenders found.
  - `b2Flagship`'s destroy listener is the fourth, and it is frozen.
- **Testing.** The browser suites run at 6–20 fps and take about 72 minutes in sequence. The leverage comes from four places:
  - git-only contracts (tier 1, about 7 s);
  - deterministic sim conversions of browser checks (pilot: 5.8×);
  - mutation proof that a conversion still catches what the original catches (the mutant hook);
  - impact selection for iteration, with the full chain kept as the release gate.
- **Observability.** The handset is the only performance truth. The recorder makes a handset run produce comparable numbers without changing the game.

## 7. Failed experiments and dead ends

1. **The "render-path nondeterminism".** It looked like an effect of `hudtext`, then of `lc31`. Three hypotheses were tested and refuted:
   - fonts (all loaded);
   - an observer effect of the GL digest;
   - a rasteriser race (8/8 and 12/12 identical repeats).

   It was the harness defect in §4.4. The single-cell differences in `raw/pre-fix/` are artifacts of it. Sources: `raw/render-variance/1–9`.
2. **A wide `gfxCache` verify was discarded.** A dev-server HMR reload landed mid-run (`raw/pre-fix/verify-gfxcache-wide.TAINTED-hmr-reload.txt`). The prototype was re-verified on the production bundle.
3. **Moving `lc31` into a seam module, rejected.** That would have kept `GameScene.js`, `HUD.js` and `juice.js` byte-identical, but `juice.js`'s teardown needs closures (`restoreIfFrozen`, `endHitstop`) that a seam can only find by function name, and names are mangled in the production bundle. The candidates stay in-file, flag-gated and pinned (§9, decision 1).
4. **Ledger v1 and selector v1 had escapes**, found by independent review and fixed (§4.1, §4.2). The A/B harnesses keep that evidence reproducible.

## 8. Risks and limitations

- **Container is not handset.** SwiftShader is a CPU rasteriser on a Xeon; none of these figures predicts a phone's frame time. The upload savings (`hudtext`) and draw-path savings (`gfxCache`) are counts, which carry over; their millisecond value on a phone is unknown until measured.
- **The judges cover the measured cells only:** configurations A, B, E; the workloads listed; 600 ticks each.
- **`hudtext`:**
  - if a browser evicts a 2D canvas backing store (an Android GPU reset) and WebGL is restored, the hp readout stays blank until hp changes;
  - the shipped build would heal it on the next frame;
  - every other static Text in the game already behaves like the candidate in that case.
- **`lc31`.** Teardown order relative to Phaser's own shutdown now always matches the shipped build's first restart. Every step involved is idempotent once the scene has stopped (review: checked).
- **`gfxCache` (prototype)** has three latent constraints, all recorded in its source:
  - its own matrix stack (the game uses no Graphics save/restore);
  - a copy of `MultiPipeline.batchFillPath` (no other pipeline is used);
  - a per-render compare and copy of the command buffer on dynamic Graphics.
- **Recorder.** The `perf=1` overlay is a DOM layer; see §5.1.
- **Scope ledger.** The three `CANDIDATE_EXCEPTIONS` allow pinned code in formerly frozen files. The pins are exact, but the allowance is new (§9, decision 1).
- **Impact selection** without a built map selects nothing useful, and coverage is a single nondeterministic run. The fallbacks select everything when in doubt. The coverage hook has three blind spots, each left to the fallbacks or the owner lists:
  - it does not instrument web workers (`b2ThunderWorker`: covered by the B2 owner rule and the unmapped-file fallback);
  - it does not instrument pop-up pages;
  - a suite that calls `process.exit` without closing its browser loses up to 2 s of coverage.
- **Pilot conversion:** 11 of 16 checks.
- **Retained heap across restarts:** 0.15–0.33 MB per restart, unexplained (§2.2).

## 9. Decisions for the HUMAN

1. **Accept or refuse the candidate exceptions.**
   - What is at stake: `GameScene.js`, `HUD.js` and `juice.js` were held byte-identical by the B2 / P2-A suites on the live tree. They now carry pinned, flag-gated EFI code: `lc31` and `hudtext`. Flag off, they are proven identical to `feaca08`.
   - To refuse: these three files differ from `feaca08` only by the candidates, so restore them: `git checkout feaca08 -- src/scenes/GameScene.js src/systems/HUD.js src/systems/juice.js`. Then drop `lc31` and `hudtext` from `KNOWN` in `src/systems/engFlags.js`, empty `CANDIDATE_EXCEPTIONS`, and run `node tests/scope-ledger.mjs --pin`.
   - The recorder (`perfRecorder.js` and its one `BootScene` line) is independent of this decision.
2. **Handset A/B.** Deploy (fast-forward `FRIX`), then run the §5.2 links on the iPhone 12 and Galaxy A08. Only a handset verdict can make either candidate more than container-validated.
3. **`gfxCache`.** Integrating it, even behind `?eng=gfx`, patches Phaser's Graphics renderer, which needs separate approval under the brief. The evidence is in §2.3.
4. **Impact selection.** Build the coverage map (about 80 minutes or more, alone, a full-chain run) and adopt the selector as an iteration aid.
5. **The doctrine proposal.** Adopt it or leave it (`design-doctrine.md` § Outcome-driven method).
6. **Register #31's heap half.** Investigate the restart heap slope further, or accept it.

## 10. Reproduce

Servers:
- **:4173** — a production build: `npm run build && npx vite preview --port 4173`.
- **:4174** — a `feaca08` build, for flag-off comparisons: `git worktree add /tmp/base feaca08 && (cd /tmp/base && npm ci && npx vite build --outDir /tmp/dist-base)`, then `npx vite preview --port 4174 --outDir /tmp/dist-base`.
- **:5173** — the dev server, needed for `alloc-profile` and the browser suites.

Run each block from the repository root.

```bash
node tests/scope-sections.mjs
node tests/scope-sections.mjs --mutants
node tests/scope-ledger-selftest.mjs
node tests/scope-ledger-selftest.mjs --rev=61c19f1
node tests/impact/select-selftest.mjs
node tests/impact/select-selftest.mjs --select=0f513e2
```

```bash
V="node tests/lab/verify-candidate.mjs --ticks=600 --pixels --base=http://localhost:4173/"
$V --vs-base=http://localhost:4174/ --cfg=A,B,E --work=fire,super,restart
$V --flag=eng=lc31 --cfg=A,B,E --work=restart
$V --flag=eng=hudtext --judges=state,px --cfg=A,B,E --work=regen,fire,restart
$V --flag=perf=2 --cfg=A,E --work=fire
$V --proto=gfxCache --cfg=A,E --work=fire,super,boss,dense,restart,regen,melee
$V --proto=gfxCache --cfg=A --work=fire --mutants=stale,alpha,droptri,eps
```

```bash
node tests/lab/lifecycle.mjs --flag=eng=lc31 --base=http://localhost:4173/
node tests/lab/pilot-restart-sim.mjs
node tests/lab/pilot-restart-sim.mjs --mutant=stale-enemy-hit
CRIX_MUTANT=stale-enemy-hit node --import ./tests/lab/mutant-hook.mjs tests/smoke-restart.mjs
```
