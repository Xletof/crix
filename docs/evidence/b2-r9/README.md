# B2-R9 — DIRECTIONAL INTENT & FINAL CLOSURE

**Status:** HUMAN-authorized final B2 closure candidate, 2026-12-01. One narrow opt-in refinement of the R8 bounded
targeting: `&b2ti=1` (with `&b2tb=1&b2c=1`). **Not approved, not frozen, not a default.** Baseline: FRIX `f5f2213`
(Pages #324; game code unchanged since `803155a`).

## The HUMAN verdict on R8 (verbatim)

> I approve the sound it is very good. Violin has definitely fully disappeared. I'm happy my interpretation and
> mimicking was helpful :D. Bounded targeting is good but I approve your take.

- **Electric Ascension (`&b2a=B2RE`) is HUMAN-PASS / FROZEN.** The Super audio cycle is closed. Recorded in
  HANDOVER §0 and CLAUDE.md. R9 changes no audio: see "The frozen audio" below.
- **Bounded targeting: the direction is approved**, and the HUMAN agreed with the proposed heading refinement.
  That refinement is R9.

PLAYTEST_LINKS

## The defect R9 fixes

R8 drew the cone (and acquired locks) along the move direction, but an un-aimed hold still fired at its first lock.
So a stick pivot filled the cone with locks that the bound then refused: the cone, the locks and the discharge
pointed three different ways. In R8's own staged pivots the Super lost 75% of its damage this way.

## The input contract, as built (`systems/b2Super.js`, "B2-R9")

One function, `intentHeading()`, gives the heading. The cone, the acquisition, the actionable / remembered split,
the release and (through the committed angle) the launch all read it. Who owns it on a hold:

| Owner | Becomes owner when | Heading | Leaves when |
|---|---|---|---|
| **explicit** | a Super-button drag (force > 0.05, the button's own deadzone first), or a keyboard hold whose mouse moved `mouseMovePx` (24 px) | the drag's or the mouse's own direction | never during that hold; a drag back to centre keeps its last direction; movement never takes it back |
| **pivot** | a DELIBERATE move: see the test below | the bearing of the **anchor**: the eligible enemy nearest the stick inside the new cone, tracked live | another deliberate move passes the test (a new anchor); an explicit aim |
| **initial** | the press (every hold starts here) | the first lock, else the nearest enemy (R8's rule, unchanged) | a deliberate pivot; an explicit aim |

A **quick tap** (released inside `tapMs`, 160 ms) is unchanged: the shipped fan at the nearest enemy.

**The deliberate-pivot test** (all of it, every frame, from the hero's live movement vector):
1. **Full enough:** the stick at `pivotForce` (0.5) of full speed or more, measured against the hero's live speed
   (a slow does not move the threshold). Below it: incidental drift, ignored. Keys are always full.
2. **Out of the cone:** more than `coneDeg` (22°) from the current heading. Inside the cone the heading already
   covers it.
3. **Held:** in one direction (within 22° of where the departure started) for `pivotMs` (160 ms, the tap window).
4. **Toward an enemy:** an eligible enemy inside the 22° cone around the stick direction (`pivotNeedsTarget`).
   This is presence, not a lock: no dwell, and it works with all five lock slots full.
5. **Not a spent direction:** the stick direction must differ by more than 22° from one already spent. Spent: the
   locomotion running when the press began (strafing into a hold), a direction the cone already covered, and the
   direction that made the last pivot (so walking it does not re-pivot as the anchor's bearing drifts). The stick at
   neutral clears it.

**Transition rules:**
- `initial → pivot`, `pivot → pivot` (a new anchor): the test above.
- `initial | pivot → explicit`: any drag or deliberate mouse. One way for the hold.
- The stick back to neutral: nothing changes. The last heading stays (no snap back to the first lock).
- **The anchor dies or leaves reach:** its last bearing holds (`pivotReanchor` 0). Re-anchoring to a neighbour was
  measured and shifted the whole fan off the group (below).
- **The release** commits the owner's heading at that instant. The wind-up keeps it: the launch fires the committed
  angle, and only re-checks which locks are still actionable from the hero's live position (R8's rule, unchanged).
  Movement or another input during the wind-up changes nothing.
- A cancel (focus loss, hidden page, touchcancel, suppression, pause, death, the meter) clears every intent field.
  The next hold starts at `initial`.

**Unchanged from R8:** the ±22° bound (`sectorDeg`), the five-pellet 30° fan, a directed lock taking its nearest fan
slot, unused slots flying the fan, damage, speed, range, pierce, knockback, economy, the wind-up, the art, the camera
code, the `b2pf` depth sort and the `b2fc` cancellation fix.

**The camera feed:** a touch hold feeds `superAim` to the frozen camera, as R8 did. Under R9 that value is the
authoritative heading, so the camera's lead follows the cone. The camera code is untouched.

**The trade, stated plainly:**
- After a pivot the cone points at an enemy, not at the stick. Moving the stick inside the cone does not steer it.
  A new direction needs more than 22° and 160 ms toward an enemy.
- A pivot toward empty floor does nothing: the Super keeps its aim on the fight.
- The brief says not to require a new **acquisition** for every adjustment. R9 requires none: the gate is presence
  inside the cone, not a lock. But it does require an enemy to be there.

MATRIX

## Files

- `src/systems/b2Super.js`: the intent branch (`intentStep`, `intentHeading`, `enemyNear`), its knobs in
  `B2C_SUPER`, the resets in `begin` / `cancel` / `commit`, and read-only `intentView()` / `drawView()` for tests.
  With `&b2ti` absent every R8 line runs as before.
- `src/systems/debug.js`: the `b2ti` flag.
- `tests/smoke-b2r9.mjs`: the suite.
- `tools/`: `ti.mjs` (the matrix), `ti-lib.mjs` (its scenarios and page library), `r9film.mjs` + `tile.py` (matched
  frames).
