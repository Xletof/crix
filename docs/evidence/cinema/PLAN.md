# CRIX cinematic capture: the plan, written before filming (2026-12-30)

Purpose: footage for devlogs, trailers, shorts, portfolio pieces and documentaries, and a rig that can film it again on any commit.
What came of it: `DIRECTORS_NOTE.md`, `MANIFEST.md`, `contact-sheet.jpg`. This page is kept as it was planned; the reel that was filmed is `tools/cinema/reel.mjs`.
The game is only filmed. Nothing under `src/` changes, no default changes, and no footage here approves anything.

## 1. What the game is today (sources: `HANDOVER.md` §0, `docs/engineering/*`, `docs/evidence/*`, git)

Latest `FRIX`: `37b0273` (2026-12-30).

| State | What | Source |
|---|---|---|
| Shipped default | R1 (roster v1, move v2.2, gait v2, the enemy AI set) and the eight engine fixes | §0, `systems/debug.js`, `systems/engFlags.js` |
| Approved and frozen, opt-in | V2C hero and Hangar, P1 combat polish, P2-A3 weapon look, B2-R4 to R10 (rifle, Thunder, aura, one-aim five-pellet Super). Together: the "flagship" link | `CLAUDE.md` human gates, §0 |
| Opt-in, waiting for a phone verdict | M1 motion (round 3, the step dash), W1 and W2 arenas, S1 fighters, F1 fire, Z1 rings and zones, C1 even spacing | §0 entries M1, W, S1, F1, Z1, C1 |
| Heard so far, not a full verdict | world "very very good" but too flat (then the depth pass); bullets "Yes very good"; "Rings do help" | §0 |
| Rejected, kept only in history | the flying dash (M1), the sliding dash (M1.1), aiming each Super pellet by itself (B2-R9), the orange F1 Super (replaced by white-red plasma) | §0, `docs/engineering/motion.md`, `shots.md` |

W1 keeps the floor plans of the shipped game: only the art differs. W2 also changes the floor plans (holes you can dash over). The
two are never presented as the same kind of change.

## 2. Which builds are filmed, and why

| Build | Date | Why |
|---|---|---|
| `e74def1` | 05-26 | the first slice: beach, bushes, a Brawl Stars look |
| `017cf36` | 05-27 | the Wild West day |
| `8a106bb` | 05-27 | the first Star Wars build, the hero becomes a Mandalorian |
| `3990ad5` | 07-11 | the horde game |
| `848224d` | 08-09 | the first real Hangar: shuttle, orange floor. Before any of the environment overhauls |
| `3383f90` | 09-24 | the four authored arenas |
| `d1803e0` | 12-28 | the last build before this week's overhaul |
| `d20fd12`, `2af1b01`, `37b0273` | 12-29 / 12-30 | the three dashes: flying, sliding, step |
| `ed76107` | 12-30 | the living arenas before the depth pass |
| `b5cb499` | 12-30 | F1 with the orange Super |
| `37b0273` | 12-30 | the latest full look |

Each runs from its own commit in a detached worktree outside the project. No build is imitated or rebuilt from memory.

## 3. The rig (`tools/cinema/`)

- A second camera inside the running game, there only while a frame is drawn. The game's own camera keeps doing its work unseen,
  because the fight reads it.
- The game is stepped by hand, one 1/60 s tick per frame, and every tick is drawn. So 60 fps are 60 real simulation frames, rendered
  offline. This says nothing about how fast the game runs on a phone, and every clip is labelled so.
- One texel of art is a whole number of output pixels. Moves that change the zoom are drawn at twice the size and averaged down.
- Sound is the game's own synthesizer, rendered with the picture, music off.
- The interface view is the phone's picture, drawn into more pixels. The hero is played through the touch controls, so the sticks move.
- Same seed, same clock, same random numbers from the first line: a take can be shot again on another build.

## 4. Shot list

Kinds: **D** directed in-engine (enemies, positions or actions staged by the rig), **G** gameplay driven by a scripted player through
the touch controls, with the game's own waves. Neither is a human playthrough.

### WORLD (quiet, before the fight)
1. Hangar: from the planet below up to the deck, the hero small under the shuttle. D
2. Hangar: a loader droid at work, close, lights chasing along the launch lane. D
3. Hangar: officers in the gallery window. Almost still. D
4. Hangar W2: the trench, a fighter launching. Still camera. D
5. Reactor: establishing, the ring over the shaft. D
6. Reactor: slow push into the core. D
7. Reactor W2: along the ring, the shaft sliding underneath. D
8. Detention: establishing. D
9. Detention: along the cells, prisoners behind the doors. D
10. Detention: fan shadows turning on the floor, the hero walks through. Still camera. D
11. Vader: down from the windows to the hero kneeling-small at the door of a black mirror. D
12. Vader: push to the meditation sphere and its reflection. D
13. Vader: along the windows, the planet moving behind them. D

### COMBAT
1. Hangar: strafing fight, three kinds of enemies. D
2. Reactor: Super, wind-up to landing, a body in its path. D
3. Vader's chamber: Super over the mirror floor, close to the deck. D
4. Detention: shield, marksman and grunts among the cells; wide into a detail and back. D
5. Vader: force push and saber combo, dash out of the zone. D
6. Hangar: Demolisher, warning ring, explosion chain. D
7. Nemesis: slam zone, dash out, answer. D
8. Reactor: cluster pod. D
9. Melee finisher, close. D

### MOVEMENT (large, whole animation in the frame)
1. to 3. Flying, sliding and step dash: same place, same direction, same framing, three commits. D
4. Running the diagonals. D
5. Backing away while firing. D
6. Dash one way, fire another. D
7. The gun and hands in the stride, then the planted stop. D
8. Hits from four sides. D
9. Enemies falling. D

### HISTORY (every version a clip of its own; no split screens)
1. The game through its ages: beach, west, first Star Wars, horde, first Hangar, arenas. G/D
2. Matched, same action and frame: Hangar shipped, W1, W2; Reactor and Vader's chamber shipped, W1, W2.
3. Matched: before the depth pass and after.
4. Matched: fighters shipped and S1.
5. Matched: the Super's colour, flagship, orange F1, white-red F1.
6. Matched: the fire with and without F1; warning zones with and without Z1; spacing with and without C1, four or more rounds in view.

### GAMEPLAY
1. One take of 20 to 40 s in the latest look, from several seeds: once with the interface, once clean, the same fight tick for tick.

## 5. How the footage is judged

First round is rushes. Every take is looked at as a strip at phone size and kept only if the subject is obvious at once, nothing is
cut off, there is a beginning, a middle and an end, and it would survive in a trailer. The rest is reshot or dropped.
