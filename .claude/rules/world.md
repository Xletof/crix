---
paths:
  - "src/world/**"
  - "tests/smoke-world.mjs"
---
# The world engine (W2: HUMAN-APPROVED / FROZEN 2026-12-31, part of the default; W1 a comparison flag)

`&world=w1` (look) and `&world=w2` (look and new floor plans) draw over the frozen scene. No `Math.random` in `src/world`; the
scene keeps every body; no red and no small bright green on the floor; plan and picture share `layouts.js`; cover stands on
80 px cell middles; never bake on the page while the worker lives. Run `node tests/smoke-world.mjs`, and `scope-ledger --pin`
after edits. Reference: `docs/engineering/world.md`. Look at the pictures before calling anything done.
