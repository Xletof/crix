# Recovery from a GPU loss: `?eng=on,keep` (2026-12-29)

**HUMAN: "Build GPU recovery"**, answering "Should I build the GPU crash recovery next, behind a flag?". Opt-in, not a
default. The defect: `gpu-loss.md`, register #33. **No phone has confirmed it yet.** Everything below is a container result.

![Without keep, with keep, and the notice](keep.png)

## What the player gets

| | Today | With `keep` |
|---|---|---|
| Loss while playing | the fight goes on, blind | the Pause menu opens; Resume continues the run |
| Sprites, floor, text after a loss | gone in the Canvas renderer, and in WebGL after repeated losses | all back |
| WebGL never returns | white box with a sad face | "GRAPHICS LOST" and a RELOAD button after 4 s |

- A reload starts from the Title: the run is lost, because runs are not saved.
- Blood and scorch marks on the floor are not kept. New ones collect as usual.
- Recovery does not stop the GPU from failing. If the browser closes the whole tab, nothing in the page can help.

## How

`src/systems/gpuRecovery.js`, installed from `BootScene`, needs `tex`. Art that `tex` holds as numbers is painted again from
them. The other textures (gradients, soft edges) are copied once after painting, at most 1 MB per frame, and packed off
the main thread. Each canvas is repaired when the browser gives that canvas back. No frozen file changed.

## Evidence (container)

- **`tests/lab/gpu-loss-check.mjs`** kills the real GPU process five times per run: on the Title, three times in a
  paused run and once in play. R1 and B2-R10 links, WebGL and Canvas renderer: 16 of 16 checks in WebGL, 13 of 13 in Canvas. Every texture, its GPU copy,
  every text and the whole frame are the same bytes before and after. Without `keep` the same check fails (365 of 514 differ).
- **Token absent, against `dcb86be`:** `eng=off` A fire equal in state, GL stream and pixels; the default link (A fire, E
  restart) equal in state and pixels; `eng=off` E restart equal in all three.
- **Token on, no loss, against the default link:** state and pixels equal on A fire, E restart and the Canvas renderer E
  restart; state only on 300 ticks of the E boss. Floors hidden, because each one is rolled afresh.
- The GL stream of an E restart differs from the restart on. The default link differs from itself at the same frame: the
  bytes of a freshly rolled floor.
- **Cost:** 23 to 27 ms of copying in all on the B2-R10 link, 3.4 ms in the worst frame; 11.6 to 20.2 MB of art kept in
  0.25 to 0.94 MB. The R1 link: 8 to 9 ms, under 0.5 MB. A phone's cost is unmeasured; `?perf` exports carry `copyMs` and `worstFrameMs`.

- **Full suite 49/52, not green:** boss-moves (FORCE PUSH), vanguard-front (lane separation) and vader (the power CUTS) fail
  one check each; the same three suites fail on the previous build (`default-on.md`). Run on the default link, so it covers the build with `keep`
  off. `perf-recorder-check` 38/38, `tex-check`, `floor-check` and the 20 scope contracts pass.

## What a second loss does

Chromium gives WebGL back about a second after a first loss. After a second one 4 s later it never did (watched for more than
two minutes), and new contexts were refused until about 2 minutes had passed. So on a phone that loses its GPU repeatedly the notice, not the repaired
picture, is the likely outcome.

The whole sequence with that block on (container, B2-R10 link): loss, Pause, Resume, second loss, notice, RELOAD, a new run in
the Canvas renderer, a third loss, repaired. No page errors.

The check switches that block off to test repeated repairs; the notice is tested separately.

## For the phone test

Links end in `&eng=on,keep&perf=2`. `gpuLog` in the export gains `crixrecovered` (time taken, what was repainted, what could
not be) and `crixgaveup`.
