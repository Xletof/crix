# PATCH NOTES, COUNT, COLORS: three CRIX films

![stills in order, two rows a film](three-films.jpg)

HUMAN, 2026-12-31: "the videos are CRIX's EXACT soul." What that soul is, in words: `docs/engineering/identity.md`.

Three short films, each cut twice: 3840x2160 for a wide screen and 1080x1920 for a phone held upright (its own framing, takes and lettering, not a crop of the other).
60 frames a second, stereo. Asked for on 2026-12-31 after ROUNDS: "at least three", "all should have vertical and horizontal", "like a devlog", "more humor", the CRIX logo, real
editing, and nothing as zoomed-in as the closest shots of ROUNDS. The closest shot here is 11 output pixels to a texel, on the small early heroes only; the present game is shot at 8 or 9.

| Film | Length | What it is |
| --- | --- | --- |
| **PATCH NOTES** | 1:14 | A devlog. He runs to the right without stopping and the build changes under him, from commit 1 to commit 966. |
| **COUNT** | 0:58 | A launch trailer that can only count: 1 bounty hunter, 2 thumbs, 3 lives, 4 arenas, 5 pellets, 6 kinds of trooper, 1 Vader. |
| **COLORS** | 1:02 | A first reader. Each lesson takes every other color out of the picture. |

## What is real and what is staged

- **Every picture is the game's own**, drawn by the capture rig (`tools/cinema/`) one simulation tick a frame. No stock, no generated images.
- **Directed** (positions, inputs and camera are ours, he cannot die, the interface is hidden): everything except the next line.
- **Rigged for the joke**: the five troopers of "5 PELLETS" have 1 health and hold their fire until the shot; the six kinds stand still and each falls on its beat; Vader's own clocks (moves, Sunder,
  minions) are stopped until his cue; the five of "TROOPERS ARE WHITE" wait to be shot. In a real fight none of them would.
- **Gameplay**: the phone in COUNT ("2 THUMBS"): real waves and damage, interface on, played by the test bot. The x3 to x11 is the game's own counter.
- **Old builds** are the real commits, checked out and run. One exception to the look of the footage: `913d93f^` keeps its damage numbers, since they are the joke.
- **Drawn over the picture by the editor**: all lettering, the three old logos (each lifted from that build's own title screen), the present one (below), the wipes, the freeze and slow motion, the "72%" gauge, the green hitbox
  ring, and in COLORS the removal of the other colors.
- **Painted on the deck in memory for the film only**: the numerals in COUNT, the red CRIX zone in COLORS. No file under `src/` changed.

## PATCH NOTES: the claims

Dates (UTC), commit numbers and quoted messages are from `git log`; the line along the top is the count of commits on that day's build.

| Line | Source |
| --- | --- |
| HE IS A CIRCLE / HE HAS ARMS / HE IS VERY SHINY / HE IS A COWBOY | `e74def1`, `af015c9`, `3bfce6a`, `017cf36` |
| THE WESTERN LASTED 50 MINUTES | `017cf36` at 09:27, `8a106bb` at 10:17, 2026-05-27 |
| Five redesigns in two days | the messages of `f690e8f`, `8d5334a`, `eed90ee`, `b8deb17`, `c549712`, shortened |
| IT IS (NOT) A STEALTH GAME | `99ff754`, `3990ad5` |
| WE ADDED MUSIC / FIX: INAUDIBLE MUSIC | `9d3c39d`, `141d2ec`. The film has no music until the second one. |
| THE SUPER MAKES HIM SMALLER / FIXED | `3e6b99f^` (he shrinks to 0.73 of his size), `b3b596b` |
| EVERY HIT ON HIM IS PRINTED TWICE | `913d93f^` |
| 134 COMMITS. ONE BUTTON. | November 2026: 213 commits, 134 of them name B2 or the Super |
| ALMOST EVERYBODY / OH. HIM TOO. | new trooper art became the default on Nov 3 (R1); his came with V2, Nov 4 (opt-in, not the default) |
| HIS HITBOX IS STILL A CIRCLE | `src/entities/Player.js`: `setCircle(PLAYER.radius)`, radius 22, then as now |

## COUNT: the claims

3 lives, 4 rooms, 5 pellets, 6 kinds of trooper (grunt, shooter, shielded, sniper, bomber, swarmling), Vader every 5 sectors, and the 15 names in the upgrade draft are read from `src/config.js` and
`src/data/`. "WE LOST COUNT": sectors are endless; the numbers that follow count nothing.

## Builds and looks

The present-day takes are `a649295`'s game (`src/` unchanged since) with the newest candidates on: living arenas `world=w2`, motion `motion=m1`, repainted fighters `model=s1`, pixel fire `shots=f1`, pixel rings `zones=z1`,
even rounds `carry=c1`, over V2C, P1, P2-A3 and the B2 Super. **That is not the game's default, and those six were still waiting for a phone verdict when it was cut** (since then: `HANDOVER.md` §0). The films approve nothing.

## Sound

Shots, blasts, blades and steps are the game's own, from each take's soundtrack, in place. Everything else is computed in `tools/cinema/films/band.py` and `scores.py`: no samples, no library, no
licensed music. In COLORS each card plays the next note of the scale; BLACK has none, and the last one comes with the logo.

## The name

HUMAN, 2026-12-31, having seen both cuts of COUNT and the tall COLORS: "perfect", and the closing logo is "the old art language": renovate it, "a bit more like boom, strong". `tools/cinema/films/mark.py` paints the title screen's letterforms on the
game's grid (8 output pixels a cell): five shades of the same red with one job each, a lit top edge, a dark front like the crates', a black outline, its light and shadow on the deck. It comes down white-hot and
cools along the ramp. Under it `scores.py:boom` ducks the finished mix for a deep hit. Only those seconds were rendered again and spliced in at key frames: every other picture is bit for bit the earlier render's.
On the HUMAN's instruction ("yes, put the new logo on the title screen", 2026-12-31) the game's title screen has it too: `src/title/logo.js`, its cells generated by `mark.py --js`.

## What the films do not say

They were drawn offline, frame by frame, and say nothing about how the game runs on a phone. The levels were measured, not heard: whoever made them cannot listen. CRIX uses Star Wars names and characters, which are
not ours: that matters before any of this is published as advertising.
