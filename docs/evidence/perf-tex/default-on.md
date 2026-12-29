# The engine fixes become the default (2026-12-29)

**HUMAN: "Make fixes the default"**, answering "Should I build the GPU crash recovery next, or make the fixes the default
now?", after the PC pair and the iPhone 12 run (`device-results.md`). Told beforehand: the Galaxy A08's freeze after each
restart is unexplained, with `floor` suspected.

| Link | What runs |
|---|---|
| no `eng` | all seven: `lc31`, `hudtext`, `gfx`, `b2td`, `tex`, `nofx`, `floor` |
| `?eng=off` | none, the game as it was |
| `?eng=<tokens>` | exactly those |

Only the switch changed (`engFlags.js`, `leanBoot.js`, `BootScene.js`, plus recorder wording). No frozen file was edited. The
gameplay default (R1) and the opt-in presentation packages are untouched.

## Checks (container)

- **`eng=off` is the previous build** `d70a5ee`: state, GL stream and pixels (A fire, E restart).
- **`eng=on` plays and draws the same** as `d70a5ee`, floors hidden (their scuffs are random; `floor-check` compares them):
  - state and pixels: A fire, A boss, E super, E restart, pre-R1 fire; in the Canvas renderer A fire, E restart;
  - state only, long runs: 1,500-tick Vader fights on A and E, a 1,200-tick lifecycle on E.
- A link with no `eng` really installs all seven (`perf-recorder-check`, 38 of 38). `tex-check`, `floor-check`,
  `lc31-listeners` and `font-race` pass.
- **Full suite, now running with the fixes: 45 of 52, not green.** The seven were rerun against `3f18a42`, the build live
  before this change, three at a time:

| Suite | Fails with the fixes on | Fails on the previous build |
|---|---|---|
| `boss-moves` | 3 of 4 | 3 of 4 |
| `flight` | 3 of 4 | 3 of 4 |
| `pathing` | 3 of 4 | 3 of 4 |
| `vanguard-front` | 3 of 4 | 3 of 4 |
| `readability` | 1 of 4 | 1 of 4 |
| `vader` | 2 of 4 | 1 of 4 |
| `deflect` | 15 of 32 | 10 of 32 |

All seven fail on both builds. `deflect` looked worse at first (7 of 14 against 3 of 14), so 18 more pairs were run: 8
against 7. Its checks are sensitive to the harness frame rate (`tests/README.md`), and the stepped Vader fights are
identical, so this is read as noise; the counts alone do not exclude a small difference.
