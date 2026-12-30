---
paths:
  - "src/systems/carry.js"
  - "tests/smoke-carry.mjs"
---

`&carry=c1`, opt-in, not approved. Read `docs/engineering/carry.md` first.

- One author for the speed of his ordinary rounds in flight: `Stream.push`. Never give a round a speed of its own, or rounds pass each other.
- Fire at the round's own speed and change it after (`Bullet.fire` stretches hit circles with speed). No `Math.random`, no timers.
- The Super, the pod and hostile fire are not carried.
- After any change: `node tests/smoke-carry.mjs`, then `node tests/scope-ledger.mjs --pin`.
