# Z1 — rings and warning zones in pixel art (`&zones=z1`), 2026-12-30

HUMAN: "After fixing continue to rings and warning zones." **HUMAN verdict, 2026-12-31: APPROVED ("They are so good perfect I love it"; `HANDOVER.md` §0).** Opt-in. Drawing only.

Pictures (before above, now below; both with `world=w1`, `model=s1`, `shots=f1`): `vader.jpg` (Force push, saber combo, vanish slash), `nemesis.jpg` (bait slam,
slide smash, sweep), `floor.jpg` (the ranks' rings; reload, lock and silent takedown; the Super's aim; the melee's reach; the spawn mark; the Captain's grenade), `film.mp4` (the same seeded
fight, side by side). In the film the left side also has the Super's earlier orange.

## What the audit found on the shipped floor

| where | what was wrong |
|---|---|
| rings | smooth 2 px circles round the middle of a body, mostly hidden behind it; a trooper's, an elite's and a mini-boss's were the same circle; none said where he aims |
| warning zones | smooth wobbling outlines over 4 px floors, flat see-through fills, a different line on each frame; a pale mini-boss's zone had no red in it until the end |
| the blow | the whole zone filled with one flat colour |
| where an enemy appears | a red ring that swells and fades, brightest at the start and nearly gone when he arrives |
| reload | an 18 px circle under the hero's coat: hidden by his own body most of the time |
| lock | four thin arcs behind the target |
| the Super's aim | a flat red wedge, as heavy as an enemy's danger zone |
| mines, shells, the Captain's field, shock rings | hairlines and smooth discs |

## What it is now

- **Zones:** one hard edge from the first tick, the attacker's colour outside and red inside; a wall of heat that crosses the zone and arrives with the blow; arrowheads that run the way the
  attack goes, at its speed; a clock of notches round circles; a white beat in the last quarter; cracks with a molten middle where the floor breaks. The blow leaves streaks along the attack.
- **Rings:** ovals at the feet, bright in front and dark behind, made by rank, with a lit arc where he aims that turns white when he is about to fire.
- **The hero:** his ring fills yellow round his feet while he reloads and flashes when he is full. The Super's aim is the five lanes its pellets will take. The lock is four chevrons on the deck.
- **Spawns:** four brackets close on the spot and go white as he arrives.
- Everything else drawn on the deck goes through one translator, so nothing smooth is left there.

## What did not change

Shapes, reach, wind-ups, damage, who is hit, the fight's random stream. `smoke-zones --part=same` plays 1200 ticks with every kind of zone, a mini-boss, a champion, Vader and more than a hundred
real hits, in the full look and in the shipped game, and they are identical. `--part=game` compares the painted ground with the game's own hit test cell by cell: 24 zones at odd places and angles, never more than a
cell and a half apart.

## Cost (headless, software GL, a crowded fight; not a phone)

| | frame | draw calls | update | drawing code before render |
|---|---|---|---|---|
| `shots=f1` alone | 72 ms | 21.0 | 3.4 to 3.6 ms | 0.15 to 0.17 ms |
| with `zones=z1` | 69 to 71 ms | 21.7 | 3.8 to 4.2 ms | 0.28 to 0.36 ms (a huge live fan: 0.5 ms, at most 1.3 ms) |

Phone cost not measured.

## Not in this language yet

Vader's saber and its arc (frozen), the aura's arcs (approved), the off-screen arrows, damage numbers, bars over heads, the touch buttons.

## Questions for the phone

1. Warning zones: do you see where to stand, and when the blow comes, faster than before?
2. Rings: do they help in a crowd, or is it too much red on the floor?
