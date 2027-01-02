---
paths:
  - "src/entities/Enemy.js"
  - "src/systems/bulwark*.js"
  - "src/systems/marksman*.js"
  - "src/systems/firingSpot.js"
  - "src/systems/NavGrid.js"
  - "src/systems/demolisherPayload.js"
  - "src/systems/shieldContact.js"
  - "src/systems/roster*.js"
  - "src/systems/gunnerMuzzle.js"
  - "src/systems/gunnerRelease.js"
  - "src/squad/**"
  - "tests/*squad*.mjs"
  - "tests/*gunners*.mjs"
  - "src/data/rosterArt.js"
  - "tests/*bulwark*.mjs"
  - "tests/*marksman*.mjs"
  - "tests/*stuck*.mjs"
  - "tests/*roster*.mjs"
  - "tests/*demolisher*.mjs"
  - "tests/*tactical*.mjs"
  - "tests/enemy-frozen.mjs"
---
# Ordinary enemies and tactical AI

Reference: `docs/engineering/enemies.md` (status table, seam order, traps).
Approvals are in `HANDOVER.md` §0.

- `Enemy.js` is frozen (`tests/enemy-frozen.mjs`). New behaviour is a seam
  module installed from `GameScene.spawnEnemyAt`; nemesis (`legacyArt`) never
  gets one, VANGUARD screens never get the T2 seam.
- Frozen AND the production default since R1 (`systems/debug.js`, THE GAMEPLAY
  BASELINE): roster art/gait/move (`roster=v1`, `gait=v2`, `move=v22`), Bulwark
  and Marksman stuck-B (`bulwarkStuck=early`, `marksmanStuck=early`), Marksman
  T1 (`marksmanAngle=1`), Bulwark T2 (`bulwarkAngle=1`). `?baseline=legacy` is
  the pre-R1 game. Not approved: `*Stuck=prog`. Do not change any of their
  parameters or the default without a human instruction.
- G2, the squad (`?gunners=g2`, `src/squad/`), is an opt-in candidate awaiting the HUMAN's phone verdict; test `tests/smoke-squad.mjs`, measure
  with `tests/diag-squad.mjs`. G1 (`?gunners=g1`, `gunnerRelease.js`) was judged not fixed on the phone and stays as a comparison.
- `firingSpot.js` is shared with T1: prove T1 byte-equivalent after any change.
- Prove flag-off identity (`baseline=legacy`, flag off) against the previous
  build with the seeded replays; prove `?look=r1` and the plain link unchanged too.
- Anything that adds or removes a `Math.random` draw (particles, overlays)
  changes the fight — keep emission parity.
- Read movement intent from the AI's own calls and real displacement, never one
  frame's `body.velocity`.
