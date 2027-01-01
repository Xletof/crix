# The interface: menus, cards, HUD

**Status: HUMAN-APPROVED / FROZEN 2027-01-01** after playing it on the phone ("Okay all is approved"), as built at `1265255`; live for everyone, no flag, since 2026-12-31. It changes only on an explicit HUMAN instruction that names the part. What was wrong before and the research behind it:
`docs/evidence/ui-audit/README.md`; pictures before `docs/evidence/ui-baseline/screens.jpg`, after `docs/evidence/ui-audit/after.jpg`. The soul it carries: `identity.md`. The design below is an agent's; the HUMAN's words win.

## The idea

**The interface is on the deck.** Nothing floats in front of the picture on glass. A button is a lid you push down, a score is painted on the floor and worn, a change of place is a blast door with the next sector's number on it,
the dark closes on him when he falls, and what is said is one flat, true sentence.

## Rules

1. **One idea and one loud thing a screen.** The pale lid is the one main action; steel is the rest; dark is quiet (debug, options). There is never a second pale lid.
2. **Shape before colour.** A lid that stands up can be pressed or is ready; one that lies flush and dark is not. Lamps count (dashes, charges, rounds, volume) and blink when something waits to be used.
3. **The press answers in the frame the thumb lands**, by going down and one dry knock. What the lid does happens when the thumb leaves it. Drama follows an input, never delays it.
4. **Nothing fades and nothing drifts.** Cuts, doors, the iris. A line lands whole on one frame, a size too big and white, is itself on the next, and is cut. Trails and cooling go in steps.
5. **No box in a box.** The picture goes dark (`dim`) and lettering and lids lie straight on it. Paper cards are for lessons only (the briefing).
6. **A colour keeps its job** (`identity.md`): blue and sky are him and what he holds; red is danger, an enemy, a price, a second press that destroys; green is their fire and GO; gold is a record, points, a terminal; pale and steel are plain
   speech. The one exception is somebody with a name, who keeps his own tint (duel bar, his lines).
7. **Whole cells of 4 px.** Letters at cell 2, 3, 4, 6 or 8 px a dot, never between; quarter turns only; no scaling tween on anything lettered or painted. Two exceptions: the player's own size for a control, and the 3 px tagline of the logo.
8. **The voice**: a capital sentence of two to six words with a full stop. No exclamation mark except MOVE!. No lore, no SYSTEM talk, no praise. The game's data and events keep their strings; `ui/voice.js` says what the player reads.
9. **A lid's touch area is at least 88 px** of the picture (44 to 48 CSS px); the HUD's pause lid alone keeps the 60 px it shipped with, because a larger one would take room from the aim stick. Smallest letters are cell 2.
10. **It costs nothing while nothing changes.** One 512x512 sheet for letters, icons, controls and readouts; a changed number moves quads and uploads nothing. No `add.text`, no `Graphics` redrawn per frame, no new full-screen layer over the fight.

## The kit (`src/ui/`)

| file | what it holds |
|---|---|
| `pix.js` | the paintbox: `Pix`, the palette `C`, the lid tones, slabs, wells, cards. No Phaser, so node can draw it |
| `glyphs.js` | GENERATED from the films' alphabet by `tools/ui/glyphs.mjs`. Never by hand |
| `icons.js`, `controlsArt.js`, `sheet.js` | icons as rows of letters; the round lids, sockets and lamp rings; everything packed into the one sheet |
| `kit.js` | what scenes use: `words`, `pic`, `box`, `dim`, `pool`, `Lid`, `Row` (lamps to drag), `number` (painted), `paper`, `plate` |
| `parts.js` | `ledger` (name, dots, value) and `settings` (sound rows), shared by title, pause and results |
| `deck.js`, `deckWorker.js`, `floors.js` | the painted floors behind title, pages and results; painted off the main thread |
| `doors.js` | `Doors`, `Iris`, the scene that lies over a change of screen, `leave(scene, key, data, mark)` |
| `voice.js` | every sentence: cards, the briefing, `call()` for banners and medals |
| `bar.js`, `edge.js`, `call.js`, `hands.js` | the HUD's looks: the beam, the picture's edge, what is said, what lies by the thumbs |

Look at it without the game: `node tools/ui/sheet.mjs`, `node tools/ui/deck.mjs`; an SVG line for HTML: `node tools/ui/word.mjs "ONE MOMENT."`.

## Where each screen lives

| screen | code | how it opens and closes |
|---|---|---|
| loading line | `index.html` `#moment` | up from the first byte; the title takes it down (`main.js` still clears an older `#loading` that is no longer there) |
| title, records, settings | `scenes/TitleScene.js`, `title/logo.js` | records and settings are pages of the same scene (`_open` / `_shut`) |
| campaign briefing | `scenes/IntroScene.js` | title, briefing, Game; a tap shows all cards, the next one starts |
| pause | `scenes/PauseScene.js` | launched over paused Game + HUD; RESTART and QUIT ask once |
| controls editor, debug | `scenes/ControlsScene.js`, `DebugScene.js` | from pause, which stops itself; closing goes back to the FIGHT, not to pause |
| upgrade draft | `scenes/UpgradeScene.js` | launched by GameScene after a sector; cards from `data/upgrades.js`, words from `voice.js` |
| nemesis / Vader card | `scenes/DialogueScene.js` | queue in GameScene; the portrait is cut from the fighter's own sheet; `?nodlg=1` turns it off |
| results | `scenes/GameOverScene.js` | GameScene `victory()` / `defeat()`; **`create` writes the save** (runs, records) |
| HUD | `systems/HUD.js` (state, events, touch) over `ui/{bar,edge,call,hands,doors}.js` (looks) | its own scene, launched by Game |
| touch controls | `controlLayout.js`, `Joystick.js`, `SuperButton.js`, `MeleeButton.js`, `DashButton.js`, `HackMinigame.js` | positions and sizes belong to the player |
| labels in the world | `FX.damageNumber`; `ui/signs.js` | the entities of a pickup and a terminal are frozen and make a canvas text: `signs.js` swaps it before it is first drawn |
| lost picture | `systems/gpuRecovery.js` | HTML over a dead canvas |

## The HUD, piece by piece

- **The beam (84 px, `HUDCFG.topBarHeight`, shared with the frozen camera).** Left is him: three helmets, health as a number and ten cells, a pale trail where the last hit took it. Middle is where he is: sector, wave, how many are left
  (gold for the last three). Right is the score and the terminals. Its lower lip turns red while Vader is enraged.
- **Under it, left:** what is odd about this room, and the hit streak (CHARGE). They step aside while a line is said and go below a nemesis' bar, which stops short of the pause lid.
- **The edge:** teeth where a hit came from (white, red, dark, gone in 0.72 s), teeth all round below 30% health beating faster as he goes, eight-way arrowheads for up to six enemies off the screen (bright when near), four fast shots coming at him
  (green), Vader (with his face), and one big green arrow for the way out, which stands over the door when it is in view.
- **What is said:** `Calls.say` / `award` / `count`; out of sight while a card or a menu lies over the fight. A line is measured in cells and fits 556 px, clear of the pause lid; lanes give way in the order nemesis bar, GO sign, banner, count, medal (`place()`); who is already there is pushed down, never up.
- **By the thumbs:** the second weapon with one lamp a pull, EMPTY. when it is; the knife or the slice, only while there is something to do.
- **Room change and death:** the HUD listens to the game camera's fade events, moves a door or the iris for exactly that long, and keeps the fade itself from being drawn. No timing in GameScene changed.

## Traps

- **Frozen files.** `HUD.js`, `SuperButton.js`, `Joystick.js`, `FX.js` and `src/entities/` are in `tests/scope-ledger.mjs`: an edit needs its record, `--authorize=<file> --by="<the HUMAN's words>" --candidates=<…>` (`--never-pin` for
  the entities, `config.js`, `main.js`, data). The interface part of them is open; fights, camera, damage, input response and tuning are not.
- **Others read the HUD's fields.** `b1Combat` wraps `_layoutChrome`, `b2Feel` hides `ammoPips` and replaces `refreshAmmo`, `p2a2Loadout` / `p2a3Override` wrap `refreshSecondary` and stand aside because `secIcon` / `secText` are gone, `b2Super` reads `superButton.pointerId`.
  An ammo pip is a container at scale 1, because they set its scale.
- **The player's size is his.** A control is drawn at `4 * scale` a cell; never write a bare scale to it. (The shipped pulse on the super button reset it to 100%.)
- **`Math.random` belongs to the fight.** Nothing in `src/ui/` draws from it: art uses `hash` / `noise`, sounds are tones. Phaser's `Text` constructor does draw from it; `BitmapText` and `Image` do not.
- **Scenes are reused.** Phaser keeps one instance: rebuild in `create`, null at shutdown, `once('shutdown')`. The kit's `lids` and `Row` clean up after themselves. Closing a card must resume both Game and HUD.
- **`words()` line spacing is in cells**, not px. The alphabet has capitals, digits and `.,'!?:-+/%#()&"=<>_`; `say()` swaps what it can.
- **`p1Banner.js` is no longer installed.** Its rules (measured, contained, clear of the pause button, lanes that give way) are `call.js`'s. The file and `?polish=p1`'s other parts are untouched. `?eng=hudtext` has nothing left to save.
- **The "!" over a guard's head** is still a web font: it lives in `Enemy.js`, which nobody edits. It is why one font face is left, and why `main.js` still waits for the fonts (at most 1.5 s).
- The canvas is 720x1280, `Scale.FIT`. Nothing reads the safe area.

## The logo (`src/title/`)

- `logoCells.js` is GENERATED: `python3 tools/cinema/films/mark.py --js src/title/logoCells.js`. Paint in `mark.py`; films and game then stay the same mark.
- 175x57 cells of 4 px, nine shades each with one job, tagline in cells of 3. The glint is a step up the ramp, repainted cell by cell every 4.2 s; only the halo's opacity is tweened.
- The tagline's letters are the pixel alphabet the films use, `tools/cinema/films/font.json` (its owner in the editor: `edit.py`, `word()`). The game's text drawer is `ui/kit.js`.

## Guards

`smoke-title`, `smoke-controls`, `smoke-dialogue`, `smoke-debug`, `smoke-restart`, `smoke-duel`, `smoke-score`, and `smoke-ui` (the HUD: every line contained, lanes, doors, the second weapon, no canvas text, no uploads in a fight). Rigs find a button by what it says:
`press(page, scene, 'RESUME')` in `tests/ui.mjs`. Pictures: `tests/shot-ui.mjs`.
