# C1 — evenly spaced rounds (`&carry=c1`), and the gun that moves with him (`&motion=m1`), 2026-12-30

HUMAN: "when you're running right and shooting right, the bullets seem to be closer apart. And when you're running further from the bullets, they seem to be
spacing out. I want to fix this physics and also how it's presented. Also, please look at the gun while we're running. It stays too stable. There's no bob. I want
it to be like a real when you're running and carrying a gun, and it has to move with you." Opt-in. **Phone verdict 2026-12-31: spacing "Perfect", gun "Perfect"; backing away "they don't feel slow".**

Pictures, before above and now below: `stream.jpg` (running at them, backing away, a dash, backing away again), `gun.jpg` (one stride: carrying to the right,
down and up-right, then shooting right while running left), `film.mp4` (the same thumbs on both: carrying in four directions, then shooting both ways, a dash, a diagonal).

## The gap between rounds, px, by the way he runs

| | before | `&carry=c1` |
|---|---|---|
| standing | 100 | 100 |
| running at the target | 62 | 100 |
| backing away | 138 | 100 |
| sideways | 100 | 100 |
| on a diagonal, shooting along it | 62 | 100 |
| back and forth, turning every third of a second | 62 to 138 | 86 to 116 |
| a dash at the target | 5 to 71 | 65 to 100 |
| a dash away | 124 to 195 | 92 to 145 |

A round as drawn is 80 px long: at 62 they ran into one another as one bar. No round passes another in any case.

## Other ways of doing it

| | steady running | when he turns |
|---|---|---|
| his speed given once, as the round leaves | 100 | -50 to 213: new rounds overtake old ones |
| his speed shared by every round in the air (**this one**) | 100 | 86 to 116 |

## What it does to the fight

It is a change of speed, so it is not free: rounds cross the deck at 1380 px/s when he runs at a target and 620 when he backs away (1000 standing). Damage, cadence,
reach and hit circle are the same. Auto-aim leads by the new speed: rounds would pass at worst 5 px from the middle of a man crossing at 90 px/s (3 before). Hits on a man
crossing at 230 px/s: the same as before when he keeps going; when he keeps turning back 52 of 60 standing (52), 40 running in (39), **48 backing away (51)**.
The Super, the pod and enemy fire are as they were.

## The gun

Before, his body rose and fell by two cells and the gun stayed at one spot and one angle. Now it moves 3 cells up and down and 2 across in a stride, a frame behind the
body, its muzzle last; not shooting he lets it down, and it is back on the aim within a tick or two of the first shot. While he shoots its muzzle stays within 6 degrees of the
aim and every round leaves from the barrel as drawn. Drawing only: without `&carry=c1` a seeded fight of 1040 ticks is the previous build's, tick for tick.

## Asked on the phone (answered 2026-12-31)

1. Run at someone and shoot, then back away and shoot: are the rounds evenly spaced to the eye?
2. Backing away, do the rounds feel too slow?
3. Running without shooting, and running and shooting: does the gun have the right amount of movement, too much, or too little?
