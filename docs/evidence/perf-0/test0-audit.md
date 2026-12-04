# TEST-0 — testing-infrastructure audit (HANDOVER register #30)

Audit only. No suite, assertion, threshold or frozen contract was changed, and no suite was re-run for this audit:
every timing below comes from logs already in the repository (`docs/evidence/b2-r10/run-all.txt`,
`docs/evidence/b2-r10/README.md` "Harness timings", `docs/evidence/b2-r10/suites/`), plus a static scan of
`tests/*.mjs` (`test0-runall-attribution.csv` in this folder).

## 1. What the last cycle cost (B2-R10, from its own logs)

| stage | wall time | source |
|---|---|---|
| covering chain: 17 suites + films, sequential | ~1h43m (08:49–10:32) | b2-r10 README |
| `run-all`: 52 suites, sequential | 71m52s summed (4,312 s) | `run-all.txt` |
| classifying 3 intermittent failures (standalone reruns, HEAD vs `d3925da`) | ~45 min | b2-r10 README |
| **the change being verified** | 2 source files, +30/−6 lines, reachable only behind `&b2ud=1` | b2-r10 README |

## 2. Where `run-all` spends its time

`test0-runall-attribution.csv` joins each suite's logged seconds with a static scan of its file.

- **The time is concentrated.** The 10 slowest suites take 2,240 s, 52% of the run. In order: champion-placement
  462 s (it also FAILS, inherited), captain 248, captain-state 229, harrower 216, encdbg 207, vanguard-screen 205,
  music-tiers 191, champion 176, captel 159, vanguard-front 147 (intermittent).
- **The time is real-time game play, not fixed sleeps.** Across the 52 suites, the scan finds 194 literal
  `waitForTimeout` calls totalling 422 s, about 10% of the run. Most of the rest is in-page polling: loops of
  `await wait(100)` until a game condition holds, capped at 20 s, while the game runs on its own rAF loop at
  the harness's 6–20 fps. Examples in `smoke-champion-placement.mjs`: `poll(() => gs._wavePhase === 'clearing')`,
  `while (!c && Date.now() - t0 < 20000)`, `gs._startWave(w); await wait(300)`.
- **Only 1 of the 52 `run-all` suites steps the game by hand.** The other 51 render every frame they wait through.
  The cost of that render is measured in PERF-0: in this container about 85% of a rendered frame's wall time is
  spent blocked on SwiftShader, the software rasteriser (`README.md` §4.1). Any check that does not look at pixels
  pays that render anyway.
- **Each suite launches its own Chromium and boots the game from the title.** That is 52 launches and 52
  cold boots. A production-bundle boot to the title measured 5–8 s here. The dev server's unbundled modules are
  slower, and slower again under load.
- **The B2 revision suites already use the fast path.** Every one of the 15 `smoke-b0…b2r10` suites uses
  `game.headlessStep` (update only, no render) for its seeded parity fights, one browser, and a fresh context per
  boot. Their cost comes from the number of boots and of 1500-tick fights. For example `smoke-b2r4`, the
  slowest at 16m11s, has 25 `boot(` sites and four 1500-tick parity fights across configurations, plus its
  rendered sections.

## 3. Coverage overlap across the B2 revision suites

The section headers of the 15 B2 suites and `smoke-fx-p2a3` (from `docs/evidence/b2-r10/suites/*.txt`) show the
same contracts proved again in every round:

| contract | suites that re-prove it each round |
|---|---|
| flag parsing / absence (`§0 flags`) | 15 of 15 |
| frozen-file scope (`scope` / `frozen files`, git byte-identity) | 15 of 15 |
| restarts leave no duplicate handlers | 13 |
| gameplay parity: one config = another, tick for tick, 1500 ticks | at least 10 (b0, b1, b2, b2c, b2t, b2r, b2r2–r4 "pixels only: the same fight", b2r5–r10 "gameplay parity") |
| per-frame cost section | 8 |
| playtest links as shipped | 8 |
| the tracer invariant under the skin | 6 (b2c, b2t, b2r, b2r2, b2r3, b2r4) |
| audio-RNG isolation | 4 |

- **Superseded candidates are re-verified every round.** `smoke-b2t` (TEMPER), `smoke-b2r` (REACTOR OVERLOAD),
  `smoke-b2r2` and `smoke-b2r3` protect flags the HUMAN superseded. They still pass, which shows the old links
  are untouched. But each round pays their full 1500-tick fights again for code the round could not reach. The
  R10 chain ran all of them for a change confined to `installB2Super`.
- **Parity checks re-prove each other transitively.** R4 = B2-B, R5 = R4, …, R10 = R9, each against fresh seeded
  fights. After a round's own parity holds, the earlier rungs add evidence only if the code they cover changed,
  and the scope sections already prove it did not.

## 4. Reliability: what the current failures are

Using the B2-R10 classification, not a new run:

| class | suites | evidence |
|---|---|---|
| inherited failure (fails on older builds the same way) | champion-placement, captain-closeout; nemesis ("VOLATILE damages the player…", failing in eleven earlier logs) | register #9; b2-r10 README |
| intermittent on HEAD **and** on `d3925da` | vanguard-front (opening lanes), readability (different check each failure) | `run-all-reruns/` |
| passes standalone, failed under the chain | captain-step | b2-r10 README |
| float-residue contract fragility | smoke-b2r8 "R7 vs R8 kits" (64/65 in chain, 65/65 standalone) | below |

**The B2-R8 residue check.** It is reviewed here as a contract, and was not modified.
`tests/smoke-b2r8.mjs` ~l.460–488 renders the R7 kit twice and the R8 kit once on OfflineAudioContexts in fresh
pages. It then requires `R7vsR8 <= -100 dB` **and** `R7vsR8 <= R7vsR7 + 3 dB` in the pre-release windows.
- The second clause compares against a **single draw of float-level noise**. In the failing chain, the reference
  came out at −217.3 dB and the measurement at −204.3 dB. Both are about 100 dB below the absolute bound the
  check also enforces, and 13 dB apart at a level where the comment itself says the kit path "is not
  bit-reproducible between pages".
- So the check can fail when the reference draw happens to be very small, with nothing wrong in the audio.
- A sounder contract would compare against a reference distribution (for example the maximum of N R7-vs-R7
  pairs) or keep only the absolute floor. **Proposal only: changing this check needs the HUMAN's approval, and
  it is not done here.**

**Harness facts worth keeping in mind:**
- Same-seed runs are not tick-identical once live audio runs. PERF-0 measured the same cell twice and got 17
  vs 21 peak enemies. The B2-R5 notes already record that the music loop draws `Math.random`.
- `chromium-1194` is still hard-coded in many rigs while this container ships 1243 (register #20).

## 5. Architecture alternatives (investigated, not implemented)

| alternative | what it buys | what it must preserve / prove | risk |
|---|---|---|---|
| **Node-only contract tests** for pure modules: flag parsing (`debug.js` parsers), registries (`encounters`, `upgrades`, `bossMoves` schema), audio kit renders on an OfflineAudioContext polyfill or a single shared page | seconds instead of a boot per check | parity with the in-browser result for each contract moved; a module that touches Phaser or `window` stays in the browser | low; adds a runner, no new framework is needed (`node --test` is built in) |
| **`headlessStep` as the default for non-visual run-all checks** (wave pacing, placement, AI state, lifecycle) | removes the rasteriser from ~85% of frame wall time and lets the sim run faster than real time | rendered and lifecycle assertions stay rendered. Each converted check is A/B'd: same verdict on the current build and on a build with the bug it guards (testing.md rule 2) | medium: some suites rely on rAF timing semantics (`delta` clamps, timers); conversion is per check, never wholesale |
| **One browser, fresh context per suite** (shared launcher) | saves ~52 Chromium launches | contexts isolate storage and pages; module singletons live per page, so they are isolated too | low |
| **Dependency-based selection**: a map from `src/` file to the suites that load it (statically: import graph; dynamically: the module URLs a suite's pages fetched) | a change in `b2Super.js` would select the B2 suites that load it plus the scope guards, not all 52 run-all suites (none of which reach it) | the map is generated, not hand-written; a closure gate still runs the full suite | low–medium |
| **Retire superseded-candidate suites from the per-round chain** (b2t, b2r, b2r2, b2r3), still run at closure gates | about 30+ min per round (b2r2/b2r3 alone ~12m25s + …) | their scope sections already prove their code is byte-identical; a source-scope guard on the files they cover keeps the protection | low — but which suites are "retired from the per-round chain" is a HUMAN decision (no test is removed) |
| **Watchdog + progress** in `run-all` (per-suite timeout, PID cleanup, timestamps) | no hung chain; per-suite wall times recorded automatically for the next audit | none (harness only) | low |
| **Parallelism** | probably **none** on this container | it has 4 cores, and one rendered suite already drives Chromium to ~295% CPU (the R10 report). Parallel rendered suites would slow each other and add the load-sensitive failures the harness already shows. Only headless or Node-only tiers could run in parallel, after their isolation is proven | high for rendered suites |

## 6. Proposed tiered verification (for HUMAN decision)

1. **Tier 1 — fast contracts (seconds, every edit):** flag parsing, registries, frozen-file byte-identity
   (`git diff --quiet <ref> -- <files>`), audio kit renders. Node-only where possible, otherwise one shared page.
2. **Tier 2 — targeted runtime (minutes, per change):** the suites selected by the dependency map for the files
   touched, with `headlessStep` parity fights.
3. **Tier 3 — impact covering (per candidate delivery):** the current revision's suite, plus the suites of
   systems the change can reach. Superseded rungs are covered by their scope guard instead of their fights.
4. **Tier 4 — full regression (closure gates, high-risk integrations):** the complete `run-all` plus every
   historical suite, unchanged, exactly as today.

**Coverage preservation:**
- No suite or assertion is removed. Tier 4 is today's full chain.
- Tiers 1–3 change *when* a check runs, never *what* it asserts.
- A check moved from a rendered real-time run to `headlessStep` or Node needs, before the move:
  - an A/B on the current build and on a build with the bug it guards;
  - proof that its rendered twin still runs in Tier 4.

## 7. Next bounded experiments (proposed, not run)

1. Generate the src→suite map from the module URLs each suite's pages load (one instrumented `run-all`, ~72 min,
   or statically from imports in minutes). Expected evidence: for the R10 change, how many of the 52 suites
   actually load `b2Super.js`. The R10 README already says none of the run-all suites reaches it.
2. Convert one slow non-visual suite (candidate: `smoke-champion-placement` §7, wave placement) to
   `headlessStep` in a copy. A/B it against the current build and against a deliberately broken placement, and
   record the speed-up. This changes no existing file.
3. Measure the boot cost per suite: dev server vs production bundle, cold vs warm HTTP cache.
