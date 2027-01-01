# From the thumb to his feet: the audit of the move stick, and what `?feel=f1|f2` does about it (2027-01-01)

> HUMAN: "when we touch control thumb control: pushing it very small makes character walk very slow like its fully proportionate. This makes it hard midgame when
> accidentally pushing very small and we go slow. We should audit this and come up with a better way to implement into CRIX as movement is key for us. We don't want
> to just plug holes we want to punch holes in mountains and actually deliver high experience."

Measured on the real game with `tests/diag-stick.mjs`: the HUD's own touch handlers, the player's own update, the real physics, 60 steps a second, no
enemies. No phone and no person: the thumbs are scripts. Lengths are picture px, 10 to 11 to the millimetre on a phone.

## What was found in the shipped game

| # | finding | measured |
|---|---|---|
| 1 | Push is speed. A light push crawls, half a push is well under half his speed | 27 px out: 15%. 45 px: 39%. 60 px: 59%. All of it only from 90 px (9 mm) |
| 2 | The ring stays where the thumb landed. Whoever pushes past it has to come all the way back first | a 170 px stroke back: from the ring's edge 217 ms to run the other way; from 40 px past it he only crawls back; from 80 px past it he just stops |
| 3 | A thumb that lands near the edge of the screen has no room to push that way | landed 24 px from the left edge: 9% of his speed to the left, at most |
| 4 | **A bug.** A thumb lifted or turned in the 110 ms after a hit is not heard | lifted: he runs on at 100% with no thumb on the glass until the next touch. Turned: he runs the old way |
| 5 | A resting thumb sends nothing | after a new life he stands under a pushed thumb; after a card the thumb has to be lifted and put down again |
| 6 | His velocity goes to the new one in a straight line, through the slow middle | a square turn drops him to 59 to 71% of his speed; turning back takes 183 ms of feet alone |
| 7 | Walls take the rest. What he pushes into the wall is lost | 45 degrees into it: 66% along it. 60 degrees: 45%. A body 1 px over a crate's corner stops dead |
| 8 | Who reads the push: the camera's lead (in proportion), the Super's heading (half of full is "deliberate"), the dash (direction only). Nothing in the game rewards walking slowly | read out of the code |

Research (searches only; most pages are blocked from here, so this rests on summaries and not on the articles themselves): [Game Developer on dead
zones](https://www.gamedeveloper.com/disciplines/doing-thumbstick-dead-zones-right) and [on dual-stick controls](https://gamedeveloper.com/design/everything-i-learned-about-dual-stick-shooter-controls)
(in twin-stick shooters direction matters, the size of the push rarely does); a [patent on adaptive touch controls](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9937416)
(thumbs drift off a fixed stick and out of its reach); [a study of on-screen sticks](https://www.iplab.cs.tsukuba.ac.jp/~thonda/paper/3764687.3769934.pdf) (people misjudge where the centre is).
Nothing was found on how Brawl Stars or Archero treat speed, so nothing is claimed about them.

## What was built

The thumb says where, never how fast. The rule, the files and the traps: `docs/engineering/feel.md`.

| | live | `f1`, lead 68 px | `f2`, lead 44 px |
|---|---|---|---|
| push for full speed | 90 px | 12 px | 12 px |
| standing to 90% of his speed, thumb moving at 700 px/s | 117 ms | 67 ms | 67 ms |
| thumb turns back from the ring's edge / 40 px past / 80 px past, until he runs the other way | 217 ms / never in 170 px / never | 167 / 167 / 167 | 133 / 133 / 133 |
| thumb turns square, until he runs that way (ring's edge / 40 px past) | 117 / 167 ms | 83 / 83 | 50 / 50 |
| lowest speed in a square turn | 59% | 100% | 100% |
| stop | 83 ms, 11 px | 67 ms, 9 px | 67 ms, 9 px |
| along a wall, 45 / 60 / 75 degrees into it | 66 / 45 / 23% | 100 / 75 / 44% | same |
| a crate's corner clipped by 1 to 12 px | stops dead | goes round | same |
| pressed square against cover | stays | stays | stays |
| thumb lifted or turned in the moment of a hit | not heard | heard | heard |
| top speed | 380 | 380 | 380 |

**Two thumbs, half a minute each** (scripts; a new direction every 0.25 to 0.7 s). STROKES pushes the wanted way from wherever it is. SPOTS puts itself on that side of where it landed.

| | live | `f1` | `f2` |
|---|---|---|---|
| STROKES: time below 80% of his speed / over 45 degrees off / typical answer | 16% / 73% / 417 ms | 0% / 46% / 300 ms | 3% / 27% / 83 ms |
| SPOTS: the same | 60% / 12% / 267 ms | 1% / 18% / 83 ms | 1% / 27% / 67 ms |

That is why there are two: the crawl is gone in both, `f2` turns sooner, `f1` holds his line better for a thumb that thinks in places. Which of them is better is a
question about the HUMAN's thumb, and no number here answers it.

## The red Super key

> "I definitely want to make the super button red and glowing better when filled. Also the filling animation of button should be reworked."

`key-filling.png`, `key-full.png`, `key-used.png` (a picture every 3 ticks), `screen-full.png`. Red plasma, the Super's own colours, rises in a dark core: every hit throws it up, it slops over what it gained
and settles, and the mark turns white-hot from below as it is reached. The four lamps of the rim still count the quarters; each one lights with a white flash. From three quarters it licks over the
rim and shakes by a cell. Full: a white flash, a burst, the lid stands up and burns, and about once a second a ring runs out of it until it is used. Used: white, then it drains. Tap, drag, size, place and lock are the shipped button's.

## The second round: a calmer ring, and the blade key (2027-01-01)

> "Okay the button is good I also want rework on blade super button. I pick first feel and my only feedback is it should follow finger a little little less fast. It moves a lot with finger we just need to pitch it down like find sweet
> spot and research. I feel like saying 15% less." (HUMAN)

**The ring.** How far it travels against the first `f1`, over three simulated thumbs (strokes; long and short pushes round one spot), and what turning back costs. Joysticks that follow
(nipplejs, Godot's) move the base 1:1 past its edge; no source found gives a slower follow or a number for it, so the choice rests on these sums and the HUMAN's own 15%.

| rule | ring's travel | thumb at most | stroke to turn back |
|---|---|---|---|
| first `f1`: 68 px lead, 1:1 | 100 / 100 / 100% | 68 px | 84 px |
| **85% of the pull, leash 68 to 80 px (built)** | **87 / 78 / 83%** | **80 px** | **90 to 96 px** |
| 85% without an end | 80 / 74 / 83% | 115 px | 90 to 102 px and growing |
| 92%, leash to 80 px | 92 / 87 / 95% | 80 px | 84 to 96 px |
| 70%, leash to 80 px | 82 / 71 / 62% | 80 px | 96 px |
| a longer lead, 76 px, 1:1 | 84 / 78 / 42% | 76 px | 90 px |
| 1:1 with a lag of 60 ms | 96 / 90 / 91% | 110 px | 102 to 114 px |

In the game (`diag-stick`), before and now: turned back from the ring's edge / 40 / 80 px past 167 / 167 / 167 and 167 / 167 / 183 ms; square turn 83 / 83 and 83 / 100 ms; the thumb that
thinks in places over 45 degrees off 18% and 15% of the time. Everything else in the first table is the same.

**The blade key.** `blade-filling.png`, `blade-ready.png`, `blade-chain.png`, `both-keys.png`. His blade lies in a dark steel lid. Each of the three hits strikes chips off it, lights a third of the
rim with a white flash and drives cold light up the blade, which overshoots and settles. Full: a white flash, two crescents cut across it, the blade springs out past the rim, and two wings of light whip round it
about once a second. In the chain the wings do not rest, the lid turns bluer with each stroke, each stroke cuts, and three slanted marks above count them. Left alone, the chain goes dark without a stroke.
Tap, drag-aim, size, place, lock, the charge and the chain are the shipped button's (`smoke-feel` compares them number for number).

## Live (2027-01-01)

HUMAN, after playing it: "All perfect put it all live". A plain link has the `f1` stick, his feet and both keys as built at `b43af1d`; `?feel=off` has the old controls.

## Without it

With the old controls nothing changed: five seeded fights of 420 ticks (fire, Vader, the Super, a dense wave, a cycle of pause, room change and restart) are the live build's (`1265255`) tick for tick.
