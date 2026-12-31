# The fire (`&shots=f1`) — HUMAN-APPROVED / FROZEN 2026-12-31, part of the default

Every round, muzzle flash, strike and firing effect drawn in the game's own 4 px cells: the troopers', the mini-bosses', the
Captain's, what Vader sends back, the hero's stream, rifle and Super, the cluster pod. Drawing only. Rounds, hit circles,
speeds, textures and timing are the game's, and the seeded fight is the same fight tick for tick.

## The language

1. **One upright grid.** A shape is a function of (along the flight, across it), sampled at cell centres for one of 64 headings.
   Nothing is a turned picture, nothing is scaled, nothing fades: a shape ends by losing cells and dropping to darker shades.
2. **Five shades, one job each:** rim (the dark of its own colour, which cuts it out of a bright floor), deep, hue, light, white
   core. White means heat, so it is there at the start of a flash or strike and never at its end.
3. **Shape tells the weapon first, colour second.** Trooper: slug. Marksman: needle. Scattergun: drops. Flak: shell. Lance: barbed
   line. Repeater: dart. Captain: blunt slug with a piece behind it. Green is ordinary enemy fire; red is only what Vader returns.
   No two hostile weapons are within 12 degrees of hue.
4. **Seen first.** A bolt is the one thing on screen that must be found in a glance: at least 20 lit cells at every heading and a white core.
5. **Fire has two ends.** A round grows out of the barrel *as drawn* and slides onto its body's line over the first stretch
   (`JOIN`, 130 px). At a surface its nose stops, the rest follows it in, and the strike stands at that point.
6. **Force has a direction.** A flash is thrown forward, a strike is thrown back the way the round came, off a wall along its face.
7. **It lights the floor under it**, in whole cells, 22 px below the round (guns are held at the chest). Never a smooth ball.
8. **Never cover what can kill him.** Flashes are over in 170 ms (Super 220). Strikes on the hero stay on his body.

## The Super's light (HUMAN, 2026-12-30)

"I like the new super I just want the old colorway and make it better like reflection stuff but the raw plasma energy of white red was
better than fire orange." So: red plasma round a white core, never orange (`PALETTE.super`, hue within 9 degrees of 356).

- **A reflection is horizontal dashes that stay where they are in the world** and are lit as the light passes. Vertical grains read as rain, and grains that
  travel with the light read as sparks.
- **Normal blend, stepped alpha.** Added light goes pink and purple on blue steel. A deck image is darker than the thing (`PALETTE.mirror`, 0.6), or five
  of them side by side go white.
- **On a body, the cell behind the outline takes the light;** the outline itself only warms, or the figure loses its shape.
- The red-hot gun while charging belongs to the approved B2 reactor and stays orange.

## How it works

| file | job |
|---|---|
| `src/shots/forms.js` | the shapes: rounds, flashes, strikes, Super, parry, orb, pod. Pure functions, no Phaser |
| `palette.js` | five colours per weapon |
| `sheet.js` | paints all rounds into one 512 px sheet (one canvas pixel per cell); `splat` draws a flash or strike as runs of cells |
| `layer.js` | `Shots`, one per run: listens to the game's calls, follows each round, draws at `prerender`, gives back at `postrender` |
| `tip.js` | where the drawn barrel ends, read from the gun's own pixels |
| `hero.js` | reads B2's sprites at draw time and draws the same thing in cells; his rifle with its lights turned on the grid |
| `big.js` | Super, Vader's parry, catch and orb, the pod and its missiles |
| `burst.js` | the Super's blast on a wall, in its own plasma |
| `shine.js` | what the Super lights: glints on the deck, lit edges of bodies and props, plasma threads |
| `warn.js` | the marksman's sight line |

**The shipped effects still run, unseen** (`cloak`). They draw from the fight's random stream, so removing one changes the fight.
What a cloaked call adds to the display list is hidden, and what it emits is moved out of the world.

## Invariants

- No `Math.random`, no timers, no tweens, no hand on a body, a round's texture, scale or hit circle. The `same` part of the suite hashes all of it.
- Everything the game can read is as the game left it after `postrender` (`undo`).
- One walk over the scene's children per frame (`_sort`). A second one costs more than all the drawing.
- One extra draw call for all rounds together. Flashes and strikes are cached per frame and heading; the first few fights fill the cache.

## Traps

- **`arms.js` has already swapped the gun** when this layer draws. Its frame, pivot and scale are not the shipped gun's any more. Read
  `drawnArm`, which holds what the game had, or the muzzle lands 15 px off (`--fault=barrel`).
- **B2 names its textures `b2r-35`, `b2r2`, `b2r3`.** A pattern for `b2r` alone misses the rifle's lights, and one that takes `b2r2`
  whole also takes the aura's arcs (approved B2-R5, not this layer's).
- **The world's wrappers are outside this layer's.** Its room light per shot (`player-fire`) is off with this flag; its explosion light asks
  `fx.__hush` first. A flag set inside a wrapped call comes too late for them.
- **The Super asks for eight explosions** (the blast and each pellet's end). One blast is drawn per fan; the others are cloaked, or five pellets on
  a wall white out the screen (`--fault=pops`).
- **A bolt the length of the shipped sprite looks smaller than it.** The shipped one was pure `#00ff00` over three translucent boxes.
  With real shades it needs a fatter body and a wider white core to be found as fast. Compare crowded fights at phone size, not close-ups.
- A round can strike and be reused in the same tick: `_gen` tells one life of a pooled body from the next.
- A strip photographed at 2x hides a bolt that is too thin. `docs/evidence/shots/fights.jpg` is the honest view.

Suite: `node tests/smoke-shots.mjs [--part=pure|same|game|big]`. `--fault=random|scale|barrel|keep|leak|pops` serves a module with that mistake
in it: the part named beside it in `FAULTS` must fail.
