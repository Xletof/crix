---
paths:
  - "src/zones/**"
  - "tests/smoke-zones.mjs"
---

`&zones=z1`: HUMAN-APPROVED / FROZEN 2026-12-31, part of the default. Change it only on a HUMAN instruction naming it. Read `docs/engineering/zones.md` first: the seven rules of the language, then the traps.

- Drawing only, between `prerender` and `postrender`. No `Math.random`, no timers. A zone's shape, clock and hit test are read, never written.
- The painted edge must match `Telegraph.contains` to a cell and a half. Never make a zone look smaller than what hits.
- After any change: look at a crowded fight at phone size, then `node tests/smoke-zones.mjs`, then `node tests/scope-ledger.mjs --pin`.
