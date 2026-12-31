# Motion and impact (M1, `?motion=m1`)

> **Status (2026-12-29):** opt-in candidate over P1. Handset: "almost everything is perfect"; the flying dash and the slide
> that replaced it both rejected; the step dash and the eight-way run (M1.2) await their verdict. `HANDOVER.md` §0 wins.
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
8. **Match the picture to the speed.** The dash is 240 ms. A flight has no time to rise and fall and a slide none to go down and
   get up: both read as something else than a dash. He stays on his feet; the frames go to the start and the stop.
9. **Strong is one tick, smooth is what follows it.** Put the whole impact on the tick the motion ends; let every later
   frame be cut short by the next input.
10. **Two directions, one man.** Helmet, trunk and gun face the aim; legs, lean and cloth follow the travel. A pose that is only
    right when the two agree is wrong most of the time in a twin-stick game.
11. **A compact figure.** Speed is in the lean, the cloth and what he leaves behind, not in legs thrown apart.
12. **Colour keeps its meaning.** Green dots are enemy fire, red is danger: lamps go out on the dead, jets are blue.

## How it sits in the game

`m1Motion.js` installs from `PreloadScene` (`armMotion`), not from `GameScene`, because the scene, `FX.js` and the P1 /
P2-A / B2 layers are frozen. It listens to the Game scene's START / CREATE / SHUTDOWN and to three moments of a frame:

| moment | what runs | why there |
|---|---|---|
| PRE_UPDATE | `restore()` | the update must read the sprite the game left, not the pose M1 drew |
| POST_UPDATE, first | `early()`: the hero's frame | the B2 shield light samples his frame later in the same event |
| POST_UPDATE, last | `late()`: enemies, bodies, particles, edges | other layers have placed guns and muzzles by then |

- `m1RunPoses.js` says how he moves (`RUN`, `REST`, `DASH`: pure data for a view, a direction and a beat); `m1HeroParts.js` holds the
  legs and the cape, `m1QuarterPaint.js` the two diagonal views, `m1HeroPaint.js` the rest; `m1Paint.js`, `m1FxPaint.js` and
  `m1Pixels.js` paint; `m1Fx.js` draws particles; `m1Voice.js` is the step's sound; `m1Motion.js` decides.
- Frames are named `<action>-<view>-<way>-<beat>`: `dash-back-2-skid` is a body seen from behind going down the screen. `way` counts
  eighths clockwise from the right, in the PAINTED view: a mirrored body (`BODY`) sees the world mirrored, `(12 - way) & 7`.
- A set of eight is painted when it is first wanted (`heroFrame`), and one missing set every seven frames (`warmHero`).
- The shipped effects still run, invisibly (`cloak`): they own `Math.random` draws and timers the fight depends on.
- Falls are derived from whatever body texture the enemy wears (`FALLS`), so new roster art gets its own falls for free.
  A texture with no fall sheet keeps the shipped vanish.

## The gun has weight

> **Status (2026-12-31):** approved on the phone ("Perfect") and frozen: `gunRide`, `gunTip`, `M1.carry`. The rest of M1 is as `HANDOVER.md` §0 says.

HUMAN, 2026-12-30: "look at the gun while we're running. It stays too stable. There's no bob. I want it to be like a real when
you're running and carrying a gun, and it has to move with you." His body rose and fell by two cells and the gun hung in the air.

- **It rides the stride** (`gunRide`, `m1RunPoses.js`): what the body does, one frame later and further, down on each footfall and
  deeper on the gun's own side; and once across in a full stride. The muzzle (`gunTip`) comes last. One table moves the gun and
  the painted hands, so they cannot come apart. Same table for running and running while firing: nothing jumps between shots.
- **He lets it down when he is not shooting** (`M1.carry.low`): tipped to the deck in profile, across his chest from the front,
  over his shoulder from behind. Down over 150 ms once 300 ms have passed without a shot, up in 40.
- **A change of speed swings it** (`M1.carry.spring`): setting off, turning, stopping, the end of a dash.
- It turns in whole steps of its 64 pictures, everything pinned to it with it (`_turnGun`). The flip is held while he runs straight up
  or down, or a thumb a degree off would turn it over.
- Drawing only: the shot still leaves from where the game says, on the aim. Tested in `tests/smoke-carry.mjs --part=gun`.

## Depths on the floor

Decal layer 2, M1 floor particles 8.6, the dead 9 to 9.8 (a dropped gun 0.3 over its man), telegraphs and warnings 10 to
13, then everything that stands, by y. Nothing dead may reach 10.

## Trap ledger

- **Two weapon images.** On the P2-A / P2-A3 links P1's gun is hidden and `scene._p2a.loadout.view` is the one on screen.
  Go through `_gun()` / `_moveGun()`. `_held()` is everything
  drawn on it, B2's reactor skin included: that skin has no name and copies the gun BEFORE M1 moves it.
- **A firing gun moves with his stride, and only with that.** Its muzzle stays within 1 step of its 64 pictures (6 degrees) of the
  aim, and in a dash it holds its true line. The flash is moved along (`_held`), and with `&shots=f1` a round leaves the barrel as
  drawn and slides onto its own line (`HeroFire._join`). Until 2026-12-30 it did not move at all while he fired.
- **A death can happen inside a death** (a VOLATILE body's blast, inside the first one's `enemy-died`). `dying` is a stack.
- **The hit handler changes an enemy's frame before he dies.** A fall starts from `D.last`, the frame M1 last saw drawn.
- **A flipped sprite is cropped from its other side.** Mirror the crop's origin, not only the image.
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
- **The scene draws the sight line before the step moves him.** `late()` shifts `aimGraphics` by what he has moved since its `clear()`.
- **B2's shield reads his frame back as an image**, and the engine keeps a full-size copy per texture (0.7 MB). `heroFrame` keeps six.
- **Jets are drawn at his depth minus 2.5**, not in the air layer: pointing up the screen they would burn over his chest.
- **Against a wall his travel changes**, and so do his legs. Test directions on open deck: (1260, 720) in the Hangar has 338 px.
- **B2's trigger has a 40-round magazine** (`scene._b2.state`). In a reload he is not firing, and the gun goes with the body.
- **Phaser's frame clock lies for its first 120 frames** (`TimeStep.smoothDelta`, again after every focus): `frameClock.js`, engine fix `clock`. A rig that
  steps the game by hand never sees it.
