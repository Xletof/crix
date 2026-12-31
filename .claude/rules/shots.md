---
paths:
  - "src/shots/**"
  - "tests/smoke-shots.mjs"
---

`&shots=f1`: HUMAN-APPROVED / FROZEN 2026-12-31, part of the default. Change it only on a HUMAN instruction naming it. Read `docs/engineering/shots.md` first: the eight rules of the language, then the traps.

- Drawing only, between `prerender` and `postrender`. No `Math.random`, no timers, no hand on a round's body, texture or scale.
- The shipped effects still run, unseen (`cloak`): the fight's random stream passes through them.
- After any change: look at a crowded fight at phone size, not only at close-ups, then `node tests/smoke-shots.mjs`, then
  `node tests/scope-ledger.mjs --pin`.
