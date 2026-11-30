# run-all reruns (B2-R7)

`run-all` on the B2-R7 code scored **47/52**, NOT green (`../run-all.txt`).

**Method:** every failure was re-run standalone, one suite at a time with nothing else running, first on this
build. Those that still failed then ran on the previous build `398de56` (B2-R6 final, Pages #317). That build was
served on :5173 from its own worktree, with its own Vite `cacheDir` and its own copies of the tests.

**Files:** `status` keeps every run's line. `head-*` are this build and `old-*` are `398de56`; `-2` and `-3` are
extra runs.

| Suite | In run-all | Standalone, this build | Standalone, `398de56` | Classification |
|---|---|---|---|---|
| champion-placement | fail (7/60) | fail (6/60), the VANGUARD/CROSSFIRE token checks | fail (7/60), the same checks | inherited (register #9; in the R5 and R6 baselines) |
| captain-closeout | fail (2/60) | fail (1/60: "a damage tick makes the source react") | fail (9/60), the same check among them | inherited (in the R5 and R6 baselines) |
| captain-rifle | fail (1/21) | pass (21/21) | not needed | load artefact: passes standalone |
| deflect | fail (1/73) | pass (73/73) | not needed | passes standalone (inherited intermittent, in the B0 and R4 records) |
| readability | fail (1/19: "PLANTED through his wind-up") | fail once, then pass twice (1 of 3 runs fails) | fail 3 of 3 runs (a different check: "comes back to his hand even after he moves") | intermittent on both builds (the R4 record found 1 run in 4 on each build) |

**Why R7 cannot be the cause:**
- None of these suites sets `?b2=`, so no B2 module is installed. No B2-R7 code runs in them beyond module
  imports.
- `b2Thunder.js`, `b2Pellets.js` and `b2PelletDepth.js` define functions and constants only.
- The `debug.js` change is two flag parsers inside `setB2`, which returns before reading them without `b2=`.

**Against the R6 baseline:**
- R6's run-all was 47/52, with five failures: champion-placement, vanguard-front, captain-closeout, boss-moves
  and pathing.
- This run fails champion-placement and captain-closeout (the same inherited checks), plus three that pass
  standalone or are intermittent on both builds.
- vanguard-front, boss-moves and pathing passed this time.
- **No new failure.**
