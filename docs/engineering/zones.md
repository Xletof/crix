# Rings and warning zones (`&zones=z1`) — HUMAN-APPROVED / FROZEN 2026-12-31, part of the default

Everything smooth that lay on the floor, drawn in the game's own 4 px cells: the rings under the fighters, the attack warning
zones, the mark where an enemy will appear, the lock, the reload, the hero's aim, mines, falling shells, the Captain's field, shock
rings. Drawing only. Shapes, reach, clocks and hit tests are the game's, and the seeded fight is the same fight tick for tick. WebGL only.

## The language

1. **The edge is a promise.** Whole and hard from the first tick, on a dark cut that holds it on any floor. A cell is painted only if its middle is
   inside the shape the game will hit; the worst error is a cell and a half.
2. **Two colours on that edge:** the attacker's own hue outside, red inside it. A pale mini-boss still reads as danger. A safe zone has no red at all.
3. **Three things to read:** *where* is the edge, *when* is the wall of heat that crosses it (and the clock of 24 notches round a circle), *which way* is the
   arrowheads, which run at the attack's own speed. The last quarter beats white.
4. **Ahead of the heat the deck stays visible** (sparse dots). Behind it the floor is scorched, with embers only near the heat: noise all over a wide zone
   hides bullets.
5. **The blow** is three pictures: streaks thrown along the attack, their ends in the zone's colour, sparks of the edge. Wide zones get fewer
   streaks. Half a screen of white is never right.
6. **A ring lies at the feet**, an oval, near side bright, far side dark. Rank is how it is made: four arcs (trooper), a stud in each gap (elite),
   a second ring (mini-boss), six thick arcs (champion), teeth (Vader), one unbroken line (hero). The lit arc is where he aims; white means about to fire.
7. **A hairline becomes a row of dots.** A one-cell line is four times as heavy as the 1 px line it replaces.

## How it works

| file | job |
|---|---|
| `src/zones/field.js` | the painter: a shape measured once per cell (`makeField`), then `paintZone` and `paintFlash` fill an array. No Phaser |
| `zones.js` | one picture per live `Telegraph`, repainted every 30 ms; what the blow throws up |
| `rings.js` | the rings, the Super's gauge (links without the B2 reactor), the reload round the hero's ring, the lock and the silent-takedown mark |
| `gates.js` | the mark where the next enemy comes in, on the shipped mark's own tween |
| `aim.js` | the Super's aim: the same wedge from the same numbers, as five plasma lanes |
| `cells.js` | walks any Graphics' command list and lays it on the grid. For everything on the deck with no painter of its own |
| `slots.js` | a pool of small textures, one texel a cell, painted on the CPU and sent up |
| `layer.js` | `FloorLayer`, one per run: draws at `prerender`, gives the shipped drawings back at `postrender` |

`_copies` takes every visible Graphics below depth 60 that is not one of ours, so a new smooth floor effect is translated without being listed. Effects that
draw higher are named in `FLOOR_FX`. The AI debug cones are left alone.

## Invariants

- No `Math.random`, no timers, no tweens, nothing written to a `Telegraph`, a body or a shipped drawing except `visible`, which is given back.
- `Telegraph._flash` still runs, unseen: its dust and shake draw from the fight's random stream (`--fault=flash`).
- A slot's size is never a power of two: Phaser would build mipmaps for it on every upload.

## Traps

- **The champion's ring is one tick behind his body** in depth. Use `min(ring.depth, body.depth - 1)` or it lands on his boots.
- **The lock's drawing ends with a 4 px dot**, so "the last circle" is the dot. `look` returns the first circle as well (`r0`).
- **A drawing on its last fade step** (alpha under 0.02) or cleared but still visible must be hidden too, or it blinks smooth for a frame.
- **An arrowhead as wide as a wide fan is a set of contour lines** and hides the fight. Past 40 cells of arc the arrows stand in columns, as in a circle.
- **Destroy a `Telegraph` with `destroy()`.** Setting `dead` alone orphans its drawings, and they stay on the floor (that is the game's rule, not this layer's).

Suite: `node tests/smoke-zones.mjs [--part=pure|same|game|moves]`. `--fault=random|flash|small|shift|keep|leak|smooth` serves a module with that
mistake in it: the part named beside it in `FAULTS` must fail (`leak` fails by crashing on the dead layer).
