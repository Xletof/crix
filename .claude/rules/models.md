---
paths:
  - "src/models/**"
  - "tests/smoke-models.mjs"
---

`&model=s1`: HUMAN-APPROVED / FROZEN 2026-12-31, part of the default. Change it only on a HUMAN instruction naming it. Read `docs/engineering/models.md` first: the nine shape rules, then the traps.

- Same keys, frame order and frame sizes as the shipped sheets. No `Math.random`. Drawing only.
- After any change: look at the sheet on a dark, a middle and a lit deck at the size a phone shows it, then
  `node tests/smoke-models.mjs`, then `node tests/scope-ledger.mjs --pin`.
