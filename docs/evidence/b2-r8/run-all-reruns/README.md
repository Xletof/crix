# run-all reruns (B2-R8)

`run-all` on the B2-R8 code scored **47/52**, NOT green (`../run-all.txt`).

**Method:**
- Each failure was rerun standalone, one suite at a time with nothing else running, on this build
  (Vite on :5173 from the main checkout).
- The two that still failed then ran on the previous build, `1b64c56` (B2-R7 final, Pages #320).
- That build was served on :5173 from its own worktree, with its own Vite `cacheDir` and its own copies of
  the tests. The served `debug.js` was checked to carry no `b2fc` before the runs.

**Files:** `status` keeps every run's exit code. `head-*` are this build and `old-*` are `1b64c56`.

| Suite | In run-all | Standalone, this build | Standalone, `1b64c56` | Classification |
|---|---|---|---|---|
| champion-placement | fail (7/60) | fail (6/60): the Captain-token, VANGUARD and CROSSFIRE checks | fail (6/60): the same six checks | inherited (register #9; fails in the R5, R6 and R7 records too) |
| captain-closeout | fail (2/60) | fail (1/60): "a damage tick makes the source react", detail `{"hitT":170,"removed":0,"cool":420}` | fail (1/60): the same check, the same detail | inherited (fails in the R5, R6 and R7 records too) |
| captain-state | fail (1/29): "THE REACTION LAYER SCHEDULES NO TIMERS", `0 -> 5` | pass (29/29) | not needed | load artefact: passes standalone (the suite took 215 s in run-all) |
| deflect | fail (1/73): "the blade is travelling FASTEST as it arrives there" | pass (73/73) | not needed | passes standalone (inherited intermittent, in the B0, R4 and R7 records) |
| nemesis | fail (1/20): "VOLATILE damages the player who killed it up close" | pass (20/20) | not needed | passes standalone (the same check failed in the R4 and R5 run-alls) |

**Why R8 can't be the cause:**
- None of these five suites sets `?b2=`, so no B2 module is installed. `setB2` returns before reading any
  B2 flag, so `b2fc`, `b2tb` and `B2RE` are never parsed.
- The R8 source change since `1b64c56` touches only seven files: `b2Super.js`, `b2Thunder.js`,
  `b2Audio.js`, `b2ThunderWorker.js`, `b2Pellets.js`, `b2Flagship.js`, and the flag lines in `debug.js`.
  - Every line they add at module top level is a declaration: an import, a `const`, a `let` or a
    `function` (checked with `git diff 1b64c56 HEAD -- src`). Without `b2=`, none of their code runs beyond
    those declarations.

**Against the R7 baseline:**
- R7's run-all was 47/52: champion-placement, captain-closeout, captain-rifle, deflect and readability.
- This run fails champion-placement and captain-closeout, the same inherited checks.
- It also fails three suites that pass standalone: captain-state, deflect and nemesis.
- captain-rifle and readability passed this time.
- **No new failure.**

**Harness note:**
- When HEAD's server came back after the old-build runs, the old build's Vite was still holding :5173, and
  HEAD's server had silently moved to :5174.
- The cause: the old server was started as `cd DIR && nohup node … vite … &`. That backgrounds the whole
  list in a subshell, so the recorded PID was the subshell, not Vite.
- It happened after every run above. HEAD was restarted with `--strictPort` and checked (two `b2fc`
  references served). The trap is now in `tests/README.md` ("KILLING `npm run dev` LEAVES VITE RUNNING").
