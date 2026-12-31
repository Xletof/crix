# The models (`&model=s1`) — HUMAN-APPROVED / FROZEN 2026-12-31, part of the default

Every fighter repainted so that its shape survives at the size a phone shows it. Same sheets, same frame sizes, same frame
order as the shipped art, so hitboxes, AI, gait and animation code never notice.

## The shape language

One texel is 4 px on screen. A fighter is 16 to 22 texels tall. At that size a drawing is read in this order: outline against the
floor, the big masses (helmet, chest, legs), the one thing only this role has, and last of all detail.

1. **Silhouette first.** Filled with one colour, each model still says who it is and which way it faces. Front, back and side
   are three different silhouettes: in the side view the chest is narrower, the near arm lies over it, the kit sticks out behind.
2. **Three masses, three values.** Helmet, torso, legs each have their own brightness step. Two neighbours never share one.
3. **Nothing that matters is one texel wide.** Legs and arms are 3 texels or more plus outline (2 for the marksman's and the
   swarmling's). A lone texel is an eye, a lamp or a glint on metal. No knee dots, no one-texel straps, no checkerboards.
4. **Overlap is drawn.** A nearer part cuts a dark seam into the farther one (`part(z)` + `finish({ seam })`), so an arm over a chest of
   the same colour is still an arm.
5. **Light from above.** Each mass: lit top edge, mid body, dark underside. A dark model (gunner, marksman, Vader, the nemeses)
   carries a bright cool RIM along helmet, shoulders and the upper edge of arms and boots: on a dark deck the rim is the model.
6. **A part keeps its shape.** The helmet is the same helmet in every frame of a facing. Walking moves parts by whole texels.
7. **Feet are boots.** Each boot is a solid block with a lit toe or instep. In every walk frame you can count two legs: the far one
   darker, the lifted one clearly off the ground row, a gap or a seam between them.
8. **Same person.** Colours, helmet type and role gear of the approved concept stay. This is the same roster drawn better.
9. Red and bright green are signals. Use only the accents the shipped model already has.

## How it works

| file | job |
|---|---|
| `src/models/kit.js` | the paint kit: layers, masses, limbs, `finish` (seams, rim, outline). No Phaser, no DOM |
| `troopers.js` `heavies.js` `swarm.js` `nemesis.js` `vader.js` `guns.js` | one painter per family: `sheets[key]()` gives the frames in the shipped order |
| `hero.js` `captain.js` | approved figures: their own pixels, cleared up or lit, never redrawn |
| `marks.js` | a mini-boss's trait marks: a crest behind the head, a piece on the shoulder |
| `install.js` | `armModels`: new pixels on the textures PreloadScene painted, before `armMotion` reads them |
| `arms.js` | what is drawn differently for one frame: guns on the grid, marks worn on the body, the trait's dye at half strength |

`arms.js` puts its values on at the game's `prerender` and takes them off at `postrender`. Game code never sees them: the gun it
reads still has its true angle, place and texture. That is how a frozen file's picture changes without touching the file.

## Invariants

- Same key, same frame count and order, same frame size as the shipped sheet (`--part=game`). Hitboxes, muzzles and gaits hang on them.
- No `Math.random`. A seeded fight with the flag is the fight without it, tick for tick (`--part=same`).
- The Bulwark's emitter core and the Demolisher's lamps sit where `rosterPaint.js` says (`BULWARK_CORE`, `DEMO_LAMPS`); `heavies.js`
  holds copies of those numbers because importing them pulls in scene code. Change one, change both.
- The hero's outline is the approved one, texel for texel; only the inside is tidied.

## Traps

- **M1 caches what it reads.** `readFrame` keeps a frame for good. Repaint a sheet after reading it and the falls use the old one:
  call `forget(key)`.
- **The swarmling is drawn at 0.7**, so its old texel was 4.2 px and its legs bent. Its frames have their own size on the sheet
  (`data.cut`) and another on screen (`cutWidth`), and `sourceSize` still says 90 x 84, because its body and bars hang on that.
- **A one-texel barrel does not survive turning.** The turn samples and re-outlines; one dark texel between two outlines is gone.
  Two texels of metal, the upper one lit, and no notches in the lit edge.
- `frame.realWidth` and `realHeight` are getters over `data.sourceSize`.
- A trait's dye multiplies: three quarters of the painted colours go. Read any mini-boss through its dye, not on the sheet.
- In a line-up photographed right after spawning, M1's arrival darkens everyone: wait 34 ticks.

Suite: `node tests/smoke-models.mjs [--part=pure|same|game]`. `--shipped=<dump.json>` runs the shape rules on a dump of old sheets.
