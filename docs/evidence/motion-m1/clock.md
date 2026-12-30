# One game speed: the slow start fixed in the normal game (2026-12-30)

HUMAN, on the phone: *"started slow motion at first second and then felt like tick rate was faster as the whole game was
faster"*. The cause was found and fixed on the `motion=m1` link first. Asked whether the normal game should get it too:
**"Fix the normal game"**.

**Cause.** Phaser's `TimeStep.smoothDelta` caps every frame at 16.67 ms for 120 frames after boot and after every return to the page.
Below 60 fps those seconds run in slow motion; when the 120 frames are up the game jumps to full speed.

**Fix.** Engine fix `clock` (`src/systems/frameClock.js`), on by default on every link, `?eng=off` for Phaser's own clock. No frozen
file was touched.

| | Phaser's clock | `clock` |
|---|---|---|
| speed in the first 60 frames at 60 / 40 / 30 / 20 fps | 1.00 / 0.67 / 0.50 / 0.33 | 1.00 / 0.98 / 0.96 / 0.95 |
| live, first 80 frames on a slowed-down page (11 to 12 fps) | 0.19 | 0.99 |
| the biggest step after a 180 ms hitch, in frames | 1.98 | 1.20 |
| a steady game, no hitch, uneven frames of 8 to 49 ms | | the same value, to 1e-9 |

What a player can notice besides the start: a hitch is now a short stop, not a stop followed by a burst of double speed. The time it
cost is dropped.

## Checks

- `tests/smoke-clock.mjs`: 10 of 10; on the previous build `1ead759` 4 of its 10 fail, the default link's.
- `smoke-motion-m1`: 85 of 85, section 10 included: the default link and the flagship play and draw as in `1ead759` when
  both are stepped by hand. `perf-recorder-check` 38 of 38. Scope ledger clean.
- **Full suite: 50 of 56, not green.** Failing suites run again beside `1ead759` at the same time (fails / runs, the regression run
  included on the left):

| suite | this build | `1ead759` |
|---|---|---|
| boss-moves | 3 / 4 | 2 / 3 |
| readability | 3 / 5 | 2 / 4 |
| pathing | 3 / 3 | 1 / 2 |
| deflect | 4 / 7 | 2 / 6 |
| music-tiers | 3 / 6 | 1 / 5 |
| b2r10 | the `b2td` diff, always | the same file |

`deflect` looked worse at first (3 of 3 against 1 of 3). Its failing check runs 26 s in, when both clocks agree (measured: 1.0 of
real speed and 52 ms a step on both), and three more pairs went the other way. It asks which of about nine samples of a 260 ms
sweep moved most.
`music-tiers` pauses the game and measures the synth on the audio engine's own clock; its boss-3 level lands on 0.0342 or 0.0351 around a
limit of 0.0343, on both builds.

## Two rigs leaned on the defect

- **Hand-stepped replays.** They leave `game.loop.delta` at the page's last real frame time, and the Demolisher's swipe and the pickups'
  magnet read it. The start-up cap happened to leave the same 15 ms on nearly every page. With `clock` it is the machine's
  frame time, and a `b2r10` replay parted at tick 739. Every such rig now pins 15. This also explains register #37: two
  pages holding 15 and 18.33 ms part at exactly tick 1280.
- **`smoke-captain-closeout`** opens a new page per section and samples beats of 40 to 170 ms, so it measured inside the slow motion. At
  real speed the harness sees one to three samples per beat: it failed 6 of 7 runs here, and 3 of 5 on `1ead759` once made to
  wait for the cap to end. It now draws one 60 Hz tick per harness frame and waits for the grenade to finish instead of 4.2 s.
  The 61 checks are unchanged; 6 of 6 here, 3 of 3 on `1ead759`.

**Not measured: a phone.**
