# Smoke tests

Headless Playwright driving the real game against the Vite dev server. There is
no unit-test layer and no test framework — each file is a standalone script that
boots the game, does something, measures it, and exits non-zero if the
measurement is wrong.

```bash
npm run dev            # in one shell — the tests need :5173 up
npm run smoke          # in another
npm run smoke -- --only cluster,flight
```

`run-all.mjs` runs them **sequentially on purpose**. Several reposition enemies,
pause physics or stop the game loop to take a measurement; in parallel they
would corrupt each other's world state.

## The suite is load-sensitive. Prove a regression before chasing one.

### A PAUSED SCENE PHOTOGRAPHS A FROZEN CAMERA FLASH

Every screenshot rig here pauses the scene before the shutter, because freezing
`tweens.timeScale` does not stop `scene.update`. But `scene.pause()` also stops
CAMERA EFFECTS updating, and `player-hurt` fires
`cameras.main.flash(120, 255, 80, 80)` — so a shutter that lands inside one
photographs a **flat full-screen red wash that never decays**. Twelve evidence
frames were lost to this twice before it was found, and it is invisible to the
obvious diagnosis: the flash lives on the camera, so walking every display list
in every active scene for a big red object returns nothing.

`gs.cameras.main.resetFX()` before pausing. `_sectorTint` needs the same
treatment for an unrelated reason — it is an ADD-blended screen-locked rectangle
at depth 9000 that is re-raised after the room banner, so zeroing it once after
`loadRoom` does not hold to the shutter.

### ENDLESS ROLLS A NEW ROOM MODIFIER ON EVERY ROOM LOAD

`loadRoom` picks one off `rng.waves` in endless mode, so loading the SAME room
twice for an A/B gives the two halves different modifiers. One matched pair here
came back DARKNESS against FRENZY — a different enemy speed and a different
ambient wash, in a comparison that was supposed to differ only in cover. Null
`gs._roomModifier` and re-emit `modifier-active` / `set-darkness` in BOTH halves.


Under sustained load this suite returns 26-28/29 with a **different** test
failing each run, and every failing test passes standalone. Observed across six
consecutive runs: smoke-boss-moves, smoke-vader, smoke-endless, smoke-moves,
smoke-pathing, smoke-progress, smoke-readability, smoke-nemesis-fx — spanning
doorway geometry, sprite drift, pathing and audio, which is not the profile of
one code regression.

Several thresholds sit close enough to their intended value that load tips them:
`smoke-readability` allows 40px of wind-up drift against a `rearBack` that
deliberately moves 30px, and it measured 43px.

**`smoke-deflect`'s throw section joined that list, measured 2026-08-20.** Its
section 4c photographs a 260ms saber gesture frame by frame in a ~20fps harness,
so every check in it that reads the gesture's size, its peak speed, or the
deferred stance's handover timing is sampling luck under load. Observed across
one ladder pass, on this box:

| run | result |
|---|---|
| standalone | 2 fails: gesture size + sweep carve-out |
| standalone | PASS |
| standalone | 1 fail: deferred-DEFLECTION handover |
| standalone | 1 fail: gesture size |

**Re-measured 2026-08-24, during the saber-emissive pass.** DEFLECTION was not
touched by that pass, and the saber glow is a pure reader that writes nothing
the section samples — but the glow is drawn on `postupdate` and the honest thing
to do was check. Three runs against the untouched `af3023d` source and two
against the new one, alternating, on the same box:

| source | result |
|---|---|
| `af3023d` (baseline) | 2 fails: blade peak speed + "no second saber was conjured" |
| `af3023d` (baseline) | 1 fail: "no second saber was conjured" |
| `af3023d` (baseline) | 1 fail: blade peak speed |
| with the saber glow | 1 fail: blade peak speed |
| with the saber glow | PASS |

The baseline failed **three times out of three**, including the check whose name
most invites blaming a new saber layer — on the build that has no saber layer.
Same failure, same rate, pre-existing. Do not retune DEFLECTION for it.
| full suite | 1 fail: gesture size |
| full suite | 1 fail: blade travelling fastest at the power frame |
| standalone | PASS |

Four *different* checks, and the **pre-ladder baseline produced the same two
failures on the same box** — which is what settles it. Every one of those checks
already says in its own failure text that it is reading whatever `u` the frame
happened to land on. Do not retune them from a red run; run the baseline.

`smoke-readability`'s "he is PLANTED through his wind-up" belongs on the list
too — it failed once in a full suite and passed standalone in the same session.

**Do not conclude either way from a failing suite run.** Run the baseline:

```
git checkout -q <last-known-good-sha>
node tests/run-all.mjs            # same box, same load
git checkout -q <your-branch>
```

If the known-good commit also fails, the instability is the machine. Measured
2026-08-13: `fed4241`, the commit live on FRIX at the time, came back 28/29
failing smoke-nemesis-fx.

This cuts BOTH ways and both mistakes were made on the same day. Four suite
failures that session were real bugs (a dead AI gate, a hitstop restore on the
clock it was slowing, two systems owning time.timeScale, a retreat that ran at
the player) — dismissing them as flakiness would have shipped every one. Then
several more were environmental, and treating those as regressions cost hours.
The baseline run is the only thing that tells them apart, and it costs one
suite.


## `?nofreeze=1` — mute hitstop, or measurements lie

Hitstop freezes `time.timeScale`, `physics.world.timeScale` and the **game-wide**
`anims.globalTimeScale` for 45–80ms on a heavy landing. Correct for a player,
poison for this harness: the headless loop runs at ~10fps, so one freeze
swallows most of a sampled frame and anything measured as "how far did this move
over N frames" reads short.

The symptom is the tell, and it cost two full suite runs to read correctly: a
**different** test failed each run — smoke-boss-moves, then smoke-vader, then
smoke-endless and smoke-moves — and **every one passed standalone**. Whichever
measurement happened to overlap a freeze was the one that lost. Three unrelated
files failing at once is shared state, not three bugs.

Every harness therefore loads `?nodlg=1&nofreeze=1`. `smoke-duel` deliberately
does NOT, because hitstop is its subject — same split as `smoke-dialogue` and
`?nodlg=1`.


## The files

**Assertions** — exit non-zero on failure, and are what "the suite passes" means.

| File | What it protects |
|---|---|
| `smoke-arc.mjs` | Cluster canister pops *above* the burst before descending |
| `smoke-boost.mjs` | Booster SFX sustains for the whole dive instead of blipping |
| `smoke-boss.mjs` | Boss phases fire once each at the configured thresholds and never reverse |
| `smoke-cluster.mjs` | Munitions lock **distinct** targets, flat scale, no ground phase, guidance lines cleaned up, generic hit beep suppressed |
| `smoke-controls.mjs` | The control-layout editor moves the real hit regions (not just sprites), persists, and resets |
| `smoke-debug.mjs` | Debug menu actions actually apply *and* the HUD re-syncs |
| `smoke-feel.mjs` | `?feel=f1`, `f2`, `key`: the move stick, his feet, the red Super key and the blade key. Every claim about the stick is asked of the old stick (`?feel=off`) in the same run and has to fail there. About 15 s |
| `smoke-squad.mjs` | `?gunners=g2`, the squad: the recorded container, any place to any place in all four rooms, two sides, the push, the retreat, lit shots, and the plain link tick for tick. Standalone: section 7 needs a `570c798` server on :5174 (`--old=`). `--only=1` … `7` run side by side: under a minute each. `diag-squad.mjs` measures whole fights, `film-squad.mjs` films staged scenes |
| `smoke-gunners.mjs` | `?gunners=g1`: a Gunner or Rifleman who loses his line inside the warning drops the shot, walks on and warns in full again; flickers and open fights are today's step for step. Standalone: section 5 needs a `9835ab3` server on :5174 (`--old=`). `--only=1` … `5` run side by side: under a minute. `diag-gunners.mjs` measures |
| `smoke-deflect.mjs` | DEFLECTION is a readable STANCE: eight directional parry families, the live blade matches `parryPose` frame by frame, the guard is not his aim pose, no other saber system may start while it is up, melee still lands — and a super is CAUGHT and returned as one bounded, non-homing orb that travels at a CONSTANT `PLAYER.superSpeed` (1080px/s) from release to termination with no ramp, settle or falloff, thrown by a dedicated saber power sweep that owns the blade and launches it on its power frame, whose 44px body did not grow with any of it, wearing a bounded three-remnant wake that lies along its real velocity rather than at the player, and which lives until it hits something or leaves the world |
| `smoke-depth.mjs` | Airborne objects draw over the room; nose tracks travel (no tumble) |
| `smoke-dialogue.mjs` | **The nemeses speak, and a stranger stays quiet.** No line repeats until its pool is exhausted; a first-time nemesis raises no card at all (the pacing contract); both scenes pause AND resume; a card refuses to open over the upgrade picker and is held rather than dropped |
| `smoke-duel.mjs` | **A nemesis encounter is a duel**: the arena locks to it, its phases turn at 66%/33%, and the bomber survives its own contact burst instead of dying to it. Also the one file that deliberately loads WITHOUT `?nofreeze=1`, because hitstop is its subject |
| `smoke-endless.mjs` | The climb reaches Vader, scales him, and carries on past. The arena rotation is the trap — derived from the current room index it sends every post-boss run back to the hangar, and Vader was unreachable in the mode people actually play |
| `smoke-flight.mjs` | The attack run banks, arrives under power, honours both speed caps, lights its exhaust |
| `smoke-hum.mjs` | Saber hum carries in the band a phone speaker can reproduce |
| `smoke-leak.mjs` | Primary fire is isolated from the cluster (no pool cross-talk) |
| `smoke-march.mjs` | The music plays the full 8-bar march phrase and loops at 32 beats, not the opening fragment |
| `smoke-nemesis.mjs` | **Variety, measured as an output space** — not that one roll looks plausible, since a generator returning the same thing 90% of the time passes every single-roll assertion you can write. VOLATILE and REGENERATOR are checked for their EFFECT in a live arena, because both are load-bearing on balance |
| `smoke-nemesis-fx.mjs` | The nemeses perform their moves, in their own colours — asserted by **iterating `NEMESIS_MOVES`**, so a move cannot be added without satisfying it. Same rule as `smoke-readability`, for the same reason |
| `smoke-nemesis-kit.mjs` | A nemesis looks and fights like its own enemy rather than a recoloured trooper: its marks, its weapon and its shot pattern — plus the pool-contamination check, since a tinted bolt handed back would leave ordinary troopers shooting in the nemesis's colour |
| `smoke-nemesis-memory.mjs` | **Continuity**, where `smoke-nemesis` covers variety: an escape returns scarred five sectors later, a nemesis dies once, and an heir succeeds it. The ledger is pure by design, so most of this runs as a direct import |
| `smoke-pathing.mjs` | Path QUALITY, not arrival — the shape of the route a horde takes, because "they arrived" and "they moved intelligently" are different claims and a long wall makes a conga line out of the second. Reports its figures without gating on them; it fails only when the run itself is broken |
| `smoke-progress.mjs` | Upgrades apply and stack, rooms tear down, stats persist — driven through the real `UPGRADES[].apply`, `GameScene.loadRoom` and the actual `loadStats`/`saveStats` pair |
| `smoke-readability.mjs` | **Can the player SEE the attack coming?** Every move draws a zone before it damages, one zone per attack, he is planted and his body winds up, the zone tracks its caster, he settles at saber range, a super cannot shove him, and a final pass with NOTHING silenced asserts the two systems never attack together |
| `smoke-clock.mjs` | One game speed from the first frame (engine fix `clock`): the loop's clock fed by hand, and a slowed-down page live; A = `?eng=off` |
| `smoke-world.mjs` | The living arenas (`&world=w1`, `w2`), in four parts that can run side by side (`--part=pure|same|rooms|levels`): colour rules counted on the painted floor, pictures on their bodies, every place walkable, the seeded fight identical with `w1` in all four rooms, no leak, holes and the dash. `pure` needs no browser |
| `smoke-models.mjs` | The repainted fighters (`&model=s1`), in three parts that can run side by side (`--part=pure|same|game`): every frame measured against the shape rules (scattered texels, one piece, no holes, an outline seen on three decks, side is not front, it walks), the hero's and the Captain's outlines untouched, the seeded fight identical, sheets the shipped size, guns and trait marks on the grid only while drawn, every way to die painted. `pure` needs no browser; `--shipped=<dump.json>` runs it on a dump of old sheets, which must fail |
| `smoke-shots.mjs` | The fire in pixel art (`&shots=f1`), in four parts that can run side by side (`--part=pure|same|game|big`): every shape, colour and flash against the rules of its language, the seeded fight identical down to each round's place, scale and hit circle, rounds out of the drawn barrel on the grid and stopped by the wall they break on, the shipped pictures unseen and given back, nothing left after a restart, the Super, Vader's catch and orb, the pod. `pure` needs no browser; `--fault=<name>` serves a module with a mistake in it, which must fail |
| `smoke-zones.mjs` | The rings and warning zones in pixel art (`&zones=z1`), in four parts that can run side by side (`--part=pure|same|game|moves`): how a zone and its blow are painted, the seeded fight identical with every kind of zone and real hits, the painted ground compared cell by cell with `Telegraph.contains`, rings at the feet by rank, the shipped drawings unseen and given back, nothing left after five restarts, and eighteen attacks thrown for real with no smooth drawing left on the deck. `pure` needs no browser; `--fault=<name>` serves a module with a mistake in it, which must fail |
| `smoke-carry.mjs` | His rounds evenly spaced however he runs (`&carry=c1`) and the gun that moves with his stride (`&motion=m1`), in five parts that can run side by side (`--part=pure|same|stream|walls|gun`): the hand on the gun in every frame, nothing installed without the flag (with `--prev=<url>` a seeded fight against another build, tick for tick), the gap between rounds in eight ways of running, no round passing another, hit circle, reach, auto-aim on a crossing man, a 20 px wall at 1600 px/s, four restarts, the drawn gun in eight directions and sixteen crossings, rounds leaving the drawn barrel. `pure` needs no browser; `--fault=<name>` serves a module with a mistake in it, which must fail |
| `smoke-restart.mjs` | Restarts leave no duplicate handlers and no stale arena |
| `smoke-rng.mjs` | Runs are reproducible from a seed, and the named streams do not couple |
| `smoke-score.mjs` | Kills, chain multiplier and wave bonuses all score |
| `smoke-default.mjs` | What a plain link gets since 2026-12-31 (`src/systems/look.js`), in four parts (`--part=pure\|live\|same\|rooms`): how a link is read, every part live, the plain link is the long link tick for tick, four rooms load and restart |
| `smoke-title.mjs` | Endless leads, and its record is the first thing you read |
| `smoke-ui.mjs` | **The interface keeps its own promises** (docs/engineering/ui.md), in seven sections: every line the game can say fits, clear of the pause lid; nothing said lies on anything else said, in every order; the busiest HUD uploads nothing, draws no `Math.random`, makes no object and no canvas text; a door or the iris covers each fade and is gone after; the second weapon's lamps and count follow every round; a lid fires on release, not when slid off, RESTART asks once; every letter on every screen at a whole size and inside the picture. `--selftest` breaks each once |
| `smoke-vader.mjs` | **The ladder is mechanics, not multipliers** — each Vader encounter adds a trick rather than a bigger number. Also: a DEFLECTION returns *the shot* (player texture, its own speed and reach, in `deflectedBullets`) and Vader's blade leaves its guard to meet it |
| `smoke-boss-moves.mjs` | Vader performs his own moves, a cancelled move takes its zone with it, and his afterimages are a real threat |
| `smoke-moves.mjs` | Nemesis moves MOVE the actor, and beating one pays (stagger + bonus damage) |
| `smoke-music-tiers.mjs` | Tiers change what the bed plays (calm drops the melody but keeps its pulse), and the director's heat rises faster than it falls, ignores a stale kill streak, and never outvotes the lifecycle phase |

**Diagnostics** — print numbers, no pass/fail. Run directly, not via `run-all`.

| File | Use it when |
|---|---|
| `diag-stick.mjs` | **From the thumb to his feet**: push to speed, start, stop, turning back after an overshoot, screen edge, a lift in the moment of a hit, walls, two scripted thumbs. `--q=feel=f1` for a link. Prints numbers, judges nothing |
| `shot-feel.mjs` | Strips of the red Super key filling, full and used, and of the stick's light. Look at them |
| `diag-flight.mjs` | A munition is missing: per-munition flight time, closest approach, end altitude |
| `diag-combat-text.mjs` | **What is the combat text covering?** Concurrent labels, how many overlap an actor's body, how many sit on a live danger telegraph, and the allocation rate — across six real fights. `--shots` also captures frozen frames of the Broken Wings casts and a Vader exchange. Run it with `--label baseline` on the old build and `--label after` on the new one; it prints an A/B you can read side by side. `--only-frozen` re-shoots just the stills (40s instead of 6min) |
| `diag-encounter.mjs` | Fight length and dps across the endless ladder. **Its bot never dies** (`lives = 9999`, revived in-frame), so its dps is an uninterrupted CEILING and `hp / dps` is not fight length — read it for RELATIVE comparison only. Sizing Vader's pool off it once shipped a 300,000-hp boss |
| `diag-arena-perf.mjs` | **What does an authored arena cost?** `node tests/diag-arena-perf.mjs <roomId> [label]`. Room-load time, EnvLight object count, display list, an outage entry, and frame medians/p95 in both power states. READ THE OBJECT COUNTS, NOT THE FRAME TIMES — this container's spread across two runs of an identical build is wider than anything an environment pass produces. A/B it by stashing `src/` only (`git stash push -u -- src/`), and copy the rig OUT of the tree first or the stash takes it with it |
| `diag-vader-perf.mjs` | **Did an effects pass cost anything?** Frame delta, display-list size and live tween count across a 30s boss stress fight. Run `--label before` on the baseline (`git checkout <sha> -- src/`) and `--label after` on the branch. Read the DISPLAY LIST, not the frame delta: two runs of an identical build measured 131.9ms and 140.6ms, a 6.5% spread that swallows any effect this instrument could detect. It also fails outright if fewer than 5 casts landed, because a benchmark of an idle arena is the "a refused call reads like a failed one" trap wearing a stopwatch |
| `smoke-audio.mjs` | Comparing SFX levels across the mix |
| `smoke-fragsfx.mjs` | Judging impact-sound *timbre* (low band vs crack band), not just loudness |

**Screenshots** — `shot-*` capture frames and assert nothing, on purpose.
Post-mortem rule 6: screenshots caught three bugs no assertion did. Freeze with
`scene.pause()`, not `tweens.timeScale = 0` — that does not stop `scene.update`,
so telegraphs tick on and destroy themselves before the shutter.

| File | What it photographs |
|---|---|
| `ui.mjs` | Helper, not a suite: `press(page, scene, label)`, `lid`, `said`, `pause`. **Find a button by what it says, never by a coordinate** |
| `shot-ui.mjs` | Every menu, card and HUD state, 720x1280, in three arms that can run at once (`<outdir> a\|b\|c`) |
| `shot-run.mjs` | A frame sequence across a whole attack run → `tests/out/` |
| `shot-boss-moves.mjs` | Vader's moves, one frame per BEAT |
| `shot-nemesis-moves.mjs` | Each nemesis move, at wind-up and at impact |
| `shot-dialogue.mjs` | The dialogue card in every shape it takes — a returning grudge, an heir (the LONG name, where the nameplate overruns), a kill, and Vader |
| `shot-busts.mjs` | The portrait busts |
| `shot-poses.mjs` | The attack pose frames |
| `shot-vader-language.mjs` | **Can the move be identified with its NAME hidden?** All seven live attacks — the four `shot-boss-moves` covers plus SABER COMBO and the two that live in his state machine, CHARGE and OVERHEAD SLAM, which had never been photographed at all. Four marks each (early wind-up, late wind-up, release, recovery) plus a continuous 8-frame sequence, because the claim under review is about MOTION and motion cannot be assembled out of four unrelated casts. Run it twice: plain for the labelled key, `--nonames` for the review sheet |

## Environment

Two paths are hardcoded in every file because this container provides them:

```
/opt/node22/lib/node_modules/playwright/index.mjs      # import source
/opt/pw-browsers/chromium-1194/chrome-linux/chrome     # executablePath
```

The chromium directory is **version-stamped and will change**. If every test
suddenly fails to launch, that is why:

```bash
ls -d /opt/pw-browsers/chromium-*                      # find the new one
sed -i 's|chromium-1194|chromium-XXXX|g' tests/*.mjs
```

## Things this harness will lie to you about

Every one of these produced a *false pass* in this project at some point. They
are the reason the tests are written the way they are.

**Headless runs at ~20 FPS.** Phaser `TimerEvent`s resolve coarsely — a bare
`delayedCall(70)` measures 150–220ms. Use generous waits. That is a harness
artifact, not a game bug.

**`page.evaluate` polling misses fast events.** A round trip costs 200–400ms, so
polling a ~900ms flight collects 2–5 samples and can miss an entire phase. Sample
from *inside* the page with a `postupdate` hook instead — it sees every frame and
costs nothing. This is what every flight test does.

**`b.y` is not where the object is.** Anything airborne renders at
`groundY - altitude`, so measuring distance or curvature against `b.y` silently
folds in up to 560px of altitude. It reports a munition directly above an enemy
as 560px away. Use `b.groundY` (set every frame in the fragment's `draw()`), and
recover altitude as `groundY - y` when you need it. This bug has now been fixed
twice, in `smoke-flight` and `smoke-arc` — in the second case it made the test
pass standalone and fail in the suite on an identical build.

**`smoke-deflect`'s "blade travelling FASTEST" check is a frame-rate
measurement wearing a physics claim.** `peakStepU` is the phase of the largest
PER-FRAME angular step across a 260ms sweep. At ~20fps that sweep is about five
frames, so which sample carries the biggest step depends on where the frames
happen to land — and the threshold is `> 0.5`. A/B'd properly for the first time
during the hangar pass: run four times against an untouched `a639ea6` with
`src/` stashed, it failed **three of the four** (u=0.314 / 0.333 / 1.392). It is
not a regression detector for anything; treat a failure here as noise unless the
same run also breaks a check that is not frame-sampled, and fix the instrument
before believing it.

**Fractional sampling of short sounds reports silence as "quiet".** Sampling an
envelope at a fraction of its expected length lands past the end of a sound that
stopped early, and the analyser dutifully returns a low number that looks like a
pass. Sample at **fixed millisecond offsets** from the call — see
`smoke-boost.mjs`.

**A pooled object's identity is not its liveness.** `active` cannot distinguish
"still my bullet" from "recycled and re-fired as something else". Guard deferred
callbacks with the `_gen` token, which `Bullet.fire()` bumps.

**Loudness is not timbre.** "It got quieter" and "it changed shape" are different
claims. To support a claim about character, measure *band ratios* — see
`smoke-fragsfx.mjs` (low body vs crack band) and `smoke-hum.mjs` (sub vs
phone-audible band).

**Index 0 of a live group is not a stable object.** `group.getChildren()[0]`
changes identity as members die, so frame-to-frame diffing of `arr[0]` compares
different objects. Key per-object state off the object itself.

**A long measurement runs in a live arena, and the arena fights back.** Anything
that records for more than a few seconds is recording while an idle player is
being shot at. When they die, `GameOverScene` calls `stopMusic()` and the whole
scene shuts down — the recording ends early against something that never
finished, and every check downstream measures the truncated version and passes.
`smoke-march.mjs` pauses the `Game` and `HUD` scenes for the length of its
recording (the music loop is a `setTimeout` on the audio clock, so it keeps
running while the scene is frozen) and asserts the bed is still started at the
end. God mode alone is not enough: a live arena also fires SFX on the same
AudioContext, and those oscillators land in an audio recording as if they were
part of what you are measuring.

**`iterations × interval` is not elapsed time.** A sampling loop of
`await sleep(300)` plus the sampling work itself costs meaningfully more than
300ms a pass, so a 108-pass loop labelled "32.4s" really ran for ~44s. Anything
compared against the *nominal* window — "how many notes should have played by
now" — is then wrong by that ratio, and an exactly-correct build looked like it
was scheduling 35% too many notes. Measure with `performance.now()` around the
loop and derive expectations from what actually elapsed.

**Polling an analyser on a timer is not measuring the audio.**
`getFloatTimeDomainData` hands you the most recent ~46ms whenever your timer
happens to fire, so on impulsive material — a drum kit — you double-count some
hits and miss others outright. The same unchanged kit measured 0.0255 RMS and
then 0.0326 on consecutive runs, a 28% swing on a build where nothing had
changed, which is more than the effect being tested. Use a `ScriptProcessor`
tapping the bus, which sees every sample exactly once; `smoke-music-tiers.mjs`
does this and asserts its own repeatability (measuring one tier twice and
failing if the two readings differ by more than 8%) *before* it compares
anything. An unstable instrument makes every threshold above it meaningless.

The same applies to `getFloatFrequencyData` for band content, and there it did
real damage: a polled 2-8kHz/0-400Hz ratio reported the hot tier as
comfortably brighter than the plain march, that number went into a commit
message as evidence, and re-measuring it sample-exactly showed the tier was
not brighter **at all**. A plausible-looking number from a noisy instrument is
worse than no number, because it ends the investigation. Split the signal with
biquad filters into separate ScriptProcessor taps and compare RMS per band.

**A module you `import()` from the test is not always the module the game is
running.** Under the Vite dev server, a file edited since the page loaded is
re-served with a cache-busting query, so a test doing
`await import('/src/data/rooms.js')` can get a *second instance* of a module the
app already holds. Every object identity across that boundary then fails:
`ROOMS.indexOf(spec)` returns -1 for a spec that is plainly in the array, and
`gs.roomSpec === ROOMS[2]` is false for the room you just loaded. The tell is a
check that passes on the first run after `npm run dev` starts and fails on every
run after you touch the module — which reads exactly like a real regression you
just introduced.

Compare by a stable field (`spec.id`), never by `===` or by an index derived
from `indexOf`, and prefer reading the value through the *app's* own accessor so
the comparison never crosses the boundary at all. This one had a real fix on the
other side too: `RoomManager.setRoom` used `indexOf` and so depended on getting
back the identical object, which would also have broken in production the first
time anything handed it a modified copy of a spec.

**One read of a fluctuating counter can be zero.** A single end-of-run sample of
a value that rises and falls (voices held, particles alive) lands wherever it
lands — the same build measured 0 and then 60 on consecutive runs, and the 0
would have passed a "no leak" assertion for entirely the wrong reason. Sample
throughout and assert on max, or on early-vs-late means if the claim is about
growth.

**A SCREENSHOT OF A CORRECT GAME CAN COME BACK BLACK.** Roughly one station
frame in twenty during the shuttle pass photographed a correct HUD over a black
or half-faded playfield, and every one of them looked exactly like a rendering
bug in the asset being photographed. Three separate causes, all in the rig:

- the arena carries the DARKNESS modifier at late sectors and blacks out **on
  its own clock**, so a run that sets the power state once catches later frames
  mid-outage;
- `hud.setDarkness(false, …)` starts a **fade**, and the shutter beats it —
  the overlay alpha has to be forced to 0, not merely asked to go there;
- a paused scene still renders, but the screenshot can beat its first paused
  frame to the canvas.

`shot-shuttle.mjs` re-asserts the power state before every shutter AND measures
the frame it just took (`meanLuma`, a small PNG decoder over `zlib`), retrying
up to four times if the playfield is under the floor for its state — ~28 lit,
~5 in the dark. If you are photographing a room in two power states, copy that
guard; a dark frame you did not expect is the instrument, not the game.

**`smoke-deflect` IS INTERMITTENT, AND IT IS INTERMITTENT ON THE BASELINE
TOO.** Measured during the junction pass: two runs on the untouched `0af4cf9`
gave one PASS and one `1 of 73 failed: the blade is travelling FASTEST as it
arrives there`; two runs on the pass's own build gave one PASS and one
`1 of 73 failed: the deferred DEFLECTION starts as soon as the blade is back in
his hand`. A DIFFERENT check each time, which is the signature of a sampling
race rather than a behaviour change — both are single-frame velocity/timing
reads in a ~20fps harness. DEFLECTION is frozen; do not tune Vader to make this
green. Re-run it, and A/B against the baseline before believing a failure.

**RUNNING ANYTHING ELSE ON THE MACHINE POISONS THE TIMING TESTS.** A
`vite build` and two `sheet.mjs` Chromium launches were run alongside a
`npm run smoke` during this pass; `smoke-boss-moves` failed with
`VANISH relocates him — moved 58px` against a `> 100` threshold and
`smoke-deflect` failed 2 of 73. On an idle machine `smoke-boss-moves` passed
immediately and `smoke-deflect` dropped to its usual single flake. The suite
takes ~17 minutes and the correct thing to do during it is NOTHING.

## Rules that keep these honest

1. **A/B any measurement against the pre-change build** (`git stash`) before
   trusting it. If the test does not *fail* on the old code, it is not testing
   your change. The `smoke-hum` numbers in `HANDOVER.md` were obtained this way.
2. **Screenshot it.** This project is heavily visual and several past "passing"
   tests were wrong assertions rather than working code. For FX under ~150ms,
   freeze first: `scene.tweens.timeScale = 0` and `physics.world.pause()`, then
   capture.
3. **If a test fails intermittently, fix the measurement, not the threshold.**
   This has been true of every intermittent failure this harness has produced —
   see the table in `docs/POST-MORTEM-vader-moves.md` for six of them in a row.
4. **Never silence the system you are testing against.** Every boss test used to
   open with `b.cooldown = 1e9`, which is exactly what stops the AI the new moves
   were colliding with — so the harness could not observe the bug that got the
   release rejected. Silence a clock to stabilise a MEASUREMENT if you must, then
   run one pass with nothing silenced and assert the result is still coherent.
   `smoke-readability` is built that way.
5. **A refused call reads exactly like a failed one.** `_castBossMove` returns
   null while another attack owns the actor; every probe then reads zero, so
   "the move did nothing" and "the move never ran" are indistinguishable and half
   the checks pass vacuously. Assert the thing under test actually ran.
6. **Assert at the registry, not per feature.** Checks written per-move get
   forgotten when a fifth move is added — which is how two of four boss moves
   shipped drawing nothing at all. Iterating `BOSS_MOVES` has since caught two
   new moves with no body tell on their first run.
7. **Freezing tweens and physics is NOT freezing the game.** `scene.update` keeps
   running, so telegraphs tick on and destroy themselves before a screenshot
   lands. Use `scene.pause()` — it stops update and keeps rendering. Four rounds
   were spent blaming drawing code for a zone that was no longer in the frame.
8. **The camera lerps.** Teleport an actor and freeze immediately and you catch
   the camera still travelling, which is how a screenshot pass came back with the
   fight jammed against the bottom edge. Settle it before casting anything.

### Three more ways this harness will lie to you

**The bot never dies, so its dps is a ceiling and not a fight.** `diag-encounter`
sets `lives = 9999` and revives the player in-frame inside `step()`, deliberately,
so a death cannot end a measurement early. That makes `hp / dps` answer "how long
to chew through this pool while taking no consequences" — which is not how long a
fight takes. Sizing Vader's hp pool off it produced 300,000, shipped, and came
straight back from the phone as unkillable. Use the harness for RELATIVE
comparison; every absolute stays a playtest. (This file and the top of
`diag-encounter.mjs` both already said so.)

**`git stash push src/` stashes NOTHING when the change is already committed.**
The "before" half of an A/B then runs the fixed code, and the comparison shows
the fix on both sides while looking perfectly well-formed. Check the pre-change
file out explicitly — `git checkout <sha> -- <path>` — and restore it after. And
prove the revert actually landed by looking at the ARTEFACT, not by grepping for
a token: the grep used here (`ffd166`) matched the new explanatory comment as
well as the old code, so it returned 1 in both states and confirmed nothing. The
before-screenshot showing the bug is the only proof that the before-run ran the
buggy build.

**A freeze timed past the shorter-lived thing flatters the change.** The Vader
capture froze 260ms after the last hit. An ordinary label lives 420ms and the
duplicate being removed lived 780ms, so the "after" frame caught only a fading
CRIT and no numbers at all — it looked like a triumph and was an artefact of
when the shutter opened. Both sides of an A/B must be sampled where the
SHORTER-lived subject is still alive; this one moved to 90ms.

**A test that samples too early cannot tell LATE from NEVER.** `smoke-endless`
waited a flat 2500ms after Vader's wound and then read `!!gs.doorZone`. The exit
opens on a 1500ms `delayedCall`, which resolves at 3484ms in this harness — so
the check was reading the container's frame rate, and it reported a soft-locked
endless run when the door was merely still opening. Worse, the walk that follows
was wrapped in `if (gs.doorZone)` using that same early sample, so a late door
SKIPPED THE WALK ENTIRELY and produced a second, invented failure ("walking out
does not advance the sector") when nothing had walked anywhere. Poll for the
condition, bound the poll generously, and **report the measured delay** — a
failure that says "opened 3484ms after the wound" and one that says "never
opened inside 10s" are different bugs and must not print the same line.

**Hand-staging past a production hand-off leaves it untested.** The same file
called `gs.spawnBoss(...)` directly the moment the boss room loaded, skipping
`_onArenaCompleted`'s boss branch — the survive-the-swarm round, the cull, the
800ms spawn — and fighting Vader with `arenaActive` still true and waves still
spawning, which no real run ever does. Proved by injecting a soft-lock into that
branch: the file stayed green. It now clears the arena and lets the game spawn
him. **If you cannot break a code path and see the test fail, the test does not
cover it** — inject the bug and check, rather than assuming the staging is
equivalent.

**A wrong argument to a staging call reads as the feature not existing.** A
throwaway rig for the parry called `gs.spawnBoss({ encounter: 3 })`, but the
signature is `spawnBoss(bx, by, opts)` — so `boss.x` became an *object*, every
velocity step appended `NaN` to it as a string, and the boss had no numeric
position at all. Every angle derived from it came out `NaN`, the probe bullet
never moved, nothing was ever deflected, and the rig reported "never caught a
parry frame", which is exactly what a missing parry would report. The tell was
in the diagnostic dump, not the failure line: `bx` serialised as
`"[object Object]NaNNaNNaN…"`. **Failure messages on a staged rig should print
the staged state, and staging should assert it** — `Number.isFinite(boss.x)` is
one line and would have failed in the right place.

**A postupdate probe cannot compare a pose to the fields that produced it on a
collision frame.** Phaser's order is PRE_UPDATE (`Boss.preUpdate` ticks the parry
timer and *draws* the blade) → UPDATE (scene collisions run; a bolt meets Vader
and `parry()` writes a **new** angle, arc and timer) → `postupdate` (your probe).
So on the frame a parry is requested, the sprite still shows the previous pose
while the fields already describe the next one. `smoke-deflect`'s
blade-agrees-with-`parryPose` check read a 135° disagreement on correct code —
which is the arc, not an error. The fix is to watch for the call rather than
guess at timing: wrap `parry()`, set a dirty flag, and skip exactly the frames
where it fired. This is the instrument-side view of the "a collision-time pose
lands one frame after its effect" trap in `CLAUDE.md`.

**Slow the clock, do not sample the shape.** A parry is 300ms — six frames here
at best, and a screenshot takes far longer than a frame — so photographing it as
it happens gives you one arbitrary point of the curve. `tests/evidence-deflect.mjs`
raises `parryMs` to 6s and pins `_parryT` to the fraction it wants, then shoots
through the **real** production draw path. A slow-motion camera, not a
reconstruction. The same applies to `superAbsorbGraceMs`/`superReleaseMs`. The
alternative — reimplementing the pose in the rig — produces pictures that agree
with the rig forever, whatever ships.

**Sample a physics curve against the OBJECT's own clock, not the wall's.**
HISTORICAL in its specifics — the orb's speed is a constant now — but the
technique is the general answer for any timed curve. The returned super's speed
followed a 350ms launch-to-cruise curve, and this harness's first sample of it
lands 50-90ms in — so "assert 600px/s at release" cannot pass
on a correct build. `smoke-deflect` records each sample paired with the orb's own
`_settleT` and compares it against the curve evaluated at that same `_settleT`.
That proves the launch value, the shape and the floor at once, and it is immune
to the frame rate. Related: a guard that reads a slowed timer ONCE and only
complains when it is in the wrong RANGE says nothing when the event has already
finished — check the largest value a per-frame sampler ever saw instead.

**A rejected design leaves its checks behind, and they will pass on the
replacement's absence.** The launch-to-cruise curve below was later deleted
outright — handset review rejected the concept, not the tuning — and every band
check that had been written to protect its shape then had to go with it, because
a constant speed satisfies "never dips below cruise" perfectly. What replaced
them asserts the new claim positively (every sampled frame within 3px/s of
`PLAYER.superSpeed`) AND comparatively (the first third of the flight against
the last third, within 2px/s), because a spread check alone passes on a curve
that happened to be sampled inside one band. Do not keep an obsolete test for
the safety of its check count.

**Assert against the SOURCE a value is derived from, not a copy of it.** The
orb's speed is `PLAYER.superSpeed`, so `smoke-deflect` compares the two
constants rather than either against a literal 1080. A literal in the test is
the same defect as a literal in the config: it agrees with itself while the two
things it is supposed to hold together drift apart.

**Start and end values do not protect a curve — its SHAPE is the thing being
reviewed.** HISTORICAL: the curve this lesson comes from was deleted, and the
returned super now travels at one constant speed. Kept because the lesson
generalises. The first launch-to-cruise curve passed "launches at 600, cruises
at 470, never dips below cruise" and was rejected on a handset anyway:
`(1-u)^3` sheds two thirds of the excess in the first fifth of the window, so
the launch frame and the cruise frame are the same frame. The checks were true
and the feature did not exist. The fix at the time was to bin the samples by `u`
and assert a floor in each band; those band checks went out with the curve, and
what replaced them is described in the lesson above.

**A pose ticked after the block that draws it is one frame stale, and at 20fps
that is most of the gesture.** The super throw's phase was advanced in
`_tickMechanics`, which runs after `preUpdate`'s weapon block; the test compared
the live blade against `superSwingPose` at the phase it read at `postupdate` and
saw 90 degrees of disagreement. The instrument was right and the game was wrong
— on the launch frame the orb left while the blade was still short of the throw
line. Moving the tick ahead of the draw fixed both. When a pure-curve check
disagrees with a live sprite, suspect the ORDER before the curve.

**Kill the tweens between staged runs.** VANISH ends with `spin(scene, b)`,
which tweens the WEAPON SPRITE's rotation and keeps writing it after the move is
over. A VANISH the AI ran in the gap between two staged throws was still turning
the blade during the second one, and the pose check read 150 degrees of a tween
nobody had cancelled. `gs.tweens.killTweensOf(b.weaponSprite)` at the top of
each run. This is also a standing hazard in the game, not only in the harness.

**Photograph the thing the beat is about.** The throw evidence was first staged
on the 900px lane the flight cases use. The camera follows the PLAYER and shows
~1196px of world, so all nine beats of "did Vader visibly throw it?" came back
with Vader cropped off the top edge. A staging that is right for one claim is
routinely wrong for the next one.

**Give a projectile measurement a RUNWAY, not just a lane.** The same flight was
measured across a 520px gap — 19 frames on a healthy harness and ONE on a
stalled container, where a single 500ms step covers a third of the lane. Two runs
in four then failed with "1 frames of it", which is indistinguishable from a
projectile that never launched. The volley still happens at 520 (any further and
`PLAYER.superRange` cannot reach him); both actors are moved onto a 900px
north-south lane while he is still holding it. Pick the geometry from what the
measurement needs to survive, including a bad machine.

**Put the shutter INSIDE the game when the thing photographed is shorter than a
round trip.** `tests/evidence-superorb.mjs` had to catch a ~1.3s flight and a
110ms compression beat. "Wait from Node, then pause, then screenshot" costs
200-400ms per `page.evaluate`, during which a 405px/s orb covers up to 160px — a
mid-flight capture came back showing the orb already landed and Vader mid-slam,
and the picture is of the slam. The rig now installs a `postupdate` hook that
tests the condition and calls `scene.pause()` on that very frame; Node only has
to notice it is paused. Two corollaries learned the hard way: arm the NEXT
shutter while the scene is still paused, or the gap between resume and arming
swallows the state; and resuming a paused scene hands the next update an
oversized delta, so a trigger window narrower than that jump gets stepped over.

**A trigger radius cannot photograph a dodge, because the margin IS the
measurement.** A fixed "pause when the orb is within 130px" missed a walk that
cleared by 233px and produced no picture at all. The dodge shutters fire on the
first frame where the gap starts GROWING again — the closest approach, whatever
it turns out to be.

**"hp went down afterwards" is not evidence that the thing under test hit.** The
same rig reported two failed dodges that were clean misses: the player had been
hit by Vader's own attacks while the orb sailed past. The returned super deals a
flat 455, so the hurt log is attributable — every check now asks whether a 455
landed, not whether hp moved. Related: a `player-hurt` listener registered per
case and never removed made one hit read as four, all with identical
timestamps.

**A rig's own conveniences destroy the measurements they were added to protect.**
The staging pin in that file healed the player every frame (so every dodge was
vacuously clean), held the guard stance open for 60s (so "does he resume offense
after the launch?" was answered by the rig, not the game — a guarding Vader is
forbidden to start anything), and pinned his position (so "he moves during the
stored-energy beat" could never happen). They are three separate switches now,
and the release turns off the two that are only correct before it.

**Read a mutated config back through the OBJECT, not through your own import.**
The slow-motion guard in `evidence-deflect.mjs` reads `_parryT` off the boss
after calling `parry()`. Reading `ENDLESS.bossMech.parryMs` back from the rig's
own `import()` proves only that the rig agrees with itself: under a Vite HMR
`?t=` URL the app holds a different module instance and the mutation never
reaches it.

**A measurement whose subject depends on an uncontrolled variable is
intermittent, and widening the threshold hides it.** `smoke-deflect`'s
super-return flight checks passed three runs in four. The orb is released ~1s
after the volley lands, and Vader spends that second walking to his standoff
range — so it spawned into a gap that was sometimes 500px and sometimes 90, and
at 90px it reached the player and died inside two frames with nothing to measure.
The block now pins him still on a clear 520px lane. Whether that gap is 90 or 500
is his pathing's business and `smoke-boss`'s problem; what the orb DOES once
released is this file's.

**Pellet spread is geometry, not the feature.** The same file first fired a real
30° super spread from ~380px and absorbed 5 pellets on one run and 3 on the next,
because the outer pellets miss a boss who is also moving. Whether a wide pellet
connects is `circleOverlap`'s business. The volley is now fanned in ORIGIN and
aimed at him, so all five reach the guard and the count under test is the number
that come *back*.

**Reading live `hp` when you meant `hpMax` measures what the boss already did to
you.** "The returned super cannot delete a full-health player" compared 455
damage against `p.hp`, sampled after a one-second absorb-and-release wait during
which Vader had taken the test player from 1000 to 150. The check failed, and it
was right about nothing.

**A census counts what EXISTS, and what matters is what is DRAWN.** The combat-text
diagnostic's first version filtered the display list on `type === 'Text'`. That was
fine against a build that destroyed each label — and wrong the instant labels were
pooled, because a retired one stays in the list forever with its old string set. It
reported the change that *cut* peak concurrent labels from 79 to 28 as having raised
them from 12 to 21. The fix is one clause (`o.visible && o.alpha > 0.02`); the lesson
is that changing a lifecycle can invalidate an instrument that never mentioned it.

**Photograph the subject on purpose; do not hope it walks into frame.** Four
consecutive attempts at a "Vader mid-move, being hit" still came back with no Vader
in them — first because `spawnBoss()` was called without the coordinates it takes
(so no boss existed, the move was refused, and an empty deck photographed as a clean
pass), then because the camera follows the player and the player was elsewhere. Place
the actors, assert the cast returned non-null, and only then open the shutter.

**A check can be protected by a guard you did not mean to test.** The "a stranger
raises no card" check passed happily against a build with its gate removed,
because a *second* guard downstream returned null anyway. Deleting one line is
not an A/B — the A/B has to be the regression that would actually happen. Here
that was a generic fallback entry, the thing someone adds when they want
strangers to speak too, and against that the check failed immediately.

**Repeats must vary exactly one thing.** `--mode vader` got `--repeats` to measure
wall-clock noise, and its first version seeded the bot's upgrade build off the run
index too. Three runs of one rung came back 4.6s, 21.1s, 4.6s — a "348% spread"
that was mostly three different players. The second attempt seeded per encounter,
which made rung-to-rung comparison mix hp scaling with build luck. It now seeds
once for the whole ladder, so rung n's build is a true prefix of rung n+1's, and
asserts across the repeats that the build did not vary.

**Anything that spawns a boss or a nemesis must load `?nodlg=1`.** The dialogue
card pauses Game and HUD and waits for a tap. Without the flag the bot sits behind
it for the entire cap — the first run after the narrative landed reported
encounter 1 as 180.2s with 45,826 of 46,000 hp left. Eleven files carry the flag;
`smoke-dialogue` deliberately does not.

**Sampling a beat on the frame it BEGINS can photograph the one frame two moves
share.** The first Vader visual-language sheet came back with SABER THROW and
CHARGE producing near-identical "release" stills, which read as the two moves
still being confusable. They were not: both marks had landed on the telegraph's
own commit bloom, which is generic across every lane zone in the game and fires
exactly as `act` begins. The moves diverge on the next frame — one has thrown
its blade, the other is travelling. `shot-vader-language` now holds three frames
past the beat. A frame index is part of a measurement's definition, and "the
first frame of the phase" is a specific and often unrepresentative choice.

**A threshold expressed as a fraction of a SHORT window is a threshold on the
frame rate.** The same harness asked to freeze at 95% of a wind-up. At ~50ms a
frame a 420ms wind-up yields exactly one frame above 0.9, and whether it exists
at all depends on the machine: a probe caught 0.75 then 0.95, a full run caught
0.75 then 1.17 and reported "never reached the mark" on a build that was fine.
The fix was not a smaller number — it was accepting `tel.committed` as
satisfying a late mark, which removes the race in both directions. Third
instrument in this file to learn the same thing.

**A measurement window that runs past the moment of truth proves nothing.**
`smoke-readability`'s "the saber comes back to his hand even after he moves"
kept flickering under suite load, so it was rebuilt to measure the closest
approach rather than one instant. It then passed on the fixed build — and
passed just as happily with the homing frozen to the coordinates he had left,
which is the exact bug it exists to catch. A stale blade ALSO ends up in his
hand: it flies to the old point, is caught there, and the sprite snaps back to
him. Every frame after that catch says "it came back" for both builds. Bounding
the samples to `_saberAway` — the flag that is true only while the blade is out
— is what made it discriminate.

**Some claims have no honest pixel threshold; compare two distances instead.**
The same check then read 76px on the fixed build, because the catch fires inside
26px and the last in-flight sample sits one frame of travel back — 76px on a
quiet machine, more on a busy one. Any bound on that number is a bound on the
frame rate. What does not move with the clock is WHICH of two candidate
destinations the blade ended up nearer: him, or the spot he left. Homing reads
26 vs 220; stale reads 92 vs 31. Ratios survive a slow machine, thresholds do
not — and this is the third instrument in this file to have learned it.

**Displacing, spawning or interrupting on a wall-clock delay is a race you lose
in both directions.** That check displaced Vader 1750ms after the cast. Under
load the blade was still outbound and the sample landed mid-flight; run
standalone, the blade had already been caught by then and the displacement moved
a saber that was back in his hand, so the check was vacuous in exactly the runs
where it was green. The trigger now fires from the flight's own state — turned
around and closing — sampled on the game's `postupdate`.

## LIGHTS OUT / SUPPRESSION rigs (added with the experiential-truth pass)

Three files, none of which assert "it looks good":

- **`tests/diag-lights-ab.mjs`** — the only trustworthy way to measure a
  darkness effect here. Pauses the Game scene, photographs ONE frame with the
  blackout overlay at alpha 0 and then at 1.0, and reports mean luminance in
  rings **around the player**, plus the gradient's own alpha read off the
  texture. Two traps it exists because of:
  - **Chromium screenshots are PNG colour type 2 (RGB, 3 bytes/px), not RGBA.**
    A decoder assuming 4 shears every row and reports the darkened frame as
    *brighter* than the lit one. That happened, and the numbers looked plausible.
  - **Before/after shots of a LIVE fight photograph different rooms.** The camera
    moves, so a 6x luminance swing between them means nothing. Freeze first.
- **`tests/shot-lights-out.mjs`** — the sequence on the real event path.
  Silences the boss's ATTACK clocks for the photographs (a boss mid-charge
  answers "what does the room look like" with a full-screen red hurt flash),
  snaps the camera after any teleport (it lerps at 0.22, and the pocket tracks
  the PLAYER, so a mid-lerp shot catches them outside their own sight radius),
  and **prints the live afterimage count before photographing ECLIPSE** — a
  shot of "eclipse" with zero clones in it is the classic vacuous pass.
- **`tests/diag-suppression.mjs`** — every player verb before/during/after, on
  the real `boss-disarm` event. Reads the HUD state FIRST inside each probe:
  every verb below it SPENDS something and emits a refresh, so a reading taken
  afterwards photographs an emptied meter rather than the state under test.

### A frame-rate lesson worth its own entry

Measured during this pass, **this harness renders a frame every ~190ms under
load** — not the ~50ms the rest of this file assumes. Consequences:

- No wall-clock threshold can distinguish a 110ms hard cut from a 420ms ease,
  because both complete inside one frame gap. The onset check in `smoke-vader`
  is asserted in FRAMES instead: the first frame showing any darkening is
  already near full for a cut and still climbing for an ease, which
  discriminates at 60fps and at 5fps alike.
- An in-page `await setTimeout(16)` loop is NOT a substitute for a `postupdate`
  hook. Measured, it returned **one sample for a 260ms window**, because a sleep
  resolves on the next rendered frame.
- Phaser tween CHAINS advance one link per frame here, so a three-link 190ms
  flicker takes ~600ms of harness time. That is an artifact, not a game bug.
- A chain is not a tween: `killTweensOf` does not reliably reach into one, so
  `HUD.setDarkness` holds the handle and stops it explicitly.

### Baseline comparisons for the three suites that failed the full run

Recorded during the experiential-truth pass, so the next session does not
re-investigate them. All three are pre-existing and none is a regression.

| suite | full suite | standalone | verdict |
|---|---|---|---|
| `smoke-boss-moves` | FAIL 1/18 — "costs them a dash charge" | **PASS 18/18**, twice | load-sensitive; the diff under test touches no dash, push or boss-move code |
| `smoke-deflect` | FAIL 13/73 | 73/73, then FAIL 1/73 on a **different** check | section 4c, see above — a **fifth** distinct check across this session's four runs |
| `smoke-readability` | FAIL 2/19 | FAIL 1/19 — "he is PLANTED through his wind-up" | **reproduces on the pre-change build**, which failed the same check plus one more |

Two of these are worth understanding rather than re-running:

- **`smoke-deflect`'s 13-failure run is ONE failure, not thirteen.** The first
  check in that block is its own occurrence guard, `sweepFrames > 3` — a FRAME
  COUNT. Under full-suite load this harness renders one frame every ~190ms, so
  a 260ms sweep yields one or two frames and the guard cannot pass. Every check
  after it consumes samples that were never taken. DEFLECTION is frozen: do not
  retune it because its photographic gesture test cannot be photographed on a
  loaded box.
- **`smoke-readability`'s "PLANTED" check reports `0px/s drift 93px`** — speed
  zero, displacement 93px. Planted, but moved discontinuously between two
  samples 190ms apart. The threshold is `drift > 40`. On the pre-change build
  the same check reported `drift 50px` and also failed. The instrument mixes a
  per-frame speed with a whole-window displacement, and at this frame rate the
  second one measures the machine.


## A dev server that has had `src/` swapped under it will lie to you

**Measured 2026-08-24, six confident false failures in one run.** The baseline
A/B procedure (`git checkout <old> -- src/`, run, `git checkout HEAD -- src/`)
happens while `npm run dev` is live, and Vite's module graph does not always come
back cleanly: a later run reported six arena-darkening and parry checks failing
on source that passes 116/116 the moment the server is restarted. The failures
were plausible, clustered, and entirely fictional.

So: **after any baseline checkout, kill and restart the dev server before
trusting the next measurement.** And if a run fails checks in a system you did
not touch, restart the server and re-run *before* investigating the code. Note
that a second `npm run dev` does not replace the first — it takes the next free
port and the old server keeps serving 5173.

**Stopping a server by its `npx` PID does not stop it (2026-12-10, EFI).** If
the server was started as `npx vite … & PID=$!`, `kill $PID` ends `npx` and
leaves its `node … vite` child serving :5173. A base A/B then measures HEAD.
Start the server as `node node_modules/vite/bin/vite.js --port 5173
--strictPort & PID=$!`, so the PID you own is the server. Then confirm what it
serves before trusting a run. For example, curl a file that exists on only one
side. Vite answers a missing path with `index.html` and a 200, so check the
body, not the status.

## The returned super: 455 is the damage, 620 is the ceiling

`smoke-vader`'s frozen-values block used to assert `superReturnDamageMax === 620`
under a label that said it protected "the returned super's damage". Both halves
were individually defensible and together they were misleading enough to produce
a wrong report. The runtime is
`min(superReturnBase 180 + superReturnPerPellet 55 × pellets, 620)` over
`PLAYER.superPellets` = 5, so the delivered number is **455** and the ceiling
does not bind until eight pellets.

There are now four separately-named checks: the speed, the schedule, the derived
455 ("THIS is the delivered damage"), and the ceiling ("it is not reached — never
report it as the damage"). The 455 is computed from the live config rather than
written as a literal, so the assertion and the game cannot drift apart. The same
derivation already existed in `smoke-deflect` as `expectDmg`.

## Dark-arena rigs (added with the art-direction + ownership pass)

- **`tests/shot-saber-glow.mjs`** — Vader's saber across its whole combat
  vocabulary in darkness, plus a matched A/B on one frozen frame. Writes
  `docs/evidence/saber-glow/`. Five ways it lied before it told the truth, all
  of which produce a *clean-looking* result:
  - **A dropped `page.evaluate` argument.** `forceDark(on)` never passed `on`,
    so the helper took its early return and every shot photographed a lit room
    while every probe reported the glow missing. A dropped argument is
    indistinguishable from an unimplemented feature. Two runs.
  - **Banner text instead of registry ids.** `_castBossMove(b, 'SABER THROW')`
    returns null — the id is `saberthrow`. A refused cast reads exactly like a
    move that ran and did nothing. Assert the cast fired.
  - **A comparison against a key that does not exist** (`p.w.rotation`, where
    the sampled object names it `rot`) reported a mismatch on numbers that were
    identical. `undefined === undefined` is the failure mode to fear here.
  - **The rig's own forced darkness cancelled underneath it** by a real
    activation's 2.6s turn-off. Silence his mechanic clocks at SETUP, not later,
    and drop any `_lightsEndEv` the owner has already armed.
  - **A hush that sweeps the enemies also sweeps ECLIPSE's clones**, so the
    composition measured zero clones after spawning three. Count before hushing.
  - And the standing one: a full-screen hurt flash photographs as a flat red
    rectangle, and on a **paused** scene it never fades. Heal, let it run out,
    then pause — in the SAME round trip as the telegraph sweep, or 50-200ms of
    live game opens a fresh telegraph on top of the thing being measured.
- **`tests/shot-dark-arena.mjs`** — the encounter-6 sequence, plus a matched A/B
  on **one frozen frame** (`scene.pause()`), plus the vignette's own alpha
  profile read off its texture. Writes `docs/evidence/dark-arena/`.
- **`tests/diag-lights-cadence.mjs [seconds]`** — a real Vader 6 fight with
  **nothing silenced**, hooking `set-darkness` and folding the raw on/off tape
  into events, gaps and per-minute. It hooks the event rather than the new state
  owner on purpose: that is the last thing this build and `577761e` have in
  common, so the same rig measures both and the numbers are comparable instead
  of asserted.

### Five ways these lied before they told the truth

- **A `TweenChain`'s config has no `onUpdate` to hand down to its links.** The
  arena tint animated a scalar that nothing ever read, and the rig photographed
  a fully lit room half a second into an *accepted* LIGHTS OUT. The callback
  goes on every link. This is an engine fact, not a rig bug — it shipped into
  `GameScene` first.
- **A screen-sized overlay cannot be sampled horizontally past 360px.** The
  vignette texture is exactly VIEW-sized, so `getImageData(cx + r, cy)` runs off
  the canvas at r = 360 and returns 0 for every radius past it —
  indistinguishable from a gradient that was never painted. Sample along the
  diagonal.
- **A missing class must fail, not pass.** `meanLum(layer, 'floor')` returned
  `-1` when no object carried the tag, and `-1 < 0.20`, so every "the arena
  darkens" check passed on the build with no arena darkening. Caught only by
  running the A/B. Empty sets return `Infinity`. And a room can legitimately
  have none of a class — the Vader chamber has `walls: []` — so pin those from
  the registry rather than measuring an empty set.
- **A wall-clock sleep does not deliver wall-clock delta.** Phaser clamps
  `delta`, so at this harness's ~190ms frames a 4500ms sleep delivers well under
  4000ms of accumulated game time — SUPPRESSION's 4000ms lock was still up when
  the probe read it. Marginal since that block was written; it started tripping
  when the suite got longer. **Wait on the condition, not the clock.**
- **A refused cast reads exactly like a gated one, and it flakes.** A first
  draft of the FORCE PULL + DEFLECTION contract cast the move and checked it
  took. It flipped between pass and fail on consecutive runs: `_castBossMove`
  legitimately refuses while his state machine is mid-attack and while
  DEFLECTION's stance is up. Replaced with a deterministic claim — that LIGHTS
  OUT writes nothing to his scheduler.

### And one process lesson

**Do not edit a `.mjs` under test while `npm run smoke` is running.** A full
run was spent producing two bare `Node.js v22.22.2` crashes in `smoke-vader`
and `smoke-score` because the file changed under the runner. `tests/README.md`
already said not to modify source during capture; it applies to the suite too.


---

## Arena-pilot rigs (added with the environment visual pilot)

Nine files, and two of them are tests.

| file | what it is |
|---|---|
| `smoke-arena.mjs` | **assertion test.** In `run-all`. Protects structure, never taste. |
| `shot-arena-pilot.mjs` | **evidence.** `node tests/shot-arena-pilot.mjs <tag>` → `docs/evidence/arena-pilot/<tag>/`. Same camera stations every run, so before/after is the same room and not two prettiest-camera shots. |
| `shot-hero-machine.mjs` | **evidence, polish pass.** Same contract, stations derived from the hero prop's world footprint rather than from the room. |
| `shot-hero-shape.mjs` | **evidence for one open decision, shape pass.** The same thirteen frames for each candidate silhouette. `node tests/shot-hero-shape.mjs shape-12` then `shape-16`, flipping `POD_SHELL` between runs — the loser is deleted, so this rig cannot be re-run without rebuilding it. |
| `shot-console-kit.mjs` | **evidence, console kit.** Each archetype at its own frozen cover coordinate, in both power states, then the same consoles in live combat. |
| `shot-arena-ambient-ab.mjs` | **evidence for one open decision.** One frozen frame at two `LIGHTSOUT.floor` settings. |
| `smoke-hangar.mjs` | **assertion test, second arena.** In `run-all`. The hangar's own structural truths, plus a group that asserts the hangar is NOT the chamber — different perimeter style, no hero-machine emissive faces, no `dais` or `trench`, and it must use `track` and `hatch`. A second room that passed by copying the first would prove nothing. |
| `shot-hangar.mjs` | **evidence, second arena.** `node tests/shot-hangar.mjs hangar-before` then `hangar-after`. Eight quiet stations, wave combat, and then late Vader in both power states — spawned INTO the hangar rather than by loading the chamber, because "SPAWN VADER keeps the current room" is the contract the whole pass depends on. |
| `smoke-hangar.mjs` — shuttle group | added with the shuttle pass. Measures the craft's silhouette **off its own texture**: per-row edge deltas, folded back to logical pixels, counted for SPIKES (one row disagreeing with both neighbours while they agree with each other) and slope changes. The shipped asset scored 11 spikes / 29 breaks / 32 saturated-red pixels a side; the rebuilt one scores 0 / 13 / 0. Every one of those checks was A/B'd against `6b600e4` and fails there. |
| `shot-shuttle.mjs` | **evidence, one asset.** `node tests/shot-shuttle.mjs shuttle-before` then `shuttle-after`. Five stations in both power states, a ten-frame PAN (the complaint was temporal, and a still cannot show crawl), late Vader beside the craft, and the dark composition with the blast door on and off screen. It also writes `edge-cadence.json` — the silhouette measurement as data, so the claim is a number and not a screenshot. |
| `smoke-junction.mjs` | **assertion test, third arena.** In `run-all`. The reactor junction's structural truths — 7 wall bodies (4 cover + 3 solid props), the two wall control panels carrying no body, the emissive layer outside `roomLayer` and at the light depth with **zero faces**, power determinism through an outage and a mid-outage teardown, and a five-room lifecycle that hands the layer back and forth with BOTH other styled arenas. Plus the art-pass groups the other two rooms do not have: three of four cover objects must take the unpowered tint, `stripEvery`/`accentEvery` must be 0 and no floor mark may be a `ring` or `pad`, and the room must be NEITHER approved arena — carrying `conduit` rather than the chamber's `trench` or the hangar's `track`. **And, since the cover-topology pass, four RELATIONAL truths in place of frozen cover coordinates:** no solid body inside the 600x600 crossing, 160px minimum between any two solid bodies, not-a-ring (bearing spread AND radius spread), and clean feeder/exit nav access. Freezing positions is what protected the bad topology, so the positions are deliberately not frozen. It still freezes the hangar, the chamber and detention as literals. A/B'd against `0af4cf9` (15 findings) and against the ring reinstated through the spec (18 findings, all four relational truths among them). |
| `smoke-debug.mjs` — room loaders | **LOAD VADER CHAMBER** and **LOAD REACTOR JUNCTION**, each asserted to land in the right room, carrying that room's own markers (architecture count, perimeter style, a non-empty emissive layer), spawning no boss, and closing the panel behind itself. Note this rig walks the panel BY COORDINATE: a group added to `DebugScene.create()` without adding it to the `pos` map here silently moves CLOSE out from under the tap and reads as "the panel will not close". |
| `shot-junction.mjs` | **evidence, third arena.** `node tests/shot-junction.mjs junction-before` then `junction-after`. Nine quiet stations chosen for a SQUARE room (spawn corner, centre, exit, three gates, landmark, supply wall, mid-diagonal, clamp), a wave arriving from the three gates, a ten-frame pan PAST A WALL rather than across the open middle — repeated bays are what this room could crawl on — and late Vader in both power states including FORCE PULL, which the brief singles out as the spatial stress test. |
| `shot-junction-flow.mjs` | **evidence, cover topology.** `node tests/shot-junction-flow.mjs`. Eighteen enemies enter from all three feeder gates at once against a player pinned unkillable on the objective, photographed at three beats of the same approach, run twice: once with the original eight-cover ring reinstated through a cloned spec, once with what ships. Matched seed, matched stations, matched elapsed time, and the room modifier nulled in BOTH halves — endless rolls a new one per room load, and the first version of this pair came back DARKNESS against FRENZY. |
| `shot-junction-layout.mjs` | **evidence, cover topology.** Plan-view before/after diagram drawn from the LIVE spec, so it cannot disagree with the game. Bodies at their real rects, the crossing outlined, and every obstacle pair closer than the 160px lane joined by a red bar — six on the ring, none on what ships. |
| `diag-junction-topology.mjs` | **diagnostic, not in `run-all`.** Loads the junction repeatedly with different cover lists and reports clear radius, pairwise gaps, sub-lane chokes, how much of the room and of the crossing admits a Ø112 body, and nav route ratios from every gate. `loadRoom` takes a spec object, so a candidate is a cloned spec — no source edit, and every candidate is measured by the same code on the same machine within seconds. |
| `diag-junction-flow.mjs` | **diagnostic, not in `run-all`.** Real waves at all three gates against a pinned player; per-enemy detour, stall and obstacle contact over the APPROACH ONLY. **Under-discriminates by design of the game, not of the test:** ordinary enemies are Ø40-48 and fitted the ring's 90px gaps, so its detour numbers moved by noise between a broken layout and a good one. Its useful signal is contact and stall. |
| `diag-junction-vader.mjs` | **diagnostic, not in `run-all`.** The frozen boss driven from eight stations by his own AI with the move SCHEDULER silenced and his state machine left live. This is the instrument that found the ring: 2 of 8 legs closed and 30.6% of frames in contact with geometry, against 8 of 8 and 4.6% for what ships. Slow — about three minutes per candidate — and load-sensitive in its CLOSURE count but not in its contact figure. |
| `diag-texture-hash.mjs` | **the pixel proof that a visual pass changed only what it said.** Hashes all 87 generated textures plus one backdrop per room. `node tests/diag-texture-hash.mjs > tests/out/tex-after.txt`, `git stash push -- src/`, again into `tex-before.txt`, `git stash pop`, `diff`. It reseeds an LCG before every backdrop, because `paintBackdrop` consumes `Math.random` and changing ONE room's panel counts shifts the stream for every backdrop after it — which photographs as three innocent rooms changing. It also skips Phaser's UUID-keyed BitmapText/Graphics textures and the live `backdrop-*` ones; neither is stable between runs. |
| `sheet.mjs` | **not a rig — a layout tool.** `node tests/sheet.mjs OUT.png LABEL:a.png LABEL:b.png` lays screenshots side by side with captions and photographs the result, so a matched pair is one file rather than two to alt-tab between. Playwright renders it because it is already a dependency. Two traps, both cost a rebuild: `setContent` with no DOCTYPE is QUIRKS MODE, where `body`'s height is the viewport's; and a flex row without `align-items: flex-start` makes every figure STRETCH and report the viewport height back as its own. Either one silently pads the sheet with half a screen of background. |

### Eight things these rigs learned the hard way

**`_sectorTint` will silently ruin every arena photograph.** The endless
per-sector wash is an ADD-blended screen-locked rectangle at depth 9000, up to
0.20 alpha. At sector 30 — which is where a rung-6 Vader lives, which is where
these rigs put you — it lays a solid olive film over every pixel, and the first
baseline sheet photographed a green-brown swamp instead of a near-black chamber.
It is a separate system from the room art. Turn it off for station shots and
keep **one** frame with it on, or the sheet is lying in the other direction.

**A `setDark(false)` before any `_enterDarkArena` throws.** `_darkMix` is
created lazily inside `_enterDarkArena`, so the tidy-up path that sets
`gs._darkMix.v = 0` explodes on the very first call. Guard it.

**Freeze with `scene.pause()`, and re-hush after every resume.** `pause` is the
only thing that stops `scene.update`, and the pause/resume round trip lets a
cycle of the boss's clocks land — every station shot in `shot-arena-pilot`
re-silences them after resuming or it photographs a stray SUNDER.

**`hush()` has to sweep the wave, not just silence the boss.** The survival
round keeps spawning underneath the boss fight, and both shot rigs originally
cleared the enemies once at the top of the run — so half the environment frames
came back with six troopers standing in them. The sweep belongs in `hush`, which
runs before every shutter.

**A STATION IS A PLAYER POSITION.** The game camera follows the player, so a
`centerOn(somethingElse)` is overwritten by the follow on the very next update.
The console rig spent a full run photographing a camera that had not moved.
Solve for the player instead — and remember the camera CLAMPS at the arena
bounds, so a console at y=1240 in a 1600px arena lands at screen y 920 whatever
you ask for, which in this game is underneath the touch controls. That station
is framed off-centre in x for exactly that reason.

**A/B a SILHOUETTE at runtime scale, never on the source canvas.** The whole
complaint that started the shape pass was about motion and about how the object
sits beside the rest of the room; a 4x view of the texture answers neither. The
sixteen-facet candidate looks better zoomed and worse in the game, which is the
only place it matters. `hero-pan-a/b/c` — three frames of a camera travelling
past the prop — is the closest a still sheet gets to the real question.

**Freeze the room's gameplay geometry as LITERALS, post-`snapAll`.** The Vader
chamber's cover is written as 400/1200 in `rooms.js` and `mapUtils.snapAll`
moves it to 440/1240 at load. `smoke-arena` first froze the pre-snap numbers and
failed against the untouched build. A check that derives its expectation from
the file it is checking cannot fail; a check that freezes the wrong end of a
transform fails on everything. The shape pass split it further: cover
POSITIONS stay frozen literals, cover TEXTURES are a separate and deliberately
un-frozen question, because which console art stands on a frozen spot is
exactly the thing that pass was allowed to change.

**THE HUD'S TOP BAR EATS THE FIRST ~20 WORLD PIXELS OF A NORTH WALL.** The
game camera is inset by `HUDCFG.topBarHeight`, so world y 0 lands at screen 84
only while the camera sits at its northern clamp. One step south and the
outermost edge of the band is under the bar — which is where the hangar's blast
door had its fixture housings on the first build, and why they photographed as a
door with no lights on it from half the stations in the rig. A north-wall
feature is legible only when the player is in the north half; that is a real
constraint on where a landmark can live, not a rig artifact.

### The A/B that made `smoke-arena` worth having

Run against `1b837d0` (the pre-pilot build) it fails 13 checks — the emissive
layer, the power-state composition, the lifecycle counts, the removed
placeholder and the two "the pilot exists at all" guards. The geometry, saber,
darkness-clock and material-class checks all **pass** on that build, which is
what makes them regression detectors rather than decoration.

### Proving the OTHER rooms are untouched — by pixels, and why it is not a test

The polish pass needed to show that a change to shared painters (`PAL`,
`paintBackdrop`, `drawPerimeter`) did not reach the hangar, the corridor or the
detention block. Reading the diff is not proof; hashing the painted backdrop is.

**`paintBackdrop` calls `Math.random` for its panel and scorch passes**, so the
composite is different on every load and cannot be hashed as it stands. Pin
`Math.random` to an LCG inside the probe, remove the cached `backdrop-<id>`
texture, reseed, and reload each room: everything else in the painter is
deterministic, so the hash IS the authored structure and it is stable across
runs. A/B against `e2f56b3`:

```
hangar     e178a7ff -> e178a7ff   identical
corridor   694185ac -> 694185ac   identical
detention  5f617db1 -> 5f617db1   identical
vader      a3df44ea -> 36b6b6b0   changed, intended
prop-pod   ccad2935 -> 2f2611a5   changed, intended
```

**It stayed out of `run-all` on purpose.** Baking those four hashes in would
freeze three arenas that are deliberately unstyled — the next person to give the
hangar a pass would have to update a hash to do legitimate work, which is how a
check becomes a tax. `smoke-arena` asserts the thing that actually matters
instead: each non-boss room is loaded for real and must have zero emissive
parts, zero additive environment objects, and none of the pilot's opt-in spec
fields. That catches propagation without holding anyone's future work hostage.

### The `smoke-vader` failures during the pilot — one real, five load

Raising `LIGHTSOUT.floor` / `.wall` / `.prop` so the pilot's architecture stayed
legible in the dark broke SIX checks in `smoke-vader`. Untangling them took two
different diagnoses, and both are worth keeping.

**One was real.** `FROZEN: the arena material values and transition timings are
untouched` is a frozen-constants check and it was doing exactly its job — those
four numbers came out of a handset verdict on how dark LIGHTS OUT should be.
The numbers went back; the pass shipped without them. The A/B is in
`docs/evidence/arena-pilot/ambient-ab/` for the human to rule on. When a frozen
check fails and it points at a constant you moved, the instrument is right.

**Five were load, and they all told the same lie.** After the revert, five
checks in the LIGHTS OUT section still failed: floor luminance, structure
silhouette, console-vs-floor ratio, the sector wash, and the "power CUTS"
first-step tape. They look like five findings. They are ONE number:

| reported | implies |
|---|---|
| floor at **0.772** of lit | `1 - 0.25 × 0.917` → `v = 0.25` |
| wash `0.2 -> 0.1575` | `0.2 + (0.03-0.2) × 0.25` → `v = 0.25` |
| tape `[[26,0,0],[27,0,0],[212,0,0.88]]` | three frames in 400ms, and `v` still 0 at 212ms |

`v = 0.25` is the low point of the onset's three-link stutter — link 2's end,
exactly 100ms into a 140ms chain — and the `during` snapshot is taken 800ms
after the request. So the chain had barely started when a sample 800ms later
caught it 100ms in: the *scene* was running at a small fraction of real time,
because a second Chrome from a concurrent evidence run was on the box.
**Standalone on an idle machine the same build returns 116/116.**

The tell that saves the time: before chasing five failures, check whether their
numbers all reduce to one scalar. If they do, you have one measurement problem,
not five regressions — and per the top of this file, check the load first.

### `smoke-readability`'s FORCE PULL wind-up check fails on `1b837d0` too

Measured 2026-08-25 during the arena pilot, standalone on an idle box, with the
dev server restarted between the two source checkouts:

| source | result |
|---|---|
| `1b837d0` (untouched) | FAIL — `forcepull 0px/s drift 88px` |
| the pilot | FAIL — `forcepull 0px/s drift 111px` |

Same check, same cause, and the pilot's diff touches **zero lines** of `Boss.js`,
`bossMoves.js`, `MoveScript.js` or `Telegraph.js`. It is the case
`docs/POST-MORTEM-vader-moves.md` already names — *a move legitimately
displacing the thing being measured* — with a 40px allowance against a pull
that drags. Pre-existing, not the pilot's, and not fixed here because Vader is
frozen and this is an instrument problem rather than a game one.

### THREE WAYS A "DID THE PIXELS CHANGE?" DIFF LIES

All three cost a round each during the junction's emergency-guidance pass
(`HANDOVER.md` §10u), on a change that is invisible at normal power **by
construction** — every source is `normal: 0`, so `EnvLight.setPower(0)` sets the
parts `visible = false` and the renderer draws nothing at all.

**1. TWO PAGE LOADS OF THE SAME BUILD DO NOT MATCH.** `paintBackdrop` consumes
`Math.random` for its panel and scorch scatter and nothing seeds it in a live
run. Diffing a before-run's screenshots against an after-run's measured
**62,000-94,000 changed pixels per frame**, spanning the whole viewport, and
every one of them was floor grime. `diag-texture-hash.mjs` seeds an LCG per
paint for exactly this reason; a screenshot rig does not. **If you need a
pixel-exact comparison, make it inside ONE page load**: shoot, mutate, shoot.

**2. TIME PASSES BETWEEN TWO SHUTTERS.** The naive version of that in-page diff
still reported up to 5,126 changed pixels — the player's idle animation, the
objective's SLICE prompt and the HUD's own tweens all advanced between the two
screenshots. `scene.pause()` on Game is not enough: **the HUD is a separate
scene with its own tweens** and has to be paused as well.

**3. A PAUSED SCENE STILL PAINTS, BUT NOT ON YOUR TIMETABLE.** With both scenes
paused you can still scroll the camera by hand (`cam.setScroll` — `centerOn`
plus the follow needs `update`), but a fixed `waitForTimeout` after the scroll
photographs the PREVIOUS station. The signature is unmistakable once you have
seen it: **two stations reporting hundreds of thousands of changed pixels while
the three between them report exactly zero.** Shoot until two consecutive frames
are byte-identical and take that one — a frame that has stopped changing is the
frame the renderer has finished with.

And the rule that catches all three: **a probe that reports zero has to be shown
capable of reporting something else.** `diag-junction-normal-delta.mjs` runs the
identical measurement a second time under EMERGENCY power, where the guidance is
the whole point, and fails if that also comes back zero — otherwise "no delta"
only proves the camera never moved.

### DO NOT RUN A TEST STANDALONE WHILE THE SUITE IS RUNNING ITS OWN COPY

`smoke-vader` came back from a suite run with **5 of 116 failed** — all five
about LIGHTS OUT tinting the arena — and reproduced on the very next standalone
run. It looked exactly like a real regression in a frozen system.

It was not. The "confirming" run was fired while the suite was still executing
its own `smoke-vader`, so two Chromes were driving the same dev server. On an
idle box the same build passes 116/116, twice, and so does the build before it.

This is the concurrency artifact already documented above, wearing a new face:
the tell used to be five failures reducing to one scalar, and it still is — but
the second Chrome can be **your own verification run**. Know whether the suite is
still running before believing a standalone result — by the PID you started it
with, NOT by `pgrep -f run-all.mjs`, which matches the asking shell (see
"waiting for the suite" below) — and A/B against the previous build's `src/`
with `git checkout <sha> -- src/` rather than `git stash`, which silently
stashes nothing when the work is already committed and hands you two runs of the
same build to compare.

## Waiting for the suite without leaving a process behind

`npm run smoke` takes long enough that the tool call running it will time out,
and the wrong reflex there cost a whole cleanup round: ten waiter shells for one
suite, still alive long after it had finished. `CLAUDE.md` § *Background
processes* is the doctrine; this is how it applies to this harness.

**Own the suite by PID, and never by name.**

```sh
node tests/run-all.mjs > /tmp/suite.log 2>&1 &
SUITE_PID=$!
# later, on any turn:
kill -0 "$SUITE_PID" 2>/dev/null && echo RUNNING || echo FINISHED
tail -30 /tmp/suite.log
```

`until ! pgrep -f "run-all.mjs"; do sleep N; done` is the shape that failed. The
waiter's own `bash -c` command line CONTAINS the string, so `pgrep -f` matched
the waiter itself and the loop could never terminate; a second waiter then kept
the first alive as well. The same trap fires on `chrom`, `vite` and `smoke-` —
`pgrep -a -f chrom` on a box with no browser at all returns exactly one hit, the
shell asking the question.

**A timed-out tool call proves nothing about the suite.** Check `$SUITE_PID` and
the log, then reuse or clean what is already there. Do not start a second run,
and do not start a second waiter. Best of all, do not create a waiter: the next
turn can read the PID and the tail of the log in one cheap command.

**Audit before handing back.** No `run-all.mjs`, no `smoke-*`, no Chromium, no
stale waiter — inspect with `ps -eo pid,comm` (which cannot match your own
query the way `pgrep -f` can) and kill by PID after reading the command line,
never with a bare `pkill -f`. One `npm run dev` Vite server may legitimately
survive; say so by name rather than leaving it in the list unexplained.

## Camera rigs (added with camera Phase 1)

Four files, and between them they are the whole camera instrument:

- **`smoke-camera.mjs`** (in `run-all`) — the structural gate. Framing bounds vs
  collision bounds in all four frozen arenas with the exact padding, the south
  safe area at every southern station in all four rooms, the deadzone as a
  MATCHED PAIR, fixed zoom, scroll validity inside the framing rect at all eight
  edge and corner stations, no follow target, and camera state reset across
  repeated room loads.
- **`diag-camera-baseline.mjs`** — the station audit. Drives the REAL move stick
  to each wall and corner of each arena and prints player position, scroll,
  clamp, screen position and whether the controls cover the player. It is the
  before/after table in `HANDOVER.md` §12; run it after any camera change.
- **`diag-camera-motion.mjs`** — jitter, oscillation, lag, settle, room
  transitions. Samples on `postupdate` inside the page.
- **`shot-camera.mjs`** — what the framing overscan actually shows, plus the
  debug overlay.

### Five ways these lied before they told the truth

**THE MEASURING BOT DIED HALFWAY AND EVERY LATER STATION READ OFF A DEAD
SCENE.** `diag-camera-baseline`'s first run reported three rooms as
`Cannot read properties of undefined (reading 'scrollX')`. `lives = 9999`, an
absurd hp pool and an enemy purge at every station, exactly as
`diag-encounter` does.

**A LIVE CAMERA PUNCH IS A LIVE ZOOM WRITE.** Stations photographed mid-punch
reported a resting zoom of 1.10 and a scroll clamp computed from it. Stop the
tween and `setZoom(1)` before reading anything.

**A DEADZONE CHECK THAT DISPLACES BY A FRACTION OF THE CONFIGURED EXTENTS
PASSES ON A ZERO DEADZONE**, because it then displaces by zero. A/B'd: setting
`dzX/dzUp/dzDown` to 0 produced no failure at all. `smoke-camera` carries a 40px
floor on the extents next to the drift check for exactly that reason — a check
that passes on the bug is decoration.

**A RIG THAT RUNS TEN STATIONS IN ONE PAGE DEGRADES, AND SAYS NOTHING.** By its
ninth station `diag-camera-motion` was recording 6 frames in 3 seconds against
~50 earlier, and reported a 241px/s "dash" — a true number about a page running
at 2fps. Anything that needs a real frame rate goes EARLY in the sequence, and
the dash probe now prints how many frames it caught and how many of them were
actually mid-dash.

**A DYNAMIC `import('/src/config.js')` INSIDE `page.evaluate` IS NOT THE MODULE
THE GAME IS HOLDING.** `CAMERA.debug = true` there mutates a second copy: the
overlay never appears and nothing errors. Anything that MUTATES config from a
rig has to go through the game's own entry point — `?camdbg=1`. READING is safe;
both copies carry the same authored values, which is why `smoke-camera` can
still compare config against the live camera.

### Camera Phase 2A added a fifth rig, and four more ways they lied

`diag-camera-lateral.mjs` measures the one thing the Phase 1 handset verdict was
about: how much of the 720px viewport lies AHEAD of the player during settled
travel. Run it on both builds — `leadX: 0`, `dzX: 120`, `stiffnessX: 13.5` is
the Phase 1 camera exactly — because the number that matters is the difference.

**A LATERAL RIG THAT WALKS INTO A WALL MEASURES THE CLAMP.** A 3s eastward leg
from mid-room crosses 1140px and ends pressed against the wall, where the camera
has stopped and composition is decided by the framing clamp rather than by the
lead. Arcade physics blocks the POSITION and leaves the VELOCITY, so those
frames still read as "moving" and were averaged in: sustained west reported
screen x 366 — no lead at all — while the diagonals, which never reach a wall,
reported 304 on the same build. Exclude frames within half a viewport of the
bounds and stage legs that fit.

**A PARTIALLY RESTORED SLOW-MOTION THROTTLES THE WHOLE GAME.** `juice.js` writes
`time.timeScale` and `physics.world.timeScale` (the arcade one DIVIDES, so 2.84
is a third speed) and tweens them back to 1. A rig that samples while one is
mid-restore is measuring a throttled game. `killTweensOf` both, then set both to
1 — or the tween writes it straight back.

**THE ARENA WAVE SPAWNER IS WHY A LONG RIG DEGRADES.** With waves running the
page was at ~12fps by the fourth station. `gs.arenaActive = false` in the quiet
helper, not just an enemy purge. This is the actual fix for the "late stations
report nonsense" problem the Phase 1 rigs worked around by reordering.

**A DASH IN A ROOM WITH COVER IS A VAULT DASH.** `tryDash` retargets onto a
cover spot within 300px and 35 degrees of the stick and shortens the dash to the
travel time, clamped to a 100ms FLOOR — which at the harness's ~100ms frames
falls cleanly between two samples. Three real dashes, zero frames caught, and a
row that read as "the dash never fired", across two builds. Park
`coverRegistry.spots` for a committed-dash measurement and put them back after —
and PRINT WHETHER EACH CAST TOOK. A refused call reads exactly like a failed
one, and so does one that succeeded differently from how you assumed.

**AND ONE ASSERTION THAT WAS WRONG ABOUT A CAMERA THAT WAS RIGHT.**
`smoke-camera` first asserted the player returns to screen centre after the lead
releases. It does not, and should not: when the lead closes the ideal scroll
moves back by the full lead but the target only has to be within `dzX` of it, so
the player rests up to `dzX` off centre — measured at exactly 60px against a
130px lead — and the camera does not spend a pull to fix it. Asserting a return
to centre is asserting a camera that re-centres on its own, which is the
opposite of the behaviour that was approved.

### Camera Phase 2B added a sixth rig, and four more ways they lied

`diag-camera-ability.mjs` measures the Phase 2B claim: explicit commitment
outranks locomotion, so a player travelling west while aiming the Super east
gets a frame that opens EAST. It reports viewport pixels between the player and
the frame edge along the ABILITY's bearing, plus the two continuity beats a
preview cannot show on its own — whether the framing survives the preview
vanishing at the cast, and whether it returns to Phase 2A composition after.

It drives the REAL entry points (`setSuperAimInput`, `setMeleeAimInput`,
`releaseSuperAim`, `releaseMeleeAim`). Poking `superAim` directly would test a
field rather than a feature, and would miss that both release paths clear their
own preview flag before the cast.

**A RIG THAT STEPS ONE SYSTEM MEASURES A STATE THAT CANNOT OCCUR.** Stepping
only `cameraDirector.update` left `_meleeAnimT` and `_comboWindowMs` frozen at
their cast values. The camera re-arms its melee hold off `_meleeAnimT`, so the
ability lead read as holding the frame at full weight three seconds after the
cast — and the frozen combo state leaked into the next case, which then reported
a REFUSED melee cast as though it were a measurement. Tick the player's clocks,
`resetMeleeCombo()` between cases, and print the gate that refused. (The game
gained a ceiling out of this too: a hold that re-arms from a clock this system
does not own needs a bound.)

**A GUARD TESTED WHERE SOMETHING ELSE ALREADY DECIDES IS DECORATION.** The first
safe-area check stood the player at a southern WALL — where the framing clamp
pins them regardless — and passed with `_clampSafeArea` deleted. Moving it to
open floor was not enough either: at detention's mid-room the NORTHERN framing
edge catches an extreme north lead first. It has to be far enough from every
other clamp that the guard is the only thing that can refuse: in the room's
southern half, with the guard removed the player reaches screen y 1234, with it
886.

**BACKTICKS IN A COMMENT INSIDE A TEMPLATE LITERAL CLOSE THE STRING.** These
rigs build their in-page scripts as template literals, so a comment mentioning a
function name in backticks is a syntax error at module load, pointing at a line
that looks fine. Cost one run.

**A DYNAMIC CONFIG IMPORT CANNOT MUTATE THE RUNNING CAMERA** — the §12 trap
again, hit from a new direction. `CameraDirector.cfg` is now the live object and
is what a rig must use to change tuning at runtime.

### Camera Phase 2C added a seventh rig, and two more lessons

`diag-camera-aim.mjs` measures ordinary combat intent — the claim that the
camera reads the SECTOR the fight is in without chasing auto-aim target
switches. It feeds `noteShot` (the exact entry point the two committed-fire
handlers call) with real bearings at the game's real cadence, and reports the
SIGNAL — combat vector, confidence, the lead it produces — as well as what lands
on screen. Ten cases: isolated shot, repeated same-sector taps, opposite
movement, reinforcing movement, alternating targets, sector migration, being
surrounded, release after firing stops, ability priority, and the south wall.

**AN ACCUMULATOR SETTLES; IT DOES NOT CLIMB.** The first build divided the
weight total by 4 for full confidence. At the pistol's real cadence the total
settles near 3.4, so live confidence capped at 0.68 — and at that operating
point the movement residue exactly cancelled the combat lead: a player
retreating west while firing east measured a net lead of -13px, a perfectly
neutral frame, from a feature that was working as written. **Read any such
divisor against the steady state the real event rate produces**, not against the
count you have in mind. Measuring the cadence first is the whole reason the rig
prints the confidence after every shot rather than only at the end.

**A CANCELLATION CHECK PASSES ON A CAMERA THAT NEVER MOVES.** "Alternating
east/west fire must not swing the frame" is satisfied by a broken feature that
does nothing at all — the same shape as the deadzone pair in §12 and the "guard
tested where something else already decides" trap in §14. It is only meaningful
next to "six consistent shots must open the view", and `smoke-camera` asserts
both. The A/B that proves it: replacing the accumulator with "follow the latest
resolved shot" — the lock-on bug the design exists to prevent — swings the
player 218px across eight alternating shots and fails four checks at once.

### Camera Phase 3A added an eighth rig, and three more lessons

`diag-camera-boss.mjs` measures the bounded Vader-awareness layer across
thirteen stations — comfortably visible, both edges, retreat-while-firing,
firing at a minion opposite him, Super and melee committed away from him,
offscreen, reacquisition, VANISH, afterimages, the south safe area, and a live
fight with nothing silenced. **The A/B is built into the rig**: every station
runs twice, with `director.cfg.bossLeadMax` set to 0 for the first pass, which
reproduces the frozen Phase 2C camera exactly (the need is still computed,
nothing is spent). A station that reports the same numbers both ways is a
station where the layer correctly did nothing, and one of them — a comfortably
visible Vader — is supposed to.

**A CLOSURE COUNTER SHARED ACROSS AN A/B'S TWO HALVES FIRES ZERO EVENTS IN THE
SECOND ONE.** The fire cadence was `if (i - t >= 11) { t = i; ... }` with `t`
declared outside the station helper, so the ON pass started with `t` at the
OFF pass's final frame index, never fired a shot, and reported combat intent
that was not there — which read exactly like the boss layer changing the
answer. Derive a cadence from the frame index (`i % 11 === 0`), or reset the
counter inside the run.

**FILTER A MOVE-PHASE SAMPLE BY THE MOVE'S OWN ID.** The VANISH check asks
whether Vader is framable during the wind-up. VANISH's whole cycle is ~2s and
his AI starts something else immediately after, so a sample filtered only on
`phase === 'anticipate'` collects the NEXT move's wind-up — where he IS
framable — and reports the gate as broken. `_activeMove.move.id` is the
discriminator.

**THE SOUTH GUARD, AGAIN, AND AT A WALL IT IS STILL DECORATION.** The first
version of the boss layer's safe-area station put the player at the southern
wall and read 886 against a control edge at 926 — which is also what the
framing clamp alone produces there, so it would have passed with
`_clampSafeArea` deleted. Moved to open floor in the room's southern half, the
same station reads 610 at the configured lead (the vertical boss term sits
inside `dzUp` and recomposes nothing) and exactly 886 under a deliberately
absurd 689px one, which is the guard visibly engaging. §14's lesson arriving in
a third costume.

### The VANISH correction, and three ways its instrument lied first

The boss layer's first VANISH gate was a whole-move `teleports: true` flag, and
it suppressed the entire 620ms wind-up. Only ~100ms of that is a Vader who is
actually gone; for the rest he is either visibly winding up on his real spot or
standing there fully opaque again because `Boss.preUpdate` restored his alpha.
The fix is `handle.bodyAuthoritative`, published by the move on its own clock.
Building the check for it produced three instrument failures worth keeping.

**A SAMPLE COUNT IS A FRAME-RATE READING.** The check first required "at least
two samples per interval". The same 620ms wind-up measured **3.8 seconds** on a
cold container (fifteen samples) and **four frames** on a warm one — the move's
own clock runs several times slower than real time here, and how much depends on
the machine. Classify by `phase` and `bodyAuthoritative`; assert an interval was
OBSERVED, never how many frames it got.

**A PX-PER-FRAME "NO POP" THRESHOLD IS A FRAME-RATE METER.** "The camera must
not move more than 40px in one frame" failed at 109px — on a 200ms frame, with
nothing wrong. The post-mortem names this exact shape. The boss lead is a
one-pole filter, so the honest bound is what the filter itself permits in that
frame: `bossLeadMax * (1 - exp(-dt / bossAttackMs))`, with `dt` read from
`game.loop.delta`. Frame-rate independent, and it fails on a real discontinuity.

**AN ACQUISITION WINDOW LETS THE BOSS WALK OUT OF THE STATION.** The check waits
before casting so the wind-up is measured on a live lead rather than one ramping
from zero — and his AI spends that second closing on the player, which drops the
composition need from 1.0 to **0.20** and quietly turns it into a station where
the camera does not need him, i.e. where "he is framable" proves nothing. Pin
him until the cast, and measure the "does composition need him" premise on the
pinned pre-cast frame rather than on the wind-up samples.

And a fourth, which is the post-mortem's own rule arriving again: after a second
of acquisition his state machine owns him and `_castBossMove` REFUSES. Establish
the precondition (cancel the active move, set `state = 'idle'`, retry) and carry
the refusal context out into the failure message — a refused call reads exactly
like a failed one.

### Two existing tests that were asserting the old camera

`smoke-arena`, `smoke-hangar` and `smoke-junction` each asserted that camera
bounds equalled the room's size. That was a proxy for "the playable room did
not change size" — which the PHYSICS world bounds a few lines above already
say — and it became false the moment framing bounds were decoupled from
collision bounds on purpose. They now assert the camera OVERSCANS the room and
leave the padding values to `smoke-camera`.

`smoke-debug` walks the debug card BY COORDINATE. Adding CAM DBG to the free
half of the REFILL DASH row moved REFILL DASH off centre, and the unmirrored tap
landed on empty card and read as `dash not refilled: 0` — the feature looking
broken when only the map was stale. A button added or moved in `DebugScene` has
to be mirrored there.

## A staged boss frame: two ways the cast never happened

Both of these produced evidence filed under the name of a move that did not run,
and both were invisible because a refused `_castBossMove` returns null and the
boss's own state machine immediately supplies a plausible-looking frame.

**THE IDS ARE LOWERCASE.** `_castBossMove(b, forcedId)` looks the id up in the
registry verbatim: `saberthrow`, `forcepull`, `forcepush`, `sabercombo`,
`vanishslash`. `cast('saberThrow')` has never once worked, in any rig, and
`shot-junction-lanes.mjs` shipped a whole combat-hierarchy set through it.

**STAGING VADER NEXT TO THE PLAYER KILLS THE PLAYER**, and the very first line
of `_castBossMove` is `if (!pool.length || !this.player?.alive) return null`.
Setting `player.hp = player.hpMax` is not reviving — `alive` stays false. A rig
that repositions the boss beside the player has to revive:

```js
if (p && !p.alive) { p.alive = true; p.setActive(true).setVisible(true).setAlpha(1); }
```

The four guards a rig usually knows about — no pool, an unfinished
`_activeMove`, `isGuarding()`, a state machine that is not `idle` — all reported
clear while this was the actual cause, so the refusal diagnostic printed
`unknown`. **Assert every cast, and print WHY it was refused.** `state` also
re-arms between a poll and the call, because a boss placed beside the player
leaves `idle` for `chase` within a frame or two: release it on the same tick as
the cast.

## Measuring where a light lands, rather than whether it exists

Every emissive check before this one asked whether a source was DECLARED. The
junction's reactor had one — a radial `core` seated 130px from the slot it was
meant to be, underneath a 304x344 opaque sprite, at a depth below it — and it
passed every one of them while contributing nothing to a single frame.

`diag-junction-reactor-light.mjs` asks the other question. In ONE page load,
with both scenes paused and the camera hand-scrolled: shoot, switch that
source's own parts invisible, shoot again, subtract, and report the mean and
peak channel gain per region. The shape of the answer is the claim —

```
emitter 54.0   recess 45.7   housing 7.2   deck 1.9   crossing 0.00 (peak 0)
```

— strictly decreasing to literally zero on unrelated pixels is a machine light;
a flat profile is exposure compensation. The same run at normal power is the
frozen-state proof (0 px changed outside the prop's rectangle), and the
emergency pass doubles as the control that the probe can report something other
than zero. All three shutter traps documented above apply and are handled.

**Tag a source rather than re-deriving it.** `EnvLight` copies `tag` and `guide`
off the spec onto every part it builds; a rig finds the reactor's light with
`p._tag === 'reactor' || p.texture?.key === 'prop-core-glow'` instead of
reconstructing which spec entry produced which Image.


## A cast that returns truthy and still did not happen

`tests/README.md` already records the two ways a forced boss move never runs —
`_castBossMove` matching the registry id EXACTLY and in lowercase, and the
player being killed by having Vader staged beside them. The Detention rig found
a third, one step further along, and it is the reason its `cast()` has two
checks instead of one:

```js
const ok = await page.evaluate(...gs._castBossMove(gs.boss, id));   // truthy
const ran = await page.evaluate(() => {
  const b = window.game.scene.getScene('Game').boss;
  return b?._activeMove?.move?.id === f ? b._activeMove.phase : null;
});
```

**The handle has no `id`.** `runMove` builds `{ cancelled, phase, timers }` and
`_castBossMove` then sets `handle.move = move`, so the registry id lives at
`_activeMove.move.id`. Asking for `_activeMove.id` is `undefined` for every
move ever cast, and a check written that way reports EVERY cast as failed —
which is the previous failure mode inverted and just as useless. Assert the
phase you get back, and print it: `saberthrow -> anticipate` is a frame you can
trust, and nothing else is.

## Measuring "is the dark state dark" without inventing a threshold

`tests/diag-detention.mjs`. The instinct is to pick a luminance number and
assert under it. Do not: each arena's deck is a different material value on
purpose, so an absolute threshold either passes everything or condemns a room
for being made of lighter steel. **Darkness is a comparison.** The rig loads all
four arenas in ONE page, shoots a matched station in each under LIGHTS OUT with
both scenes paused, and prints them together — detention's walk at 4.90 against
the junction's crossing at 5.82 and the chamber's nave at 3.36 is an answer; a
bare 4.90 is not.

Two things the sampling window has to exclude, or the measurement is of the
interface rather than the room:

- **The HUD top bar** (the first 84px) and **the touch controls** (the bottom
  ~300px). The joysticks are the brightest object on screen in every arena in
  both power states, and a mean over the whole frame is mostly a mean over
  them. The clip used is `y 90..890`.
- `_sectorTint` and `cameras.main.resetFX()`, re-asserted **at every shutter**
  rather than once at load — the sector wash is re-raised after the room banner,
  and a paused scene freezes a camera flash forever.

The PNG is decoded **in the page** (`new Image()` onto a canvas, read back with
`getImageData`) rather than in node. There is no image library in this repo and
the browser already has one; a base64 round trip costs less than a dependency.

## Proving three approved rooms did not move

`tests/diag-texture-hash.mjs` is the tool and it already existed; what the
Detention pass added is the discipline of running it as a PAIR:

```
node tests/diag-texture-hash.mjs > tests/out/tex-after.txt
git stash push -q -- src/ && node tests/diag-texture-hash.mjs > tests/out/tex-before.txt
git stash pop -q && diff tests/out/tex-before.txt tests/out/tex-after.txt
```

A clean fourth-arena pass diffs to exactly three classes of line: the NEW
textures it painted, the room-local textures it re-toned, and its own backdrop.
Anything else in the diff — a shared console, a crate, the hero machine, or
another room's backdrop hash — is the pass leaking, and the diff finds it in
one run where reading the source diff will not. It caught nothing this time,
which is the point of running it anyway.

## A display list that grows by one per room load

Found while measuring the fourth arena's cost, and worth knowing about because
it will show up in ANY per-load measurement taken here:

```
detention {"parts":44,"display":97}
detention {"parts":44,"display":98}
detention {"parts":44,"display":99}
```

`parts` is flat, so the emissive layer is clean. `display` climbs by exactly one
per load, on every build tested including builds from before this pass, because
`GameScene._clearRoomEntities` sweeps with
`roomLayer.getChildren().forEach((o) => o.destroy())` — the group's internal
array, spliced while it is being walked, so **every other element is skipped**.
The survivor is visible in play: the hangar's wall console stands in the
detention block at (148, 106) in both the before and after evidence sets.

Two lessons. **A cost measurement that climbs is not necessarily your feature** —
A/B it against the stashed build before writing it up; this one was identical on
both. And **the fix is not free**: repairing the sweep removes leaked objects
from the three approved arenas too, so it changes rooms a human has signed off
and needs its own change with its own evidence.


## `diag-room-leak.mjs` — room transitions reach a fixed point

Three rotations of hangar -> junction -> detention -> chamber, asserting the
display list, the room layer, the EnvLight part count, the additive-object
count, the physics bodies and the wall group all reach a FIXED POINT: the same
room loaded twice must produce the same counts.

It exists because they did not. `_clearRoomEntities` swept
`roomLayer.getChildren().forEach((o) => o.destroy())`, and a Phaser Group
removes a destroyed member from the LIVE array `getChildren()` hands back — so
the splice ran under the loop's own index and every other element was skipped.
Measured at +6 display objects per rotation (hangar 112 -> 118 -> 124), with the
survivors visible in play as a hangar wall console standing in the detention
block. Fixed with `.slice()` in `b339c1f`; the grenade sweep four lines below
had the identical shape.

**A COUNT THAT ONLY EVER GOES UP IS NOT A LEAK TEST.** What discriminates here
is loading the SAME room more than once and comparing it to itself. A single
pass over four rooms shows four different numbers and tells you nothing.

## `shot-detention-lo.mjs` — the camera has to be placed, not followed

The evidence rig for Detention's emergency-power composition (18 matched frames
into `docs/evidence/arena-pilot/detention-lo-{before,after}/`).

**THE TRAP IT WAS BUILT AROUND.** The game camera follows the player with a
0.22 lerp and the harness runs at ~20fps, so a station set 400px away is still
~29% short 240ms later — and worse, the settled position was not even stable
between runs: the same station photographed 50px north of the player on one run
and 50px south on the next. That is 100px of disagreement between two halves of
a pair whose whole purpose is to differ only in lighting, and nothing in the
frame says so. The rig now:

  - places the player, waits, and RE-PLACES until it stays put (physics nudges);
  - calls `stopFollow()` and sets `scrollX/scrollY` by hand (bounds still clamp);
  - prints the camera scroll and the player position at every station, so the
    next session can SEE the pair is matched rather than assume it.

`shot-detention.mjs` still uses the live follow and has the same weakness.

## `shot-detention-face.mjs` — the two frames that are taken at zoom 2

The evidence rig for Detention's powered console faces (13 matched frames into
`docs/evidence/arena-pilot/detention-cf-{before,after}/`). Built on
`shot-detention-lo.mjs`'s placed camera and inherits all of it.

**IT ADDS TWO THINGS AND THEY ARE BOTH ABOUT LOOKING AT ONE OBJECT.** `aim()`
moves the camera off the player by hand — a console is a solid body, so the
only way to put one in the middle of the frame is to stand beside it and then
point the camera at it. `look(z)` sets `cameras.main.setZoom(z)`; `midPoint` is
`scroll + size / 2` whatever the zoom is, so the two compose and the placement
maths does not change.

**ZOOM IS A DIAGNOSTIC, NOT A COMPOSITION.** A 112px console at gameplay
distance is 112 screen pixels, and the difference between a lit display and a
lit haze cannot be judged there — the three `dark-near-*` frames and one normal
control exist for that and nothing else. Every other frame is reset to zoom 1,
because a picture of the room taken at 2x is a picture of a different room.

## The shared stuck-check audit rigs (Phase 3A)

`diag-stuck-audit.mjs` is the instrument: it wraps `Enemy.prototype.preUpdate`,
`_moveToward` and the outer per-class `preUpdate` IN THE PAGE, observes every
600ms stuck check (and classifies what it armed), and installs each
counterfactual as a page-side patch — `src/` is never touched.
`smoke-stuck-audit.mjs` (standalone, not in run-all) proves the instrument is
watching the real game; `shot-stuck-audit.mjs` films it. Metrics runs use
`Game.headlessStep` (same update, no render) — about 250x faster, and the smoke
checks it is tick-for-tick identical to the rendered game.

### Three ways it lied before it told the truth

- **A STAGED "EMPTY" ROOM WAS ONLY EMPTY FOR PHYSICS.** Disabling a cover
  body's `body.enable` leaves it in `gs.losRects` and in the nav grid, both
  cached at `loadRoom`. So invisible consoles kept blocking every enemy's line
  of sight and every path in the "clear lane" — the first matrix reported a
  Gunner with LOS on 45% of ticks in an empty room (84% even with the false
  sidestep removed). The staged setup rebuilds
  both from what the staged room actually holds, and the smoke asserts LOS on
  100% of a clear-lane run.
- **ANYTHING THAT DRAWS RANDOM NUMBERS CARRIES ACROSS RUNS ON ONE PAGE.**
  Back-to-back staged runs parted at tick 200 (the ambient mote clock), and
  later a nemesis Marksman's last hit left a CAMERA SHAKE running into the next
  run — Phaser's Shake draws `Math.random` every frame, 12 extra draws by 0.6s.
  The setup now zeroes `_moteTimer`, `resetFX()`, `tweens.killAll()` and
  `time.removeAllEvents()`, and the smoke replays a run after a nemesis
  Marksman to prove independence. (The evidence overlay must NOT `resetFX()`
  every frame for the same reason — it would film a different game.)
- **AN OVERLAY DRAWN AFTER THE STEP IS ONE FRAME BEHIND THE CANVAS, AND A
  CLIP COMPUTED BEFORE A RENDER USES THE OLD ZOOM.** The first proof sheet
  showed every panel wearing the PREVIOUS role's trail, and the first video
  cropped off-arena, because `cam.worldView` only updates on a render pass.
  `__render()` repaints the current state (render only, no update) before every
  shutter and before the clip is measured.

## The Bulwark stuck-recovery candidate rigs (Phase 3B)

`?bulwarkStuck=prog` (Candidate A) and `?bulwarkStuck=early` (Candidate B) are
opt-in, on the ordinary Bulwark only (`src/systems/bulwarkStuck.js`). Every rig
here runs the REAL URL flag on a real page — never a page-side patch — with the
Phase 3A instrument installed in observe-only mode ('A').

- `smoke-bulwark-stuck.mjs` (standalone) — the twelve-item suite. Section 1
  needs a `690ed9b` server (`--old=`, default :5174) and proves flag-off is
  that build tick for tick and draw for draw. Pointed at that build as
  `--base=`, every candidate check FAILS (18 pass / 23 fail): that is the A/B.
- `diag-bulwark-stuck.mjs` — the metrics matrix (staged lanes, holds,
  obstacles; the VANGUARD front under six player conditions with and without
  the Captain; a live VANGUARD; encounters with no Bulwark; ms per tick).
  Per-section CSVs, then `--merge` writes
  `docs/evidence/bulwark-stuck-v3b/bulwark-stuck-candidate-metrics.csv`.
- `shot-bulwark-stuck.mjs` — the five videos, 1x, AI live.

### Four ways it lied before it told the truth

- **A STAGED RESET DOES NOT REWIND THE GAME'S OWN SEEDED STREAMS.**
  `__audSetup` reseeds `Math.random`, but `gs.rng.nemesis` is the scene's own
  stream and `rollNemesis` advances it. Section 8 ran nemeses on the candidate
  pages only, and section 9's crowd — which contains a nemesis — parted from
  baseline at tick 349 with no Bulwark in it. Every page must carry the same
  history into a comparison, and a crowd with a nemesis in it gets FRESH pages.
- **THE AUDIT'S `stood` FIELD ONLY KNOWS THE AUDIT'S OWN COUNTERFACTUALS.** A
  candidate standing an arm down is invisible to it (`armed`, `stood: false`,
  `cons: 0` — which also describes a baseline arm that ran out during a hold).
  The candidate's decisions are read from its own `e._bulwarkStuck.log`, and
  the evidence overlay diffs that log every tick to colour each ring.
- **"PINNED" AS A SHARE OF A FIXED WINDOW MISSED THE CASE IT EXISTED FOR.** A
  140px/s Bulwark meets a near console ~517ms after spawning, so at the first
  check it has ~80ms of contact in a 200ms window. B's rule is the most recent
  UNBROKEN commanded + in-contact run (>= 50ms), not a fraction.
- **A REFUSED READ ON THE OLD BUILD IS A CRASH, NOT A FAILURE.** On `690ed9b`
  there is no `_bulwarkStuck`, so `logs[0].stoodHold` threw and killed the
  whole A/B run. Every log read is null-safe so the old build reports FAIL per
  check instead of one stack trace.

## The Marksman stuck-recovery candidate rigs (Phase 3C)

`?marksmanStuck=prog` (Candidate A) and `?marksmanStuck=early` (Candidate B)
are opt-in, on the ordinary Marksman only (`src/systems/marksmanStuck.js`).
Same discipline as Phase 3B: the REAL URL flag on a real page, the Phase 3A
instrument in observe-only mode ('A'), seeded and fixed-step.

- `smoke-marksman-stuck.mjs` (standalone) — the sixteen-item suite. Section 1
  needs an `f752b3f` server (`--old=`, default :5174) and proves flag-off is
  that build tick for tick and draw for draw in a real SNIPER NEST and MIXED.
  Pointed at that build as `--base=`, every candidate check FAILS: that is the
  A/B, recorded in the candidate notes.
- `diag-marksman-stuck.mjs` — the metrics matrix: Part A diagnosis on the
  frozen build, ten staged transitions, seven charge / player behaviours,
  eight obstacles, SNIPER NEST and MIXED (with shared roster flags, and with
  `?bulwarkStuck=early` in every half), four encounters with no ordinary
  Marksman, ms per tick. It also records the branch the SNIPER'S OWN TICK
  chose (the class formula, read before it runs) and the whole charge state
  per tick. `--merge` writes `marksman-stuck-metrics.csv`.
- `shot-marksman-stuck.mjs` — the five videos, 1x, AI live, laser the game's
  own. Staged panels are the diag's `__mkStep`; encounters replay `encRun`'s
  script tick for tick.

### What it taught

- **A ROW-COUNTED CHARGE IS 49 ROWS, NOT 48.** 800ms at 60Hz is 48 decrements,
  but the rig samples the row the charge starts on and the row it fires on.
  Assert the constant the rig measures, and assert it is the SAME in every
  mode — that is the invariance claim.
- **A LOS-BREAK SCENARIO THAT NEVER BREAKS A CHARGE TESTS NOTHING.** The first
  one walked the player behind a wall on a schedule no charge ever overlapped:
  zero cancels in every mode, so "cancels identical" passed vacuously. The
  player now strafes across a pillar's shadow on a 4s period.
- **THE STAGED HANGAR KEEPS ITS OWN BUSH.** A player keyframed through
  (800, ~1100) is `hiddenInBush`; charges cancel there and a sniper parked
  dead on the axis meets it on different ticks from one that skated 60px off
  it. Read `canSee` and `_hasLOS` SEPARATELY before blaming the candidate.
- **ENCOUNTERS DIVERGE DOWNSTREAM, SO COMPARE RATES.** Once one Marksman moves
  differently the spawns, kills and wave clock differ; raw totals compare
  different fights. The encounter summary is per live Marksman-minute.
- **A FILMED RUN IS NOT THE MEASURED RUN UNTIL IT IS PROVED TO BE.** The
  first SNIPER NEST film ended on different sidestep totals from the CSV row
  for the same seed. Two things the camera rig does drew from the SEEDED
  gameplay `Math.random`: a real `game.step` renders, and render-time code
  (camera shake on a Super) draws — first divergence tick 675; and every
  overlay label is a Phaser `Text`, whose canvas texture is keyed by
  `UUID()` — 31 `Math.random` calls, 62 for two labels, on the tick a new
  Marksman first needs one. Neither moves a body by itself; both shift every
  draw after them. `shot-marksman-stuck` now simulates headless exactly as
  the metrics do, runs the shutter render and the overlay on a throwaway
  generator, and VERIFIES each video: every tick's audit hash and draw count
  against a plain headless replay of the same case (`encRun` for encounters),
  failing the run on any mismatch. The Phase 3B films used the earlier
  approach and were never checked this way.
- **GAMEPLAY READS THE CAMERA, SO A FILMING CAMERA CHANGES THE FIGHT.**
  `_tickTraitTells` draws `Math.random` only for nemeses inside
  `cam.worldView`, and the ambient motes sample it. The first MIXED film
  parked a whole-room camera and disabled the director, and failed its own
  verification at tick 1033. In the headless metrics `worldView` is never
  even refreshed (nothing renders), so the encounter shutter BORROWS the game
  camera: save scroll, zoom and `worldView`, film, put all three back.
- **A DEV SERVER THAT HAS HOT-RELOADED A MODULE SERVES IT AS A SECOND
  INSTANCE.** After `src/systems/debug.js` was edited mid-session, Vite served
  it to the game as `/src/systems/debug.js?t=<stamp>`, so `smoke-encdbg`'s
  `await import('/src/systems/debug.js')` got a DIFFERENT module and
  `setEncForce` never reached the game: every forced archetype "resolved" to
  `mixed`, 2/33 failed twice in a row, while the frozen server passed. The
  same tree on a FRESH server: 33/33. Restart the dev server (or use a fresh
  one) before any suite that dynamic-imports game state — the same trap
  CLAUDE.md records for `config.js`, arriving through HMR instead.

## The tactical-engagement rigs (Phase 3C-B — diagnosis only)

Three rigs, no gameplay change, nothing asserted about behaviour. Evidence in
`docs/evidence/tactical-engagement-audit/`.

- `diag-tactical-engagement.mjs` — the instrument and the matrix. Wraps each
  ordinary Marksman's and Bulwark's OWN `_tickSwarm` / `_moveToward` (and, as a
  CONTROL, each Gunner's and Rifleman's) and records per tick what the tick
  read (`canSee`, `_hasLOS`), what it commanded and what physics did; every
  0.5s it also asks two PURE questions — is the player NavGrid-reachable, and
  is there a firing spot (NavGrid-reachable, and separately one walkable in a
  straight line along the role's own band). `--check` proves the recorder is
  inert (same seed, recorder on vs off, identical trace). `--only=geo` dumps
  the live room geometry, `staged` runs M1-M7 / B1-B7 in the REAL Detention
  room, `enc` the 123-run encounter matrix (`--encs= --pilots= --vars=` to
  narrow it), `--report` prints the tables the root-cause notes quote.
- `shot-tactical-map.mjs` — `detention-obstacle-map.png` (the room as each
  system sees it) and the concealment probe.
- `shot-tactical-engagement.mjs` — three films, simulated headless and
  VERIFIED tick for tick against a plain replay (the Phase 3C discipline).

### What it taught

- **THE ROOM AS IT LOADS IS NOT THE ROOM IN `rooms.js`.** Cover is snapped to
  nav-cell centres at load: the authored `(400, 300)` is a body at
  `(440, 280)`, and the checkpoint consoles are at y 680, not 700. Every staged
  case placed from the data file was 20-40px off its cover. Read
  `detention-geometry.json`, never the spec.
- **AN AUTOPILOT THAT STEERS IN A STRAIGHT LINE PINS ITSELF ON A CONSOLE.** The
  first `handset` pilot walked into the console it meant to hide behind and
  stood there for the whole run — a measurement of the pilot. Player pilots
  route on the room's own NavGrid now (a pure read), with a per-step timeout.
- **A CAMERA WITH BOUNDS IGNORES A BORROWED `centerOn`.** Whenever the filming
  view is larger than the room, Phaser clamps the scroll back to the room's
  centre — every panel of the first film showed the same view whatever centre
  it asked for. The shutter lifts `useBounds` for the borrowed render and puts
  it back with zoom, scroll and `worldView`.
- **A PER-FRAME COUNTER IN A 2-TICKS-PER-FRAME FILM IS HALF THE TIME.** The
  first overlay's idle clock counted draws and read 6.0s at t 12s. Count the
  row's own ticks.
- **KILLING A JOB THAT LOADED THE OLD MODULE IS CHEAPER THAN MERGING ITS CSV.**
  A long matrix imports the analysis once; editing the file mid-run changes
  nothing in the running process. Stop it by its own PID and relaunch, so
  every row comes from one instrument version.

## The responsive-Marksman rigs (Phase 3C-T1 — `?marksmanAngle=1`, a candidate)

Evidence in `docs/evidence/marksman-angle-t1/`.

- `smoke-marksman-angle.mjs` (standalone, needs a `95adb1f` server on :5174
  for §1, `--old=URL` to point elsewhere) — fifteen sections: flag-off
  identity against the build the human last played, the cases where the
  frozen hold is right left tick-identical, the blind-console acceptance case
  (Regular and Elite), the weapon (windup ticks, lock drift, every shot on the
  locked angle, cancels only on a cut line), retreat priority, thrash and
  turn-round bounds, several Marksmen, exclusions, stuck independence, speed,
  no listeners/timers/tweens, the `Enemy.js` guard, cost. Every candidate
  check is paired with the frozen hold, so it fails pointed at a build
  without the flag.
- `diag-tactical-engagement.mjs --only=t1staged` (T1-T12 in the real
  Detention room, fresh page per case and seed) and `--only=t1enc` (MIXED × 7
  pilots and SNIPER NEST × 4, × frozen / ang / mkB / angB × 3 seeds; saves
  after every run); `--t1report [--family] --csv=` prints the tables.
- `diag-marksman-angle-turns.mjs` — what a player SEES of re-planning: the
  world heading turn at every same-tick commitment replacement.
- `shot-marksman-angle.mjs` — five films, verified tick for tick against a
  headless replay; on a divergence it prints `[hash, draws]` on both sides.

### What it taught

- **A STAGED CASE INHERITS THE LAST CASE'S PER-OBJECT CLOCKS.** The player's
  footstep dust draws from the seeded stream on its own `_stepTimer`, so the
  same staged case measured differently depending on what ran before it on
  that page. `T.resetPilot` clears the route, keys, `_stepTimer`, the move
  target and velocity — and the t1 modes still boot a FRESH PAGE per case and
  seed, because that one was not the only clock.
- **A KEYFRAMED PILOT TELEPORTS, SO ITS VELOCITY IS ZERO.** Anything that
  reads the player's motion needs the `patrol` pilot (real keys, routed on the
  NavGrid — the straight-press version stuck north of a bench and measured a
  pilot, not a Marksman).
- **A KEYBOARD PILOT STEERING AT A MOVING TARGET IS STOP-AND-GO.** The
  `circle` pilot's velocity is 0 one frame and 380 the next. A module that
  reads one frame of `body.velocity` reads noise — see the CLAUDE.md
  displacement note.
- **THE `shooter-fire` EVENT TICK IS ONE LESS THAN THE CAPTURE ROW'S.** The
  event fires inside the step that the row then records as `tick + 1`; a
  windup check matching them exactly found zero shots on a correct build.
- **AN UNEXPLAINED FILM DIVERGENCE, CAUGHT BY THE VERIFICATION.** Twice the
  `t1-cover-hop` circling-candidate panel left its headless replay at tick
  479 — both times with another heavy browser job (the encounter matrix, a
  probe) running alongside. It never reproduced alone (full length, twice),
  nor truncated under artificial load; four fresh headless replays of the
  same case are identical. Mechanism NOT found (hitstop is muted by
  `nofreeze`, music needs a real input event, nothing in `src/` uses
  `Phaser.Math.RND`). Render films with nothing else running; the
  verification is what keeps it out of the evidence.

## The free-Bulwark rigs (Phase T2 — `?bulwarkAngle=1`, HUMAN-APPROVED / FROZEN at `37135c9`, opt-in)

Evidence in `docs/evidence/bulwark-angle-t2/`.

- `smoke-bulwark-angle.mjs` (standalone, needs a pre-T2 server — `b1ab701`
  or any build without the flag — on :5174 for §1 and §13, `--old=URL` to
  point elsewhere) — sixteen sections: flag-off identity (MIXED and both
  VANGUARDs) against the pre-T2 build; installation on every free Bulwark and
  on nothing else (screens, openers, the nemesis, every other role); VANGUARD
  with and without the Captain tick-identical with the flag on, stuck-B off
  and on; the cases where the frozen hold is right left tick-identical
  (including a pocket with no spot at all); the acceptance cases; THE SHIELD
  and THE COOLDOWN laws checked on every AI tick of every staged case from
  outside everything; blocking and the Super; the four stuck × angle
  combinations; thrash and turn-around bounds; three Bulwarks; Regular and
  Elite; T1 byte-equivalence (its staged acceptance case against the pre-T2
  server, and the two source files against `0b772cf`); RNG; no
  listeners/timers/tweens; the `Enemy.js` guard; cost.
- `diag-tactical-engagement.mjs --only=t2staged` (B1-B14, fresh page per case
  and seed, × frozen / bwA / bwB / bwAB) and `--only=t2enc` (MIXED × 7 pilots
  × bwB / bwAB / t1base / t1bw, VANGUARD and VANGUARD+Captain × 3 pilots ×
  frozen / bwA, × 3 seeds; saves after every run); `--t2report --csv=`
  prints the pressure, responsiveness, movement-quality and identity tables.
  The row carries a shield-block column (`sblk`) and the actor rows a
  Bulwark movement/exposure block (`bulwarkQuality`) — read from the rows
  alone, so it measures the frozen build exactly as the candidate.
- `shot-bulwark-angle.mjs` — five films (blind console, cover navigation,
  shield/flanking, MIXED with T1 on in both halves, VANGUARD invariance),
  verified tick for tick against a headless replay. The cyan arc is the live
  shield.

### What it taught

- **A POSITIVE CONTROL NEEDS THE THING IT CONTROLS FOR.** B1 ("hold, block
  and shoot") first ran with the player not firing: zero blocks, and the
  check failed on a correct build. It carries `fire: 7` now.
- **A SOURCE GREP MUST SEPARATE READS FROM WRITES.** The module reads
  `fireCd` to notice that a shot left (and reset its brace ladder); "names
  none of the gun state" failed on that read. The check forbids WRITES to the
  cooldown and config and any mention of the shield, the gun's warning, the
  fire call or the damage path — and the cooldown law proves the read changes
  nothing.
- **A COMBINATION CHECK MUST KNOW WHAT EACH HALF ALREADY SOLVES.** In B4 the
  approved stuck correction alone walks the Bulwark round the post (15 shots
  with stuck-B, 0 frozen); "stuck-B alone never shoots" was a claim about B2,
  not about every geometry.
- **A NO-SPOT CASE HAS TO BE SCANNED FOR, NOT GUESSED.** The first B10 put
  the player 20px further south and the search found a routed spot — a
  routing case, not a fallback case. `findBulwarkSpot` run over the whole
  room found the few real pockets; (260, 1280) from (260, 1030) is one.
- **A RELAUNCH MUST STOP EVERY JOB THE LAST LAUNCH STARTED — BY PID — BEFORE
  THE NEW ONE OPENS THE SAME FILES.** One T2 encounter matrix was left
  running when its replacement launched: both wrote `tactical-t2-enc.csv`
  (each process re-saves its WHOLE accumulated row set after every run, so
  the file flipped between two different matrices) and both appended to the
  same log, and the orphan had been running across a `src/` edit. The
  symptom was a CSV with 112 "runs" ten minutes into a fresh launch. Keep the
  PID of every job in the launch and check `kill -0` on all of them before
  relaunching; a matrix whose code changed mid-run is discarded whole.

## The R0 integration rigs (integrated-combat baseline — investigation only, nothing approved)

Evidence in `docs/evidence/integrated-combat-r0/`. Configurations are exact URL
flag strings (`CONFIGS` in `diag-integrated-r0.mjs`): **A** no flags, **B** the
approved integration (`roster=v1&move=v22&gait=v2&bulwarkStuck=early&marksmanAngle=1&bulwarkAngle=1`),
**C** B + `marksmanStuck=early`, plus isolations (`D_noBA`, `D_noMA`, `D_mkOnly`).

- `diag-integrated-r0.mjs` — the T1/T2 instrument (imported unchanged) plus a
  whole-roster observer: every role's motion, sharp turns, stop-go, stuck
  sidesteps TAKEN, crowding; lines of fire / telegraphs / bolts on the player;
  Marksman concurrency; seam census; wave log; VANGUARD clocks; super meter;
  step wall time. `--only=check` (observer on/off and fresh page, four cases),
  `census`, `mixed,nest,vanguard,prog,sniper` (`--shard=i/n`, sharded by CELL so
  all configs of a cell run back to back), `diverge` (first B↔C tick and the
  Marksmen's state there), `obstacle` (the 3C staged rig under the full URLs),
  `perf`. Writes `raw/` CSVs.
- `r0-report.mjs --csv=a+b [--t1]` — the tables the notes quote; `r0-merge.mjs`
  — the consolidated `r0-integration-metrics.csv`.
- `smoke-integration-r0.mjs` (standalone, :5173) — parser, seam census,
  VANGUARD B = C = B-without-T2, Bulwark flags inert without Bulwarks, observer
  inert. `--selftest` swaps B and C and must fail checks 1, 2 and 4.
- `shot-integrated-r0.mjs` — the verified-film shutter with an all-role
  overlay (stuck sidesteps in magenta, a v2.2 Gunner planted with its line cut
  boxed in amber); every panel replayed headless and compared tick for tick.

### What it taught

- **THIS CONTAINER'S CHROMIUM IS NOT `chromium-1194`.** Every rig hard-codes
  `/opt/pw-browsers/chromium-1194/chrome-linux/chrome`; this image ships
  `chromium-1243/chrome-linux64/chrome`. A symlink at the old path
  (`mkdir -p /opt/pw-browsers/chromium-1194/chrome-linux && ln -sf
  /opt/pw-browsers/chromium-1243/chrome-linux64/chrome
  /opt/pw-browsers/chromium-1194/chrome-linux/chrome`) fixes the current tree
  AND every old-build worktree an identity check needs, without touching 150
  files. The image may also lack `node_modules`: `npm ci` first.
- **A CLOUD CHECKOUT CAN BE SHALLOW.** This one held 52 commits; suites that
  `git diff` / `git show` an approved baseline (`smoke-roster-gunner` against
  `6560c62`, the Enemy.js guard against `3ce5680`, others against `577c487`,
  `cd4b0e9`) die on "bad revision". `git rev-parse --is-shallow-repository`;
  `git fetch --unshallow origin` before the suites.
- **`enemy-frozen.mjs` IS A LIBRARY.** It exports `enemyJsGuard`, which the
  T1/T2/stuck smokes call; `node tests/enemy-frozen.mjs` runs nothing and exits
  0. To check the guard alone:
  `node -e "import('./tests/enemy-frozen.mjs').then((m) => console.log(m.enemyJsGuard(process.cwd() + '/')))"`.
- **ROUND-ROBIN SHARDING OVER (cell, config) PUT EVERY CONFIG IN ITS OWN
  PROCESS.** With three configs and three shards, shard *i* ran config *i*
  only — deterministic rows, but every wall-time number compared configs
  measured under different load. Shard by cell.
- **AN OBSERVER CHANGE IS A NEW INSTRUMENT.** Each revision was re-proved inert
  (`--only=check`) before its rows were kept, and a matrix already running on
  the old module was stopped by PID and relaunched rather than merged.
- **GOD-MODE PRESSURE IS NOT DIFFICULTY.** A pilot that never dodges, never
  dashes and never dies loses a "full bar" in under a second in every config,
  production included. Compare configs per cell/pilot/seed; never quote the
  absolute numbers as how hard the game is.
- **RENDERED STEP TIME HERE IS THE SOFTWARE RASTERISER.** Median 12–16ms with a
  p95 of a second in MIXED; it predicts nothing about the phone. Headless step
  time is the simulation cost.
- **B AND C ARE ONE FIGHT FOR ~2 SECONDS.** They part on the first Marksman's
  first 600ms stuck check (C stands the F1 arm down; B takes it the same
  tick). Compare them paired, against the seed-to-seed spread — never as raw
  totals.
- **`?encdbg=1` (AUTO) IS THE REAL RESOLVER**, and a run that clears its wave
  carries on into the next one: record the wave log, or a "cell" is several
  encounters. Wave clears also differ by config (B enemies step into lines and
  die sooner), so the same cell can reach a different wave.
- **A HEADLESS REPLAY IS NOT UNCONDITIONALLY DETERMINISTIC.** `mixed:circle`
  seed 16839 (C, or T2's `t1bw`) replayed on an idle machine: 2 of 16 replays
  take 48 extra draws at tick 956 and become a different fight; the rest agree.
  No real clock, no load, no rendering, no observer, no asynchrony inside the
  loop — the cause is not found (register #10; R0 notes §12; `probes/`). An
  identity check that fails once in such a cell is not yet a regression:
  re-run it before believing it.

## R1 — the integrated configuration became the default

Since the R1 rollout, a page with NO query flags runs the HUMAN-approved
integrated configuration (R0's "C"): roster v1, move v22, gait v2,
`bulwarkStuck=early`, `marksmanStuck=early`, `marksmanAngle=1`,
`bulwarkAngle=1`. `?baseline=legacy` runs the pre-R1 game; each flag still
overrides one switch (`?marksmanStuck=off` = R0's B). Grammar:
`src/systems/debug.js`, THE GAMEPLAY BASELINE.

- **Every pre-R1 rig keeps its meaning by pinning the legacy baseline.**
  `bootPage` (`diag-stuck-audit.mjs`) adds `baseline=legacy` unless the flags
  name a baseline; `baseline: null` sends the flags as given (the true no-flags
  page). The seven flag-aware standalone smokes (`smoke-roster-seams`,
  `-roster-gunner`, `-roster-2b`, `-move-v2`, `-gait-v2`, `-bulwark`,
  `-demolisher`) pin it at their single `goto` (`pinLegacy`). An older build
  ignores the parameter, so old-build identity sections are unaffected.
- **The run-all suites were NOT pinned**: they now test what ships. See the R1
  section of the R0 notes for which (if any) needed `baseline=legacy`.
- **R0's configs** (`CONFIGS` in `diag-integrated-r0.mjs`): A/B/C/D are
  legacy-baseline strings and mean what they meant; `P` (no flags), `C_url`
  (C's handset URL with no baseline) and `B_off` (`marksmanStuck=off`) load
  without a baseline — `bootOpts(cfg)` builds the options.
- `smoke-integration-r0.mjs` is the rollout's gate: sections 0, 6, 7 and 8
  prove the default, the fallback, the per-flag grammar, P = C = C_url tick for
  tick (spawn order included), identity with the pre-rollout build in both
  directions (`--old=` a `2ab24af` server), and restart / quit / reload.

## The Visual Identity V2 / V2B rigs (`?visualPilot=v2` and `v2b` — candidates, opt-in, presentation only)

Evidence in `docs/evidence/visual-identity-v2/`. The pilot is presentation
only, so its gate is an IDENTITY test, not a behaviour test.

- `smoke-visual-pilot.mjs [--old=URL] [--selftest]` (standalone, :5173; a
  `d05ac13` server at `--old` for section 6) — the flag grammar; every
  flag-off texture byte-identical under the flag except `player`, only `vp-*`
  added; player / swarmling / Hangar static bodies identical; the Hangar's
  backdrop paint takes the same `Math.random` draws and leaves the same next
  value, the other three rooms byte-identical; seeded replays (player, camera,
  enemies, bullets, draw count, every tick) identical flag on vs off, headless
  and rendered; the frozen files untouched; no flags = the previous build.
  `--selftest` injects an extra draw and larger bodies under the flag and must
  fail every body check and every replay.
- `shot-visual-pilot.mjs [--mode=fight|env|lineup|film]` — matched A/B frames
  of one seeded fight; every shutter (and every film frame) compares the two
  halves' state and refuses a pair that is not the same fight.
- `diag-visual-pilot-perf.mjs` — one-time Hangar paint cost, texture memory,
  rendered step time (software rasteriser: A vs B only).

### What it taught

- **KILLING `npm run dev` LEAVES VITE RUNNING.** `kill <npm pid>` ends npm and
  orphans its `vite` child, which keeps :5173; the next `npm run dev` then
  quietly takes :5174, :5175… — and every rig keeps hitting the OLD server,
  with its hot-reloaded modules (the double-module trap above). Own the Vite
  process itself: `node node_modules/vite/bin/vite.js --port 5173 --strictPort
  & PID=$!`, and `--strictPort` makes a held port an error instead of a silent
  move. An old-build server for an identity section: `git worktree add DIR
  <rev>`, symlink `node_modules`, the same command with `--port 5174`.
  `cd DIR && node … vite.js … &` backgrounds the whole `&&` list in a
  subshell, so `$!` is that subshell and killing it leaves Vite holding the
  port (B2-R8). Use `(cd DIR && exec node … vite.js …) & PID=$!`, or pass the
  directory to Vite, and confirm what the port serves after every swap.
- **A PRESENTATION-ONLY BACKDROP CHANGE STILL OWES THE RNG ITS DRAWS.**
  `paintBackdrop` runs at every room load, mid-replay included. The pilot drops
  the scorch discs by painting `scorch: 0` and then burning exactly
  `scorch * 3` draws — valid only because the scorch loop is paintBackdrop's
  LAST consumer and draws three per mark unconditionally. Section 3 checks the
  draw count AND the next value; if `paintBackdrop` is ever reordered, it fails.
- **THE PILOT'S FRAMES COMPRESS 2-3x WORSE** than the shipped ones (a textured
  deck): PNG size is not a proxy for anything on the GPU.

### V2B (`?visualPilot=v2b`) extended them

- `smoke-visual-pilot.mjs` now runs every texture / body / draw / replay check
  for V2 AND V2B against R1, checks V2B keeps V2's protagonist and swarmling
  byte-identical, compares LIGHTS OUT (every roomLayer object's material class
  and dark tint, every EnvLight part, pilot keys mapped back to the spec's) and
  a scene restart / page reload. Section 6's `--old` is now the V2 build
  `bcd22e3`: its no-flags game AND its `?visualPilot=v2` must match.
- `shot-visual-pilot.mjs` takes `--configs=A,B,C` (C = V2B); every later config
  is checked against the first, frame by frame.
- **A NEW CHECK NEEDS ITS OWN A/B.** The LIGHTS OUT comparison was proved by
  setting one crate's `_loClass` to `console` on the V2B page: the check went
  false. The selftest proves the body and replay checks the same way.

### V2C (`?visualPilot=v2c`) extended them again

- `smoke-visual-pilot.mjs` runs every check for V2, V2B and V2C and adds: every
  V2C texture and static body identical to V2B's (only the ground — backdrop
  paint — differs), and V2C's backdrop differs from V2B's. Section 6's `--old`
  is the V2B build `7a75e1e`: R1, V2 AND V2B must all match it. 108 checks;
  about 40 minutes standalone.
- `shot-visual-pilot.mjs` config `D` = V2C (`--configs=A,C,D` for R1 / V2B /
  V2C); `diag-visual-pilot-perf.mjs` measures all four modes.

## The P1 combat-visual-polish rigs (`?visualPilot=v2c&polish=p1` — a candidate, opt-in, presentation only)

Evidence in `docs/evidence/combat-visual-polish-p1/`. A = `visualPilot=v2c`
(approved), B = `visualPilot=v2c&polish=p1`. Like the visual pilot, the gate is
an IDENTITY test plus layout and state checks — nothing here says P1 looks
better.

- `smoke-polish-p1.mjs [--old=URL] [--selftest] [--only=3,4]` (standalone,
  :5173; a `56b10d7` server at `--old` for section 8) — the flag (honoured only
  with `v2c`); B paints every A texture byte-identically plus exactly the five
  `p1-*` keys; the install (four HUD instance methods, one POST_UPDATE, one
  `player-fire-super` and one shutdown listener, nothing else); the banners
  (every `show-banner` string in the source, through the real tweens, inside the
  canvas with a 24px margin and clear of the pause button, at 720x1280 and
  360x780; the rendered ink by pixel diff; wording and alpha timeline as A;
  lanes; the sign) with CONTROLS that must fail on A; the Super-ready state
  cycle, no per-frame redraw or allocation, no leak across restarts and
  quit-to-title; the weapon per state, the bore on the aim ray, the muzzle face
  against the shipped one, every bolt spawned where A spawns it; seeded replays
  A vs B with pistol, rifle, Supers and melee chains (headless and rendered),
  and each ignored `polish=p1` mode vs its own; frozen files against `56b10d7`;
  the previous build; restart and reload. `--selftest` injects a draw in the P1
  hook, a 1px bolt shift and the unfitted banner, and must fail sections 3, 5
  and 6.
- `shot-polish-p1.mjs --mode=banners|sheet|super|film|phone` — matched A/B
  evidence; the film is state-checked A vs B at every tick and refused if the
  two halves diverge.
- `diag-polish-p1-perf.mjs` — one-time paint, texture memory, display objects,
  rendered step time A vs B with a ready Super, the P1 hook's own time, banner
  layout cost (software rasteriser: A vs B only).

### What it taught

- **A banner check must run the REAL tweens.** The widest the banner is ever
  drawn is the exit tween's end (1.16x) — sampling the resting text passes on
  the shipped bug.
- **Stage banners ~360 ticks after a room starts.** The room schedules its own
  (WAVE now, the modifier at 1.55s, the terminal hint at 1.75s / 3.1s, each
  fading over 1.57s); a sweep started earlier measures whichever banner landed
  last, and a hint still fading when it starts is the stale-tween case P1
  changes on purpose, so A and B differ there by design. Tween and bounds
  checks need no renderer — run them headless.
- **The sector sign can only be staged through a real open exit**
  (`gs._openDoor()`): the HUD's per-frame waypoint driver hides it otherwise.
- **`grep` sees the suite's log as binary** (the ⚠ and — glyphs): a Monitor
  filter needs `grep -a`, or it prints "binary file matches" and nothing else.
- **A literal-string sweep from the source must drop colours.** Where the text
  is a template on the next line, the first quoted string after
  `'show-banner',` is the colour (`'#40c0ff'`).


## The P2-A blaster fire & impact rigs (`?visualPilot=v2c&polish=p1&fxPilot=p2a` — a candidate, opt-in, presentation only)

Evidence in `docs/evidence/combat-vfx-p2a/`. A = `visualPilot=v2c&polish=p1`
(approved), B = A + `fxPilot=p2a`. Again an IDENTITY gate plus geometry checks
on what P2-A draws — nothing here says P2-A looks better.

- `smoke-fx-p2a.mjs [--old=URL] [--selftest] [--only=3,4]` (standalone, :5173;
  a `def85e5` server at `--old` for section 11) — the flag (honoured only with
  P1 live); B paints every A texture byte-identically plus exactly the twelve
  `p2a-*` keys; the install (one POST_UPDATE, one shutdown listener, exactly
  thirteen instance wrappers); every pistol / rifle bolt's position, bearing,
  velocity, scale, texture, body and damage as A at 8 bearings, the tracer on
  the bolt and never behind the barrel, the muzzle on the live P1 barrel face;
  staged contacts (body rim, armour, wall face + normal over the cover art, a
  shield-bearer without the field, the roster-v1 field, a miss) with A's
  outcome; seeded replays A vs B (SWARM TIDE production and legacy, CROSSFIRE,
  BOMBER RUN, rendered, LOW quality) and each ignored `fxPilot=p2a` mode vs its
  own; no `Math.random` and no clock / camera / body write inside the P2-A
  frame, effects frozen by a hitstop; restarts and quit-to-title; low quality;
  the display-object and contact budgets; frozen files against `def85e5`; the
  previous build; restart and reload. `--selftest` injects a draw in the P2-A
  frame, a 1px bolt shift and a broken parity twin, and must fail sections 3,
  5 and 6; `--selftest=twin --only=5` breaks ONLY the parity twins and must
  fail the replays (they diverge at the first P2-A contact).
- `shot-p2a.mjs --out=DIR [--frames=TMP] [--only=...]` — matched A/B close-ups (pistol, rifle,
  wall, enemy, shield, shieldbare, multi; every 60 Hz tick, world-anchored
  crops) and fight films (SWARM TIDE, CROSSFIRE at phone size); each pair is
  state-hashed A vs B at every tick and refused if the halves diverge.
- `diag-fx-p2a-perf.mjs` — paint cost, texture bytes, display objects at rest
  and at the peak of a heavy staged fight, rendered step time A vs B, the
  P2-A hook's own time, peak tracers / contacts / spark streaks, the shipped
  emitters' particle peak (software rasteriser: A vs B only).

### What it taught

- **`git fetch --unshallow` before the Enemy.js guard** in a fresh container:
  the guard reads an old commit (`3ce5680`) a shallow clone does not have.
- **Do not edit `src/` while a film or smoke run is live.** Vite reloads the
  page on a P2-A module change and the run dies with "Execution context was
  destroyed".
- **Stage close-ups away from the Hangar's terminal** (~800, 690): its SLICE
  hologram sits on a hero placed there.
- **`fx.hitstop()` is a no-op under `?nofreeze=1`** (every `bootPage` rig): a
  check that something freezes with the world must unmute it
  (`setHitstopMuted(false)`) and assert the freeze engaged, or it measures
  nothing.
- **In a page-side `evaluate`, an undeclared `name` is `window.name` ("")**, not
  the Node variable of that name: pass it in.
- **`smoke-readability` flakes on the previous build too.** On this container
  its Vader checks (FORCE PULL "planted" drift, "comes back to his hand") failed
  in 6 of 10 runs of the P2-A build and 4 of 7 runs of `def85e5`
  (`docs/evidence/combat-vfx-p2a/suites.txt`). Sample both builds before
  calling it a regression.

## The P2-A2 carbine-loadout rigs (`?visualPilot=v2c&polish=p1&fxPilot=p2a2` — a candidate, opt-in, presentation only)

Evidence in `docs/evidence/combat-vfx-p2a2/`. A = P2-A (`fxPilot=p2a`, the
parent), B = P2-A2; P1 compared too.

- `smoke-fx-p2a2.mjs [--old=URL] [--selftest] [--only=3,6]` (standalone, :5173;
  a `514a385` server at `--old` for section 11) — the flag; textures (B = P2-A
  + exactly five `p2a2-*`); install (no new game listener, one HUD instance
  wrapper, P1's weapon hidden, the carried rifle); STANDARD = P2-A's and P1's
  ordinary shot (8 bearings; 360 ticks of held fire: shots, ammo pool +
  refill, cooldown, recoil, draws) drawn as the carbine; OVERRIDE = the rifle
  pickup (same place, collected on A's tick, 27 rounds, three-bolt bursts on
  A's ticks, empties on A's tick) drawn as the module, the OVERRIDE HUD and the
  same rifle model on every tick; transitions (cluster pod and back, death and
  revive, Super-ready + shield, restarts, quit-to-title); THE MUZZLE (8 aims x 5
  states: the core's depth against the shield, body and ring, and its VISIBLE
  INK — rendered with vs without it via `renderer.snapshotArea` — against
  P2-A's pistol flash); seeded replays with a real pickup mid-fight vs P2-A and
  P1; reader-only; budget + low quality; frozen files against `514a385`; the
  previous build, including P2-A's RENDERED frames pixel-identical to it.
  `--selftest` injects a draw in the loadout frame, a 1px ordinary-bolt shift
  and a loadout write of `player.secondary`, and must fail sections 3, 4 and 7.
- `shot-p2a.mjs --set=p2a2 --out=DIR [--frames=TMP]` — the P2-A2 scene list:
  standard, override, shieldfire / readyfire / bothfire, aim8, the full-frame
  sequence (pickup -> bursts -> empty -> STANDARD) at phone size, and the
  SWARM TIDE / CROSSFIRE fights with a real pickup; every pair state-checked.
- `diag-fx-p2a-perf.mjs --set=p2a2` — the same cost table, A = P2-A, B = P2-A2.

## The P2-A3 OVERRIDE-refinement rigs (`?visualPilot=v2c&polish=p1&fxPilot=p2a3` — HUMAN-APPROVED 2026-11-09, opt-in, presentation only; `&muzzle=current` = the comparison flag)

Evidence in `docs/evidence/combat-vfx-p2a3/`. A2 = P2-A2 (the parent), B =
P2-A3 (sharp STANDARD discharge, the approved default), BS = B + `muzzle=sharp`
(= B), BC = B + `muzzle=current` (P2-A2's discharge); P1 compared too.

- `smoke-fx-p2a3.mjs [--old=URL] [--selftest] [--only=3,6]` (standalone, :5173;
  a `356b5df` server at `--old` for section 11 — give it its own Vite
  `cacheDir`, see `docs/engineering/core.md` P2-A3) — the flags (17 cases);
  textures (B = P2-A2 + exactly eight `p2a3-*`, BC = B); install; THE ROUND
  COUNT (HUD count and bar = `secondaryAmmo` on every OVERRIDE tick, with
  P2-A2 as the failing CONTROL; same events, shots, ticks, draws; redrawn only
  on a change); THE READOUT (symbol, 32px count, bar cuts, label, pop, the
  STANDARD tag, the cluster panel pixel-identical to P2-A2's); THE ACTIVE
  STATE (the rifle object = P2-A2's every tick; the cell on rifle texels only,
  riding it at 8 aims; engage / flick / low-ammo pulse / run-dry; blade, bush,
  death); THE MUZZLE A/B (BC = P2-A2's discharge frame for frame; B's (sharp)
  peak = the current peak; lit frames, first-frame ink and inked-frame share per
  shot in 4 states, and a 30 Hz step); seeded replays B and BC vs P2-A2 (and
  B vs P1) with a real pickup mid-fight; reader-only (no draw, event or write);
  budget + low quality; frozen files against `356b5df`; the previous build,
  including P2-A2's RENDERED full canvas (world + HUD) pixel-identical to it.
  `--selftest` injects a draw in the P2-A3 frame, an event per count redraw and
  a 1px cell shift, and must fail sections 3, 5, 7 and 8.
- `shot-p2a.mjs --set=p2a3` (A = P2-A2, B = P2-A3: hud, engage, rundry, the
  full-frame sequence, SWARM TIDE / CROSSFIRE) and `--set=p2a3mz` (A = P2-A3 +
  `muzzle=current`, B = P2-A3 (sharp): held fire in four states at 60 Hz, two at a
  30 Hz step, and a full-frame film through all four states). The p2a3 sets
  render every tick (60 fps films) and add each close-up at true phone size
  (`ab-phone-1x-*.mp4`, the canvas at 0.54x).
- `diag-fx-p2a-perf.mjs --set=p2a3` (and `--set=p2a3mz`) — the cost table, A =
  P2-A2, B = P2-A3; adds P2-A3's share of the hook (`p2a3MsPerFrame`, of it
  the HUD count redraws `p2a3HudMsPerFrame`) and every Phaser Text re-render in
  the fight (`textUpdates`, median / p95 ms). Under the software rasteriser a
  Text's immediate texture upload occasionally stalls for hundreds of ms, so
  per-hook AVERAGES swing between runs: compare counts and medians.

### What it taught

- **A snapshot of the current frame without stepping:** `renderer.snapshotArea`
  then `renderer.preRender(); game.scene.render(renderer); renderer.postRender()`
  re-renders the state as it is — render with and without one object, diff, and
  you have measured whether it is SEEN, not just whether it exists.
- **A full-frame scene cannot be tiled into one sheet** (280 x 720x1280 exceeds
  PIL's decompression-bomb limit): give it a phone-scale strip and a film.
## The B0 combat-baseline instrument (`?b0=1|A|B` — opt-in, MEASUREMENT ONLY)

Evidence and definitions in `docs/evidence/b0-combat-baseline/`. B0 records
real handset play (TTK, gun / ability economy, real durability by source,
incoming damage, pacing, frame pacing) and exports JSON from a DOM report. It
must not change the fight; these rigs prove it.

- `smoke-b0.mjs [--old=URL] [--selftest] [--only=0,3]` (standalone, :5173; a
  `dc7d9ea` server at `--old` for section 1, with its own Vite `cacheDir`) —
  §0 the flag (absence: no DOM, storage, wrapper or listener; labels; the run
  tag); §1 flag OFF = `dc7d9ea`, seeded replays tick for tick (R1, legacy,
  V2C, P1, V2C+P1+P2-A3; SWARM TIDE / MIXED s6 / VANGUARD; a real OVERRIDE
  pickup, a cluster pod, Supers, melee; state, draws, per-tick events,
  listener counts; god mode off once); §2 flag ON = OFF (headless and
  rendered, god mode on and off with real hits taken); §3 damage truth
  (recorded damage = durability lost, damage + overkill = requested, kills =
  deaths; staged STANDARD kill, Bulwark front, Swarmling contact, Gunner bolt);
  §4 lifecycle and export (Pause-menu RESTART, no doubled listeners, room
  transition, reload recovery, defeat opens the report, Download / Copy JSON
  complete and equal to the stored run); §5 B0's own time per frame; §6 the
  B0 scope guard + Enemy.js guard. `--selftest` injects a draw and an event per
  frame with the flag on: §2 must fail.
- `b0-scope.mjs` (imported, not a suite) — everything under `src/` after
  `dc7d9ea` is B0's: the two modules, the flag, BootScene's flag line, and
  GameScene's attribution tags and install, line by line. `smoke-fx-p2a`,
  `-p2a2` and `-p2a3` measure their own phase up to `dc7d9ea` and import it.
- `diag-replay-determinism.mjs [--urls=a,b] [--n=12] [--load=K]` — the same
  seeded replay N times per build (optionally K concurrent copies): distinct
  outcomes per build and, for any divergence, the first tick and the fields
  that differ. Written for the P2-A3 section-11 tick-1280 failure.

### What it taught

- **`kill <npm pid>` does not stop Vite.** `npm run dev` starts `sh` and then
  `node vite`; killing the npm PID orphans the server, which keeps port 5173,
  and the next `npm run dev` quietly takes 5175. Every "restart" was the first
  server. Own the Vite process itself (`node node_modules/.bin/vite --host
  0.0.0.0 > log 2>&1 & echo $!`) and check `ps` for strays before trusting a
  restart.
- **A Phaser scene clock is not running inside `create()`.** `scene.time.now`
  reads 0 there and jumps to the loop's time (~1e5 in the harness, page age on
  a phone) on the first update; take a run's time origin on the first
  `postupdate`.
- **`room-cleared` is not a wave end in Endless.** `RoomManager` emits it
  whenever its live count touches 0, which happens between spawns mid-wave
  (GameScene ignores it while `arenaActive`). Waves end on `breather`, the next
  `wave-update`, `wave-update(null)` or a room change.
- **An enemy can take its first hit in the frame it spawned**, before any
  per-frame scan registers it, and `enemy-hit` fires after `hp` moved. An
  instrument registering from inside that event must take the pool as full
  (`hpMax`), or a same-frame kill reads as 0 removed.

## The B1 combat-experiment rigs (`?b1=G|M|S` — HUMAN-authorized experiments, opt-in, not a default)

Evidence in `docs/evidence/b1-combat-experiments/`.

- `smoke-b1.mjs [--old=URL] [--only=0,3]` (standalone, :5173; an `a3866f2`
  server at `--old` for section 1, with its own Vite `cacheDir`):
  - §0 the flag;
  - §1 flag OFF = `a3866f2`, tick for tick (R1, legacy, V2C+P1+P2-A3, with
    and without the B0 instrument);
  - §2 variant equivalence except the authorized changes: Supers with no
    STANDARD give B1-G = R1; slow STANDARD (never empties 3 rounds) plus
    Supers, OVERRIDE and cluster give B1-G = R1 except the magazine fields;
    rapid STANDARD with no Super gives G = M = S;
  - §3 the Super, staged: damage per pellet on Regular, Elite and Bulwark;
    push distance measured and recorded; slow strength and duration with the
    original `cfg` restored; one push and one slow per cast; re-push
    immunity; chained Supers never lock the AI (frames where the AI was
    actually skipped); no punish window; corpse slide = R1; charge per pellet
    = R1; a 30 Hz step; nemesis, Captain, afterimage and Vader take the R1
    Super;
  - §4 STANDARD and controls: tap = 1 shot; hold cadence 117 ms then 267 ms
    (60 Hz frames); stick aim and auto-aim; no release shot after a hold;
    OVERRIDE and cluster never auto-repeat; SPACE tap, hold and Super; a REAL
    CDP touch hold and tap; the Super / melee buttons are not claimed; the 10
    pips fit, also after a relayout;
  - §5 restarts and reload;
  - §6 telemetry accuracy (input counts, charge units = the meters' real
    increments, push / slow, damage truth in seeded M and S fights);
  - §7 no Math.random made by B1 code;
  - §8 the B0 / B1 scope guard and the Enemy.js guard.
- `b0-scope.mjs` now pins two ranges: B0 (`dc7d9ea..a3866f2`) and B1
  (`a3866f2..` the working tree), line by line.

### What it taught

- **`game.loop.delta` is stale under `headlessStep`.** The harness steps the
  scene with its own delta and never updates the loop's. A per-frame timer
  in a seam must use the `delta` the `postupdate` event carries; otherwise its
  durations scale with whatever the loop last measured (B1's slow ran 10% long
  and a 30 Hz push doubled until it did).
- **Every Super recoils the player.** Twenty chained casts in a staged test
  slid the player from x 600 to the wall, out of range of everything staged
  after. Re-place the player before each staged cast.
- **A frame's AI is skipped iff the stagger exceeds one frame's delta when the
  frame begins** (`Enemy.preUpdate` decrements, then gates). Counting frames
  where `_staggerMs > 0` after the step also counts the hit frame, where the
  AI already ran.

## The B2-1 flagship rigs (`?b2=A|B`, `&b2range=1`, `&b2x.*` — HUMAN-authorized experiment, opt-in, not a default)

- `smoke-b2.mjs [--old=URL] [--only=0,3]` (standalone, :5173; a `266b1ac`
  server with its own Vite cacheDir for §1) — fourteen sections: flags and
  knobs; flag off = `266b1ac` tick for tick (R1, legacy, V2C+P1+P2-A3, the
  B0 instrument, B1-G / M / S, god mode off); A = B in everything but the
  meters, with controls; the weapon (first round on the press frame, one
  cadence, tap, magazine, reloads, damage, no recoil, a 30 Hz step); the aim
  (lethal bookkeeping with its control, clear line, Bulwark field, lead with
  its control, manual, sweep); the impact budget against the every-hit lock;
  the damage economy; controls (real key events, a REAL touch through CDP,
  cluster, OVERRIDE -> OVERCHARGE); restarts; telemetry ledgers; the firing
  range; determinism; presentation (pooling, roll-up, hit hierarchy, the
  voice's spectrum rendered offline); frozen files.
- `diag-b2-perf.mjs [--ticks=900] [--cpu=4]` — NOT pass/fail and NOT a
  handset measurement: one seeded rendered fight at 390x844 @2x under a CPU
  throttle, the approved presentation vs B1-G vs B2-A / B2-B, whole-frame
  time, B2's own post-update time, display objects and live particles.
  Relative figures only (software GL).

### What it taught

- **A staged target may be behind cover.** Two of three targets placed "to
  the right of the hero" in the hangar never took a round; the rounds hit a
  crate. Place targets with a clear-line search (`__spots` in the suite), not
  at round coordinates.
- **Knockback under a stream moves the target.** With every hit carrying the
  vector a Gunner slid out of reach in a second and its measured stagger
  share fell to 58%, which hid the lock. Hold the target in place each tick
  when the question is the AI's time (it then reads 100%).
- **The meters have no gameplay effect until a cast, but the ready state
  adds display objects.** B2-A and B2-B are identical tick for tick with the
  meters free only once `addedtoscene` / `removedfromscene` are left out of
  the event count along with the four meter events.
- **The harness sets god mode after `create`.** A seam that sets it at
  install (the range's SAFE default) is overridden; boot with `god: null`
  to test the seam's own default.
- **A respawn empties the Super meter** (`GameScene`, the revive). A ledger
  check in a fight the hero can lose must add what the respawn took.
- **`enemyJsGuard` returns `{ outside, bomberOnlyVeto, vetoCode }`**, not
  `.ok`.

## The B2-R2 rig (`&b2r=2`, `&b2a=A|B`)

- `smoke-b2r2.mjs [--only=0,11]` (standalone, :5173): REACTOR's sections run
  against `b2r=2&b2a=A`, plus §11 the stream under strafing / dash / rotation /
  reversal (tracer and link read-back, continuity ratios), §12 range expiry at
  60 and 30 fps (counted against `Bullet.traveled >= range` at the kill), §13
  distinct end outcomes (wall / hit / cancel), §14 the hero indicators with a
  B2-B control, §15 the audio candidates (events, bounds, no `Math.random`).
- **Drive manual aim through the HUD fire stick** (`fireStick.active` and
  `vec`). SPACE plus a held move key fires along the movement (blind facing),
  not along `setAimInput`.
- **A bullet wall is a `gs.walls` body, tested without padding.** Line-of-sight
  rects include things bullets pass, and a padded test picks near misses.
- **Offline audio counts voices by end time.** `onended` never fires while an
  OfflineAudioContext is being scheduled.
- **Expiry happens near the screen edge.** Range 450 + 34 is about half the
  view, so horizontal expiries are off screen. Film them diagonally in a
  clear lane.

## The B2-R3 rig (`&b2r=3`, `&b2a=B2`)

- `smoke-b2r3.mjs [--only=0,11]` (standalone, :5173): the R2 rig's shared
  sections against `b2r=3&b2a=B2`, plus §6 the Super compared with B2-B per tick
  (every object the cast creates, emitter particles, pellets, camera flashes;
  B2-R2 is the failing control), §11 R2 vs R3 sprite read-back (the single
  variable), §14 the armour shield, §15 audio B / B2 and the confirmation edge
  with an offline render, §16 the choked reactor, §17 real input (CDP touch,
  keyboard, mouse).
- **Real input works with the stepped loop.** CDP `Input.dispatchTouchEvent`
  on the right half claims the floating aim stick; `page.keyboard` and
  `page.mouse` reach Phaser on the next step. `stats.pressTouch / pressMouse /
  pressKey` prove which path fired.
- **Compare pooled sprites by active crop only.** `setCrop()` with no
  arguments leaves stale `_crop` values; test `isCropped` first.
- **The bush flag is recomputed every frame.** Hold `hiddenInBush = true` for
  each frame you measure.
- **`AudioParam.value =` lands at an OfflineAudioContext's time 0** (its
  `currentTime` before rendering). Offline renders need explicitly timed
  automation (`setValueAtTime(v, t)`).
- **Whole-game audio can be captured on the stepped clock** (the evidence film
  harness, `--mix`): replace `AudioContext` with an `OfflineAudioContext` whose
  `currentTime` is the stepped clock, route `AudioParam.value` writes through
  `setValueAtTime(v, now)`, and step the game's `setTimeout`s (the music's bar
  loop) on the same clock. Set the clock's origin before the first gesture
  creates the context.

## The B2-R6 rig (`&b2a=B2RT`, Reactor Thunder)

- `smoke-b2r6.mjs [--only=3,8] --old=http://localhost:5174/` (standalone, :5173
  plus the `d3ecad6` build on :5174 for §4; Chromium with
  `--autoplay-policy=no-user-gesture-required`). The brief's four conditions are
  in `M` (`HC` = R5 Heavy Cannon + aura, `RT` = R6 + aura, `RTN` = R6 alone,
  `S` = R4 B2S). Sections:
  - §0 flags (every older audio flag still selectable);
  - §1 gameplay parity of `RT` / `RTN` / `HC` against B2-B;
  - §2 in the game, with live audio: the wind-up sound only on the committed cast
    (none during a held-F aim, a cancelled hold, a suppressed press or release),
    one event per blast, the rush handed over each time;
  - §3 offline renders through `createB2Audio` (approved cues; B2 / B2S / B2HC /
    B2RD against `git show d3ecad6:src/systems/b2Audio.js`; the structure; the seam
    at 83 / 117 / 250 ms; unreleased; pause and death fades; the buffers; no legacy
    layer; no falling glide, A/B'd on B2S);
  - §4 the approved shield (`b2Reactor.js` byte-identical; every object on screen,
    the aura's draw commands included, identical per tick to the HC link and to
    `d3ecad6`);
  - §5 restarts (no duplicated Super; the render reused; the Super bus cut);
  - §6 links; §7 isolation with the worker and with the per-frame job; §8 voices
    in a dense fight; §9 cost; §10 scope.
- **The Super is rendered once, not voiced.** `systems/b2Thunder.js` is a pure,
  seeded function of the sample rate (it runs in Node: render it there to iterate,
  `renderThunder(sr, { stems: true })`). The kit plays buffers. Never add a
  `Math.random`, a timer or a browser API to it; §3 checks the source.
- **A module worker renders it; three paths give the same result.** The worker
  (normal), a per-frame job when there is no `Worker` (one block per frame from
  `kit.bed`), and an on-the-spot render if a Super comes first. The capture rig's
  stepped clock usually reaches the first cast before the worker answers, so its
  captures use the on-the-spot render (same buffers; the stats say
  `worker+sync`). Tests that need the worker path wait for it in real time
  (`waitRender`).
- **Count voices on the game clock, not a live context.** The harness steps the
  game far from real time while a live `AudioContext` runs in real time, so
  live-context voice counts measure the harness: both B2HC and B2RT hit the cap
  there. §8 replaces the game's context with an `OfflineAudioContext` whose
  `currentTime` is the stepped clock (the capture rig's method, never rendered).
- **"Silent" means B2's idle floor.** B2's beds ramp to a gain of 1e-4, not 0, so
  a kit with nothing playing sits near −83 dBFS in a render. Cut / fade checks
  compare against that floor (+3 dB), not against −90.
- **Do not reuse a key in a returned results object.** §3 once overwrote the
  renderer's noise floor with the idle floor (`out.floor`), which turned the
  identity tolerance into 1e-6 flat.
- **Offline render jitter is per graph.** The R5 graphs (compressor, convolver,
  4x waveshaper) jitter more than B2's; one §3 run measured B2HC 1.1e-6 from
  `d3ecad6` (twice in that page, not in isolation or in later runs, where it was
  2.4e-7 like its own run-to-run spread). §3 now measures each kit against itself
  on both builds and uses that spread.
- **A delay read at `-1e-17` wraps to the buffer length.** `rp += N` on a tiny
  negative read position rounds to exactly `N`; the first renderer read past the
  end at 48 kHz (NaN). Wrap the integer index too.
- **IIR filters fed zeros decay into denormals.** That doubled the late blocks'
  cost; filters whose part of the event is over are not run.
- **`THUNDER.mix.out` scales the event, not the wind-up rush or the impacts.** The
  `pre` buffer and `R6_SUPER.impactGain` are absolute. Lowering `out` drops the rush
  inside the event under the wind-up rush (a step at the hand-over) and makes the
  impacts louder relative to the event. Keep `post × out ≈ pre`, and rescale the
  impact gains with `out`. §3's rush-stem check catches the first.
- **The composite seam check cannot fail on its own.** The crack fills the window
  around the blast, so it would pass with no rush at all. The rush stem is measured
  separately in §3, and A/B'd against the second mix (which dropped 3.5 dB).
- **Onsets of a heavy low body need the envelope above 150 Hz.** A 54 Hz body
  ripples a 10 ms RMS envelope by a few dB (period longer than the window), which
  reads as a spurious second onset.
- **Compare low end at matched loudness, not by band share.** R6's band shares
  looked fine while its absolute low mids at equal LUFS were 6 dB under Heavy
  Cannon's: K-weighting counts its 2–8 kHz energy heavily.


## The B2-R10 rig (`&b2ud=1`, the unified fan)

- `smoke-b2r10.mjs [--only=3,5]` (standalone, :5173). Its boot, libraries, scenarios and touch rig are copied from
  `smoke-b2r9.mjs`. The conditions are in `M`, all on the closure base: `R9` (historical, directed pellets), `R10`
  (`b2tb=1&b2ti=1&b2ud=1`) and `DIAG` (R10 + `b2pd=2`).

  Sections:
  - §0 flags (`b2ud` needs `b2c=1`);
  - §1 the frozen audio;
  - §2 parity: R10 = R9 tick for tick with Super taps;
  - §3 one fan: staged R9 vs R10 casts. Every R10 cast must launch at -15 / -7.5 / 0 / +7.5 / +15° from the cast
    angle, with R9's intent, transitions and heading;
  - §4 ballistics on held casts (pierce, straight flight, range, wall, Vader);
  - §5 indicators;
  - §6 cancellation with real touch;
  - §7 restarts;
  - §8 scope (only `b2Super.js` and `debug.js` change since `d3925da`).
- **Launch offsets come from the diagnostic's per-pellet `angDeg`, which is rounded to 0.1°.** Compare within
  0.11°. The matrix's `bearings` are rounded to whole degrees and read -8 / 7 for ±7.5.
- **Indicators are checked by spying on b2Super's Graphics** (depth 8800): it looks for `lineBetween` calls ending on
  an enemy (tethers) and 4×4 `fillRect` calls (pips). R9 draws both, so the check discriminates.
- Tools: `docs/evidence/b2-r10/tools/ud.mjs` (the R9 matrix with R10 added and exact offsets) and `r10film.mjs` +
  `tile.py` (matched R9 / R10 frames; `--ov` adds the trajectory overlay; extra scenario `A1`, a held aligned line).

## The B2-R9 rig (`&b2ti=1`, directional intent)

- `smoke-b2r9.mjs [--only=3,5]` (standalone, :5173). The conditions are in `M`, all on the closure base
  (`b2a=B2RE`, `b2aura`, `b2pf`, `b2fc`): `CTL` (historical unbounded), `R8` (`b2tb=1`), `R9` (`b2tb=1&b2ti=1`),
  `DIAG` (R9 + `b2pd=2`).

  Sections:
  - §0 flags (`b2ti` needs `b2tb=1` and `b2c=1`);
  - §1 the frozen audio: B2RE pinned bit for bit at 44.1 and 48 kHz, every audio module byte-identical to `803155a`,
    and the R9 links play B2RE from the worker;
  - §2 parity: the R9 links = the R8 link tick for tick (F taps, movement, Broken Wings; three fights);
  - §3 the input contract: staged, killable scenarios (`S`, the same code as
    `docs/evidence/b2-r9/tools/ti-lib.mjs`), each on R8 and R9 in a fresh page;
  - §4 one heading: every held tick, the cone the frame drew (`drawView`) and the actionable split use one heading,
    and the release commits it and the launch keeps it;
  - §5 cancellation with real touch on the R9 link (the R8 matrix and flows), plus a two-finger pivot (the HUD move
    joystick driven by a second CDP touch) cancelled by blur;
  - §6 restarts; §7 scope (only `b2Super.js` and `debug.js` change since `f5f2213`).
- **The analog stick:** `Player.setMoveInput({ x, y, force })` called directly is a real analog vector, and it
  persists (GameScene's keyboard path only zeroes it after keys were down). The rig's `__move` keys are 8-way:
  their direction can sit up to 22.5° off a target.
- **In a touch context, drive the stick with a real second finger** on the left half (the floating joystick) instead
  of calling `setMoveInput`: a direct call there did not move the hero in the cancellation section.
- **The pellet diagnostic consumes `superInput.state.launch`** (it nulls it when it records the cast). Read the
  launch angle from the cast record (`pelletDiag.export().casts[...].angle`), the commit from
  `intentView().committed`.
- **Collinear targets merge pellets by design:** a directed pellet and the fan slot at the same bearing overlap, and
  the brief forbids spreading them. Report `merged`, don't fail on it.
- **A long stick-held hold walks the hero:** bearings to the group change as the hero approaches it, so locks
  acquired early can leave the ±22° sector by the release. T17 and T18 in the matrix show it.
- R9's tools are in `docs/evidence/b2-r9/tools`: `ti.mjs` (the matrix, with `--conds=ORIG,R8,R9,R9NA,R9NG` and
  `--knob=pivotMs:240`), `ti-lib.mjs`, `balance.py`, `r9film.mjs` + `tile.py`.

## The B2-R8 rig (`&b2a=B2RE`, `&b2tb=1`, `&b2fc=1`)

- `smoke-b2r8.mjs [--only=1,4]` (standalone, :5173; Chromium with
  `--autoplay-policy=no-user-gesture-required`). The conditions are in `M`:
  - `R7C`: the historical R7 C link;
  - `CTL`, `A`, `B`, `C`, `DIAG`: the R8 links, all with `b2fc=1` and `b2pf=1`.

  Sections:
  - §0 flags;
  - §1 Node renders:
    - R6 and R7 pinned bit for bit at 44.1 and 48 kHz;
    - R8 keeps R6 inside it, and R7's opening for 12 ms;
    - a tonal guard (periodicity, prominence) that catches R7 and passes R8;
    - brightness held vs R7's fall;
    - no falling glide, no second attack, loudness at or under R7's;
  - §2 live audio: three kits on one context, each nulling only against its own render;
  - §3 parity of every R8 link against the R7 link, plus the R7 vs R8 kits sample-identical until R7's opening
    ends;
  - §4 cancellation with real touch events, without and with the flag;
  - §5 bounded targeting (staged, killable; original vs bounded; the launch re-check);
  - §6 the R7 depth sort; §7 restarts; §8 voices; §9 cost; §10 scope.
- **Real touch:**
  - Use a context with `hasTouch: true` and CDP `Input.dispatchTouchEvent` (`touchStart`, `touchMove`,
    `touchEnd`, `touchCancel`) at the Super button's page position: `canvas rect + button / displayScale`.
  - Phaser processes the DOM events at once, even with the loop asleep and stepped.
  - A `touchCancel` reaches the HUD button as a `pointerup` (Phaser routes `TOUCH_CANCEL` through
    `processUpEvents`). Check `pointer.wasCanceled` to tell it apart.
- **Focus and visibility:**
  - `window.dispatchEvent(new Event('blur'))` is what the browser fires on focus loss.
  - For hidden, redefine `document.hidden` and dispatch `visibilitychange`; delete the override afterwards.
- **The game's whole audio is not sample-deterministic run to run.** This holds in the virtual-context rigs and in
  the R5 film rig's fight captures, with or without music, even for one build captured twice. Likely cause: FX
  noise buffers filled before the rig seeds `Math.random`.
  - Prove "unchanged until the blast" at the kit level instead: each kit in a fresh page on its own
    `OfflineAudioContext`, with the same `__seed` and the same cue sequence.
  - Even then a kit is not bit-reproducible between pages: a float residue of about −130 dB remains. Hold R7 vs
    R8 to R7 vs R7.
  - That relative criterion (R7 vs R8 at most 3 dB above R7 vs R7) can trip when both residues are near the float
    floor. B2-R10's chain: the first 11 ms measured −204.3 dB against a −217.3 dB reference, so 64/65; standalone
    65/65 with no audio module changed. Cause not identified; the check is unchanged
    (`docs/evidence/b2-r10/run-all-reruns/smoke-b2r8.txt`).
  - One page cannot host two kits for this: the audio module keeps state between them.
  - The R5 rig's isolated Super capture (`target`, `--nomusic`) is deterministic.
- **Heavy parallel load moves the seeded MIXED fight at tick 741.**
  - It happened twice: R8's link C, and `smoke-b2r7`'s C, which carries no R8 flag.
  - Both matched standalone.
  - Cause unexplained.
    - Not `juice.js`'s real-time hitstop timer: the trace runs all its ticks inside one synchronous `evaluate`,
      and `nofreeze=1` mutes hitstop.
    - Real time can only enter between `boot`'s evaluate and the trace's, or through a wall-clock read.
    - If it recurs, set `window.__raw` and diff the tick's state strings.
  - Rerun parity failures standalone before believing them.
- **Pivot scenarios need lanes clear both ways** (`__lane2`): with a one-way lane, the grunts behind the hero
  stood behind a wall in both modes.
- R8's tools are in `docs/evidence/b2-r8/tools`: `fc.mjs` (the real-touch matrix), `tb.mjs` (balance and sector
  sweep), `rre.mjs`, `lmet.py`, `zanal2.py`, `ctrack2.py` (renders and measurements), `stems8.*` (the −1 dBTP
  exports), `ev8.py`, `r8film.mjs`, `p8film.mjs`.

## The B2-R7 rig (`&b2a=B2RZ`, `&b2pd=1|2`, `&b2pf=1`)

- `smoke-b2r7.mjs [--only=1,5]` (standalone, :5173; Chromium with
  `--autoplay-policy=no-user-gesture-required`). The conditions are in `M`:
  - `RT`, the control: R6 + aura;
  - `RZ`, condition A: R7 + aura;
  - `RTF` and `RZF`, conditions B and C: the same, plus `b2pf=1`.

  Sections:
  - §0 flags;
  - §1 Node renders: R6 pinned bit for bit at 44.1 and 48 kHz (buffers and stems); R6's stems identical inside
    R7; the layer concentrated at the blast; no new onset; no falling glide; the rush across the hand-over;
  - §2 live audio: B2RZ plays its own worker render. Two kits on one context each null against their own Node
    render, and not against the other's; A/B'd on an injected cache bug;
  - §3 parity of every condition and both diagnostic modes against B2-B with `b2c=1`;
  - §4 the diagnostic's termination classes, and injected faults (stray kill, silent deactivation, mid-flight
    turn); the overlay only with `b2pd=2`;
  - §5 projectile invariants, with taps and with touch holds through the HUD Super button's own handlers;
  - §6 the depth correction (A/B: 26 without the flag);
  - §7 restarts; §8 voices on the game clock; §9 cost; §10 scope.
- **Super casts land about 7 ticks after the press.** The shipped 70 ms wind-up runs under the cast's
  slow-motion. Anything that must act on live pellets (a stray kill, a room clear) waits at least 12 ticks;
  waiting 5 or 6 ticks found no pellet yet.
- **Under `b2c=1` the Super fires on key UP**, one tick after a keydown-only build. Compare `b2c` links with a
  `b2c` baseline.
- **A touch press of 160 ms or more is a HOLD.** It locks the nearest enemy at once and any enemy in the cone
  after 110 ms, and every lock re-aims a fan slot. Drive the HUD button (`superButton.handleDown`, `handleMove`
  and `handleUp`), not the keyboard, to see what a phone does.
- **Read the hero each time.** A restart makes a new `Player` on the same scene. A helper that captured
  `gs.player` once charges the old hero, and the new run never casts.
- **The hangar has no clear upward 700 px lane anywhere.** Lane helpers search positions too, and films use
  shorter lanes. A failed lane search must throw: `Math.cos(null)` silently aims east into a crate.
- **The R6 rig's evidence tools still apply** (`docs/evidence/b2-r6/tools`). The R7 copies are in
  `docs/evidence/b2-r7/tools`: `ev7.py`, `p-null7.mjs`, `p-comp2.mjs`, and `pmatrix*.mjs` / `pfilm.mjs` for the
  reproduction matrix and films.

## The B2-R5 rig (`&b2a=B2HC|B2RD`, `&b2aura=1`)

- `smoke-b2r5.mjs [--only=2,4]` (standalone, :5173; Chromium with
  `--autoplay-policy=no-user-gesture-required`). The six matrix conditions are
  in `M`. Sections:
  - §0 flags;
  - §1 gameplay parity of every condition against B2-B;
  - §2 the Super sound once per committed blast, with live audio;
  - §3 offline renders (approved cues, structure, B2 and B2S against
    `git show 7e73dae:src/systems/b2Audio.js`, no legacy layer in `kitR5`);
  - §4 the aura (gating, facings, depth below the hero and the rifle, fade-in,
    hit, break, sync, every other object identical to R4 per tick, cost);
  - §5 restarts, plus the Super bus chain disconnected on teardown;
  - §6 links; §7 live-audio isolation; §9 scope.
- **The kit only exists with live audio.** `createB2Audio` builds its kit
  lazily on the game's AudioContext, and the silent harness has none. Kit
  counters (`voice.stats.super`) stay empty unless `boot(..., { audio: true })`;
  the voice's event counts (`stats.events`) work either way.
- **An envelope falls to −80 dB over `dur`.** The kits' `noise` / `osc` envelope
  ramps exponentially to 0.0001 at `t + a + dur`, so a voice is heard for roughly
  its first quarter. A "0.1 s" body is about 25 ms of sound. R5's Reactor
  Detonation first had no body at all because of this; check envelopes in a
  render, not by reading `dur`.
- **`want > level` never holds at the top.** A fade written as
  `want > level ? up : down` takes the down branch at level 1, so the value
  flickers one frame in N. The aura check that "settled at 400 the level is 1"
  caught this.
- **Player draws the rifle at depth − 1 when facing north.** Anything meant to
  sit "just behind the hero" must go below that (the aura is at depth − 1.05).
  §4 checks the rifle's depth on all four facings, and a lossless R4 vs R5 pixel
  diff of the north-facing still shows any overdraw.
- **Measure punch in the game chain, not only offline.** At matched loudness,
  the master compressor and any ducking change the initial-peak-to-loudness
  ratio by 3–4 dB. In-fight comparisons between kits that duck differently are
  confounded.

## The B2-R4 rig (`&b2r=4`, `&b2a=B2S`, `&b2iso=1`)

- `smoke-b2r4.mjs [--only=6,15]` (standalone, :5173; Chromium with
  `--autoplay-policy=no-user-gesture-required`): the R3 rig's shared sections
  against the R4 link, plus §6 the Super equal to B2-B except the named recolour
  (the `muzzle-r4` / `explosion-r4` sheets mapped back) with R3 strictly equal,
  and the wind-up checked by events (`player-fire-super` -> `player-super-blast`)
  with R3 as the failing control; §14 the shield's drawn rects per value against
  R3; §15 B2S (renders against B2, the Super's phases, pause / death cuts, the
  Super hit beep routed); §18 the audio-RNG isolation (live audio = silent run).
- **The player's death event is `player-dead`**, not `player-died`.
- **A death between the cast and the blast cancels the blast** (`player-super-blast`
  never fires).
- **Offline audio renders are not bit-deterministic.** Two renders of the same
  build differ by ~1e-7; compare against that floor, not against zero.
- **`boot(..., { audio: true })` presses a key before the game starts** so the
  game creates its AudioContext; the music does not start (it waits for a key in
  the Game scene), so these runs have live SFX and no music.
- **Never pattern-match your own job** (`ps | grep`, `pgrep -f`): the shell that
  launched it matches too, and killing it ends the command mid-way.
- **The offline full-game capture starts with a steady 440 Hz tone.** The
  OfflineAudioContext film rig (virtual clock, `.value` writes turned into
  `setValueAtTime`) renders a steady tone at about 0.55 amplitude through the
  music bus at the start of every capture:
  - 0.67 s in a hold-F capture, 0.17 s in a fight, 6 ms with the music muted;
  - identical in every variant;
  - B2-R3's delivered fight films (`docs/evidence/b2-r3/films/fight-full-mix-*`)
    carry it.
  440 Hz is an `OscillatorNode`'s default frequency, so the most likely cause is
  a music voice sounding at its defaults until the rig's automation lands. A live
  context does not do this. It dominates any whole-clip loudness or true-peak
  figure: silence it before measuring, and say so (B2-R4's `levels-and-exports.md`
  gives the windows).
- **Melee is not blocked during the Super's 70 ms wind-up**, so the rifle can be
  hidden when the blast lands. Gun-frame logic that counts drawn frames must also
  be bounded in time (§6 checks this for the R4 discharge).

## The B2 REACTOR OVERLOAD rig (`&b2r=1`)

- `smoke-b2r.mjs [--only=0,3]` (standalone, :5173): the TEMPER rig's sections
  with REACTOR's expectations (reactor stages and threads, the connected
  stream and its glow, the Super with the shipped pellet untouched and not
  drawn, impacts on targets), plus an `&b2c=1` check that nothing of the
  release plays on a held or cancelled F.
- **Stage Super targets on a clear line** (`__spots`). Dummies placed with
  `__ring` can sit behind cover; a test that only counts pellets never notices.
- **The `&b2c=1` intermittent is in the closure candidate alone**: one catch
  without any skin (`smoke-b2t --diag=hunt --alone`), a banner a tick late.

## The B2 TEMPER rig (`&b2t=1`)

- `smoke-b2t.mjs [--only=0,3] [--diag=1]` (standalone, :5173): flags; PIXELS
  ONLY (`?b2=B&b2t=1` = `?b2=B` tick for tick on the same build over a held
  stream, four Supers and a Broken Wings chain, three fights, and with
  `&b2c=1` on both sides); the tracer invariant under the skin; the gun
  (lamps and stage per charge, the approved silhouette in every frame, the
  overlay on the weapon every rendered frame, off mid-combo and dead); the
  bolt (one size, NORMAL blend, the tip rule, with a B2-B control that shows
  additive sprites); frames at 60 and 30 fps (frame 0 never skipped); the
  Super (pellets and hitbox identical, shipped effects hidden with a B2-B
  control, crown / ring / heat frames); restarts; cost; the scope guard.
  `--diag=1|order|hist|hunt` are the rigs used on the `&b2c=1&b2t=1`
  intermittent (below).

### What it taught

- **To hide a shipped effect without changing the fight, let it run.** The
  effect draws `Math.random`; AI draws from the same stream. Run the shipped
  call, then hide what it added (display objects invisible, new particles
  moved off the world). Removing the call, or killing its particles, is a
  different fight.
- **Burn the room alarm before measuring a camera flash.** The first loud
  event in a room flashes the camera red on its own.
- **`window.__t` is the harness clock** in the smoke-b2c boot. Do not name a
  helper `__t`.
- **`&b2c=1&b2t=1` is intermittently not repeatable** (about 1 run in 6 of
  one seeded fight: one effect lands a tick late at tick 741; positions equal
  at that tick). Page order is not the cause: `--diag=order` once showed it
  and once did not, `--diag=hist` did not, `--diag=hunt` caught it on a first
  repeat and then gave ten clean ones. Cause not found; the check is labelled
  KNOWN INTERMITTENT. Neither `b2c` alone nor `b2t` alone has shown it.

## The B2 closure rigs (`&b2c=1`, `&b2dbg=1`)

- `smoke-b2c.mjs [--old=URL] [--only=0,3]` (standalone, :5173; a `2ee948c`
  server for §1): flags; B2-B unchanged (seeded `?b2=B` = `2ee948c` tick for
  tick, `B2_DEFAULTS` identical, candidate with no Super input = B2-B); the
  tracer invariant over the reproduction matrix; F tap = the shipped fan;
  F hold locks / pivot / one directed pellet per lock; edge cases, incl.
  restart twice / quit to title under `b2c` (one install, nothing left
  behind); real mouse pivot and REAL touch tap / hold-drag on the Super
  button, and a touch hold dropped by `SuperButton.forceRelease` (the HUD
  resume reset, which calls no release); tap vs hold power
  on a staged crowd (reported); candidate visuals; the scope guard.
- `diag-b2-tracers.mjs OUTDIR [base]` — the tracer reproduction matrix with
  the `&b2dbg=1` overlay; prints the invariant per scenario and saves frames.

### What it taught

- **The Game scene's `pause` listener count grows by one per restart even on
  plain R1** (inherited). Count your own listener, not the scene's total.
- **A pooled object is not an identity.** Any presentation state keyed by a
  bullet (or any pooled sprite) must carry the generation it belongs to and
  be consumed with it; a WeakMap keyed by the object outlives the round.
- **A small move force sets no heading.** `setMoveInput` scales by speed;
  below ~0.003 force the move target is under 1px/s, which B2's pivot treats
  as "not moving". Tests that steer by movement use force 0.01.
- **Display-list events are presentation.** A candidate that creates
  different pooled images changes `addedtoscene` counts; leave them out of a
  replay's event hash when the claim is about the fight.


## PERF-0 rigs (`diag-perf0.mjs`, `perf0-report.mjs`) — measurement only

- `diag-perf0.mjs` measures one or more configuration × workload cells (ladder `CFG` A–E, workloads `WORK`)
  against a served build. The default target is a **production** bundle on :4173 (`npm run build`, then
  `npx vite preview --port 4173 --strictPort`). Pass `--base=http://localhost:5173/` for the dev server.
- **Harness-only hooks, so the shipped bundle is measured unmodified.** An init script:
  - seeds `Math.random` from page start;
  - captures the `Phaser.Game` through the `window.Phaser` global (production has no `window.game`);
  - counts WebGL calls and Web Audio nodes.
- **Two clocks:**
  - STEPPED (default) times `update` and `render` per `game.step`;
  - `--rt` lets rAF run and records the frame interval.
- Options:
  - `--cpu=N` throttles the CPU;
  - `--hide=add|hud|gfx|particles|world` hides a category for the render pass only, then restores it, so the
    fight is unchanged;
  - `--attr` (dev only) gives per-Graphics render time by creation site, and texture refreshes by site;
  - `--profile` / `--heapprof` add CDP CPU / heap sampling;
  - `--out=dir` writes per-cell JSON.
- **The software-rasteriser trap.** In stepped mode SwiftShader lags in the GPU process, and about once per 15
  frames a GL call blocks the main thread for 0.3–1.1 s. That blocking is ~85% of stepped wall time.
  - Read CPU as medians or trimmed means (`perf0-report.mjs`), never as means.
  - Hitches are frames whose update alone exceeds 50 ms.
  - `--finish` (`gl.finish()` per frame) does not separate the two; it smears the wait over every frame.
- **Not determinism-grade.** With live audio, even the same cell differs run to run (peak enemies 17 vs 21). Each
  cell records its own workload.
- Production has no god mode. The rig refills hp each tick instead.
- `perf0-report.mjs <dirs>` re-reads the JSON and prints robust markdown tables. It needs no browser.
- Results and limits: `docs/evidence/perf-0/README.md`.

## EFI tooling — the lab, the scope ledger, impact selection (Engineering Foundation Initiative)

Results and limits: `docs/evidence/efi/README.md`. Corrections to PERF-0's reading: `docs/evidence/perf-0/CORRECTIONS.md`.

### The lab (`tests/lab/`): determinism-grade comparison, not a suite

- `lab.mjs` boots a served build (production preview on :4173 by default for verdicts; the dev server for
  attribution) and steps it by hand. It is **determinism-grade** where `diag-perf0.mjs` is not:
  - `Math.random` is seeded and counted.
  - `Date.now` is pinned to step time before the Game starts. Phaser's tweens run on `Date.now`, not on the step
    delta.
  - `game.loop` is advanced every step (see the trap below).
  - The `sim` step mode runs everything but the renderer and reproduces the rendered fight tick for tick.
    Plain `headlessStep` does not: it skips `Camera.preRender`, so `worldView` goes stale.
- **Three judges** per cell (`verify-candidate.mjs`): a per-tick state digest; a per-frame GL-stream digest of
  every WebGL call, its arguments, buffer bytes and uploaded pixels; and a per-frame framebuffer digest. Every
  candidate also gets deliberately broken mutants, which the judges must reject. The GL judge is the most
  sensitive: it caught a 1e-6 vertex shift that the pixels did not show.
- Other tools:
  - `bench.mjs`: interleaved ABAB benchmark that proves the workload equal, with allocation from GC trace events.
  - `lifecycle.mjs`: listeners, timers and retained heap across restarts.
  - `gfx-census.mjs`: Graphics static / redrawn / changed.
  - `alloc-profile.mjs`: sampled allocation by self function and by owner. Use the dev server.
  - `proto/gfxCache.mjs`: the isolated geometry-cache prototype.
  - `probes/titlewait.mjs`, `probes/flakehunt.mjs`: judge self-consistency.
- Verdicts are container verdicts. SwiftShader is not a phone GPU, and no lab number is a device threshold.

### THE STEPPED-HARNESS TRAP: `game.step()` does not advance `game.loop`

- A rig that sleeps the rAF loop and calls `game.step(t, dt)` itself leaves `game.loop.delta`, `rawDelta`, `time`
  and `now` at the title screen's last REAL frame. TimeStep smooths `delta`, so the frozen value depends on how
  long the title ran (15 after 4 frames, the real frame interval after ~80, longer under load).
- `WeaponPickup` (magnet), `Enemy.js` (Demolisher swipe cooldown) and `b1Combat` read `game.loop.delta`. The
  stepped run therefore carried wall-clock time:
  - the pickup sat 0.02–0.08 px elsewhere at frame 527 depending on how long the title had run;
  - the state digest (which has no pickups) stayed equal, while GL and pixels differed;
  - it showed up rarely, under load, and looked exactly like a candidate's fault.
- `lab.mjs` advances the loop as TimeStep does at a steady 60 fps. Proof: `probes/titlewait.mjs`, where arms differ
  only in title duration (differed before the fix, identical after).
- `diag-perf0.mjs`, `bootPage` and the B-series suites' stepped parity fights pin `loop.delta = 15` since 2026-12-30: the value
  Phaser's start-up cap always left there, which the engine fix `clock` no longer does (`docs/engineering/testing.md`).
- **Lesson: before believing a judge's DIFFERENT, run the same arm against itself under load.**

### The scope ledger and tier 1

- `scope-ledger.mjs`:
  - Historical phase scope claims are measured over closed ranges ending at `SCOPE_END` (feaca08).
  - Every src file changed since then must be pinned in `scope-pins.json` by the sha256 of its WHOLE content
    (version 2; `node tests/scope-ledger.mjs --pin --phase="…"`, then review the src diff). Any further byte,
    comment or moved line fails. v1 pinned sorted non-comment lines and let `/**/ code;`, `/* … */` pairs and
    moved lines through (independent review, 2026-12-10; `--rev=61c19f1` in the self-test reproduces it).
  - `NEVER_PIN` files (entities, config, data, main.js, the B2 package) and `FROZEN_LIVE` files (the union of
    the frozen lists the B2 / P2-A suites enforced on the live tree: camera, HUD, FX, juice, Super button,
    joystick, AI seams, painters, GameScene …) can never be pinned. `CANDIDATE_EXCEPTIONS` names the formerly
    frozen files carrying opt-in EFI candidates; every run prints them; accepting them is a HUMAN decision.
  - git is read with `--no-renames`, NUL-separated paths and no colour / external diff / textconv.
  - `b0Scope` includes the open phase, so every phase suite checks it.
  - v4 (EFI-2, after independent review): whether a file changed is decided by BYTES against `SCOPE_END`'s tree
    (blob ids by object id, the working tree walked directly; a symlink is a change), so git configuration (clean
    filters, `excludesFile`, `-diff` attributes, replace objects) cannot hide one; diffs for authorizations are
    computed with `git diff --no-index --text` on copies outside the repository under an environment with no git
    configuration. Authorizing a NEVER_PIN file needs `--never-pin`, and every run lists it as a NEVER_PIN
    EXCEPTION. The header states what the ledger cannot do: authenticate a HUMAN (`--authorize` is unguarded; a
    record's genuineness is decided by review), see runtime monkey-patching, or guard files outside `src/`.
    A re-pin is not an authorization. The self-test has 28 verdicts, a positive control among them; four of its
    mutants escape v3 (`--rev`).
- `scope-sections.mjs` is tier 1:
  - It runs every phase suite's own scope section (its existing `--only=N`), the ledger and the Enemy.js guard,
    in parallel, in about 7–10 s.
  - `--mutants` plants unpinned and frozen-file changes in a throwaway worktree and requires them to fail.
  - `scope-ledger-selftest.mjs` does the same for the ledger alone (16 mutants); `--rev=<sha>` runs the same
    mutants against that commit's own src, pins and ledger, to show what an older ledger let through.
  - A mutant that does not apply throws, so a mutant can never pass by doing nothing.

### Impact selection (`tests/impact/`): an iteration tool, never a release gate

- `collect.mjs` runs suites sequentially under `cov-hook.mjs` (V8 precise coverage of `/src/`, function
  granularity, no suite edited). It writes `coverage-map.json`: per file, the spans of every function each suite
  executed, plus each suite's exit code and wall time. Needs a clean tree and a FREE :5173: since EFI-2 it starts
  its own dev server and proves before and after every suite that it serves this tree's exact source (exit 3
  otherwise); each suite runs in its own process group. Run it alone: it is as load-sensitive as `run-all`.
- `select.mjs [--base=<ref>]` lists the suites a change can affect, with a reason for each. It falls back to
  everything for:
  - top-level code;
  - a function no suite executed;
  - a stale map (any src change between the map's commit and the base, or the file's blob differs);
  - new, deleted or renamed files (renames read as delete + add);
  - a hunk whose innermost function never ran (even if an enclosing one did);
  - app entry and build files.
  Contract owners of frozen systems are always added. A test file that names a src path anywhere in its text
  (frozen-file `git diff` lists, `readFileSync` greps, Node-side `import(new URL('../src/…'))`) is selected on any
  change to it, comments included; whole-tree readers (`-- src`, the ledger, b0-scope) on any src change.
  Tier 1 is always listed.
- `validate.mjs` (EFI-2 §7E): planted defects whose catching suite is proven by a mutant A/B, and historical commits
  whose src change is reversed onto the map's tree, fed to the selector in a throwaway worktree. Reports selected by
  evidence / only by fallback / MISSED, with the selection's size and time (exit 1 if a planted catcher is missed).
- `select-selftest.mjs` checks every rule on planted changes with a synthetic map (no browser), 22 cases;
  `--select=<rev>` judges the same cases with an older selector.
- **EFI-2 additions:**
  - **The map is BUILT:** 2 merged runs of the 52 run-all suites at src `6f4e0c4455bc`.
  - **The collector records each module's top-level range as "module loaded" (`top`), never as a span.** The dev
    server's appended source-map comment and rewritten imports made it unlocatable, and every selection was ALL.
  - **`merge-maps.mjs a.json b.json --out=…`** unions maps of the same source (same src hash, universe and blobs;
    otherwise it refuses). `--legacy=<i> --rewritten=<files>` handles a map from the collector before that fix.
  - **Coverage is a sample:** two runs of identical source credited different suites on 20% of spans. Collect again
    and merge to widen it; every printed selection states the run count.
  - **The selector also goes to ALL for:**
    - a function whose text appears twice in its file;
    - a partial map;
    - an innermost function whose own span did not run (an enclosing span that ends at the same character, as a
      curried arrow's or a class field's does, does not count).
  - **The selector also selects:**
    - suites and helpers edited between the map and the base;
    - run-all suites the map never saw.
  - **The selector also reports** contract owners for every frozen system, and outside-universe suites that name
    the changed file.
  - **`validate.mjs`** labels each historical miss (comment-only, or code the suite never ran). It claims savings
    only for complete selections, and attributes each expected suite to the rule that selected it.
  - Results: `docs/evidence/efi-2/tests.md` §E. The four-tier workflow: §F.
- `npm run smoke`, the phase suites and the HUMAN handset verdict stay the release gates, unchanged.

## EFI-2 tooling — experiments that know what they ran

Results: `docs/evidence/efi-2/`. Rules these tools enforce: `docs/engineering/testing.md`, "Experiments must know
what they ran".

### Identity (`tests/exp/`)

- `identity.mjs` makes and serves builds that can prove what they are:
  - artifacts are production builds of a clean worktree (or of the working tree, marked dirty), stored read-only
    in `tests/lab/.artifacts/` with a manifest (commit, tree, source content hash, deps, dist hash);
  - servers run inside the experiment's own process and answer an identity endpoint that `requireIdentity`
    checks before and after the measurement (exit 3 when it cannot be established).
- Build specs accepted by `lab.mjs` `openBuild` and every lab tool's `--base=` (and `verify-candidate.mjs --vs-base=`):
  - `WORKTREE`, `<commit>`;
  - `art:<id>`: an existing artifact by id. Pin a long experiment to one so the tree can move on;
  - `<spec>+nomin`: the same source built unminified (readable heap snapshots);
  - `mutant:<name>@<srcHash>`: a source mutant built from exactly that source. `verify-candidate.mjs` refuses a
    mutant whose `baseSrcHash` is not the candidate's.
- `ab-suite.mjs --rev=<commit> --suite=a[,b]`: a browser suite against the working tree and an older commit,
  interleaved, identity-checked around every run.
- `suite-mutant.mjs --suite=<file> --mutants=none,<name>[,…]`: a suite file against private copies of the tree,
  `none` (unpatched) included, each with a source mutant from `tests/lab/src-mutants.mjs`. `--inpage=<name>`
  plants an in-page mutant (`tests/lab/mutants.mjs`) through `tests/lab/mutant-hook.mjs` instead. A repaired
  assertion must pass on `none` and fail on the mutant that breaks its contract; `--suite` may be an old copy of
  the file, so old and repaired assertions run on the same builds.
- `selftest.mjs`: each way an experiment can measure the wrong build, refused. No browser.

### Lab tools added in EFI-2 (`tests/lab/`)

- `src-mutants.mjs`: source mutants (gfx cache, recorder, Captain / Champion / grenade / captel contracts).
  Every patch must match exactly once. `expect: 'equivalent'` marks a mutant that must be ACCEPTED (it changes
  cost only, or is equivalent by stated reasoning); it is never counted as coverage.
- **`eng` in the lab (2026-12-29).** The engine fixes are on by default, and the suites in `tests/*.mjs` run with them. The
  lab does not: `boot()` adds `eng=off` to any link that names no `eng`, so a reference arm is still the game without
  the fixes. `--flag=eng=on` asks for the defaults; `boot({ bare: true })` opens the link exactly as a player gets it.
- `verify-candidate.mjs` additions:
  - `--src-mutants=a,b`;
  - `--ctx-loss=<lose>,<restore>` (WebGL context loss and restore at those ticks; refuses if the loss did not
    happen);
  - `--ua=android|iphone` (refuses unless Phaser chose its MobilePipeline);
  - the gfx line prints `unsettled` and `oversize`.
- `lab.mjs` configurations added after the PERF-0 ladder: H1–H6 (historical comparison flags: pre-R1, P2-A, P2-A2,
  V2B, the current muzzle, B2-R9) and AP / EP (the handset protocol's reference links with `perf=2`; the candidate
  link is EP + `eng=efi2,b2td`).
- `bench.mjs` also reports whole-frame CPU (update + render), draws and uploads per frame, the gfx cache's fallbacks
  and size, and the cold-start window apart from the steady one.
- `lab.mjs` workloads added: `late` (the authored late-sector composition, hangar sector 8, no debug encounter) and
  `cycle` (per 600 ticks: the Pause menu for 30 ticks, a terminal hack opened and failed, a room transition, a
  restart). `boot({ start: false })` leaves the Title up; `window.__startGame()` starts the run. The state judge
  hashes the wave INDEX, sector and room (it hashed the wave object, which stringifies to a constant).
- `hudtext-edges.mjs` **has had no subject since 2026-12-31** (the interface renovation: the health readout is no canvas text, `hudtext` switches nothing, its three source mutants no longer apply); run it on `origin/FRIX` at `cbd57c0` or older. It was `hudtext-fonts.mjs`: `?eng=hudtext` against the shipped readout in three cases: a font
  that lands after the HUD drew (`late`), a face swap with the same status and size (`swap`), and a WebGL context
  loss that clears the readout's canvas (`gpureset`). Preconditions: the shipped readout heals in each case. Source
  mutants: `hudtext-nofont` fails every case, `hudtext-noevents` only `swap`, `hudtext-norestore` only `gpureset`.
- `lc31-listeners.mjs` v3: listener census by handler IDENTITY (function objects, plus DOM listeners through CDP)
  across restarts, for `eng=lc31`, `eng=b2td` and both. Judged on GROWTH per restart (Phaser's scene systems
  subscribe once per scene instance and stay: stale is not leaked), run 0 against shipped up to declared
  substitutions, no legitimate listener removed, the complete candidate's sequences equal run 0's, the two tokens
  independent (what each removes adds up to what both remove), `b2td` without B2 identical to shipped. Population
  events (`anims:remove`) are reported, not compared.
- `perf-recorder-check.mjs`: 36 checks of `?perf=1|2` (off and listener counts, reset, rates, percentile cap, what
  ran (`meta.eng`: tokens in force and ignored; the gfx cache requested / installed, per session and per page),
  categories on the Title / start / Pause / restart / room transition, between-frame work and input pairing,
  context, hidden page through Phaser's real pause / resume path, context loss, own time, storage per session and
  only when changed, the KEEP cap, Share → download and → .txt fallbacks, PERF DATA hidden by the first play frame
  after RESUME, B0 side by side). Each of the 15 `perf-*` source mutants must fail it.
- `heap-retained.mjs` v2: retained memory per restart and per room transition at QUIESCED points after forced GC,
  as separate series (V8 heap, Blink heap and backing stores where Chromium reports them, DOM nodes, JS listeners),
  with the shipped arm always included; slopes and half-slopes, no threshold verdict. `--snapshots` takes three
  snapshots per phase: self-size class growth and the survival rate of JS objects born between the first two and
  alive at the third. Use a `+nomin` build for readable names.
- `pilot-restart-sim.mjs`: the 16 `smoke-restart` checks in a seeded, stepped sim (about 30 s instead of a
  browser suite's minutes); `--mutant=stale-enemy-hit|double-enemy-died|stale-medal-text` must fail it.

### Lab tools added with perf-tex (`tests/lab/`)

- `hitch-profile.mjs`: the one-off stalls (page load, first run start, three restarts, a room change, a sector's last
  clear): longest frame, uploads, and with `--profile` where the time goes (`--under=<fn> --depth=n` splits one function).
  `--no3d` runs it without WebGL, so Phaser falls back to its Canvas renderer.
- `tex-check.mjs`: `eng=tex` against shipped, every texture's image, GPU pixels, frames and UVs, byte for byte, then 400
  textures drawn at random. The random ones matter: the `tex-gcd` mutant passes every real sprite.
- `floor-check.mjs`: a worker's floor (`eng=floor`) against the main thread's, given the same random values, and that a
  prepared floor is used and takes the same number of `Math.random` draws.
- `gpu-loss-check.mjs`: `eng=on,keep` against a GPU process that is really killed, five times. Every texture (image and GPU
  copy), Text and the frame are the same bytes afterwards; the Pause menu, the notice and its reload button work. Run it
  with `--mode=gl` and `--mode=canvas`, `--cfg=A|E`; `--control` drops `keep` and must fail.
- `texture-census.mjs`: the largest block size of each texture, and what the set weighs at its true resolution.
- `font-race.mjs`: which Title texts were drawn before their web font had loaded.
- `verify-candidate.mjs` additions: `--base-flag=` (flags the baseline arm carries too: without it a two-build
  comparison under `eng=efi2` compares two different links), `--no3d` (Canvas renderer, pixels read from the game
  canvas), `--hide-floor` (the backdrop is not drawn in either arm; needed for `eng=floor`).
  With `floor` on, `eng=on` against itself differs in pixels unless the floor is hidden, and in the GL stream from the
  first restart even then (the uploaded floor bytes). Run that A/A before blaming a candidate.
- **`lab.boot` waits for the web fonts.** A lab run starts the fight as soon as the Title is up, faster than a player can
  tap, so a build that boots faster could draw the HUD in the fallback font: 3 of 28 boots with `eng=nofx`, 0 of 28
  without. It looked like an intermittent pixel difference at frame 0.
- **`smoke-vanguard-front` and `smoke-boss-moves` judge unseeded fights.** The lane-separation check fails about 40% of
  the time on any build (19 of 48), and boss-moves passes about 1 run in 14. "Fails alone here, passes there" over a
  handful of runs proves nothing: repeat both builds at least 20 times, paired, under the same load.

## The M1 motion rigs (`?visualPilot=v2c&polish=p1&motion=m1` — a candidate, opt-in, drawing only)

Evidence in `docs/evidence/motion-m1/`. A = the approved flagship link (E) or P1, B = the same link plus `&motion=m1`.

- `smoke-motion-m1.mjs [--only=0,2] [--ticks=N] [--selftest] [--old=URL]` (standalone, :5173). Sections: 0 flag, 1 textures,
  2 same fight, 3 draw-time only, 4 hero, 5 falls, 6 hits and shots, 7 readable, 8 life, 9 not touched, 10 the previous
  build (needs `--old`, a server of an older build, e.g. from a git worktree), 11 the step's sound. Each boot has its own browser, so sections run side by side: start
  `--only=2`, `--only=3`, `--only=4,5` … as separate processes. Sections 2 and 3 take about two minutes each at the
  default 1200 ticks; the rest under half a minute each.
- `--selftest` injects a random draw and an unrestored pose in B only and passes only if sections 2 and 3 catch both.
- `shot-motion-m1.mjs --out=DIR [--only=dashE,die-*] [--slow] [--no-gif]` films both halves from one seed: a strip (A above
  the yellow bar) and a GIF (A left). `--a=motion=m1 --basea=URL` films an older build's M1 as A.
- `m1-sheet.mjs [--only=run-side-0,dash-back-2]` prints the painted sheets on one page (`<action>-<view>-<way>`).
- Traps: read a sprite at the END of a tick for what was drawn, on `preupdate` after M1's restore for what the game
  sees. Kill a Demolisher only with the player far away. `bootPage` turns god mode on, so a hit or a
  death needs it off for that call (`__hurt`). Offline audio renders differ in the last bit: compare with a tolerance. WAVE CLEAR! hands out a shield that absorbs the next test hit.

## What the interface renovation taught (2026-12-31)

- **A seed names a fight only for one count of draws.** Phaser's `Text` takes a random number for its canvas's id, so the old HUD moved the
  fight's stream with every label it made. The new one makes none: a seeded script plays another, equally valid, fight than on builds before
  it. Compare across that line with those draws on a stream of their own (divert `Math.random` when the stack names `UUID`, `systems/HUD.js`
  or `src/ui/`; `lettersApart(browser)` in `ui.mjs` does it for a suite): then fire, Vader, the Super, a dense wave, a room cycle, a hurt hero under B2 and ten Captain fights are the same tick for
  tick. A check that counts events of one seed ("four Supers", `smoke-b2r8` to `b2r10`) must say what it needs, not what that seed gave.
- **`smoke-captain-step`, "not one step followed a cast", fails by chance.** He steps on his own clock, and the rig is not seeded. In 4 of 10
  seeded fights one of his steps falls within 400 ms of one of the six casts: the same four on `cbd57c0` and on the new interface. A rerun
  settles nothing; the check needs a control without casts.
- **`smoke-vader`, "the power CUTS"**, wants the first frame of the change it samples to be past 0.6. In this container that sample read 0.29
  to 0.57, on the new interface and on `cbd57c0` alike.
- **Two clocks.** A scene's `time.now` runs on through a pause and through dropped frames, its `delayedCall`s do not. What must last as long as
  a thing is on the screen asks the thing (`smoke-ui` section 7 pauses in the middle of a banner).
- **Never edit `src/` while a lane runs**: the dev server reloads the page under the suite, and the result means nothing.
