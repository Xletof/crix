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

PENDING: filled in from the coverage collection and `tests/impact/validate.mjs` (running in the EFI-2 chain).

## F. The four-tier workflow

PENDING: filled in with measured times once the chain (collection, validation, run-all) completes.
