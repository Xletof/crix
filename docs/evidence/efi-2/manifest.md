# EFI-2 commit and candidate manifest

Generated from git (`git log 91cc253..`, oldest first). The base is `91cc253`, EFI's close. The final source is
`7c21830`: every later commit changes only `tests/`, `docs/` or the coverage map. Trust `git` over this file.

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
