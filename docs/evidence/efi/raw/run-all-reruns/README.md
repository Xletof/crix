# EFI closing `run-all`: classification of its failures (2026-12-10)

**Result: 44/52. NOT green. None of the 8 failures is caused by EFI.**

- **The run:** `npm run smoke` at `fada6c4`, alone on the machine, 67m03s summed suite time. Log: `../run-all-closing.txt`.
- **Commits:** `src/` at `fada6c4` is identical to the final EFI commit.
- **The flags:** no `run-all` suite sets `?eng=` or `?perf=`, so every suite ran the flag-off build.
- **The rule applied** (CLAUDE.md, `docs/engineering/testing.md`): a full-run failure is a regression only if it fails standalone AND does not fail on the previous build.
- **The previous build:** `feaca08`, served from a worktree whose `src/` is byte-identical to it. The test files are byte-identical on both sides.
- **Proof the base server served `feaca08`:** its `HUD.js` has no candidate code (`hudtext` mentions 0, against 2 on HEAD) and it has no `engFlags.js`.

## Server note

- **The defect:** the dev server used by the full run was started at 11:43, before the 12:02 `src/` review fixes (`1c0b582`), and was not restarted. That breaks CLAUDE.md's own rule.
- **Why it doesn't change the result:** every standalone and repeat run below used a freshly started server, and the same suites failed there.
- **A trap found during the A/B:** stopping an `npx vite` job by the `npx` PID leaves the server child alive on :5173. A first base attempt therefore ran against HEAD. It was stopped and discarded. The runs below start `node node_modules/vite/bin/vite.js` directly, so the job's own PID is the server.

## Classification

| suite | full run | HEAD standalone | `feaca08` | verdict |
|---|---|---|---|---|
| smoke-pathing | FAIL (efficiency 1.02) | PASS | not needed | load: passes standalone |
| smoke-vanguard-front | FAIL 1/30 | PASS 30/30 | not needed | known intermittent (B2-R10: fails on HEAD and on `d3925da`) |
| smoke-champion | crash (`null.phase`) | same crash | **same crash** | inherited (B2-R3: fails on both builds) |
| smoke-captain-visual | FAIL 1/17 | same check | **same check** | inherited (B2-R3) |
| smoke-captain-closeout | FAIL 1/60 | FAIL 2/60 | **FAIL 7/60**, including the same two checks | inherited (every B2 round since R4) |
| smoke-champion-placement | FAIL 6/60 | FAIL 7/60 | **FAIL 6/60** | inherited (register #9: a live spawn queue snapshotted after a real-time wait) |
| smoke-arcgrenade | FAIL 1/16 | FAIL 1/16 | PASS, then FAIL ×3 | **intermittent on both builds**: HEAD 3 of 5 runs pass, `feaca08` 1 of 4. Mechanism below |
| smoke-captel | FAIL 2/22 | FAIL 2/22 | PASS, then FAIL ×3 | **fails on both builds**: HEAD 0 of 5 pass, `feaca08` 1 of 4. The same two checks failed on `2ee948c` and in B2-R3 on both builds |

Repeats: `repeats/summary.txt`, made by `repeats/ab-repeat.sh`.
- **Order:** three rounds interleaved HEAD / base / base / HEAD / HEAD / base, so drift over time falls on both builds.
- **Contents:** each round ran both suites unedited, plus two runs of the probe below.

## `smoke-arcgrenade`: the check counts every hazard in the room

- **The check.** §2(a) asserts "the Captain's death takes his own field with it". After it kills the Captain it spawned (c1), it waits 200 ms and counts every live entry in `gs._hazards`.
- **The race.** The page runs `?champdbg=1`, which injects a second, wave Champion that is still alive and also throws. When that Captain's grenade happens to be in the air during the window, the count is 1 and the check fails, although c1's own field was destroyed.
- **The probe.** `repeats/arcsweep-probe.mjs` (diagnostic only; no test edited) repeats §2(a) exactly: same query, seed and waits. It reports who owns each live hazard.
- **12 probes, 6 per build:**
  - c1's grenade was destroyed every time;
  - whenever a hazard was still live (4 of 6 on HEAD, 1 of 6 on `feaca08`), it was an `ArcGrenade` owned by the other, living Champion;
  - none was ever c1's.
- **No change made.** Scoping the count to c1's own grenade would make the check deterministic. It is recorded as a proposal and not changed: changing a gate is not part of this authorization.

## `smoke-captel`

- **The check.** It fires two real Supers through `Player.tryFireSuper` with real-time waits (420 ms each), while a live Captain fights 380 px away.
- **The failure.** On both builds it most often records 0 or 1 casts, against the 2 the check expects.
- **History.** It has failed on the same two checks before (`2ee948c`; B2-R3, on both builds). EFI's code does not touch this path, and flag off it executes none of the candidate lines.
- **Root cause:** not investigated here. It is a frozen Champion-area suite.
