# Motion and impact (M1, `?motion=m1`)

> **Status (2026-12-29):** opt-in candidate over P1. First handset round: "almost everything is perfect", the flying dash
> rejected; the slide that replaces it awaits its verdict. `HANDOVER.md` §0 wins.
> Evidence and the audit: `docs/evidence/motion-m1/README.md`.

## The bar

What a new animation or effect has to meet before it is shown to the HUMAN:

1. **An action is painted, not tweened.** Anticipation, action, recovery, as frames. No standing sprite leaned, spun or
   stretched.
2. **One grid.** 4 px cells at rest scale. No free rotation, no scaling up, no smooth vector shapes, no soft alpha fade:
   things thin out by ordered dither.
3. **No full-screen flash for something that happens every few seconds.** White is for the body that was hit, two ticks.
   The screen speaks at its edge.
4. **Force has a direction.** Pose, blood, sparks and debris leave along the shot.
5. **It leaves something.** Bodies, guns and scorch stay a few seconds, capped, then thin out.
6. **It never covers what can kill him.** Fire sorts under the player, live enemies and rounds in flight.
7. **The fight does not notice.** No `Math.random`, no timers on game objects, state restored before the update reads it.
8. **Match the picture to the speed.** The dash is 240 ms: a flight needs time to rise and fall and has none, so it read as
   floating. A fast move stays low, draws its speed on the floor, and spends its frames on the start and the stop.
9. **Strong is one tick, smooth is what follows it.** Put the whole impact on the tick the motion ends; let every later
   frame be cut short by the next input.
10. **Colour keeps its meaning.** Green dots are enemy fire, red is danger: lamps go out on the dead, jets are blue.

## How it sits in the game

`m1Motion.js` installs from `PreloadScene` (`armMotion`), not from `GameScene`, because the scene, `FX.js` and the P1 /
P2-A / B2 layers are frozen. It listens to the Game scene's START / CREATE / SHUTDOWN and to three moments of a frame:

| moment | what runs | why there |
|---|---|---|
| PRE_UPDATE | `restore()` | the update must read the sprite the game left, not the pose M1 drew |
| POST_UPDATE, first | `early()`: the hero's frame | the B2 shield light samples his frame later in the same event |
| POST_UPDATE, last | `late()`: enemies, bodies, particles, edges | other layers have placed guns and muzzles by then |

- `m1HeroPaint.js`, `m1Paint.js`, `m1FxPaint.js`, `m1Pixels.js` paint; `m1Fx.js` draws particles; `m1Voice.js` is the
  slide's sound; `m1Motion.js` decides.
- The shipped effects still run, invisibly (`cloak`): they own `Math.random` draws and timers the fight depends on.
- Falls are derived from whatever body texture the enemy wears (`FALLS`), so new roster art gets its own falls for free.
  A texture with no fall sheet keeps the shipped vanish.

## Depths on the floor

Decal layer 2, M1 floor particles 8.6, the dead 9 to 9.8 (a dropped gun 0.3 over its man), telegraphs and warnings 10 to
13, then everything that stands, by y. Nothing dead may reach 10.

## Trap ledger

- **Two weapon images.** On the P2-A / P2-A3 links P1's gun is hidden and `scene._p2a.loadout.view` is the one on screen.
  Go through `_gun()` / `_moveGun()`, which also carry its glow and flashes.
- **A firing gun does not move.** Within 260 ms of a shot the gun stays on its true line, whatever the body does: the
  approved muzzle flash and tracer are placed from it.
- **A death can happen inside a death** (a VOLATILE body's blast, inside the first one's `enemy-died`). `dying` is a stack.
- **The hit handler changes an enemy's frame before he dies.** A fall starts from `D.last`, the frame M1 last saw drawn.
- **A flipped sprite is cropped from its other side.** Mirror the crop's origin, not only the image.
- **Echoes stamped on the floor pile up** when the pose is longer than the gap between stamps. Tie them to the body.
- **Rates are per second** (`_may`, `H.owed`), never per tick.

- **`restore()` must not put back what the game changed between frames.** A hit or a touch handler can land after the draw
  and before PRE_UPDATE. It returns each property only if it still holds the value M1 drew (`_seal`).
- **Draw order lags a tick.** `sprite.depth` is last tick's y. Ghosts and blasts clamp to `min(y, depth)`.
- **An enemy's scale is its physics footprint.** The shipped recoil shrink and stagger must stay in the simulation; M1
  only draws over them.
- **`_fireAnimTimer` jumping up is the one signal for "he fired"** (180) or "he bit" (120). `recoilT` also rises on hits.
- **Let the muzzle tick alone.** The roster's flash is placed on the gun at the tick of the shot; moving the body on that
  tick tears the flash off the barrel. The shoulders start one tick later.
- **WAVE CLEAR! gives a 300 shield**, so a test hit right after it is absorbed and shows no hurt.
- **A Demolisher beside the player detonates himself.** Place the player far away before killing one in a test.
- **Marks on the floor are queued** (`_bake`): each draw into the room-sized `decalRT` is a render pass of its own.
- **The Canvas renderer ignores tints.** A colour that carries meaning is painted (the four screen edges), never tinted.
- **The camera's `flash` is shared.** M1 answers for the dash, hurt, death, finisher and reward colours only (`REWARDS`);
  anything else, the boss washes included, passes through.
