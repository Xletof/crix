# The stream rides with him (`&carry=c1`)

**APPROVED on the phone and frozen, 2026-12-31** ("Perfect"); still opt-in, not the default. `src/systems/carry.js`, installed from `PreloadScene`. HUMAN, 2026-12-30: "when you're running right and
shooting right, the bullets seem to be closer apart. And when you're running further from the bullets, they seem to be spacing
out. I want to fix this physics."

## What was wrong

A round flew at one speed over the deck. His own 380 px/s went into the gap between two rounds or came out of it. The rifle
fires every 100 ms at 1000 px/s: 100 px apart standing, 62 running at the target, 138 backing away, 5 through a dash.

## The rule

Every ordinary round of his in the air flies at **its own speed plus his speed along its line**, all of them, all the time.

- **Along the line only.** What he does across it is not added: rounds would drift off the point he aims at.
- **All rounds share it, for as long as they fly.** Given once at birth it is even while he runs steadily, but when he turns,
  new rounds overtake old ones (gaps of -50 to 213 px). Two rounds at different speeds always eat the gap between them.
- **His speed is smoothed over 30 ms** and read after the physics step, so running into a wall gives nothing, and a nudge does
  not jerk the stream. A round is never slower than half its own speed or faster than 1.6 times it.
- Not carried: the Super, the pod, every hostile round. Damage, cadence, hit circle and reach (px of deck) are the game's.

## What it changes in the fight

Rounds reach a target sooner when he runs at it (1380 px/s) and later when he backs away (620). Auto-aim leads with the new
speed. Against a man crossing steadily the hit rate is the same in all three cases; against one who keeps turning back it is
40 of 60 instead of 39 running in, and 48 of 60 instead of 51 backing away: a slower round is easier to walk out of.

## Where a round ends

HUMAN, 2026-12-31: rounds "don't feel slow but naturally there's an illusion of projectile going further while backing away since it takes time for projectile to go and we get
further away". He is right, and it is not only an illusion. Reach is 450 px of deck from where the round was fired, and he moves on meanwhile. By arithmetic, the far end is this far from him:

| | before | `&carry=c1` |
|---|---|---|
| standing | 450 | 450 |
| backing away | 621 | 726 |
| running in | 279 | 326 |

He called it natural and asked for no change. If it ever has to be even, the reach would have to be counted from him, which shortens his real range as he backs away: a balance change, his to decide.

## Traps

- **Fire at the round's own speed, change it after.** `Bullet.fire` stretches the picture and the hit circle above 620 px/s.
- **B2 fires through `BulletGroup.prototype.fire`**, not the instance: a wrapper on `playerBullets.fire` never sees a round.
  `carry.js` wraps `firePlayerPrimary` / `firePlayerRifle` and adopts what is new in the two groups when they return.
- **`scene._b2.K.speed` is a getter while this runs.** While a round is made it is B2's own number (B2 places the round by it);
  at any other time it is the speed toward the target being asked about, because `aimAt` leads by `d / K.speed`.
- **The wall test is one point per frame.** At 1600 px/s a round covers 27 px in a tick and the thinnest prop is 20 px wide.
  `walls()` sweeps the step against thin walls and puts the round back inside, so the game's own test ends it.
- **Unwinding.** The seam's shutdown handler is registered at preload, so it runs before B2's: last on, first off.

## Checking

`node tests/smoke-carry.mjs [--part=pure|same|stream|walls|gun] [--prev=<previous build>]`. The gun in his hands
(`docs/engineering/motion.md`, "The gun has weight") is tested in the same suite.
