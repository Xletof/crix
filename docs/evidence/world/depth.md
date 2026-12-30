# The depth pass and the fighters repainted (2026-12-30)

**Status: opt-in, awaiting the HUMAN's handset verdict.** The default game did not change.

HUMAN, on W1/W2: *"Very very good. I am very astonished by the scope and details. I have to say that there are a lot of things that
lacks depth even though art is good it all looks too flat I want you to see and audit and fix them. I love the new additions I
don't want any quality diminish and I just want depth and contrast so we can see the edges of things more […] ONE MORE CRUCIAL
FEEDBACK I'LL GIVE IS I SEE that some models losing their shape because it is small and it is pixel art I want you to audit and
find those and fix those best way."*

Not an approval of W1 or W2, and no choice between them. Next, in their words: "bullets and enemy bullets, firing".

| | what | link |
|---|---|---|
| **1. Depth in the arenas** | in W1 and W2 themselves | `&world=w1` / `&world=w2` as before |
| **2. The fighters repainted** | a new flag, on top | `&model=s1` |

- W1 with the new fighters: `https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1&motion=m1&world=w1&model=s1`
- W2: the same with `&world=w2`. One room at once: `&room=corridor`, `detention`, `vader`.

`models.mp4`: one scripted fight per room, the build the HUMAN played on the left, this one on the right. `cast.jpg`: every fighter, old
over new. `minibosses.jpg`: three mini-bosses with their traits, old over new. `rooms.jpg`: one moment of the same fight in each room.

## 1. Why the arenas looked flat

| # | finding | number | fix |
|---|---|---|---|
| 1 | Every lamp lit everything around it, so no side was the dark side | tops against fronts: from 8.3 L* darker to 8.9 lighter, depending on the object | one main light from the upper left in all rooms: tops 5.7 to 25.3 L* lighter than fronts, everywhere |
| 2 | Shadows were soft and went every way | | hard shadows, one direction, for objects and fighters alike |
| 3 | A crate and the deck behind it had the same brightness | visible edge of an object: 34 to 69% | the deck darkest, tops lighter, fronts darkening to the foot; a dark line behind near edges, a light one on the upper left: 73 to 82% |
| 4 | Steps and platforms were drawn as lines | | they have real height, a lit lip and a shadow |
| 5 | Crates, desks, bunks, gauges, droids and fighters on the racks were texture without a shape | | redrawn, shape first |
| 6 | Whoever stood behind something tall got a half-clear double | | the object thins out instead |

## 2. The audit of the models

One texel is 4 px on the phone, and a fighter is 16 to 24 texels tall. Every frame of every sheet was measured, then looked at in
the running game. What broke a shape at that size, and how it is measured:

| what goes wrong | how it shows | measured as |
|---|---|---|
| dark figure on a dark deck | the outline is not there | share of the outline that differs from the deck by enough to see, on a dark, a middle and a lit deck |
| detail the size of one texel | noise instead of a knee, a strap, a tube | texels unlike all eight neighbours, per frame |
| a side view that is the front view | you cannot see where it is facing | overlap of the two shapes |
| the gun turned freely | slanted, uneven blocks beside an upright body | |
| the body coloured by one flat dye | four materials become one | |

| sheet | scattered texels per frame | outline seen on a dark deck | side view shared with the front |
|---|---|---|---|
| Rifleman | 2.6 → 0.0 | 49 → 68% | |
| Gunner | 3.0 → 0.7 | 34 → 63% | |
| Marksman | 2.9 → 0.0 | 36 → 62% | |
| Bulwark | 7.5 → 1.3 | 54 → 77% | |
| Demolisher | 18.8 → 0.4 | 41 → 73% | |
| Demolisher, elite | 34.0 → 1.4 | 39 → 72% | |
| Swarmling | on another grid | 38 → 70% | |
| Mini-boss, brute | 2.0 → 2.7 | 56 → 76% | 100 → 62% |
| Mini-boss, arsenal | 3.5 → 0.1 | 30 → 76% | 100 → 65% |
| Mini-boss, hunter | 5.0 → 1.7 | 26 → 78% | 100 → 60% |
| Vader | 1.6 → 4.8 (lamps, glints and the mask) | 0 → 75% | |
| Shock Captain | 7.8 → 2.4 | 36 → 60% | |
| Hero | 13.8 → 4.5 | 49 → 49% (his outline is untouched) | |

## 3. What was done

- **Redrawn, shape first:** the five troopers and their elites, the swarmling, the three mini-bosses, Vader. Same keys, frames,
  sizes and timing, so hitboxes, AI and animation do not notice. Same person each time: colours, helmet and kit stay.
- **The hero and the Shock Captain are approved designs and were not redrawn.** The hero keeps his outline to the texel; boots, legs,
  gloves and cape are cleaner inside it. The Captain gets the light everyone else has, along his own edges.
- **Guns:** new barrels two texels thick with one unbroken lit edge, and each gun is drawn at 32 fixed angles on the pixel grid
  instead of being rotated. The aim itself is as fine as before.
- **Mini-boss traits:** six small smudges became gear you can read: shields, fins, spikes, tanks, a banner, canisters, behind the head
  and on the shoulder. The trait colours the body at half strength, so its materials show.

## 4. What it costs

- **The fight is the same**, tick for tick, with and without the flag, on the full look and on the shipped game (1000 ticks).
- **Loading:** painting everything takes 0.2 to 0.45 s in this container, once, at start. On a phone it will be longer; not measured.
- **Drawing:** software renderer, same room and enemies, `world=w1` without and with `&model=s1`: hangar 45 and 47 ms, reactor 55 and 53 ms a frame, the same
  number of draw calls (11 and 13). That is within the noise of this measurement. The per-frame code costs about 0.3 ms more here. **Neither phone has been measured.**

## 5. Tests

- `smoke-models`: 158 checks, all pass (140 on the painted sheets, 6 on the identical fight, 12 in the running game). The same shape rules on the shipped sheets: 29 of 138 fail, so the
  rules measure what they claim to.
- `smoke-world`: 134 checks, all pass. On the build before the depth pass 15 of the 83 painted-floor checks fail.
- Full suite at `2232edc`: **53 of 55, not green.** Run in three parallel parts; seven suites failed under that load. Five of them pass
  alone: `clock`, `controls`, `camera`, `readability`, `vanguard-front`. Two do not, and both also fail on the build before this phase
  (`ed76107`): `pathing` (efficiency 1.06 here, 1.09 there, the limit is 1.0) and `boss-moves`, which is timing-sensitive: in 6 paired
  runs it failed 2 times here and 5 times there, on the same kind of checks. Run alone, it failed 4 of 4 here and 0 of 2 there before
  the pairs were run.
- `smoke-motion-m1`: 82 of 82. `smoke-b2r10`: its one known failure, the authorized `b2td` diff.

## 6. What to judge on the phone

1. Can you tell every enemy apart at a glance, also in a crowd, also in the dark?
2. Does any of them look less like the one you know? The gunner is lighter than he was; Vader has a visible mask.
3. Guns now turn in small ticks. Crisp, or do you see the ticks?
4. The rooms: do the crates stand on the floor now, and do you see every edge you need?
5. Is it as smooth as before on the A08?
