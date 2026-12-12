# EFI-2 deployment check (2026-12-12)

`deploy-check.mjs <baseUrl> <sha> <outDir>` drives a production build as a handset would, for the three handset
arms (R1 `perf=2`; B2-R10 `perf=2`; the candidate `eng=efi2,b2td&perf=2`): Title → ENDLESS → about 20 s of play →
the Pause button → PERF DATA → Download JSON. Per arm it checks the build stamp, the query the page received, the
resolved `?eng` tokens, gfx-cache activation, PERF DATA hidden in play and shown in Pause, the session stored when
Pause opens, the exported `crix-perf/2` JSON (build, `meta.eng`, `gfxCache`, play frames, a run start), and no page
errors; it screenshots each arm in play. Desktop Chromium, software GL: it verifies the deployment, not performance.

- `local-3df90ac/`: `npm run build` of `3df90ac` (application source identical to `7c21830`), served by
  `vite preview`: PASS, 17 of 17 checks on each of the three arms. Screenshots looked at: R1 shows the R1 look;
  both B2-R10 arms show the V2C presentation and the B2 HUD.
- `live-dbcaeda/`: the live Pages build after `FRIX` was fast-forwarded `7239efb..dbcaeda` (Pages workflow run #330,
  `49040746518`, success, 2026-12-12 23:34 UTC). PASS, 51 of 51 checks (17 per arm); every page and every export
  carries the build stamp `dbcaeda 12-12 23:33`; the candidate resolves `b2td, gfx, hudtext, lc31` with nothing
  ignored and installs the gfx cache, both references resolve nothing and do not. `deploy-check-output.txt` is the
  full output.
