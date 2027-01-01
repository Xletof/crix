# CRIX / FRIX

Mobile-first twin-stick top-down arena shooter in an Imperial setting: endless
sectors of composed enemy waves across four authored arenas, a Vader boss ladder,
a Shock Captain Champion, nemesis mini-bosses, an upgrade draft and touch
controls. Vanilla JS ES modules, Phaser 3.90, Vite 5. No TypeScript, no unit-test
framework, no sprite image assets.

## Map

- `src/scenes/GameScene.js` — game loop, spawning, collisions, room loading. Very
  large: grep for the method, don't read it whole.
- `src/entities/` — `Player`, `Enemy` (every ordinary archetype), `Boss` (Vader),
  `ShockCaptain`, `Bullet`.
- `src/systems/` — `CameraDirector`, `MoveScript` + `Telegraph` (scripted moves),
  `FX`, `HUD`, `EnvLight`, `NavGrid`, `pixelArt` (all sprites are painted in code
  via `PixelCanvas` / `SpriteSheet`, palette `PAL`), the AI seams
  (`bulwark*`, `marksman*`, `firingSpot`; on by default since R1), `debug.js`
  (URL flags and the gameplay baseline).
- `src/ui/` — the interface's kit: one sheet of letters, icons and lids, `voice.js` for every sentence
  the player reads. Menus and HUD are built from it (`docs/engineering/ui.md`).
- `src/data/` — registries: `rooms`, `encounters`, `bossMoves`, `upgrades`,
  `consoleKit`, `nemesis*`. `src/config.js` holds every tuning value.
- `tests/` — standalone Playwright scripts against the dev server.
- `docs/engineering/` — per-subsystem invariants and hard-won traps
  (index: `docs/engineering/README.md`). Path-scoped rules in `.claude/rules/`
  load a short summary automatically when you open matching files.
- `HANDOVER.md` — project state and full history (~600 KB: grep for sections).
  `docs/evidence/` — per-phase measurements, films and candidate notes.

## Commands

- `npm run dev` — Vite on :5173; every test needs it running.
- `node tests/<suite>.mjs` — one suite. `npm run smoke [-- --only a,b]` — the
  sequential full suite (58 suites, slow).
- `npm run build` — production build check.
- `/crix-handoff [next focus]` — close a session: verified, Git-backed handover in
  `docs/handover/` plus a bootstrap for the next session (manual only).

## Current state

`HANDOVER.md` §0 is the single source of truth for status: read its CURRENT
STATUS block and UNRESOLVED-WORK REGISTER before gameplay work or when asked
where things stand. Don't copy status into other files. Trust `git` over any
branch name or hash written in a document.

With no concrete task, orient from those two parts of §0, summarize, and stop.
With an explicit human task, read only what that task touches and do it; the
gates below still apply.

## Human gates

- The human plays the GitHub Pages build on a phone. A human handset verdict is
  the only thing that approves a gameplay or visual system, and approval freezes
  it. Passing tests, metrics and screenshots never approve anything.
- Frozen as of 2026-11-09 (§0 wins if this list drifts): Vader, the camera,
  all four arenas, encounter composition, Champion placement and VANGUARD
  rules, the Shock Captain, roster visuals, movement v2.2 and gait v2, Bulwark
  field and Demolisher, Bulwark stuck-B, Marksman stuck-B, Marksman T1,
  free-Bulwark T2, the integrated production configuration (R1), and the
  Visual Identity V2C package (`?visualPilot=v2c`, opt-in; `v2` / `v2b` keep
  their outputs as comparison flags), the P1 combat polish (`&polish=p1`,
  opt-in over V2C) and the P2-A3 weapon presentation (`&fxPilot=p2a3`, opt-in
  over P1, sharp STANDARD discharge; `p2a` / `p2a2` / `muzzle=current` are
  comparison flags), the B2-R5 enchanted shield aura (`&b2aura=1`, opt-in
  over `&b2r=4`; 2026-11-20), the B2-R6 Reactor Thunder physical impact
  (`&b2a=B2RT`: its dry transient, bass, pressure body and room; 2026-11-30), and
  the B2-R8 Electric Ascension Super audio (`&b2a=B2RE`, as built at `803155a`:
  the whole kit, its gain staging and every cue; 2026-12-01; the Super audio
  cycle is closed), and, per the 2026-12-02 verdict, R9's directional intent
  (`&b2tb=1&b2ti=1`: the heading rule and camera response), the R8
  cancellation fix (`&b2fc=1`) and the R7 pellet visibility fix (`&b2pf=1`).
  REJECTED 2026-12-02: individually directed Super pellets. The Super is one aim
  and one symmetrical five-pellet fan: B2-R10 (`&b2ud=1`, as built at
  `feaca08`) is APPROVED / FROZEN 2026-12-04 as the final Super targeting
  design, and B2 development is closed. Reopen a
  frozen system's behaviour or tuning only on an explicit human instruction
  naming it. Notes about a frozen system explain it; they don't invite changes
  to it.
- **The default is the full look** (HUMAN, 2026-12-31): a plain link gets everything above and below over the R1
  gameplay rules. The rule is `src/systems/look.js`: a link that names any part (`&world=w1`, `&b2=…`, `baseline=…`)
  is taken literally, over bare R1; `?look=r1` is bare R1, the default until 2026-12-31. "Opt-in" in an older
  document means that switch, not what players get.
- R1, the gameplay baseline under it, is the HUMAN-approved integrated configuration:
  roster v1, move v22, gait v2, Bulwark and Marksman stuck-B (`early`),
  Marksman T1, free-Bulwark T2 — no flags needed. `?baseline=legacy` is the
  pre-R1 game; each flag overrides one switch (grammar in `systems/debug.js`,
  "THE GAMEPLAY BASELINE"). `?marksmanStuck=prog` and `?bulwarkStuck=prog` are
  not approved. Changing the default is its own human decision. Test rigs that
  compare against pre-R1 behaviour pin `baseline=legacy` (`bootPage` does).
- The eight engine fixes (`systems/engFlags.js`: lc31, hudtext, gfx, b2td, tex,
  nofx, floor, clock) are ON by default by HUMAN decision (2026-12-29; `clock`
  2026-12-30), whatever the baseline. `?eng=off` runs without them; `?eng=<tokens>` runs exactly those.
- APPROVED / FROZEN 2026-12-31, part of the default: the W2 arenas (`&world=w2`;
  `docs/engineering/world.md`; W1 is a comparison flag), the repainted fighters (`&model=s1`; `models.md`), the
  fire in pixel art (`&shots=f1`; `shots.md`), rings and warning zones (`&zones=z1`; `zones.md`), his evenly
  spaced rounds (`&carry=c1`; `carry.md`), M1 motion (`&motion=m1`; `motion.md`) and the title logo (`src/title/`).
- APPROVED / FROZEN 2027-01-01: the interface, live for everyone, no flag, as built at `1265255`: every menu and card, the HUD, the
  banners, the touch controls, the kit (`src/ui/`) and its words. For new interface the HUMAN asks for, read
  `docs/engineering/identity.md` (what CRIX is) and `ui.md` first.
- APPROVED / FROZEN 2027-01-01, part of the default, as built at `b43af1d`: the move stick and its ring, his feet, the red Super button and
  the blade button (`&feel=f1`; `docs/engineering/feel.md`). `?feel=off` is the full look with the controls from before.
- `src/entities/Enemy.js` is frozen (guarded by `tests/enemy-frozen.mjs`). New
  enemy behaviour goes in a seam module installed from `GameScene.spawnEnemyAt`,
  with flag-off behaviour (`?baseline=legacy` plus the flag off) proven
  identical to the previous build.
- A task the human gives you authorizes its own scope: complete it end to end
  without asking permission for routine decisions. Stop and ask only when the
  next step would change a frozen system, flip a default, or settle a design
  question that belongs to the human.

## Working with the human

- Put all open questions in one `AskUserQuestion`. If it goes unanswered, don't
  re-ask or redo the investigation; say what you're waiting on and end the turn.
  A bare "continue" is not an answer to a pending question.
- Work as a single agent; spawn subagents only when asked.
- Report results exactly: give pass counts and failing suites, and never call
  the suite green when it isn't.

## Git and deploy

- Work on the session's branch, one logical change per commit, and push at every
  checkpoint — containers get rolled back and only pushed work survives.
- Pages deploys only from `FRIX` (`.github/workflows/deploy.yml`). Once a
  finished change is pushed, fast-forward `FRIX` to it in the same turn and
  confirm the workflow succeeded: the human can't test anything else. If
  `git merge-base --is-ancestor origin/FRIX HEAD` fails, stop and ask. Never
  force-push `FRIX`.

## Validation

- Run the suites that cover what you changed (`tests/README.md` maps suites to
  systems); run the full suite when closing a phase. Visual work also needs
  screenshots you have actually looked at.
- The headless harness runs at 6–20 fps and is load-sensitive. A failure under a
  full run is not a regression until it fails standalone and not on the previous
  build. A/B new checks against the previous build: a check that passes on the
  bug proves nothing. `docs/engineering/testing.md` has the rest.
- Restart the dev server after changing `src/` mid-session (HMR can serve a
  module twice), and don't edit `src/` while browser runs are live.
- Gameplay randomness is shared: AI cooldowns draw from `Math.random`, so any
  added or removed particle, overlay or draw changes the fight. Seeded replays
  must match tick for tick.

## Background processes

- Own each job by PID (`cmd > log 2>&1 & PID=$!`; check with `kill -0 $PID`).
  Never find your own job with `pgrep -f` / `pkill -f`: they match the shell
  that asks.
- A tool timeout means the observer stopped, not the job. Check the PID and log
  before relaunching anything. One job, at most one waiter.
- Clean up what you started when it finishes or is abandoned. The Vite dev server
  is the normal survivor; say so when you leave it running.

## Invariants that apply everywhere

- One author per value. `CameraDirector` owns camera scroll (never `startFollow`,
  `setFollowOffset`, `cameras.main.setBounds`); a running `MoveScript` owns its
  actor (`_performing`); Vader's weapon block owns the saber.
- Projectile hitboxes come from texture width (`Bullet.fire`), and speeds above
  620px/s stretch them: keep projectile canvas sizes fixed.
- Incoming fire spans four pools; iterate `GameScene.hostileBullets`.
- A hit on a boss emits `boss-hit` and then `enemy-hit`. Damage text goes through
  pooled `fx.damageNumber(...)`, never `scene.add.text`.
- Upgrade `apply` can run more than once: write effects as magnitudes of `s`,
  never compounding multipliers. Set absolute scales, never relative ones.
- Touch control geometry comes from `controlLayout.js` (player-customisable),
  not `HUDCFG`; the game camera sits 84px below the HUD top bar.
- Snapshot a Phaser group with `.slice()` before destroying its children in a
  loop.
- `spawnEnemyAt(type, x, y)` takes the type first. `_castBossMove` ids are
  lowercase and refusals are silent. Tests that spawn a boss or nemesis need
  `?nodlg=1`.

## Conventions

- Prefer data in registries (`WEAPONS`, `UPGRADES`, `MODIFIERS`, `ENEMY`, rooms,
  encounters) over branching in scene code.
- Environment art spends no red (red means danger) and no small green points in
  the dark (green is enemy fire).
- Record new knowledge where it belongs: state in `HANDOVER.md` §0, subsystem
  traps in `docs/engineering/`, harness behaviour in `tests/README.md`. Keep this
  file short; add a rule here only if it applies to almost every session.
