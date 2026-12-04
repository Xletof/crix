# PERF-0 — handset measurement protocol (iPhone 12, Samsung Galaxy A08)

Uses the B0 recorder that ships in the live build (`?b0=<label>`). It is opt-in and measurement-only: nothing new
is deployed for this protocol. **No target FPS and no historical handset figure exists. The point of these runs is
to produce the first real ones.**

## 1. What the B0 export actually records (verified in `src/systems/b0Telemetry.js`, `b0Report.js`)

| needed | B0 has it? | where / how |
|---|---|---|
| build id | yes | `run.build` (`__BUILD_ID__`: short SHA + build time) |
| full resolved configuration | yes | `run.url`, `run.query`, and the resolved gameplay and visual configuration |
| device model / OS / browser | partly | `run.device.ua` (user agent). The model is only as precise as the UA string: iOS Safari does not say "iPhone 12". **Write the model down yourself.** |
| viewport, DPR, touch | yes | `run.device` |
| frame-interval histogram | yes | `perf.frameMs`: 1 ms bins, 0–250 ms plus an overflow bin, from `game.loop.rawDelta` (the browser's rAF interval, unsmoothed) |
| median / p95 / p99 | derivable, exactly to 1 ms below 250 ms | from `perf.frameMs` (`histPct` in `b0Telemetry.js`) |
| long-frame frequency | yes | `perf.longFrames`: `[wallMs, ms]` for every frame over 100 ms (first 200 only) |
| run duration | yes | `clock.wallMs`, `clock.gameMs`, `clock.pausedWallMs` |
| combat workload | yes | `waves` (spawned, killed, max and mean alive), `player` (shots, Supers, melee), `enemies` |
| stutter tied to actions | **partly** | `timeline` rows `[wallMs, gameMs, code, …]` (waves, kills, hurts, Supers, melee, OVERRIDE, pauses) share the wall clock with `longFrames`, so a frame over 100 ms can be lined up with the event before it. **Frames of 34–100 ms, the typical "not smooth" range, are counted in the histogram but not timestamped**, so they cannot be tied to an action. |
| B0's own cost | yes | `perf.overheadUs` (per frame), `perf.saveMs` (autosave, only at quiet moments) |
| update vs render split, GC, heap, GPU time, temperature, battery | **no** | not observable from B0, and the browser does not expose GPU time or temperature. Record battery and power mode by hand. |

B0's measured overhead (smoke-b0, container): mean 30 µs per frame, worst single frame 4.2 ms.

## 2. Links (three, each a single variable away from the next)

All three run on the live build. Open each in a **fresh tab**.

| run | configuration | link |
|---|---|---|
| **P0A** | R1 production gameplay, default presentation | https://xletof.github.io/crix/?b0=P0A |
| **P0B** | R1 gameplay + the approved V2C + P1 + P2-A3 presentation | https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b0=P0B |
| **P0E** | the full approved B2-R10 package | https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1&b0=P0E |

P0A → P0B isolates the presentation layers; P0B → P0E isolates the B2 weapon package.

## 3. Procedure (per phone, about 15 minutes)

**Before the first run (write it down):**
- phone model and OS version;
- browser (Safari / Chrome / Samsung Internet) and its version;
- battery %, whether charging, Low Power Mode / power saving on or off;
- whether the phone feels warm;
- how many other apps or tabs are open.

**Do not screen-record during these runs.** Recording costs the phone frames and would contaminate the measurement.
If you want footage, make it a separate run afterwards and label it (`&b0=VID`).

1. **P0A, about 3 minutes.** Tap ENDLESS and play normally: move, shoot, use the Super and Broken Wings when ready.
   Stop at death or at about 3 minutes (pause → **B0 DATA** → **Share JSON**).
2. **P0E, about 3 minutes**, the same way.
3. **P0B, about 3 minutes**, the same way.
4. **P0A again, about 3 minutes.** If this repeat is clearly worse than run 1, the phone is heating up or
   throttling, and the comparison has to account for it.
5. For each run, add one line of your own: was it smooth? If not, when did it stutter (room start or banner,
   first Super, every Super, dense fights, Vader, after a restart, always)?
6. Send the four JSON files and your notes. Battery and power settings at the end too, if they changed.

**Optional cold vs warm check (one extra run):** after the phone has been idle and cool for 10 minutes, open
P0E, play 1 minute, then pause → RESTART → play 1 more minute. That shows whether the first minute or the first
Super differs from the rest.

## 4. What the analysis will do with it

- Per run: median, p95 and p99 frame interval; share of frames over 33 ms and over 50 ms; long frames per minute.
  All of it normalised by the workload actually played (enemies alive, shots, Supers), because the three
  configurations produce different fights.
- Long frames lined up with the timeline: room start or banner, Super cast, Broken Wings, Vader moves, wave start.
- P0A vs P0B vs P0E on each phone: whether the presentation layers or the B2 package move the distribution, and on
  which phone.
- Nothing will be inferred from frames B0 cannot see (§1). If a cause cannot be named from this, the next step is
  the opt-in recorder below. It is **proposed, not built**.

## 5. Proposed (not built, needs authorization): an opt-in per-second performance recorder

`?perf=1`, measurement-only, the same rules as B0 (never draws in the canvas, never calls `Math.random`, wrappers
only). It would add what B0 cannot:
- per-second frame-interval percentiles;
- a ring buffer of every frame over 33 ms, with the update and render split taken from Phaser's own
  `prestep`/`poststep`/`postrender` events;
- texture uploads and Web Audio nodes created in that frame (the counters PERF-0 used in the container);
- the timeline event nearest each slow frame.

It is a change to shipped source (a new module plus one install line), so per the PERF-0 brief its scope comes to
the HUMAN first.

## 6. Open question for the HUMAN

The HUMAN reports earlier builds felt better, but Pages serves only `FRIX`, so an earlier build cannot be played
side by side today. A historical handset comparison would need one of:
- a side deploy of a commit-pinned build, for example under a sub-path, which changes the deploy workflow;
- the HUMAN naming a build they remember as smooth.

Neither is assumed here.
