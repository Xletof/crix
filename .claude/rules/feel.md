---
paths:
  - "src/feel/**"
  - "src/systems/Joystick.js"
  - "src/systems/SuperButton.js"
  - "src/systems/MeleeButton.js"
  - "tests/smoke-feel.mjs"
---

`?feel=f1|f2` (move stick, feet, red Super key, blade key): `f1` is LIVE for everyone and HUMAN-APPROVED / FROZEN as built at `b43af1d` (2027-01-01; `HANDOVER.md` §0 wins); `?feel=off` is the old controls, also frozen. Change either only on an explicit HUMAN instruction that names it. Read `docs/engineering/feel.md` first.

- The thumb says where, never how fast. Nothing may pass `PLAYER.speed * moveMult`.
- The Super's heading reads `RunStick.share`, the camera and the dash read `_moveTarget*`: check all three after a change to the stick.
- No `Math.random`, no Graphics redrawn per frame: painted frames change, nothing else.
- After a change: `node tests/smoke-feel.mjs`, look at `tests/shot-feel.mjs`, then `node tests/scope-ledger.mjs --pin`.
