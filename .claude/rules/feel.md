---
paths:
  - "src/feel/**"
  - "src/systems/Joystick.js"
  - "src/systems/SuperButton.js"
  - "src/systems/MeleeButton.js"
  - "tests/smoke-feel.mjs"
---

`?feel=f1|f2` (move stick, feet, red Super key, blade key): opt-in. The HUMAN chose `f1` and called the red key good (2027-01-01); the slower ring and the blade key wait for the phone (`HANDOVER.md` §0 wins). The shipped stick and key are frozen. Read `docs/engineering/feel.md` first.

- The thumb says where, never how fast. Nothing may pass `PLAYER.speed * moveMult`.
- The Super's heading reads `RunStick.share`, the camera and the dash read `_moveTarget*`: check all three after a change to the stick.
- No `Math.random`, no Graphics redrawn per frame: painted frames change, nothing else.
- After a change: `node tests/smoke-feel.mjs`, look at `tests/shot-feel.mjs`, then `node tests/scope-ledger.mjs --pin`.
