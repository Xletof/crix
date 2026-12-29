# The A08's missing sprites and white screen: the phone loses its GPU (2026-12-29)

**Reported by the HUMAN (Galaxy A08, Samsung Internet 31, build `d70a5ee`):** first load normal, the run starts in slow motion
and recovers; after a restart the page fails; after a reload the Title is oversized; some restarts later the sprites are
gone (circles only). On another try one run was exported and the next ended in a white screen. Which link each failure
was on is not known. No export exists of a failed run.

**Recovery built the same day, opt-in: `?eng=on,keep`, see `keep.md`.** The text below describes the game without it.

## What is established

- **The A08 runs WebGL**, until it loses it. The export (`raw/a08/`, candidate link, all tokens in force) says
  `renderer: webgl`: 79.6 fps in 81 s of play on a 90 Hz screen, p95 22.5 ms, 9 frames over 50 ms.
- **The oversized Title is the Canvas renderer:** after a reload the browser gave no WebGL.
- **Both broken screens are what the browser shows when its GPU process dies.** Reproduced in Chromium by killing it
  (`tests/lab/probes/gpu-loss.mjs`; `gpu-loss.png`: four phone pictures, then three from the container):

| Phone | Container |
|---|---|
| circles, text and blood, no sprites, no floor | Canvas renderer after one GPU loss |
| the same, but with a floor | the same after a restart: only the floor is painted again |
| white game area with a sad-face icon, dark page around it | WebGL after repeated GPU losses: the context never returns |

- **Why sprites vanish:** they are painted once into 2D canvases at boot, and the browser blanks every page canvas on a GPU
  loss. `willReadFrequently` does not prevent it (tried and dropped); `ImageBitmap` and
  `OffscreenCanvas` contents survived in the same test.
- **It is shipped behaviour, not new:** the build without any token loses its sprites the same way. With `eng=tex` the
  WebGL game gets them back after a single loss, because it keeps the art as numbers. In the Canvas renderer it does not.
- **No leak.** Over a run and five restarts, texture, framebuffer and canvas totals stay flat (container, B2-R10 link):

| Estimated from sizes, MB | Textures | Framebuffers | 2D canvases | Together |
|---|---|---|---|---|
| No tokens, WebGL | 174 | 96 | 78 | 348 |
| `efi2,b2td,tex,nofx,floor`, WebGL | 61 | 35 | 16 | 112 |
| No tokens, Canvas renderer | 0 | 0 | 91 | 91 |

## What is not established

- **Why the phone's GPU gives up.** Memory pressure on a 4 GB phone fits; nothing here proves it.
- **Whether the candidate loses it less, as often or more** than the reference.
- **The freeze after each restart.** In the A08 export every restart has, about 0.5 s in, one frame of 468 to 490 ms in which
  the game's own update, render and input take under 20 ms. The Title (446 ms) and the first run (345 ms) have one too.
  It is probably the "slow motion". All of them follow a floor request to `eng=floor`'s worker, so **`floor` is the
  suspect**, but the container shows no such freeze and no extra GPU work, so it is not proven.
  Later the same day, neither a PC nor an iPhone 12 showed it with `floor` on (`device-results.md`).

The restart's own frames in that export are 78 to 100 ms and 56 to 89 ms, where the Canvas session of 2026-12-25 on the
reference link had one of 601 to 624 ms. Different renderers and links: not a clean before and after.

## The GPU log

`?perf` exports now carry `gpuLog`: the last 40 page loads and GPU events on the device, with the renderer each load
got, the tokens, and every loss and recovery with its time and run count. It is kept in localStorage, so the export after
a white screen still tells what happened. `perf-recorder-check` 37 of 37; a link without `?perf` is unchanged against
`d70a5ee` (A fire, E restart: state, GL stream, pixels). The full suite was not run for this change.
