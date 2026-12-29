# Motion and impact (M1, `?motion=m1`)

> **Status (2026-12-29):** opt-in candidate over P1, no handset verdict. `HANDOVER.md` §0 wins.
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
8. **Colour keeps its meaning.** Green dots are enemy fire, red is danger: lamps go out on the dead, jets are blue.

## How it sits in the game

`m1Motion.js` installs from `PreloadScene` (`armMotion`), not from `GameScene`, because the scene, `FX.js` and the P1 /
P2-A / B2 layers are frozen. It listens to the Game scene's START / CREATE / SHUTDOWN and to three moments of a frame:

| moment | what runs | why there |
|---|---|---|
| PRE_UPDATE | `restore()` | the update must read the sprite the game left, not the pose M1 drew |
| POST_UPDATE, first | `early()`: the hero's frame | the B2 shield light samples his frame later in the same event |
| POST_UPDATE, last | `late()`: enemies, bodies, particles, edges | other layers have placed guns and muzzles by then |

- `m1HeroPaint.js`, `m1Paint.js`, `m1FxPaint.js`, `m1Pixels.js` paint; `m1Fx.js` draws particles; `m1Motion.js` decides.
- The shipped effects still run, invisibly (`cloak`): they own `Math.random` draws and timers the fight depends on.
- Falls are derived from whatever body texture the enemy wears (`FALLS`), so new roster art gets its own falls for free.
  A texture with no fall sheet keeps the shipped vanish.

## Trap ledger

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
