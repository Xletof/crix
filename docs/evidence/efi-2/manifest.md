# EFI-2 commit and candidate manifest

Generated from git (`git log 91cc253..83d1358`, oldest first; the commit that adds this file comes after it). The base is `91cc253`, EFI's close. The final source is
`7c21830`: every later commit changes only `tests/` (the coverage map included), `docs/` or `HANDOVER.md`. Trust `git` over this file.

## Candidate tokens and their commits

| Token | Commits | Files |
|---|---|---|
| `gfx` | c0eb1fa, 3966793 | `src/systems/gfxCache.js`, its install in `engFlags.js` |
| `hudtext` | 10ed63d, 1c0b582 (EFI) + 1315acd, d54609e | `src/systems/HUD.js` |
| `lc31` | 9befa60 (EFI) | `GameScene.js`, `juice.js`, `HUD.js` |
| `b2td` | 0870d6a (separate B2 exception) | `src/systems/b2Flagship.js` |
| recorder `perf=1` / `perf=2` | 1cc48d3, 7c21830 | `perfRecorder.js`, `perfExport.js`, `engFlags.js` (`engReport`) |

## Every commit since `91cc253`

Each line gives the commit, the top-level paths it touched, and its subject.

- `2edaf13` [.gitignore,docs,tests,vite.config.js] EFI-2 W0: experiment identity — know which build is measured, or refuse
- `6e23544` [docs,tests] EFI-2 ledger v3: a re-pin no longer authorizes a frozen-file exception
- `c0eb1fa` [docs,src,tests] EFI-2 W1: integrated Graphics geometry cache (?eng=gfx, opt-in)
- `49f8183` [docs,tests] EFI-2 W5: repair the arcgrenade ownership assertion
- `5916505` [tests] EFI-2 lab: mutants bound to their source, artifact pinning, context loss, mobile pipeline
- `3966793` [docs,src,tests] EFI-2 W1: gfx cache review fixes (?eng=gfx, opt-in)
- `1315acd` [docs,src,tests] EFI-2 W2: hudtext follows fonts that land after the HUD drew (?eng=hudtext, opt-in)
- `3534e0e` [docs,tests] EFI-2 W2/W4: lc31 listener census and retained-heap lab, with evidence
- `179befd` [docs] Doctrine: adopt the outcome-driven method (EFI-2 brief §12)
- `869457f` [docs,tests] EFI-2 W5: the restart pilot covers all 16 smoke-restart checks
- `538af4d` [docs,tests] Ledger v4: changes decided by bytes; NEVER_PIN exceptions explicit; honest limits
- `3faea43` [tests] EFI-2 lab: cycle and late workloads, Title-held boot, state judge hashes the wave index
- `d54609e` [docs,src,tests] EFI-2 W2: hudtext repaints the hp readout after a WebGL context restore (?eng=hudtext, opt-in)
- `0870d6a` [docs,src,tests] EFI-2: B2 teardown subscriptions no longer accumulate across restarts (?eng=b2td, opt-in; separate B2 exception)
- `1cc48d3` [docs,src,tests] EFI-2 W3: performance recorder v2 after review, with the handset export (?perf=1|2, opt-in)
- `66587ef` [docs,tests] EFI-2 W4: retained-heap lab v2 after review: quiesced points, Blink and backing-store series, survival rates
- `a90d8fc` [tests] EFI-2 W6: coverage collector proves what it measured
- `1f57575` [docs,tests] EFI-2 W5: repair four Captain / Champion assertions, each A/B'd against a mutant of its contract
- `6816ee0` [tests] EFI-2 lab: bench reports the §4 metrics; historical-flag configs; impact-map validator
- `ff325a3` [docs,tests] EFI-2 docs: tooling reference, experiment rules, reviews, failed experiments, decisions, handset protocol
- `a04385a` [docs] EFI-2 evidence (in progress): tests.md draft; flag-off log as it stands
- `fc957df` [docs,tests] EFI-2 W5: rework the test repairs after independent review (A/B queued)
- `77dd566` [docs,tests] EFI-2: temporary A/B fixtures (previous repair versions) and the flag-off log so far
- `7c21830` [docs,src,tests] EFI-2 W3: recorder fixes from the integrated-behaviour review (opt-in ?perf only)
- `4431f7e` [docs] EFI-2 W3 evidence: recorder check 36/36 and all 15 recorder mutants REJECTED on the final recorder source
- `2b77b8f` [docs] EFI-2 evidence: recorder-judges-final.txt as it stands (PARTIAL: chain v3 step 0 still writing it; replaced when complete)
- `391a3de` [docs] EFI-2 evidence: chain v3 logs as they stand (recorder judges complete: 12/12 EQUIVALENT; flag-off log PARTIAL, still being written)
- `e02a820` [docs] EFI-2 evidence: flag-off on the final source complete — 12/12 EQUIVALENT on state, GL stream and pixels vs 91cc253 and feaca08
- `cbd63c6` [docs] EFI-2 evidence: chain v3 logs as they stand (historical-flag flag-off PARTIAL, still being written)
- `a16a1ba` [docs] EFI-2 evidence: flag-off with historical flags complete
- `a041d2f` [docs] EFI-2 evidence: the candidate efi2,b2td under historical flags (complete); 3b log partial
- `61a7e3e` [docs] EFI-2 evidence: chain v3 logs as they stand (step 3b partial)
- `268bf5b` [docs] EFI-2 evidence: final-source gfx 6 cells and candidate cells (complete)
- `fb0cff4` [docs,tests] EFI-2 lab: the late workload reaches the late sector (it was the fire workload)
- `fecd676` [docs] EFI-2 evidence: gfx on boss, melee, dense, late (late cell still the fire workload: re-run after the fix)
- `475aa38` [docs] EFI-2 evidence: the exact handset link judged as one configuration (complete)
- `80efe26` [docs] EFI-2 W5 evidence: A/B of the reworked test repairs (raw/w5/ab5); temporary fixtures removed
- `8ab876c` [docs] EFI-2 bench: efi2,b2td vs off, A,E x fire,late,super,restart, cpu 1 (complete; late now reaches the late sector)
- `cbd4590` [docs] EFI-2 evidence: chain v3 logs as they stand (bench step 5 PARTIAL)
- `023b554` [docs] EFI-2 bench: E dense, boss (complete)
- `c36e14e` [docs] EFI-2 bench: E fire, late at CPU x4 (complete)
- `ec3134d` [docs] EFI-2 bench: sustained E fire 3000 ticks (complete)
- `542f5ac` [docs] EFI-2 evidence: single-token bench logs as they stand (step 8 PARTIAL)
- `2aeefaa` [docs] EFI-2 evidence: single-token bench logs as they stand (step 8 PARTIAL)
- `81630cd` [docs] EFI-2 evidence: bench logs as they stand (PARTIAL)
- `1a5e29e` [docs] EFI-2 bench: each token alone (complete)
- `5a1df60` [docs] EFI-2 evidence: recorder overhead bench logs as they stand (step 9 PARTIAL)
- `0be4f31` [docs] EFI-2 bench: recorder overhead perf=2 / perf=1 vs off at CPU x1/x4/x6 (complete)
- `6d236dc` [docs] EFI-2 bench: same build against itself, E and A fire (variability; complete)
- `4e21e9a` [docs] EFI-2 evidence: heap 30-restart log as it stands (PARTIAL)
- `45a2b9f` [docs] EFI-2: correct the quiesce claim for config E (4 constant bullet-group members left; failed-experiments 16)
- `2b4bc25` [docs] EFI-2 evidence: heap v2, 30 quiesced restarts on 7c21830 (chain v3 step 11)
- `da8cda8` [docs] EFI-2 evidence: findings.md draft (flag-off, gfx, package, recorder, memory, lifecycle, lab)
- `de35fc4` [docs] EFI-2 docs: integrated-review risks (store on Pause, vite/tests coupling, meta.eng) in decisions and handset protocol
- `3a40b49` [docs,tests] EFI-2 evidence (PARTIAL): coverage collection in progress (chain v3 step 12)
- `c027ad2` [tests] EFI-2 lab: probe listing what the heap lab's quiesce leaves active (failed-experiments 16)
- `5380178` [docs,tests] EFI-2 evidence (PARTIAL): coverage collection in progress (chain v3 step 12)
- `6edd45a` [docs,tests] EFI-2: impact coverage map on 7c21830 (chain v3 step 12)
- `400b9b4` [tests] impact: record a module's top-level range as 'module loaded', not an unlocated function
- `cf849a0` [docs] EFI-2 evidence: first impact validation (map v1): 0 misses, but every selection was 52/52
- `e47d5c7` [docs] EFI-2 docs: failed-experiments 17 (coverage map v1 selected 52/52 everywhere)
- `abae855` [docs] EFI-2 evidence (PARTIAL): run-all integration gate in progress (chain v3 step 14)
- `3b3709f` [docs] EFI-2 evidence (PARTIAL): run-all integration gate in progress (chain v3 step 14)
- `f58ba77` [docs] EFI-2 evidence: run-all integration gate on 7c21830: 45/52 (chain v3 step 14)
- `f89d2e7` [docs] EFI-2 docs: executive report draft and commit/candidate manifest
- `cc56432` [docs] EFI-2 evidence (PARTIAL): late cells with the fixed workload (chain v4)
- `49f9a23` [docs] EFI-2 evidence: late cells re-run with the fixed workload: 4/4 EQUIVALENT
- `5019954` [docs] EFI-2 evidence (PARTIAL): quiesce leftovers probe in progress (chain v4)
- `f867014` [docs] EFI-2 evidence: the 4 constant E bullets after quiesce are the player's own B2 bolts fired during settle
- `d4b815e` [docs,tests] EFI-2 evidence (PARTIAL): coverage collection v2 in progress (chain v4); 100% of functions located so far
- `c58c9bf` [docs,tests] EFI-2 evidence (PARTIAL): coverage collection v2 in progress (chain v4)
- `b214a75` [docs,tests] EFI-2 evidence (PARTIAL): coverage collection v2 in progress (chain v4)
- `b00f754` [docs,tests] EFI-2: impact coverage map v2 (collect fix) and its validation
- `cb9be6a` [tests] impact validate: label each historical miss (comment-only change, or code the suite never ran)
- `7360f21` [docs,tests] EFI-2 evidence (PARTIAL): run-all failures standalone in progress (chain v5); temporary A/B fixture
- `f8c0a86` [tests] impact select: fixes from the EFI-2 impact-accuracy review, each with a self-test case A/B'd
- `6af0208` [docs] EFI-2 evidence (PARTIAL): run-all failures standalone (chain v5)
- `98bbf55` [docs] EFI-2 evidence (PARTIAL): run-all failures standalone (chain v5)
- `61d592f` [docs,tests] EFI-2: run-all failures standalone (chain v5); arcgrenade room-sweep check reports what is live
- `9a59ee9` [docs,tests] impact validate: savings only for complete selections; which rule selected each expected suite
- `9c2b042` [tests] impact: merge-maps.mjs; the coverage map now holds 2 runs of the same source
- `a44056a` [docs] EFI-2 docs: impact-accuracy review (reviews.md §7) with dispositions; cb7d379 dialogue runs
- `3e911cf` [docs] EFI-2 evidence (PARTIAL): arcgrenade room-sweep diagnostics in progress (chain v7)
- `3f78bde` [docs,tests] EFI-2 W5: repair arcgrenade's room-sweep check (population, not what the sweep owes); A/B queued
- `c449f00` [docs] EFI-2 evidence: the suites failing standalone fail on feaca08 and 91cc253 too
- `13966a1` [docs] EFI-2 docs: integration gate classified in the executive report
- `528dd8c` [HANDOVER.md] HANDOVER §0: EFI-2 delivered, awaiting HUMAN review; registers #30 and #31 updated
- `b4dc4c5` [docs,tests] EFI-2 evidence: AB6 for the arcgrenade room-sweep repair; validation v3 on the merged map
- `c5a12b5` [docs] EFI-2 docs: tests.md §E (impact map) and §F (four-tier workflow) with measured times; review §7 finding 3 note
- `4359a4b` [docs] EFI-2 docs: executive report testing and review sections final; integration gate row for the room-sweep repair
- `2d488b5` [tests] tests/README: impact selection after EFI-2 (map built, merge-maps, review fixes)
- `a0acc3a` [docs] testing.md: population vs contract (arcgrenade), and the Vite coverage trap behind the first impact map
- `20d7c3a` [tests] EFI-2 W5: arcgrenade room sweep v2 after review — a hazard the sweep leaves behind fails again
- `aeb028a` [docs] EFI-2 docs: reviews.md §8 (room-sweep repair review) with dispositions
- `ab5d624` [docs] EFI-2 evidence (PARTIAL): AB7 in progress (chain v9)
- `00d4d52` [docs,tests] EFI-2 W5: arcgrenade room sweep v2.1 after AB7 — the sweep is read before any tick, and a post-sweep hazard passes only as a bystander's own throw
- `a28a3f2` [docs] EFI-2 evidence (PARTIAL): AB8 in progress (chain v10)
- `7aa14a0` [HANDOVER.md,docs] EFI-2 evidence: AB7 and AB8 for the room-sweep repair; temporary fixtures removed
- `a0498df` [tests] EFI-2 W5: arcgrenade room sweep v2.2 — read after at least 3 game ticks, not 120 ms of wall time (review 3)
- `888392a` [docs] EFI-2 evidence (PARTIAL): AB9 in progress (chain v11)
- `1c68375` [docs] EFI-2 evidence: AB9 — the room-sweep repair v2.2 catches the residual mutants in the forced bystander-first order where v2 escapes; review §8b
- `83d1358` [docs] EFI-2 docs: reviews.md §8b (review of the room-sweep repair v2.1) with dispositions
