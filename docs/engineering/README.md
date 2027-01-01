# Engineering references

Subsystem knowledge for agents and maintainers: each file opens with the
system's status and its invariants, then a **trap ledger** — how it works, how it
has broken, and why it is the way it is. Nothing here loads automatically.
Path-scoped rules in `.claude/rules/` point an agent at the right file when it
touches matching code; otherwise open what the task needs.

| file | covers | main source |
|---|---|---|
| [`core.md`](core.md) | projectiles and hitboxes, damage events and combat text, MoveScript / Telegraph / actor ownership, controls and HUD, depth, audio, upgrades, nemesis contact | `Bullet.js`, `FX.js`, `MoveScript.js`, `Telegraph.js`, `controlLayout.js`, `HUD.js` |
| [`camera.md`](camera.md) | the frozen camera's semantic model and tuning traps | `CameraDirector.js`, `CAMERA` in `config.js` |
| [`vader.md`](vader.md) | the frozen boss: ladder, DEFLECTION, saber ownership, returned super, LIGHTS OUT | `Boss.js`, `bossMoves.js` |
| [`enemies.md`](enemies.md) | ordinary roster, Bulwark field, Demolisher, stuck detection, Marksman T1 / Bulwark T2 seams | `Enemy.js` (frozen), `bulwark*.js`, `marksman*.js`, `firingSpot.js`, `NavGrid.js` |
| [`champion.md`](champion.md) | Champion doctrine, the frozen Shock Captain, Arc Grenade, hazards, rejected candidates | `ShockCaptain.js`, `Champion.js`, `Harrower.js`, `Hazard.js` |
| [`encounters.md`](encounters.md) | wave composition, Champion placement, VANGUARD, `?encdbg` harness | `encounters.js`, `GameScene._resolveEncounter` |
| [`environment.md`](environment.md) | the four frozen arenas, EnvLight, colour rules, pixel shape language; the opt-in Visual Identity V2 Hangar pass | `rooms.js`, `EnvLight.js`, `consoleKit.js`, `pixelArt.js`, `vpHangar.js` |
| [`performance.md`](performance.md) | textures at true resolution, uploads, stalls, boot cost, the engine fixes (`?eng=`) | `engFlags.js`, `texRaster.js`, `floorAhead.js`, `leanBoot.js`, `gfxCache.js` |
| [`motion.md`](motion.md) | the quality bar for animation and effects; the M1 layer (`?motion=m1`): how it draws over frozen systems, traps | `m1Motion.js`, `m1Fx.js`, `m1Paint.js`, `m1HeroPaint.js` |
| [`world.md`](world.md) | the living arenas (`?world=w1`, `w2`): painters, lighting, life, floor plans with holes | `src/world/` |
| [`models.md`](models.md) | the repainted fighters (`?model=s1`): nine shape rules, how a sheet is repainted in place, guns drawn on the grid, traps | `src/models/` |
| [`shots.md`](shots.md) | the fire in pixel art (`?shots=f1`): the language of rounds, flashes and strikes, how the shipped effects run unseen, traps | `src/shots/` |
| [`zones.md`](zones.md) | the rings and warning zones in pixel art (`?zones=z1`): what a zone must tell, the painter, how any floor drawing is laid on the grid, traps | `src/zones/` |
| [`carry.md`](carry.md) | the carried stream (`?carry=c1`): his rounds stay evenly spaced however he runs, what that changes in a fight, thin walls, the auto-aim lead | `src/systems/carry.js` |
| [`feel.md`](feel.md) | the move stick, his feet, the red Super key and the blade key (live; `?feel=off` is the old controls): thumb to velocity, who reads the stick, walls, traps | `src/feel/` |
| `src/systems/look.js` (its header) | what a plain link gets, and how links that name a part are read | — |
| [`identity.md`](identity.md) | what CRIX is: look, color meanings, voice, type, timing, read out of the works the HUMAN called its "EXACT soul". Before designing anything a player sees or reads | the films, W2, the logo |
| [`ui.md`](ui.md) | menus, cards, HUD: which screen lives where, what is frozen, traps, the title logo | `src/scenes/*Scene.js`, `src/title/`, `HUD.js` |
| [`testing.md`](testing.md) | running and trusting the harness, background processes | `tests/` |
| [`design-doctrine.md`](design-doctrine.md) | deciding changes: HUMAN requirements vs interpretations, authorizing new mechanics, signature geometry; the outcome-driven method (adopted 2026-12-11) | — |

## Where else knowledge lives

- **Current state, approvals, open work:** `HANDOVER.md` §0 (the CURRENT STATUS
  block and the UNRESOLVED-WORK REGISTER). Status written in these references is
  a convenience; §0 wins on conflict.
- **History of each phase:** `HANDOVER.md` §1–§21 and §10a–§10aw. It is ~600 KB —
  grep for the section, never read it whole.
- **Measurements, films, candidate notes:** `docs/evidence/<phase>/`.
- **Cross-session handover snapshots:** `docs/handover/` (dated; newest first).
- **Harness reference:** `tests/README.md` (per-suite purpose and failure modes).
- **Filming the game** (any commit, its own camera, repeatable takes): `tools/cinema/README.md`.

## Notes

- Source and test comments written before 2026-11-02 say "see CLAUDE.md" for a
  trap. That trap is now in one of the files above; grep `docs/engineering/` for
  the phrase the comment quotes.
- Keep a reference current when you change its subsystem: fix or annotate the
  entry (`> **Status (date):** …`) instead of appending a contradicting one, and
  do not copy state that belongs in `HANDOVER.md` §0.
