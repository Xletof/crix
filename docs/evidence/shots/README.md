# F1 — the fire in pixel art (`&shots=f1`), 2026-12-30

HUMAN: "I want to move to things that are not the same language as rest of the game now. Like bullets and enemy bullets, firing."
and "Start on bullets". **HUMAN verdict, 2026-12-31: APPROVED ("They are so good perfect I love it"; `HANDOVER.md` §0).** Opt-in. Drawing only.

**Phone verdict, 2026-12-30:** on whether enemy bullets can be spotted and dodged as fast: "Yes very good I like it a lot." On the Super: "I like the new super I just want the
old colorway and make it better like reflection stuff but the raw plasma energy of white red was better than fire orange." The Super has been redone since: `super.jpg` (shipped, first
version, now). The other pictures here still show its first colours.

Pictures (shipped above, new below; both with `world=w1` and `model=s1`): `enemies.jpg` (what each enemy and mini-boss weapon fires),
`hero.jpg` (his stream, his Super, the pod), `vader.jpg` (parry, returned Super), `fights.jpg` (the same tick of the same seeded fight, at phone size),
`film.mp4` (the same fight, side by side).

## What the audit found in the shipped fire

| where | what was wrong |
|---|---|
| grid | rounds painted at 3 px a texel and turned to any angle, over 4 px floors and bodies: slanted, blurred steps |
| enemy bolt | pure `#00ff00` with a white line: no shades, no heat, the same picture for a Rifleman, a Gunner and a repeater |
| muzzle | the Rifleman had no flash at all; the others' was a small blob. Bolts appeared behind or below the gun, the Bulwark's under his shield |
| strikes | a bolt simply vanished, and a thin blue vector circle grew in empty air beside the hero |
| mini-boss weapons | a tint multiplied over green: orange went brown, gold went olive. Flak's flash was a smooth circle |
| the hero | rifle turned smoothly, slug slanted with translucent boxes round it, white blob at the muzzle, a smooth ball of light on the floor |
| the Super | smooth translucent wedges, rings and discs, then up to five round explosions: a white-out against a wall |
| Vader | the returned Super was a soft pink ball with vector arcs; a turned bolt a hairline circle |
| the pod | tiny turned missiles on hairline lines |
| sight line | two smooth strokes from the marksman's middle, not from his barrel |

## What it is now

- One upright 4 px grid for all of it, five real shades per colour, no turned pictures, no fades, no translucent boxes.
- Every weapon has its own shape and colour: slug, needle, drops, shell, barbed line, dart, the Captain's two-piece slug.
- Rounds come out of the barrel as drawn and strike where they land: on his body, on the enemy, on the face of the wall, and
  splash back the way they came. Each lights the floor below it.
- The Super is five tongues of fire from the barrel, one blast, five heavy pellets, three casings. Vader's catch pulls the pellet in;
  what he sends back is a burning ball in his red.
- The marksman's sight line starts at his barrel: sparse while he tracks, solid when he locks. A pod's targets wear corner brackets.

## What did not change

Rounds, hit circles, speeds, damage, timing, textures the game reads, the fight's random stream. `tests/smoke-shots.mjs --part=same` plays 1040 ticks with
every kind of round, in the full look and in the shipped game, and hashes the place, scale, angle and hit circle of each one.
The approved charge colours of the hero, the aura (B2-R5), Vader's saber and all audio are as they were.

## Cost (headless, software GL, a crowded fight; not a phone)

| | frame | draw calls | update | drawing code before render |
|---|---|---|---|---|
| shipped fire | 78 to 86 ms | 20 to 28 | 2.3 to 2.7 ms | 0.04 ms |
| `shots=f1` | 78 to 90 ms | 21 to 28 | 3.0 to 3.5 ms | 0.13 to 0.19 ms |

One sheet of 512 x 537, painted once at boot in 0.12 to 0.24 s. Phone cost not measured.

## Not in this language yet

The rings and the warning zones have their own flag now (`&zones=z1`, `docs/evidence/zones/`). Still smooth: Vader's saber and its arc (frozen), the hero's
aura arcs (approved), damage numbers, the touch buttons.

## Questions for the phone

1. Enemy bolts: can you find and dodge them as fast as the old neon ones?
2. The hero's shot and the Super: do they hit as hard as before?
3. Can you tell a mini-boss's weapon from its fire alone?
