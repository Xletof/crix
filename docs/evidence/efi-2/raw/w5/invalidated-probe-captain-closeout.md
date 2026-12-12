# An invalidated experiment: the captain-closeout damage-tick probe (EFI-2 W5, 2026-12-11)

**What happened.** To find why `smoke-captain-closeout`'s damage-tick check read `removed: 0`, a raw Playwright
probe was pointed at `http://localhost:5173/` without the W0 identity check. At that moment the suite A/B job
(`tests/exp/suite-mutant.mjs`) was serving the **`nade-tick-half` mutant** on :5173. The probe reported the tick
reaching `Player.damage` as **23** against an authored 46, which looked like a hidden damage scaler.

**Why it is invalid.** The server's identity was never checked. 23 = 46 × 0.5 is exactly the mutant's patch.

**The valid rerun.** The same probe on its own in-process dev server (port 4399), identity-checked before and after
(`requireIdentity`, src `d39adb21892b`, fresh):

```
{"hp0":0,"hp1":0,"dmg":46,"cfg":46,"log":[{"a":46,"alive":true,"god":false,"dash":false,"meleeT":0,"sh":0,"hp":0,
 "hpMax":1000},{"after":0,"sh":0}],"sameScenePlayer":true}
```

The tick delivers the authored 46. The player is already dead (`hp 0`) when the check runs: the page's injected
Captain has killed him, and the check sets `alive = true` without restoring hp, so `max(0, 0 - 46)` removes nothing.
That is the cause of the inherited failure (fails on `feaca08` too). The repair puts the player at a known state
(full hp, no shield, no i-frames) before the tick.

**Lesson (now a rule in `docs/engineering/testing.md`).** A probe is an experiment: it goes through
`startDevServer` / `openBuild` and `requireIdentity`, never a bare port.
