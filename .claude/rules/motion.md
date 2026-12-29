---
paths:
  - "src/systems/m1*.js"
  - "tests/*motion-m1.mjs"
---
# M1 motion and impact (`?motion=m1`)

Status: `HANDOVER.md` §0. The quality bar and the trap ledger: `docs/engineering/motion.md`.

- Drawing only. No `Math.random`, no timers on game objects; every sprite is
  handed back before the update reads it (`_save` / `_seal` / `restore`).
- An action is painted frames on the 4 px grid, not a tween of a standing
  sprite. No full-screen flash for everyday events. Fire never covers the
  player, a live enemy or a round in flight.
- The shipped effects still run, hidden (`cloak`), because the fight depends on
  their random draws.
- After any change: `node tests/smoke-motion-m1.mjs`, sections 2 and 3 above all
  (same fight, nothing leaked), and look at `tests/shot-motion-m1.mjs` films.
