# The thumb and his feet (`?feel=f1|f2`), and the red Super key

> **Status (2027-01-01):** OPT-IN, built on the HUMAN's words ("movement is key for us … actually deliver high experience"; "make the super button red
> and glowing better when filled"), waiting for the phone. A plain link does not have it. `HANDOVER.md` §0 wins.
> Evidence: `docs/evidence/feel-f1/README.md`. Links: `?feel=f1`, `?feel=f2`, `?feel=key` (the red key alone), `&key=old` (the shipped key).

## The rule

**The thumb says where, never how fast.** In CRIX nothing rewards walking: no stealth, no aim bonus, no slow ground a light push would answer. A stick
that maps push to speed therefore only ever takes speed away. Past 12 px of push (about 1 mm) he runs at his own full speed; back inside 7 px he stands.

| piece | file | what it holds |
|---|---|---|
| the stick's rule | `src/feel/stick.js` | `go` 12, `stop` 7, the lead (`f1` 68, `f2` 44), `mean` 36. Pure arithmetic |
| the stick on screen | `src/feel/RunStick.js` | the shipped `Joystick`'s touch handling, the lit rim, the thumb picked up again after a card |
| his feet | `src/feel/feet.js`, `walk.js` | velocity toward a wish; what he leans on. Called from `Player.preUpdate`'s walk branch only |
| the key | `src/feel/CoreKey.js`, `paint.js`, `art.js` | the reactor core; `SuperButton`'s touch handling untouched |

- **The centre is on a lead.** Push past it and it follows the thumb, so turning back always takes the lead plus 12 px, never the whole way home.
- **The feet**: a kick (42% of speed on the first step), a turn up to 120 degrees carries his speed round, a wider one is a plant and a push, the stop
  is 67 ms. Top speed is `PLAYER.speed * moveMult`, as ever, everywhere: no step, turn or wall may pass it (tested over 60,000 random wishes).
- **Walls.** Leaning into one, he runs along it at 1.5 times what is left of his speed. Clipping a corner by up to 12 px he goes round it. Pressed
  square against cover he stays put: a hero who slides out of cover by himself gets shot.

## Who reads the stick, and what keeps its meaning

- `Player._moveTarget*` is the wish: always full or nothing now. `CameraDirector._solveLead` scales the lead by it, so the camera opens fully as soon as he runs.
- **The Super's heading** (`b2Super.moveOf`, B2-R9) asks for a DELIBERATE push, half of full stick. With a stick that always says full, a brush of the thumb
  would turn a held Super. `RunStick.share` answers for it: under 36 px out is a drift (0.3), past it is meant (1). The shipped stick has no `share`, so the factor is 1.
- Dash direction, keyboard (always full), `_envDrag` and M1's run read the same values they did.

## Traps

- **`setMoveInput` used to return early while he was staggered by a hit**, so a thumb lifted or turned in those 110 ms was lost and he ran on with nobody
  steering. `preUpdate` holds him still in that time anyway. The live game still has it: register #41.
- **A thumb at rest sends no events.** The stick speaks every frame it is held (`feed`), or a new life, a card or a hit leaves him standing under a pushed thumb.
- **Which lead is better depends on the thumb**, not on the numbers: people who push from wherever the thumb is do better on a short one, people who put the
  thumb on a side of where it landed do better on a long one. Simulated both ways; the sums come out within 10% from 48 to 80 px. Ask the HUMAN, not the model.
- **Dropped: the flick** (a quick stroke back turns him before the centre is recrossed). Faster for strokes, but it reads a thumb going from one side of the
  ring to another as a turn it was not: in the simulation, at a lead of 64, his settled heading was 4 degrees further off on long pushes and 22 on short ones.
- **The plasma jumps by what a hit gave** (`gain`), and sparks wait until a level has come in. B2's damage charge feeds the meter in crumbs, many a second: a fixed jump
  per call is a flicker.
- The key's frames are painted once (`paint()`, one 512 x 512 sheet): 21 levels of 6, a lid of 8, a beat of 10. Frames change; nothing is redrawn or uploaded.
- `node tools/ui/feel.mjs OUT.png` shows the sheet, `node tests/shot-feel.mjs OUT` strips of it in the game, `node tests/diag-stick.mjs --q=feel=f1` the numbers.

After a change: `node tests/smoke-feel.mjs` (every claim is asked of the shipped stick too), `smoke-controls`, `smoke-b2r9`, `smoke-camera`, `smoke-motion-m1`.
