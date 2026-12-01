# B2-R9 run-all: 48/52, NOT green, none new

`../run-all.txt` is the full sequential run at HEAD on a freshly started dev server (src unchanged since `6418671`).
R8's run-all was 47/52. Every suite that fails here also failed there.

None of these suites sets `?b2=`, so no B2 code runs in them, and R9's code needs `&b2ti=1` on top of that.
`head-*` files are this build. `old-f5f2213-*` files are the previous build (FRIX before R9), served from its own
worktree on :5174, with the test copied from that build and pointed at it.

| suite | run-all | standalone, HEAD | `f5f2213` | classification |
|---|---|---|---|---|
| smoke-deflect | fail (1/73) | **pass 73/73** | — | load-sensitive; passes standalone (as in R8) |
| smoke-nemesis | fail (1/20, VOLATILE) | **pass 20/20** | — | load-sensitive; passes standalone (as in R8) |
| smoke-captain-closeout | fail (2/60) | fail (1/60): "it never entered the punctuation queue" | fail (1/60): the same check | inherited (R8: the same check on HEAD and on `1b64c56`) |
| smoke-champion-placement | fail (6/60) | fail (6/60), twice | fail (5/60) | inherited (register #9; R5–R8 records) |

**champion-placement, the one check that differs** ("THE SAME SEED REPRODUCES THE SAME WAVE"):
- It failed in both HEAD standalone runs and passed in the one `f5f2213` run.
- It also failed in R8's run-all on the R8 game code, which is `f5f2213`'s game code. R8's standalone runs passed it
  on both builds.
- **The check is timing-dependent.** It compares two snapshots of the live spawn queue (`gs._spawnQueue`), each
  taken after a real-time 600 ms wait. A run where one more enemy has already spawned fails it. The failing
  queues show exactly that: three shooters ahead of the grunt in one snapshot, four in the other.
- The other five failing checks are the same on both builds.

**Not new.** The two suites that fail standalone fail the same way on the previous build, except for a timing check
that also fails on the previous build's code.
