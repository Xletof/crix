# The world engine (`&world=w1`, `&world=w2`) — W2 is HUMAN-APPROVED / FROZEN 2026-12-31, part of the default; W1 was not chosen and stays as a comparison flag

Rooms as programs: a painter writes what each texel is, `bake` lights it, the result stands in the game over the frozen scene.
Audit, plan and phone questions: `docs/evidence/world/README.md`. Suite: `tests/smoke-world.mjs` (`--part=pure|same|rooms|levels`).

## How it works

| file | job |
|---|---|
| `src/world/raster.js` | `Slab` (colour, facing, height, gloss, glow per texel) and `bake` (lamps, cast shadows, contact shade, stepped output) |
| `kit.js` `arch.js` `props.js` `bits.js` `far.js` | deck, holes, boxes · walls and doors · objects · small sprites · what is outside |
| `hangar.js` `reactor.js` `detention.js` `chamber.js` | one painter per room; called with a plan from `layouts.js` under `w2` |
| `build.js` `worker.js` | painted room → pictures and one packed sheet, off the page's thread |
| `install.js` `live.js` `levels.js` | places it over `GameScene` · what moves · holes: bodies, dash, the way round |

One texel is 4 px. Units in painters are texels, in `layouts.js` room pixels.

## Depth

`bake` works form out from what the painters already wrote (height, facing, ground row); nothing is outlined by hand. `LOOK` in
`raster.js` holds every number.

- **Key:** one main light from the upper left, the same in all four rooms. Tops are bright, fronts are not, and everything that
  stands throws a hard shadow down to the right. Lamps give a room its colour; the key gives it its form.
- **Shade in two sizes:** a tight dark line where a thing meets the deck, a wide soft one beside anything tall or in anything deep.
- **Planes:** the deck is the stage and the darkest, quietest plane; raised tops are lighter; fronts darken to their foot.
- **Edges:** where a near thing overlaps a far one the far side gets a dark line and the near side's upper-left edge a light one.
- **Fighters use the same light:** `marks.cast` throws their shadow the same way.
- `--part=pure` measures it: the share of a prop's edge that is visible against what is behind it, and tops brighter than fronts.

## Invariants

- **No `Math.random` anywhere in it.** Noise is `hash`/`noise`; life has its own generator. The shipped floor painter draws a
  fixed count of random numbers per room, and `DRAWS` in `install.js` burns the same count: change `paintBackdrop` and the
  seeded fight under `w1` drifts (`--part=same` fails).
- **The scene keeps every body.** W1 only hides pictures. W2 hands `loadRoom` a copy of the room's data with another plan.
- **Floor art spends no red and no small bright green** (`--part=pure` counts texels). The sealed exit's bar is interface.
- **Plan and picture read the same numbers** (`layouts.js`, `coverAt`, `propAt`).
- **Cover stands on the middles of 80 px navigation cells** (40, 120, 200 …). The first W2 plan did not, and 2.9% of enemy time in
  the Reactor was spent stalled behind crates; on the grid it is 0%.
- **Never bake on the page while the worker lives.** A room is 0.6 to 0.9 s here and several times that on a phone. `roomOf`
  returns nothing, the room is entered bare, `arrive` dresses it.

## Traps

- A closed gate is a picture over an OPEN gate painted in the floor; frame 0 is closed. Swapping them looks right in stills.
- A prop's picture has its own `y`; its ground row is `row`. Depth is `row * 4`.
- Everything that listens to a scene event goes through `View.hear`, which takes it off again. The first droid did not, and each
  room change left a listener behind.
- `LIGHTS OUT` drives `scene.envLight.setPower`; the view stands in for that object.
- `_hasLOS` reads `losRects` and holes are not in it, so AI that only checks sight walks at a hole. `guide` wraps each enemy's
  `_moveToward`; code that sets a velocity directly only slides along the edge.
- **Whole texels only.** A plan's numbers need not divide by 4, and an object at half a texel stands between the room's pixels.
  `propAt` rounds, `Slab` refuses a part texel, `--part=pure` checks every picture.
- **Vader is not held at a hole by an Arcade collider.** His body grows as he winds up, and Arcade throws a body that grew into an
  edge out of the far side: he slid straight across. `Pits.keepOut` holds him by the shortest way, `Pits.lead` walks him round.
- Tall objects hide who stands behind them: keep solid blocks at or under 20 texels unless it is the room's one landmark.
  `View.clear` thins the OBJECT out where it really covers a fighter; the fighter stays whole. (Half-clear copies of fighters drawn
  over the object looked like a second enemy.)
- A reflection takes its picture at `prerender`, after every layer has posed the body; taken earlier it wears last tick's frame.
