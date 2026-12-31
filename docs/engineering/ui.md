# The interface: menus, cards, HUD

**Status (2026-12-31):** the shipped interface predates the pixel-art language, except the title's logo (`src/title/`, shipped for everyone, HUMAN-APPROVED 2026-12-31).
A renovation is the next focus; its brief, a picture of every screen and what is visibly off: `docs/evidence/ui-baseline/README.md`. The soul it has to carry: `identity.md`. No UI design language is written yet.

**HUMAN decisions, 2026-12-31:** "NEW UI goes live everyone" (no flag, like the logo). "HUD and everything goes in the audit everything is subject" (the frozen interface files and looks below are open for this
renovation). The arenas it stands next to are W2's, and since the same day a plain link shows the whole approved look (`src/systems/look.js`).

## Where each screen lives

| screen | code | how it opens and closes |
|---|---|---|
| title, records window | `scenes/TitleScene.js`, `title/logo.js` | records is a container in the same scene; every button returns early while it is visible |
| campaign briefing | `scenes/IntroScene.js` | title → briefing → Game |
| pause | `scenes/PauseScene.js` | launched over paused Game + HUD |
| controls editor, debug | `scenes/ControlsScene.js`, `DebugScene.js` | from pause, which stops itself; closing goes back to the FIGHT, not to pause |
| upgrade draft | `scenes/UpgradeScene.js` | launched by GameScene after a sector; cards from `data/upgrades.js` |
| nemesis / Vader card | `scenes/DialogueScene.js` | queue in GameScene; `?nodlg=1` turns it off |
| results, both outcomes | `scenes/GameOverScene.js` | GameScene `victory()` / `defeat()`; **`create` writes the save** (runs, records) |
| HUD, banners, medals, duel bar | `systems/HUD.js`, `p1Banner.js` | its own scene, launched by Game |
| touch controls | `controlLayout.js`, `Joystick.js`, `SuperButton.js` | positions and sizes belong to the player |

## Facts a renovation runs into

- **There is no shared kit.** Pause, Controls and Debug each carry their own `_button`, GameOver has `impButton`, Title and Upgrade draw theirs inline. These files hold over a hundred colours
  and 26 type sizes, counting the HUD. `HANDOVER.md` says of the combat text only that it needed no general UI framework.
- **Frozen files, opened for the interface renovation only (HUMAN, above):** `HUD.js`, `SuperButton.js`, `Joystick.js`, `controlLayout.js`, `p1Banner.js`, `juice.js`, `FX.js`, `GameScene.js`, `config.js` (fonts too), `main.js`, `src/data/`. `tests/scope-ledger.mjs`
  fails on any byte. So an edit needs its record: `--authorize=<file> --by="<the HUMAN's words>" --candidates=<…>` (`--never-pin` for `config.js`, `main.js`, `src/data/`), exact and reviewed. It covers what those files DRAW and
  lay out as interface; fights, camera, damage, input response and tuning in the same files stay frozen. A seam in a new module is still the smaller change where it fits. The menu scenes themselves are not frozen; after editing one, `scope-ledger.mjs --pin`.
- **Approved and frozen looks inside the HUD:** the P1 banners and Super-ready gauge (`&polish=p1`), the P2-A3 weapon readouts (`&fxPilot=p2a3`), the B2 Super's targeting. Their designs are approved and now subject to the audit too; what the Super's targeting DOES is not interface and stays.
- **The canvas is 720x1280, `Scale.FIT`, `pixelArt: true`.** A cell must land on whole canvas pixels or it comes out uneven; a big upright text needs `setResolution(2)`. Nothing reads the safe area.
- **Scenes are reused.** Phaser keeps one instance: reset every field in `create`, `_closing` first, or the second opening is dead. Restarts already leak listeners (register #31): do not add any.
- **Closing a card must resume both Game and HUD**, or the fight or the sticks stay frozen.
- **HUD draws can change the fight.** Gameplay shares `Math.random`: a HUD or card effect draws from its own generator.
- Red on the floor means danger, small green points are enemy fire (`environment.md`). Sound today is one click, `SFX.uiClick`.

## The logo (`src/title/`)

- `logoCells.js` is GENERATED: `python3 tools/cinema/films/mark.py --js src/title/logoCells.js`. Paint in `mark.py`; films and game then stay the same mark.
- 175x57 cells of 4 px, nine shades each with one job, tagline in cells of 3. The glint is a step up the ramp, repainted cell by cell every 4.2 s; only the halo's opacity is tweened.
- The tagline's letters are the pixel alphabet the films use, `tools/cinema/films/font.json` (its owner in the editor: `edit.py`, `word()`). The game has no text drawer for it yet.

## Languages to draw from

`models.md` (shape: outline first, light from above, whole cells), `shots.md`, `zones.md` (what a sign must tell), `motion.md` (quality bar), `docs/evidence/cinema/THREE_FILMS.md` (type, pace and humor the HUMAN
called "perfect" on COUNT and COLORS), `design-doctrine.md` (HUMAN words versus agent readings).

## Guards

`smoke-title` (order of the buttons, record, no overlaps), `smoke-controls`, `smoke-dialogue`, `smoke-restart`, `smoke-polish-p1`, `smoke-readability`; pictures: `tests/shot-ui.mjs`.
