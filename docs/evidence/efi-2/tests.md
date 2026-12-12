# EFI-2 test architecture: repairs, conversions, governance, impact map, the four-tier workflow

Brief §7. Every repaired assertion keeps its contract and is shown, on identity-checked builds, to pass on the
game and fail on a source mutant that breaks that contract. Where the old file passed on that mutant, it is shown
too: a check that passes on the bug was decoration. Nothing was deleted, skipped or quarantined. `npm run smoke`,
the phase suites and the HUMAN handset verdict remain the release gates.

## A. Older tools and the lab timing fixes

The lab's timing fixes (EFI): Phaser ≥ 3.60 advances every tween from `Date.now()`, `game.step()` does not
advance `game.loop`, a Title left running contaminates the first frames, and a headless step skips the camera's
`preRender`.

Survey of `run-all` (EFI-2 W5; `docs/engineering/testing.md`, "Where the three clocks still leak"):
- Only `smoke-captain-closeout` steps the loop by hand. It pinned neither `Date.now` nor `game.loop`, so the tweened
  objects around the step (glyphs, intent signs) ran at the host's wall-clock speed. **Migrated**: `Date.now`
  continues from the real clock and advances exactly one frame per step, and `game.loop` advances with it; both are
  restored when the loop wakes. This is hygiene. The step's own objects run on the Captain's `_clock`, and the
  step-FX check's intermittency had another cause, an unprotected player (§B; review finding 2).
- The B-series parity suites (`smoke-b0` … `smoke-b2r10`, `smoke-bulwark`, `smoke-gait-v2`, `smoke-move-v2`, the
  roster smokes) and the `diag-*` / `shot-*` rigs that step pin `Date.now` but do not advance `game.loop`. They
  compare two arms under the same harness, so their verdicts stay internally consistent. **Not changed**: they are
  the gates of frozen systems, and their recorded evidence stays reproducible as it is.

Original evidence is preserved: every repaired file's previous version is in `raw/w5/old/`, and the A/B runs
below executed those old files against the same builds.

## B. Repairs and classifications

Every A/B ran through `tests/exp/suite-mutant.mjs`. Each arm, the unpatched one included, runs on a private copy
of the tree, served by an identity-checked dev server.

| Suite | Defect in the assertion (a false failure on correct builds, or a pass on the bug; mechanism) | Repair | Game | Mutant (contract broken) | Old file on the mutant |
|---|---|---|---|---|---|
| `smoke-arcgrenade` §2(a) | counted every live hazard in the room, so another Captain's legitimate field failed it (intermittent on both builds), and a Captain whose death cleared every hazard passed it | follows the dead Captain's own grenade; §2(a2) with two Captains (victim's field gone, bystander's live); after review: hazards made at his death that no living actor owns must be zero | PASS 17 ×3 | `captain-keeps-field` FAIL (2); `captain-sweeps-all` FAIL (1); `captain-death-orphan` FAIL (2) | `captain-sweeps-all` **PASS** (old file); `captain-death-orphan` **PASS** (first repair, v1) |
| `smoke-arcgrenade` §2(b) room sweep (2026-12-12; v2.2 a0498df) | counted every live hazard 120 ms after `clearHazards`, so the `champdbg` wave Captain's new grenade, thrown on his own cooldown in that window, failed a correct game (2 of 20 runs; the same defect class as §2(a)) | everything live BEFORE the sweep, his field included, must be dead after it; the list must be empty the instant the synchronous sweep returns, before any tick; a hazard born later, read after at least 3 game ticks, passes only as a living bystander's own current throw (`owner._nade === h`), and every one is named. v1 (3f78bde) and v2 (20d7c3a) each let a residual made by the sweep pass (review §8; `failed-experiments.md` 18) | PASS 17 ×5 (`raw/w5/ab9`; v2.1 ×5 in `ab8`), and ×2 with the wave Captain's grenade forced first on the list | `sweep-skips-nades`, `sweep-spawns-residual` and `sweep-defers-residual` all FAIL; with his grenade forced first (the order that let v2 escape) both residual mutants FAIL ×2 | the 91cc253 file FAILS the residual mutants too; v1 PASSES `sweep-spawns-residual` (AB7, the escape review found); v2 PASSED it in AB7 and FAILED it in AB8, depending on list order, and with his grenade forced first v2 PASSES both residual mutants ×2 (AB9: the escape on demand). A forced legitimate throw after the sweep: v2.1 PASS ×2, the old count reads 1 |
| `smoke-captain-visual` | since tactical step v6 (`4ec5931`) a non-moving state plays idle, so 'advance' gave idle whenever he stood still at that instant (intermittent on both builds); and frame 1 cannot tell a kept pose from a restarted cycle | the advancing velocity the state means; cycle set mid-way (frame 4); `beforeIdx > 1` asserted | PASS 17 | `captain-swap-restart` FAIL (#4 → #1) | **PASS** (escape) |
| `smoke-captain-closeout` tick | read `hp0 − hp` on a player the injected Captain had often already killed (hp 0), so the tick removed "0" | player put at a known state first (full hp, no shield, no i-frames); guards recorded beside the reading | PASS 61 ×5 | `nade-tick-half` FAIL (23 vs 46) | FAIL (caught) |
| `smoke-captain-closeout` step FX | counted every reaction object he owns, so what the AI did after the step could fail it; the player was unprotected, and a death froze his state clock until the 60-frame budget ran out | step objects = step roles OR images from his own sheet, alive in the scene (the first repair's role filter let the trace `hint` leak, review finding 1); player kept alive, with a precondition (alive every frame; step ended by itself; objects seen made) | PASS 61 ×5 (27 frames every rep) | `captain-trace-sticks` FAIL (3); `captain-hint-sticks` FAIL (2) | `captain-hint-sticks` **PASS** (first repair, v1: the escape the review found) |
| `smoke-captel` | a dead player's Supers are refused, so the casts silently did not happen and the count failed on most runs of both builds (HEAD 0 of 5, `feaca08` 1 of 4) | god mode from the session's start; each cast records whether the weapon accepted it, checked as a precondition | PASS 23 ×5 | `captel-one-super` FAIL | fails on the game too (2 of 22): cannot tell |
| `smoke-champion-placement` | read `_spawnQueue` after the spawner had already taken tokens (how many depended on the frame rate) | records what the spawner takes, installed before `scene.start` in the same evaluate; authored queue = taken + remaining; precondition that the recorder preceded the first spawn, asserted for every snapshot | PASS 62 ×5 | `champion-slot-early` FAIL (8 checks) | fails on the game too (5 of 60): cannot tell |

Raw: `raw/w5/ab1` … `ab5` (`ab5`: the rework after the independent review, with the first repair versions `closeout-v1.mjs` and `arcgrenade-v1.mjs` run against the new mutants) (each with its `log.txt` and the runner script), `raw/w5/arcgrenade-ab.txt`; `ab3` also ran
the closeout file unpinned (`ab3/closeout-unpinned.mjs`) beside the pinned one.

A first version of the champion-placement recorder polled for the hook after the start and lost the first token
under load. Its own new precondition failed it (`raw/w5/ab1`), and it was replaced by the in-evaluate install.

Classified, not changed:
- `smoke-champion`: exists only for the HUMAN-rejected Interdictor, and crashes in the shared Champion seam on
  `feaca08` too. **Retirement proposed** (`decisions.md`, decision 5); removing a suite is a governance decision.
- `smoke-vanguard-front` and `smoke-readability`: intermittent on HEAD and on `d3925da` (B2-R10), pass
  standalone (HANDOVER register #9 and the B2-R10 A/B repeats). Frame-rate-sensitive real-time reads. Not caused
  by any EFI or EFI-2 change; no repair attempted without a deterministic reproduction.
- `smoke-b2r8`: its residue check compares against a single float-noise draw (TEST-0 audit), a contract
  fragility. It passes 65/65 standalone. It is a gate of the frozen B2-R8 Super audio, so it is not changed.

## C. The restart pilot and conversions

`tests/lab/pilot-restart-sim.mjs` covers all 16 `smoke-restart` checks in a seeded, stepped sim (869457f):
16/16 in about 19 s, against 93 s for the browser suite (`raw/w5/pilot-restart-sim.txt`). Planted in-page
mutants, each run against BOTH the pilot and the unedited browser suite:

| Mutant | Pilot | `smoke-restart` (browser) |
|---|---|---|
| none | PASS 16 | PASS 16 |
| `stale-enemy-hit` | 1 FAIL (2 → 6 handlers) | 1 FAIL (2 → 6) |
| `double-enemy-died` | 2 FAIL | 2 FAIL (2 events; 225 vs 100) |
| `stale-medal-text` | 3 FAIL | crash (TypeError, drawImage on null; exit 1): caught |

A first `stale-medal-text`, which swallowed one reset only, was EQUIVALENT (a second guard rebuilds the Text). It
is recorded as an equivalent mutant, not counted as coverage. The browser suite stays the gate: the pilot is a
tier-2 screen.

## D. Ledger governance: a re-pin is not authorization

Ledger v3 (6e23544) and v4 (538af4d). Frozen-file exceptions live in `tests/scope-authorizations.json` as
records of the exact normalized diff, its hash, the citation and the candidates. A frozen file is accepted only
while its diff equals its record, so `--pin` cannot widen it. Rejected by the self-test (`raw/ledger/`):
- expand then re-pin; comment then re-pin; a widened hunk; a re-hashed record; a missing citation; a deleted
  file (v3; the v2 ledger at `91cc253` accepts 3 of these);
- a clean filter; `core.excludesFile`; a `-diff` attribute with a re-pin; an undeclared NEVER_PIN authorization
  (v4; 4 of these escape v3);
- a symlink. A positive control (a declared NEVER_PIN exception) is accepted and listed.

The ledger cannot authenticate a HUMAN: `--authorize` records what it is given. The header says so, and the
HUD.js widening is listed for HUMAN confirmation (`decisions.md`, decision 3).

## E. The impact map

### What it is

`tests/impact/` holds four tools.

- **`collect.mjs`** runs each of the 52 run-all suites under a V8 coverage hook (`cov-hook.mjs`). Each suite runs
  on its own identity-checked dev server, and the collector records which functions of `src/` the suite executed,
  as spans in the committed files.
- **`merge-maps.mjs`** unions maps of the same source.
- **`select.mjs`** turns a git diff into the suites to run. It explains every suite it picks and every fallback it
  takes.
- **`validate.mjs`** checks the selector against changes whose catching suite is known.

The committed map (`tests/impact/coverage-map.json`) holds **2 runs** of the final source (src `6f4e0c4455bc`):

| Measure | Value |
|---|---|
| Functions executed | 47,488 |
| Located in the committed files | 100% |
| Spans | 2,097 |
| Suites whose collection failed in either run | boss-moves, champion, vanguard-front, pathing, vader. Each is always selected for any file it touched. |

### How it was built, and what went wrong first (`failed-experiments.md` 17; `reviews.md` §7)

1. **Map v1** (`raw/w6/collect-v1.txt`, `validate-v1.txt`) was safe but useless: every selection was 52 of 52.
   - **Cause:** the dev server appends an inline source-map comment to every module and rewrites its import lines,
     so a module's top-level range never matched the committed file and was counted as an unlocated function.
   - **Fix:** 400b9b4.
2. **Map v2** (`raw/w6/collect.txt`) located 100% of executed functions.
3. **Independent review:** found the fix sound and raised 3 MAJORs.
   - One run is a sample: v1 and v2 of identical source credited different suites on 20% of shared spans.
   - The savings were overstated.
   - Non-src drift went unnoticed.
4. **After the review:**
   - The map is the union of v1 and v2. v1's unlocated bits are kept only for `b2Audio.js`, the one module where
     Vite rewrites text inside a function: every module was transformed in-process to find it.
   - The selector gained seven protections. Each has a self-test case that escapes the previous selector
     (`select-selftest.mjs`: 22 of 22 right; the 5 new cases escape `cb9be6a`).

### Validation (`raw/w6/validate.txt`, `.json`; no browser)

**Planted defects.** These are 7 source mutants whose catching suite was proven by a run: it fails on the mutant
and passes on the game (§B).

- All 7 catchers were selected by evidence. Coverage alone selected all 7; the reader and owner rules also applied
  to 5.
- None needed the fallback, and none was missed.
- Mean selection: **26 of 59 minutes** (sequential, the map's own suite times), against the full run.

**Historical commits.** 15 real commits' src changes were reversed onto the map's tree.

| Outcome | Count |
|---|---|
| Expected suites selected by evidence | 17 (coverage 16, source-text reader 1) |
| Selected only by the run-everything fallback | 1 |
| MISSED | 9 |

All 9 misses are oracle artefacts. The oracle is "the suites that commit edited":

- **8 in `c2de5ed`:** its only src change is a comment in `FX.js`, and the 8 suites were files that commit added.
- **1 in `cb7d379`:** a Vader cooldown change, committed together with a new narrative suite, `smoke-dialogue`.
  That suite never runs the changed function. Run on the reversed tree it PASSES 3 of 3, so it does not catch the
  change (`raw/w6/hist-cb7d379-dialogue.txt`).

**Savings on history are small.**

- 10 of 15 reversals touch top-level code (registries, `config.js` constants, room and encounter data), and those
  rightly go to ALL.
- Only 3 of 15 were narrowed with nothing missed, and their mean selection is 50 of 59 minutes.
- In this repository most changes are data or constants. The selector saves time on changes inside functions.

### Limits (stated wherever a selection is printed)

- **Coverage is a sample.** A suite that did not reach the changed code in the map's 2 runs is not selected. More
  runs narrow the gap and cannot close it.
- **Invisible inputs:**
  - test fixtures read as files, double-quoted imports, `tests/exp/` transitive imports and Node-side transitive
    src imports are not seen (none affects a run-all suite today);
  - Worker code is not covered, so a change to it goes to ALL.
- **The map must describe the base.** A src change between the map and the base sends everything to ALL. Rebuild
  with `node tests/impact/collect.mjs` (about 58 min, alone), then merge with the previous run if the source is
  unchanged.
- **It never replaces the release gate.** `npm run smoke` stays the gate.

## F. The four-tier workflow

Each tier has a command, what it covers and what it costs here. Which tier gates what remains the HUMAN's decision
(`decisions.md`, decision 7). Nothing was demoted: tier 4 is today's release gate, unchanged.

| Tier | Command | Covers | Measured cost |
|---|---|---|---|
| 1. Contracts | `node tests/scope-sections.mjs` | frozen-file contracts: the scope ledger v4, the Enemy.js guard and section scopes (20 contracts) | **6.9 s**, no browser |
| 2. Screens | `node tests/lab/pilot-restart-sim.mjs`; `node tests/lab/verify-candidate.mjs --flag=… --cfg=A,E --work=…`; `node tests/lab/perf-recorder-check.mjs` | the restart contract (16 checks) in a seeded sim; flag-off and candidate equivalence on three judges; the recorder (36 checks) | restart pilot **19 s** against `smoke-restart`'s 93 s; one verify cell 1–3 min |
| 3. Selection | `node tests/impact/select.mjs` (diff against the map's commit, or `--base=<rev>`), then the `npm run smoke -- --only …` line it prints | the suites whose coverage, source-text reading, imports or frozen-system ownership touch the change | selector **0.1 s**; selection from 0 min (docs, lab) to the full 59 min (top-level change) |
| 4. Gate | `npm run smoke` (52 suites, sequential, alone), the phase suites of `scope-sections.mjs`, then the HUMAN handset verdict | everything | **54 min** for run-all here (14:51 → 15:45, `raw/w7/run-all.txt`); a handset session about 45 min per phone |

### Worked examples (from `raw/w6/validate.txt` and this session)

1. **A change inside one Captain method** (the planted `captain-trace-sticks`, `ShockCaptain.js:1465`). Tier 1,
   then tier 3: 15 of 52 suites, 28 minutes instead of 59. The selection includes `smoke-captain-closeout`, the
   suite proven to catch it.
2. **This phase's own changes after the final source.**
   - `node tests/impact/select.mjs --base=7c21830` (0.1 s) picks 1 of 52 suites: `smoke-arcgrenade`, whose file
     the room-sweep repair edited. Everything else since then is documentation, the lab or the impact tools, which
     select nothing.
   - Tier 1 plus one suite: about 7 s plus 77 s.
3. **A constant in `config.js`** (historical `fe08104`, `12a6f38`, `bb2f9b2`). Tier 3 answers ALL: a top-level
   change has no function to narrow to. Run tier 4.
4. **A frozen file** (for example `src/entities/ShockCaptain.js`). Tier 3 always adds the system's contract
   owners. Tier 4 and the HUMAN gate still apply to any behaviour change.

**Measured savings.**

- **Iteration:** a change inside functions costs 23–28 of 59 minutes in the planted cases (mean 26). A docs or lab change
  costs 7 s instead of a full run.
- **Release:** none, by design.
- **Historical saving:** small (above), because most past changes were data or constants.
