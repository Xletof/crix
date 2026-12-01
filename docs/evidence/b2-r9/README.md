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

## Playtest links

Every link carries the closure base: V2C, P1, P2-A3, B2-R4 (`b2=B&b2r=4&b2iso=1&b2c=1`), the approved aura, the R7
visibility correction (`b2pf=1`), the R8 cancellation fix (`b2fc=1`) and the approved, frozen Electric Ascension
(`b2a=B2RE`).

| Condition | Targeting | Link |
|---|---|---|
| Control | historical unbounded | https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b0=R9CTL |
| R8 | bounded | https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b0=R9R8 |
| R9 | bounded + directional intent | https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b0=R9 |
| Diagnostic | R9 + the pellet lifecycle overlay | https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2pd=2&b0=R9DIAG |

Deployed: `FRIX` at `a08a7c0`, Pages run #325, success. The Pages host can't be reached from the container.
`smoke-b2r9` §0 boots these exact query strings and reads the modes they select. Every historical link still means
what it meant: without `b2ti` nothing of R9 runs.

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

## The targeting matrix (`targeting/`, tool `tools/ti.mjs`)

**Setup:**
- Identical staged, killable scenarios (sector 6, real hp), each condition in a fresh page, the same inputs tick for
  tick.
- The real input paths: the HUD Super button's own handlers (touch hold, drag, release), F (keyboard hold), WASD
  (8-way keys), the analog move stick (`Player.setMoveInput` with a real vector and force), and the mouse pointer.
- Headings are degrees relative to the first lock's direction at the press (0). The pivoted group sits at the
  scenario's angle.
- "served" = locks actionable at the launch (every lock in the original). "widest" = the widest pellet from the
  committed heading.
- The full table, with the cone at the release, the bearings, directed / fan pellets, kills, contacts and every
  transition, is in `targeting/balance.md` (JSON: `targeting/matrix.json`).

| scenario | original: heading / served / widest / damage | R8: heading / served / damage | R9: owner / heading / served / damage |
|---|---|---|---|
| T1 quick tap at the nearest (aligned line of 5) | 0° / 0 of 0 / 15° / 2240 | 0° / 0 of 0 / 2240 | tap / 0° / 0 of 0 / 2240 |
| T2 stationary hold, no adjustment (forward crowd of 12) | 0° / 5 of 5 / 12.5° / 6716 | 0° / 5 of 5 / 6716 | initial / 0° / 5 of 5 / 6716 |
| T3a hold + incidental stick drift (force 0.3, wandering ±90) | -4° / 1 of 1 / 15° / 6930 | -4° / 1 of 1 / 6930 | initial / -4° / 5 of 5 / 6716 |
| T3b hold + short side taps on the keys (6 ticks = 100 ms, then 10 neutral) | -9° / 1 of 1 / 15° / 6930 | -9° / 1 of 1 / 6930 | initial / -9° / 5 of 5 / 6716 |
| T4a strafing at +90 from before the press, through the hold (crowd ahead) | -55° / 1 of 1 / 15° / 6686 | -55° / 1 of 1 / 6686 | initial / -55° / 5 of 5 / 4590 |
| T4b strafing at +90 from before the press, a 2nd group along the strafe | -90° / 3 of 3 / 15° / 1344 | -90° / 3 of 3 / 1344 | initial / -90° / 3 of 3 / 1344 |
| T5a deliberate 45 deg stick pivot (1 ahead, 3 at +45) | -70° / 4 of 4 / 114.8° / 1792 | -70° / 1 of 4 / 448 | pivot / 45° / 3 of 4 / 1344 |
| T5b deliberate 90 deg stick pivot (1 ahead, 3 at +90) | -46° / 4 of 4 / 136° / 1792 | -46° / 1 of 4 / 448 | pivot / 90° / 3 of 4 / 1344 |
| T5c deliberate 180 deg stick pivot (1 ahead, 3 behind) | 0° / 4 of 4 / 180° / 1792 | 0° / 1 of 4 / 448 | pivot / 180° / 3 of 4 / 1344 |
| T5d deliberate 90 deg pivot on the KEYS (F held + WASD) | -45° / 4 of 4 / 134.9° / 1792 | -45° / 1 of 4 / 448 | pivot / 90° / 3 of 4 / 1344 |
| T5e deliberate 180 deg pivot on the KEYS (F held + WASD) | -8° / 4 of 4 / 152.6° / 1792 | -8° / 1 of 4 / 448 | pivot / -163° / 2 of 4 / 1344 |
| T6 pivot to +90, then the stick back to neutral before the release | -41° / 4 of 4 / 131.3° / 1792 | -41° / 1 of 4 / 448 | pivot / 90° / 3 of 4 / 1344 |
| T7a explicit drag to +90 while the stick retreats to -90 | 90° / 4 of 4 / 41.2° / 1792 | 90° / 3 of 4 / 1344 | explicit / 90° / 3 of 4 / 1344 |
| T7b drag to +90, the drag back to centre, then the stick at -90 | -90° / 4 of 4 / 177.6° / 1792 | -90° / 0 of 4 / 0 | explicit / 90° / 3 of 4 / 1344 |
| T8 mouse aim at +90 while walking (WASD) to -90 | 90° / 4 of 4 / 42.7° / 1792 | 90° / 3 of 4 / 1344 | explicit / 90° / 3 of 4 / 1344 |
| T9 five slots filled ahead (a tight cluster), then a 90 deg pivot to 3 more | -49° / 5 of 5 / 20.7° / 2240 | -49° / 5 of 5 / 2240 | pivot / 90° / 0 of 5 / 1344 |
| T17a analog pivot 15 deg off a group at +90 (stick at +75), a long hold while walking | -75° / 4 of 4 / 133.9° / 1792 | -75° / 1 of 4 / 448 | pivot / 143° / 1 of 4 / 448 |
| T17b analog pivot 20 deg off a group behind (stick at 160), a long hold while walking | -13° / 2 of 2 / 103.1° / 1344 | -13° / 1 of 2 / 448 | initial / -13° / 1 of 1 / 448 |
| T18 pivot into a crowd of 12 at +90 (1 grunt ahead, nearest) | -50° / 5 of 5 / 160.2° / 5302 | -50° / 1 of 5 / 448 | pivot / 90° / 1 of 5 / 6034 |
| T19 pivot to 3 grunts at +90 (-8, 0, +8 deg), the centre one killed before the release | -48° / 3 of 3 / 158.6° / 1792 | -48° / 1 of 3 / 896 | pivot / 90° / 2 of 3 / 1344 |
| T10a moving targets (8 grunts at full speed), hold no input | -10° / 5 of 5 / 28.3° / 2688 | -10° / 4 of 5 / 2240 | initial / -10° / 4 of 5 / 2240 |
| T10b moving group at +90, stick pivot, wind-up while they move | -46° / 4 of 4 / 169.9° / 1792 | -46° / 1 of 4 / 896 | pivot / 172° / 0 of 4 / 896 |
| T11a close ring of 6 at 80 px, hold no input | 0° / 1 of 1 / 15° / 448 | 0° / 1 of 1 / 448 | initial / 0° / 1 of 1 / 448 |
| T11b close ring of 6, analog stick turning a full circle | 62° / 3 of 3 / 110.2° / 2240 | 62° / 1 of 3 / 896 | pivot / 176° / 1 of 3 / 1344 |
| T12 retreat: hold, then the stick straight away from the crowd (nothing behind) | 5° / 1 of 1 / 15° / 6746 | 5° / 1 of 1 / 6746 | initial / 5° / 5 of 5 / 6930 |
| T13 weave: hold, strafing +90 / -90 every 14 ticks (233 ms), nothing at the sides | -12° / 1 of 1 / 15° / 6900 | -12° / 1 of 1 / 6900 | initial / -12° / 5 of 5 / 6716 |
| T14 release, then the stick at 180 through the wind-up (forward crowd) | 0° / 5 of 5 / 11° / 6716 | 0° / 5 of 5 / 6716 | initial / 0° / 5 of 5 / 6716 |
| T15 wide group ±40 at 300 px, analog sweep -40..+40 | -101° / 3 of 3 / 59.7° / 1344 | -101° / 2 of 3 / 1344 | pivot / -15° / 0 of 2 / 448 |
| T16 R7 row 8: a lock on the left (170 px), then the stick ahead to 3 grunts | -136° / 4 of 4 / 136° / 1792 | -136° / 1 of 4 / 448 | pivot / 0° / 3 of 4 / 1344 |

**Totals over all 29 scenarios** (`targeting/balance.md`):

| Condition | Damage | Kills | Widest pellet |
|---|---|---|---|
| original (unbounded) | 90110 | 166 | 180° |
| R8 bounded | 67336 | 119 | 20.7° |
| **R9 intent** | **77118** | **137** | **20.8°** |
| R9 variant: the stick steers the pivot (no anchor) | 73534 | 129 | 20.8° |
| R9 variant: no target gate | 61680 | 111 | 20.8° |

**What R9 restores:**
- **Every deliberate pivot fires where the player turned:** 45°, 90° and 180° on the stick, 90° and 180° on the
  keys, a pivot then neutral, and R7's row-8 case. Each serves 2–3 of 4 locks, 1344 damage, against R8's 448.
  That equals the explicit-drag result.
- **A pivot into a crowd fires into it:** T18, 6034 damage and 10 kills, against R8's 448 and the original's 5302.
- **A drag returned to centre keeps its aim:** T7b, 1344. R8 fell through to the stick and fired at empty floor (0).
- **A dead anchor keeps the aim on the survivors:** T19, 1344, against R8's 896.
- **Incidental input and strafing don't move the aim:** T3a, T3b, T4a, T4b, T12, T13.
  - R8's cone drifted to the stick and held 1 lock. R9's stays on the fight and holds 5.
- **Nothing flies backwards or wide:** the widest pellet in any R9 cast is 20.8°, and five pellets always spawn.

**Where R9 is not better, stated plainly:**
- **T9, slots full before the pivot: 1344, against R8's 2240.**
  - Five old locks fill every slot before the pivot. No slot frees for the new group, so it gets the plain fan
    (3 kills).
  - R8 fired at the five old locks. That is the contract ("the newly intended group"), but it costs damage.
  - The slot saturation is **reproduced and reported**. No lock-replacement system was added.
- **T15, sweeping across a wide group while walking into it: 448, against R8's 1344.**
  - The stick walks the hero about 300 px into the line during the sweep, and every bearing swings.
  - R9 stays on one anchor, and the hero walks past it.
- **T17a / T17b, a thumb 15–20° off the group, a long walking hold: 448, equal to R8.**
  - At 15° off, the pivot takes the group's bearing (92°, not the stick's 75°), but the hero then walks past the
    anchor.
  - At 20° off while walking away from the group, the group leaves the 22° gate before 160 ms. R9 keeps the
    initial aim; without the gate it fires at empty floor (0).
- **Holds that keep the initial aim (T3a, T3b, T4a, T13) do slightly less damage than R8:** 6716 against
  6900–6930, and 4590 against 6686 when strafing in.
  - R8's cone wandered off with the stick, so it held a single lock and its fan cut through the crowd.
  - R9's cone stays on the fight and gathers five locks, which concentrate the pellets on them.
  - That is how locks behave (R7/R8), not the heading rule.
- **T10b, a moving group: 896, equal to R8.** The pivot tracks the group, but at the launch none of the locks
  remain in the sector.

**The variants not shipped** (same matrix, `R9NA` / `R9NG` columns):
- **Stick-steered pivot (no anchor):** 0 damage on the 180° key pivot, the ring sweep and the 15°-off thumb. The
  raw stick direction drifts off the group while the hero walks.
- **No target gate:** retreating (T12) and weaving (T13) fire the Super at empty floor (0 damage each).
- **Re-anchoring a dead anchor to a neighbour:** T19 drops from 1344 to 896, because the whole fan shifts off the
  survivors.

**Thresholds** (`targeting/sweep-*.log`):
- `pivotMs` 120 / 160 / 240 and `pivotForce` 0.35 / 0.5 / 0.7 change nothing in the incidental, weave and pivot
  cases.
- 240 ms helps the ring sweep slightly; 120 ms adds a lock in T15.
- The defaults are 160 ms (the tap window) and 0.5.

**With `b2ti` absent nothing changed** (`targeting/xbuild-f5f2213.*`): the original and R8 columns of all 29
scenarios, 58 casts, are identical on every field to the same casts on `f5f2213` (the R8 build, served from its own
worktree).

**The matrix is the current code** (`targeting/spot-head.json`). It was recorded before the last src commit
(`6418671`), which only adds two read-only test lines (`drawView`). T5b, T7b, T9 and T18 were re-run at HEAD on a
fresh dev server, on original / R8 / R9: all 12 casts are identical to the published ones on every field.

## Matched films (`films/<id>/sheet.jpg`, tool `tools/r9film.mjs`)

Rendered frames, the same inputs on each condition. Rows: original, R8, R9. Columns: late in the hold (the cone and
the locks), the wind-up, and the pellets in flight.
- `T5b` (90° stick pivot): the original and R8 fire right, at the first lock. R9 fires into the cone.
- `T18` (pivot into a crowd): R8 fires at the lone grunt. R9 fires into the crowd (a ×10 combo).
- `T12` (retreat), `T17a` (15° off), `T19` (dead anchor), `T2` (plain hold, all three identical).
- `T7b` (drag to +90, back to centre, then the stick at -90): the original fires everywhere (176.6°). R8 follows
  the stick and serves 0 of 4. R9 keeps the drag (explicit) and serves 3 of 4.
  - The R9 row is framed on another part of the arena. The hero stands on the same spot in all three rows
    (`films/T7b/positions.txt`: 1102, 417 at the hold).
  - Only the camera scroll differs (547 against 814). CameraDirector is frozen and unchanged: it leads along the
    Super heading, as it did in R8, and under `b2ti` that heading is the kept drag direction.

## The frozen audio (`smoke-b2r9` §1, §2)

R9 touches no audio. Electric Ascension is HUMAN-PASS / FROZEN.
- `B2RE` renders bit for bit as approved, at 44.1 kHz and at 48 kHz: the wind-up rush, event L / R, the three
  impacts and the ascension stems, 6 of 6 identical at each rate.
- Every audio module is byte-identical to `803155a`, the build the HUMAN approved: the Super kit, its worker, the
  kit factory, the rifle voice, the rifle presentation, the routing and SFX.
- The R9 and DIAG links play `B2RE`, rendered by the worker.
- Three 1500-tick fights (MIXED s6, SWARM TIDE, MIXED s6 with god mode off), each with four Super taps and a
  Broken Wings chain: the R9 and DIAG links match the R8 link tick for tick (rounds, Supers, kills, draws, events).
  A tap owns no heading, so a tap fight cannot differ.

## Cancellation (`cancel/fc9.*`, tool `tools/fc9.mjs`)

R8's 22-flow cancellation matrix (real touch, focus and visibility events through the HUD Super button), run on
the R8 link and the R9 link.
- **All 22 flows are identical on every field:** casts, blasts, denials, the charge after, phase, locks, aiming,
  dead press, button held, cancel reasons, stale releases, voice counts and page errors (none).
- Every stale release still never casts: blur, blur + move, blur + drag, hidden page, touchcancel, suppression,
  death and blur with a move-stick finger each give 0 casts with the charge kept (4).
- A new tap or hold after a cancel casts once. Pause / resume, restart and quit-to-title during a hold behave as
  on R8.
- `smoke-b2r9` §5 repeats this on the R9 link with a deliberate two-finger joystick pivot cancelled by a blur.
  The intent state clears on every cancel.

## Regression suites (`suites/`)

| suite | result |
|---|---|
| smoke-b2r9 (this rig) | 65/65 (re-run at HEAD on a freshly started dev server) |
| smoke-b2r8 | 65/65 |
| smoke-b2r7 | 58/58 |
| smoke-b2r6 | 54/55 in the covering run; the one failure is §4 run without `--old`. §4 against the `d3ecad6` build: 3/3 (`smoke-b2r6-s4-vs-d3ecad6.txt`) |
| smoke-b2r5 | 63/63 |
| smoke-b2r4 | 97/97 |
| smoke-b2r3 | 81/81 |
| smoke-b2r2 | 62/62 |
| smoke-b2r | 38/38 |
| smoke-b2t | 37/37 |
| smoke-b2c | 42/42 |
| smoke-b2 | 76/76 |
| smoke-b1 | 63/63 |
| smoke-b0 | 37/37 |
| smoke-fx-p2a3 | 84/85 in the covering run (§7 SWARM TIDE production BC vs P2-A2, first divergent tick 1280); §7 standalone: 12/12 (`smoke-fx-p2a3-s7-standalone.txt`) |
| smoke-controls | PASS |
| smoke-restart | PASS, 16 checks |
| run-all | 48/52, NOT green, none new (R8: 47/52). Fails: champion-placement and captain-closeout (inherited, the same on `f5f2213`); deflect and nemesis (pass standalone). `run-all.txt`, `run-all-reruns/README.md` |

**Harness notes:**
- **Tick 1280 recurred.** The fx-p2a3 SWARM TIDE replay diverged at tick 1280 once, in the covering run. That is
  the same fight and tick as register #10, P2-A3, and it passed 12/12 standalone.
  - The fight sets no `b2` flag, so no R9 code runs in it. The cause is still unknown, and it stays an
    unconfirmed harness flake. This recurrence was not captured with per-tick state.
- **Tick 741** (the `b2c=1` fight's banner a tick late, first in REACTOR OVERLOAD; last in R8's covering pass, `smoke-b2r7` condition C, with film captures beside it): not observed this round.
  `smoke-b2r7` passed 58/58 in the covering run. It is neither resolved nor shown to be inherited.

## Recommendation for closing B2

**Close B2 on the R9 link,** if the HUMAN's handset play agrees.
- It keeps everything R8 got right: the ±22° bound, no backward or wide pellets, five pellets, the lock feedback,
  the cancellation fix and the frozen audio.
- It restores what R8's bound took from deliberate pivots. Staged pivots go from 448 to 1344, a pivot into a
  crowd from 448 to 6034, and a drag back to centre from 0 to 1344.
- Incidental input and strafing keep the aim.

**What to feel for on the handset:**
- Hold the Super, turn the stick firmly toward another group for a moment, and release. The cone should swing to
  that group and stay on it when the thumb returns to neutral.
- Strafe or nudge the stick while holding. The aim should stay on the fight.
- Drag the Super button toward a group, then drag back to centre. The drag's aim should hold.
- **The camera (frozen, code unchanged) leads along the Super heading during a hold, as on R8.** Under R9 that
  heading is the intent heading, so the framing during a hold follows the kept or pivoted aim. In T7b it sits about
  270 px from where R8 puts it. Your R9 verdict covers that framing too.
- The trade: after a pivot the cone sits on an enemy, not under the thumb. Small stick moves inside the cone don't
  steer it, and a pivot toward empty floor does nothing.

**If R9's anchoring feels sticky** (the walking sweep in T15 is the weak case), R8 is the fallback: bounded, with
the first-lock heading. The control link is historical only.

**Known, not fixed:** five old locks fill every slot before a pivot, so the new group gets only the plain fan (T9).
The matrix reproduces it. A lock-replacement rule is a design question for the HUMAN, and no system was added.

## The complete recommended closure configuration

```
?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1
```

| flag | what it is | status |
|---|---|---|
| `visualPilot=v2c` | Visual Identity V2C | HUMAN-frozen |
| `polish=p1` | P1 combat polish | HUMAN-frozen |
| `fxPilot=p2a3` | P2-A3 weapon presentation | HUMAN-frozen |
| `b2=B` | the B2-B weapon and economy | B2 package |
| `b2r=4` | the B2-R4 wind-up hold, red fireball, armour shield | B2 package |
| `b2iso=1` | audio-RNG isolation | B2 package |
| `b2c=1` | hold-to-acquire Super on release | B2 package |
| `b2aura=1` | B2-R5 enchanted shield aura | HUMAN-frozen |
| `b2pf=1` | R7 pellet visibility (depth) | in every candidate |
| `b2fc=1` | R8 cancellation fix | in every candidate |
| `b2a=B2RE` | Electric Ascension Super audio | HUMAN-frozen |
| `b2tb=1` | R8 bounded targeting | direction HUMAN-approved |
| `b2ti=1` | R9 directional intent | awaiting the HUMAN verdict |

`b0=` is only a telemetry label, and `b2pd=` is the diagnostic overlay; neither belongs in the closure.
- Nothing here is frozen by this round or made a default.
- Promoting the package to the default is a separate HUMAN decision. So is the B2 closure itself.

**For the explosive shotgun:**
- `systems/b2Super.js` now exposes one heading (`intentHeading`, `intentView()`). A next weapon can aim from it
  instead of re-deriving direction.
- The slot-saturation question above should be settled before another lock-based weapon builds on the same slots.

## Files

- `src/systems/b2Super.js`: the intent branch (`intentStep`, `intentHeading`, `enemyNear`), its knobs in
  `B2C_SUPER`, the resets in `begin` / `cancel` / `commit`, and read-only `intentView()` / `drawView()` for tests.
  With `&b2ti` absent every R8 line runs as before.
- `src/systems/debug.js`: the `b2ti` flag.
- `tests/smoke-b2r9.mjs`: the suite.
- `tools/`: `ti.mjs` (the matrix), `ti-lib.mjs` (its scenarios and page library), `r9film.mjs` + `tile.py` (matched
  frames).
