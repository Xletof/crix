# EFI-2: Integration, Performance Recovery and Engineering Readiness. Executive report

**Status: accepted for opt-in device evaluation (HUMAN, 2026-12-12) and deployed to `FRIX` for physical
evaluation.** The deployed commit and the Pages run are in `HANDOVER.md` §0; the deployment check is in
`raw/deploy/`.

- Nothing was promoted to a default: R1 is what a link without flags plays.
- Handset results: `handset-results.md`. The HUMAN closed the round on 2026-12-28 without a verdict on the candidate;
  no approval is claimed.
- B3 was not started.

The integrated candidate is opt-in: the B2-R10 link + `&eng=efi2,b2td`.

**No EFI regression was established.** With no `?eng` and no `?perf`, the final source behaves identically to EFI's
close (`91cc253`) and to `SCOPE_END` (`feaca08`, B2-R10 as approved). That holds on game state, the WebGL call stream
and pixels:

- configs A and E × fire, super and restart;
- the HUMAN's eight historical comparison configurations.

These are lab findings on desktop Chromium with software GL. They are not a proof of absence, and not a handset
result.

## What the candidate is

| Token | What it changes | Frozen files touched (opt-in only) |
|---|---|---|
| `gfx` | Caches each `Graphics` object's tessellated geometry once its command buffer has stayed the same across a frame boundary. Falls back to Phaser's renderer for anything it does not recognise. | none (a renderer-level wrapper in `src/systems/gfxCache.js`) |
| `hudtext` | The HP readout re-uploads its texture only when it changes: colour, a late font, a face-set change, or a WebGL restore. | `HUD.js` |
| `lc31` | Restarts no longer accumulate listeners (register #31). | `GameScene.js`, `juice.js`, `HUD.js` |
| `efi2` | The fixed package: `lc31` + `hudtext` + `gfx`. | |
| `b2td` | B2's teardown subscription no longer accumulates across restarts. A separate exception to frozen B2 source, with its own commit (`0870d6a`) and evidence. | `b2Flagship.js` |
| `perf=1` / `perf=2` | The recorder: overlay or silent. Play, then Pause or game over, then Export JSON; Share, with a download fallback. | none |

Final source: `7c21830`. Every later commit changes only tests, the lab and documents. The manifest is in
`manifest.md`.

## Measured (`findings.md`; raw files in `raw/`)

### Equivalence

| Configuration | Result |
|---|---|
| Candidate `efi2,b2td` | EQUIVALENT to the shipped game on state and pixels in every cell run: A, E × fire, late, super, restart; the 1200-tick lifecycle `cycle`; 9 historical configurations; the exact handset links. |
| gfx alone | Also identical on the GL stream: A, E × fire, super, restart, boss, melee, dense and late. |
| The recorder (`perf=1`, `perf=2`) | EQUIVALENT on all three judges. |

### Mutation

The equivalence judges were shown to catch real defects:

| Target | Result |
|---|---|
| gfx source mutants | 8 of 10 REJECTED; the 2 equivalent ones are declared and not counted as coverage |
| hudtext edge-case mutants | 3, each REJECTED where its signal matters |
| recorder mutants | 15 of 15 REJECTED |

### Cost

CPU time per frame in the lab, interleaved runs, never summed:

| Measure | Result |
|---|---|
| Frame time, update + render, median | −43% to −55% across the A and E workloads; −52% with the CPU throttled ×4 |
| Allocation per frame | −53% to −82% |
| Minor GCs, sustained run | 191 → 47 per 1000 frames |
| Texture uploads | −1 per frame (hudtext) |
| Cold-start uploads | 75 → 15 |
| Draw calls and vertex bytes | unchanged |
| Same-build noise floor | up to about 9% |

### Memory

Over 30 quiesced restarts, V8 growth per restart:

| Config | Off | `efi2,b2td` |
|---|---|---|
| A (second half of the run) | 0.029 MB | 0.012 MB |
| E (whole run) | 0.129 MB | 0.056 MB |

- **What remains:** V8 compiled code. Game-object retention per restart is gone with the package.
- **Flat in every arm:** DOM nodes, listeners, Blink and backing stores.
- **Per room:** the text shaper's cache still grows. No token addresses that.

### Recorder

- 36 of 36 checks.
- Its overhead is not measurable in the lab.
- It reports which tokens a session ran with (`meta.eng`).

### Integration gate (`npm run smoke`, `raw/w7/run-all.txt`)

**45 of 52, NOT green.** EFI's closing gate was 44 of 52. None of the 7 failures is caused by EFI-2.

| Suite | Full run | Standalone, final source (`raw/w7/run-all-failures-standalone.txt`) | Previous builds (`raw/w7/run-all-failures-previous-builds.txt`) |
|---|---|---|---|
| `boss-moves` | FAIL | FAIL 2 of 3, a different check each time | FAIL on `feaca08` (3 of 3) and `91cc253` (2 of 3) |
| `champion` | FAIL | crash (known) | crashes on `feaca08` too (EFI); retirement proposed |
| `flight` | FAIL | FAIL 3 of 3 | FAIL 3 of 3 on both |
| `pathing` | FAIL | FAIL 3 of 3 | FAIL 3 of 3 on both |
| `vader` (the power cut) | FAIL | FAIL 3 of 3 | FAIL 3 of 3 on both |
| `captain-rifle` | FAIL | PASS 3 of 3 | not needed (register #17) |
| `arcgrenade` (room sweep) | FAIL | FAIL 1 of 5, then PASS 8 of 8 | a defective check: it counted the room's population, which the `champdbg` wave Captain changes on his own cooldown. Repaired under §7B like the death check (`tests.md` §B). v2.2, after two reviews (§8, §8b) and AB7–AB9: PASS ×5, all three contract mutants FAIL including in the forced order that let v2 escape, a forced legitimate throw passes where the old count reads 1 (`raw/w5/ab8`, `ab9`) |

The suite files of the four that fail everywhere are unchanged since both previous builds. At EFI's close,
`pathing` passed standalone; today it fails on every build tested. Whatever changed is not in the source EFI-2 changed.

## Testing (`tests.md`)

- **Repairs:** seven assertions in five suites. Each repaired assertion was shown to pass on the game and fail on
  a mutant of its contract.
  - Two first-version repairs that a mutant escaped were found by review and fixed.
  - The seventh is arcgrenade's room-sweep check, repaired after the integration gate. It counted the room's
    population, and a forced throw after the sweep reproduces the old false failure on demand. Its first two
    repairs each let a residual made by the sweep pass (review §8, AB7); v2.2 catches all three contract mutants.
- **Classified, unchanged:** four further suites.
- **Pilot:** the restart pilot covers all 16 `smoke-restart` checks in 19 s, against 93 s.
- **Ledger:** v4 rejects every way a re-pin could widen a frozen-file exception that the self-test tries.
- **Impact map (§E):**
  - Built from 2 merged coverage runs of the 52 run-all suites; 100% of executed functions are located. The first
    map selected everything (`failed-experiments.md` 17).
  - Planted defects: 7 of 7 caught by coverage, mean selection 26 of 59 min.
  - History: the 9 misses are oracle artefacts, and the saving is small because most past changes were top-level
    data or constants.
  - Coverage is a sample: two runs of the same source disagreed on 20% of spans, and every selection says so.
- **The four-tier workflow (§F):**

  | Tier | What it runs | Time |
  |---|---|---|
  | 1 | contracts | 6.9 s |
  | 2 | sims and lab screens | 19 s to a few minutes |
  | 3 | the selector | 0.1 s, plus the suites it selects |
  | 4 | `npm run smoke` | 54 min |

  Then the HUMAN handset verdict. Nothing was demoted; which tier gates what is the HUMAN's call.

## Reviews (`reviews.md`)

Independent read-only reviewers covered:

- the gfx cache;
- memory and lifecycle;
- the recorder;
- the ledger;
- the test repairs;
- the impact map;
- integrated behaviour.

Every finding has a disposition.

- No integrated-behaviour finding was a BLOCKER or MAJOR.
- Earlier reviews found BLOCKERs and MAJORs, which were fixed before integration.
- The impact-map review found 3 MAJORs: one coverage run is a sample, the savings were overstated, and non-src
  drift went unnoticed. All three were fixed with self-test cases (`reviews.md` §7).
- The arcgrenade room-sweep repair, made after the integration gate, has two reviews of its own (`reviews.md` §8, §8b).

## What failed or was corrected (`failed-experiments.md`)

The 17 entries include:

- the `late` workload that was silently the `fire` workload;
- the quiesce claim that held only on config A;
- the first coverage map, which selected every suite for every change.

Each is kept with how it was found.

## HUMAN decisions (`decisions.md`, recorded 2026-12-12)

- Accepted for opt-in device evaluation: `gfx`, `hudtext`, `lc31` and the separate `b2td` correction. Deployed to
  `FRIX` for physical evaluation; not promoted.
- The widened HUD.js exception: accepted for its reviewed font and WebGL-restoration behaviour only.
- The seven test-assertion repairs and the four-tier workflow: accepted. Impact selection is an iteration aid, not a
  replacement for full release verification.
- The official full-suite result stays 45/52 with its classification; the later arcgrenade repair is validated
  separately. No blanket green.
- Retirement of `smoke-champion`: deferred. Default promotion: not authorized.
- Handset round closed by the HUMAN (2026-12-28), no verdict given. What it left unmeasured: `handset-results.md`.

## Measured vs hypothesis

Everything above "Hypotheses" in `findings.md` was measured, and each figure names its file. The handset gain, the
levelling-off of compiled-code growth and the bound on the text-shaper cache are hypotheses (`findings.md` §9).
