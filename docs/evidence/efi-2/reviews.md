# EFI-2 independent reviews: findings and dispositions

Brief §10 asks for independent reviewer agents on the gfx cache, memory, the recorder, the test repairs, the
ledger, the impact map's accuracy and integrated behaviour. Each reviewer ran read-only, against named artifacts,
with its own brief. Its findings are listed with what was done about each. "Fixed" means changed in code and
re-measured. "Documented" means the limit is stated where a reader of the tool sees it. "HUMAN" means the item is
listed in `decisions.md` for the HUMAN.

## 1. Graphics geometry cache (`?eng=gfx`), W1

| # | Finding | Disposition |
|---|---|---|
| 1 | The stroke path was not guarded like the fill path. A custom pipeline that overrides `batchStrokePath` received cached point arrays. | Fixed (3966793): both paths are guarded, with a fallback to the original renderer. Mutant `gfx-strokeguard` is REJECTED. |
| 2 | A Graphics object redrawn twice in one frame could be replayed from its first draw. | Fixed: frame-boundary rule. A buffer first copied in a frame is never compiled in that frame. `gfx-noframe` is cost-only and declared equivalent (1354 compiles vs 364, identical output). |
| 3 | Oversized buffers and pipeline changes were not bounded. | Fixed: buffers over `MAX_CMDS` bypass the cache (`stats.oversize`), and entries are dropped when the pipeline changes. |
| 4 | HMR could wrap the renderer twice, and uninstall could restore over someone else's wrapper. | Fixed: install refuses a second wrap, and uninstall restores only its own method. |
| 5 | Signed zero (`-0` vs `+0`) operands were not shown to matter. | Declared EQUIVALENT with reasoning (`src-mutants.mjs` `gfx-negzero`): every vertex passes through a matrix whose translation is +0 or non-zero, and tints go through `|0`. Never counted as coverage. |

Evidence: `raw/w1/` (six cells × three judges; 10 source mutants; MobilePipeline under an Android UA; WebGL
context loss and restore).

## 2. Memory and lifecycle (lc31, the B2 destroy listener, retained heap), W2 / W4

The B2 correction: ownership ESTABLISHED, lifecycle ESTABLISHED, and behavioural preservation ESTABLISHED for every
reachable path. The only difference is at game destroy, which play never reaches: earlier runs' teardowns no longer
re-run there.

| # | Finding | Disposition |
|---|---|---|
| 1 | The B2 comment "teardown runs once, as before" was inaccurate. | Fixed: the comment now states the one difference, at game destroy. |
| 2 | The B2 fix was not separable from lc31. | Fixed: its own token `?eng=b2td`, outside the `efi2` package (packages are fixed sets). Census v3 proves the two independent: per event, what each removes adds up to what both remove. Without B2 it is the shipped arm in every sample. |
| 3 | The census miscounted the flag-off arm (a shared object was mutated). | Fixed: census by handler identity (v2, then v3). |
| 4 | The census proved registration order only. | Fixed: v3 adds handler identity, more emitters (textures, anims, camera, loader), DOM listeners through CDP, and growth per restart. Behaviour between samples is judged by the new `cycle` workload (Pause menu, terminal hack, room transition, restart) on state, GL stream and pixels. |
| 5 | Claim (i) overstated for config A: lc31 moves A only from 0.121 to 0.105 MB/restart, and most of A's growth is V8 `(code)`. | Corrected in the findings text (`findings.md` §memory). |
| 6 | Claim (ii) had no flag-off control in the 30-restart run, and the 0.05 threshold was meaningless. | Fixed: heap lab v2 always runs the shipped arm and reports slopes and half-slopes, with no threshold verdict. |
| 7 | BLOCKER for claim (iii): `getHeapUsage().usedSize` counts V8 only, so the Blink cache growth was not in the series. | Fixed: v2 records the embedder (Blink) heap and backing stores where Chromium reports them, plus DOM counters, as separate series. |
| 8 | `(number)` growth tracked the live population. | Fixed: measurements are taken at quiesced points (spawning stopped, enemies and bullets cleared, 30 steps, 3 GCs). |
| 9 | "Survivors" was not a rate, and Blink ids are not comparable across snapshots. | Fixed: three snapshots. The rate counts JS objects born between S1 and S2 that are alive at S3; native nodes are excluded. |
| 10 | `retainedTop` double-counted across classes. | Fixed: removed. Class growth is self-size only. |
| 11 | The other lc31 differences are fine. | No action. |

## 3. Performance recorder v2 and export, W3

The reviewer's verdict: "Fix findings 1–6 and re-run the judges and the overhead A/B before the human's handset data
is used to attribute causes."

| # | Finding | Disposition |
|---|---|---|
| 1 | Work between frames (touch input, the uploads and audio it causes) was booked to the wrong record, and the pairing check enforced the error. | Fixed: a record spans prestep k → prestep k+1. Input handlers are timed through pure wrappers on the InputManager's touch and mouse entry points. Tags are read at close. The pairing check was rebuilt so that the old booking fails it (`perf-between` REJECTED). |
| 2 | Hidden-page exclusion assumed a loop Phaser does not run (`resume()` resets the delta). | Fixed: hidden seconds come from `visibilitychange` timestamps. The check drives Phaser's real pause / resume path and asserts it ran (`perf-hidden-delta` REJECTED). |
| 3 | The slow log kept only the newest 600. | Fixed: the first 50, the worst 100 (sorted) and the latest 200. |
| 4 | The Android heap figure is bucketed. | Labelled `coarse (browser-bucketed)`. |
| 5 | Overhead and equivalence were unproven; there were per-frame allocations and no self-timing. | Fixed: zero allocation per frame in steady state, and own time reported per record (`recorder`). Judges with `perf=1` vs off, and the overhead bench (off / `perf=2` / `perf=1`, CPU throttle 1, 4, 6), are in `findings.md` §recorder. |
| 6 | Storing on Pause was expensive and shared storage with B0. | Fixed: one key per session, written only when the session recorded something new; KEEP 4. B0's keys stay byte-identical (checked side by side). |
| 7 | The `wave` context serialised the wave OBJECT. | Fixed: wave index plus sector (`perf-wave-object` REJECTED). The lab's state judge had the same flaw, hashing `[object Object]`; it now hashes the index, sector and room. |
| 8 | The transition window should be time-based, and a restart's first room is not a room change. | Fixed: 0.5 s of frame intervals; the first room is part of the start (`perf-restart-room` REJECTED). |
| 9 | Skip the first interval after install. | Fixed by construction: no record is open before the first prestep. |
| 10 | Percentiles could exceed the maximum. | Fixed: capped (`perf-pct-uncapped` REJECTED). |
| 11 | Android cannot share a `.json` file. | Fixed: Share falls back to the same JSON as `.json.txt` (text/plain); Download keeps `.json` (`perf-share-json-only` REJECTED). |
| 12 | Production has no `window.game` (B0 quirk). | Noted. The export takes the game from its installer. Listed in `decisions.md`. |

The check also found a recorder defect the review had not named. A never-started Game scene sits at Phaser status
INIT (1), so Title and boot frames were classed as `transition`. Fixed: only START, LOADING and CREATING (2–4) count.

## 4. Scope ledger governance, v3 → v4, W5

| # | Finding | Disposition |
|---|---|---|
| 1 | `--authorize` is unguarded. | Documented in the ledger header: the ledger cannot authenticate a HUMAN. A record's genuineness is decided by review. |
| 2 | The HUD.js exception was widened by self-authorization (+29 → +45, now larger with the GPU-reset edge case) under §4. | HUMAN (`decisions.md`). |
| 3 | NEVER_PIN files could carry authorizations. | Fixed: an authorization must declare `neverPin` and is printed as a NEVER_PIN EXCEPTION. |
| 4 | The ledger trusts `tests/`. | Documented. |
| 5 | Files outside `src/` are not guarded. | Documented. |
| 6 | Runtime monkey-patching is invisible to it. | Documented. |
| 7 | git configuration (clean filters, `excludesFile`, `-diff`, replace objects) could hide a change. | Fixed: changes are decided by bytes against SCOPE_END's tree, and diffs are computed outside the repository without git config. Four self-test mutants escape v3 and none escapes v4. |
| 8 | Self-test gaps. | Partly addressed: 28 verdicts including a positive control. |
| 9 | The session's `stagepin` helper bypassed `--pin`'s refusals. | Fixed: replaced by a helper that runs the ledger's own `--pin` in a worktree of the staged state. |

## 5. Test repairs (arcgrenade, captain-visual, captain-closeout, captel, champion-placement), W5

The reviewer's verdicts: arcgrenade, captain-visual, captel and champion-placement are sound. The closeout tick
repair is sound. The closeout step-FX repair was "not acceptable as is". It was reworked, and every reworked suite
was run again, alone, against old and new mutants (`raw/w5/ab5/`).

| # | Finding | Disposition |
|---|---|---|
| 1 | MAJOR. The step-FX role filter let a trace's role-less blue `hint` copy leak unseen: a weaker contract than the old count-everything check. | Fixed: a step object is a step role OR an image painted from his own sheet, and every such object created during the step that is still alive in the scene counts, whether or not it is still in his list. New mutant `captain-hint-sticks` (only the mass is cleaned up). The previous repair (v1) is run against it to show the escape. |
| 2 | MAJOR. The stepped run never set the player's state. A dead player freezes the Captain's state clock for the respawn, so the 60-frame budget could run out on a correct game: a passing rep reached 54/60. | Fixed: god mode for this section, a live full-hp player, and a new precondition (alive on every stepped frame; the step ended by itself inside the budget; its objects were seen being made). Game arm re-run ×5. |
| 3 | MINOR. The clock-pinning rationale was wrong: step objects run on `_clock`, not tweens. | Corrected in the comment, `testing.md` and `tests.md` §A: pinning is hygiene for the tweened objects around the step; it did not fix the intermittency. |
| 4 | MINOR. arcgrenade §2(a) asserted only hazards owned by him, so an owner-less hazard his death creates would pass. | Fixed: hazards created at his death that no living actor owns must be zero. New mutant `captain-death-orphan`; v1 is run against it. |
| 5 | MINOR. "Fails on every build" overstated several cases (intermittent on both builds). | Reworded in code comments and `tests.md` to the observed rates and mechanisms. |
| 6 | NOTE. One game rep for captel and placement. | Game arms re-run (`raw/w5/ab5`): placement 62 ×5, captel 23 ×5 (4 new), arcgrenade 17 ×3, closeout 61 ×5, all PASS. With the player protected, the closeout step took 27 frames in every rep (the first repair saw 27, 37, 54). The first repairs PASS on the new mutants (`captain-hint-sticks`, `captain-death-orphan`); the reworked files FAIL on them. |
| 7 | NOTE. `hookedEarly` was asserted for one snapshot pair only. | Fixed: asserted for every snapshot (exclusions and the seeded late cell included). |
| 8 | NOTE. The loop now breaks when the step objects are gone, so the after-step checks see fewer frames. | Accepted: the death and orphan checks follow, and finding 1's alive-in-scene count covers a late re-emission of a sheet image. |
| 9 | NOTE. captel's `acts.burstsBegun >= 0` check is always true (pre-existing). | Out of scope (a separate contract); listed in `tests.md` as a known vacuous check. |

The reviewer confirmed: all 7 mutants match exactly once and are regression-shaped; the wrappers (placement queue
recorder, closeout clock pinning, captel god mode, captain-visual velocity / frame) do not change what is
measured or `Math.random`; the §7A survey's facts are accurate.

## 6. Integrated behaviour (the handset link: B2-R10 + `eng=efi2,b2td` + `perf=2`)

The reviewer read the whole integrated diff against Phaser 3.90 and found no BLOCKER or MAJOR interaction: "no
interaction that changes gameplay, presentation, audio or frozen-system behaviour; lc31, b2td and gfx teardowns
are correct together across restarts". It cleared:
- gfx cache + recorder (disjoint wrapped objects; the replay issues the same pipeline calls in the same order);
- context restore (Phaser keeps the same `gl` and pipelines; the cache holds pure geometry);
- lc31 + b2td + gfx across restarts (no double or missing teardown; EventEmitter3 snapshots listeners);
- flag parsing (b2td is a no-op without B2; prototype-named tokens are filtered);
- the recorder with the candidate (no `Math.random`, no game events, its own storage keys);
- the default path (every new branch gated).

Its findings were gaps in evidence and measurement:

| # | Finding | Disposition |
|---|---|---|
| 1 | The SHIPPED cache module was never judged on boss, melee, dense or late (only EFI's prototype was), and those draw frozen systems' Graphics. | Run on the final source: `eng=gfx` vs off, A and E × boss, melee, dense, late, all three judges (`raw/w7/final-gfx-frozen-workloads.txt`). |
| 2 | The exact handset link was never judged as one configuration. | New lab configs AP / EP (the reference links with `perf=2`); `eng=efi2,b2td` judged against them on fire, super, cycle (`raw/w7/final-handset-link.txt`). |
| 3 | The PERF JSON could not prove which candidate tokens ran: only the raw query was recorded; a gfx decline looked like "not requested"; a mistyped link silently gave a reference session. | Fixed (recorder only): `meta.eng` records every `eng` parameter as given, the tokens in force and the tokens that switched nothing on; `gfxCache` is always reported (`requested`, `installed`, `declineReasons`). Checked, with mutant `perf-eng-meta`. |
| 4 | With `perf` on, the PERF DATA button could stay up for up to 250 ms after RESUME and take a thumb's touch from the move stick. | Fixed: the recorder hides it synchronously when it closes the first play / transition record. Checked inside one synchronous evaluate (no timer can run), with mutant `perf-btn-lag`. |
| 5 | `gs.hostileBullets` is a getter that allocates an array on every record. | Fixed: the four pools are read directly. |
| 6 | gfx counters ran from page load, not per session. | Fixed: `sincePageLoad` and `sinceSessionStart`. Checked, with mutant `perf-gfx-page`. |
| 7 | lc31 changes the ORDER of HUD shutdown work from the second restart (stale handlers no longer run before Phaser's own). | Already shown harmless: census v3 (every run's handler sequences equal run 0's) and the `cycle` workload's second restart are equal on all judges. Noted in `findings.md` §lifecycle. |
| 8 | `vite.config.js` imports the serve-only identity plugin from `tests/exp/`: a later test refactor could break the Pages build. | Documented as a risk (`decisions.md`). The bundle itself is byte-identical (W0 self-test). |
| 9 | `store()` on the Pause menu's first tick is a synchronous ~150 KB write. | Booked as `paused` and present in every `perf` arm; noted in the handset protocol. |

`src/` changed only in the opt-in recorder (`perfRecorder.js`, `perfExport.js`) and `engFlags.js` (a reporting
function). Every final-source measurement was taken after that change.

## 7. Impact map accuracy (`tests/impact/`), W6

The reviewer was given the map after the collector fix (400b9b4), the validation output and the selector. It ran
no browser and changed nothing.

| # | Finding | Disposition |
|---|---|---|
| 1 | NOTE. The 400b9b4 fix is sound. The module body is never a span, and every hunk outside all AST functions goes to ALL. 2082 of 2095 spans end exactly at an AST function's end; the other 13 can only add suites. | No action. |
| 2 | MAJOR. One run of nondeterministic suites is a sample. v1 and v2, on identical source, credited a different set of suites on 20% of shared spans, and nothing said so. | Fixed (9c2b042, f8c0a86). `merge-maps.mjs` unions maps of the same source, and the map now holds 2 runs (224 credits v2 lacked). Every printed selection states the run count and that coverage is a sample; `RISK` is in the selector's output. More runs narrow the gap but cannot close it. |
| 3 | MAJOR. The savings claim was weaker than stated. 5 of the 7 planted defects were selected by the reader or owner rules, not by coverage. The historical mean included the rows that missed. | Fixed (9a59ee9). The mean counts only selections that held every expected suite, and each expected suite is attributed to the rule that selected it. On the 2-run map, coverage selected all 7 planted catchers by itself; the reader and owner rules also applied to 5, and the review had counted only the first printed reason. `tests.md` §E states the savings, which are small on history. |
| 4 | NOTE. The two historical misses are oracle artefacts. MINOR: the committed validation predated the labels. | Settled by runs. `smoke-dialogue` on the reversed `cb7d379` tree: PASS ×3, so it does not catch the change it was presumed to guard (`raw/w6/hist-cb7d379-dialogue.txt`). `c2de5ed` is comment-only. The validation was re-run after the labels. |
| 5 | MAJOR. Non-src drift between the map and the base was invisible, and run-all suites added after the map were never selected. | Fixed (f8c0a86): an edited suite or helper selects its suites, an app-config change goes to ALL, and unseen run-all suites are always selected. Self-test cases A/B'd: each escapes cb9be6a. |
| 6 | MINOR. Identical function text is credited to every copy. | Fixed: a hunk in a function whose text appears more than once in the file goes to ALL. Self-test case on `Hazard.js` `_shade`. |
| 7 | MINOR (latent). An enclosing span ending at the same character (a curried arrow, a class field) could pass the innermost check. | Fixed: the innermost span must end where the function ends, across a name-only prefix. Self-test case on `p2aFx.js`. |
| 8 | MINOR. Contract owners were incomplete, and out-of-universe readers were silently dropped. | Fixed: owners for every frozen system in CLAUDE.md, and out-of-universe suites that name the changed file are reported. |
| 9 | NOTE. Some test-side dependencies are invisible: fixtures, double-quoted imports, `tests/exp/` transitive imports, Node-side transitive src imports. | Documented (`tests.md` §E limits). None affects a run-all suite today. |
| 10 | NOTE. A partial map would drop suites silently. | Fixed: a universe suite with no collection record sends the selection to ALL. Self-test case. |
| 11 | NOTE. Worker code is invisible to coverage. | Documented. `b2ThunderWorker.js` is absent from the map, so a change to it goes to ALL. |
| 12 | NOTE. Timings of failed collections are short, and coverage is lost when a suite calls `process.exit`. | Documented. The minute figures are estimates from one collection's times. |

## 8. The arcgrenade room-sweep repair (3f78bde), W5 after the integration gate

The reviewer had the commit, the AB6 evidence and the source. It ran nothing and changed nothing.

| # | Finding | Disposition |
|---|---|---|
| 1 | MAJOR. The repaired check lost the old one's coverage of a hazard created by or during the sweep. A residual pushed back after the splice landed in "born after" and passed. In the game the room change is synchronous, so any post-sweep hazard is a leak, and c2 cannot throw again (9 s cooldown, a 420 ms wind-up). | Fixed, in two steps. v2 (20d7c3a): a hazard born after the sweep fails unless a living actor other than the two Captains under test owns it; new mutant `sweep-spawns-residual` pushes back a copy of the first listed grenade, its owner included. AB7: v2 PASSED that mutant, because the copy named the wave Captain whenever his field was listed first (`failed-experiments.md` 18). v2.1 (00d4d52): the list is read as the synchronous sweep returns, before any tick, and must be empty; a later-born hazard passes only as its living owner's current throw (`owner._nade === h`); third mutant `sweep-defers-residual` (the residual a tick later) tests that rule alone. AB8: v2.1 FAILS all three mutants. |
| 2 | MINOR. The mutant was faithful, but the old file also failed it, so the gap went untested. One run is thin. | Done. AB7: v1 (3f78bde) PASSES `sweep-spawns-residual` (the escape confirmed), the 91cc253 file FAILS it. AB8: v2.1 PASS ×5 on the game and FAILS `sweep-skips-nades`, `sweep-spawns-residual` and `sweep-defers-residual`, each run with the wave Captain's field listed; the 91cc253 file FAILS `sweep-defers-residual`; v2.1 PASSES a forced legitimate throw ×2 (`ownersThrow` true). One run per mutant arm; the clean arm has 5 (`raw/w5/ab7`, `raw/w5/ab8`). v2.1 then had its own review (§8b). |
| 3 | MAJOR (evidence). The mechanism is plausible but was not observed. The 2 failures predate the diagnostic, and the 8 diagnostic runs all passed. By elimination only the wave Captain can throw, and only if he was mid-wind-up when the sweep ran. The forced throw shows tolerance, not cause. | Accepted as stated. The claim is "established by elimination and reproduced on demand, not captured in a failing run". The check now names every post-sweep hazard and its owner, so a future failure identifies itself. |
| 4 | MINOR. The rig calls `clearHazards` directly, never `_clearRoomEntities`, so an ordering bug in the real room change is invisible. | Documented. Out of this check's scope, as before. |
| 5 | NOTE. `wait(120)` only sets how long "born after" has to fill. | No change. |
| 6 | NOTE. Nothing asserted that `nade2` was on the list before the sweep. | Fixed: `nade2Listed` is now a condition. |

## 8b. The room-sweep repair v2.1 (00d4d52)

A second reviewer, read-only, had the commit, the source, the mutants and the AB7/AB8 logs. It ran nothing.

| # | Finding | Disposition |
|---|---|---|
| 1 | NOTE. No false-fail path found by reading: `ArcGrenade.destroy` adds nothing to the list; on `?champdbg=1` only ShockCaptains spawn hazards; a legitimate throw is always its owner's `_nade` within the window (a second throw is blocked by cooldown, and `_nade` is cleared only once the nade is dead). | Agreed. Clean arm PASS ×5 again in AB9, and the forced legitimate throw passes (AB8). |
| 2 | MINOR. 120 ms can hold no tick at 6-20 fps, so a residual deferred by one tick can be born after the reading; deferrals of 120 ms or more escape every version, including 91cc253. | Fixed for short deferrals (v2.2, a0498df): the later reading waits for at least 3 game ticks and the check requires it (3–4 seen in AB9). Longer deferrals: documented limit, as in 91cc253. |
| 3 | MINOR. New in v2.1 and contrived: a defect that also re-points a bystander's `_nade` to the residual would pass. | Accepted as a limit. Unlikely as a real defect. |
| 4 | NOTE. The contract is not weakened relative to 91cc253: the only tolerance is a bystander's own current throw, and v2.1 is stricter in two ways (`sweptMissed`, the synchronous read). Still uncovered, as before: a sweep that sets `dead` but leaks graphics, an off-list residual, and the real `_clearRoomEntities` path. | Agreed; recorded. |
| 5 | MAJOR (evidence). AB8 did not force the condition behind the AB7 escape: the v2 arm had only c2's grenade listed, one run per arm. | Partly a reading of truncated log lines: the per-run files (`raw/w5/ab8/new-mutants`) show every v2.1 mutant run with the wave Captain's field listed ("0 of 2"), and the deferred residual named him with `ownersThrow` false. But that order arose by chance. AB9 forces it: the wave Captain throws before c2, his grenade first on the list in all 10 fixture runs. v2 PASSES both residual mutants ×2 (the escape on demand); v2.2 FAILS both ×2 and passes the game ×2 (`raw/w5/ab9`). |
| 6 | MINOR (evidence). The clean arm is thin against a 2-in-20 flake; the AB8 header still said "v2 must PASS"; failure lines are truncated in the chain log. | Clean arm: 5 more in AB9 (v2.2), plus the deterministic forced throw. The label is a copied runner line; the run itself is the v2.1 file. Full messages are in the per-run files under `raw/w5/ab8` and `raw/w5/ab9`. |
