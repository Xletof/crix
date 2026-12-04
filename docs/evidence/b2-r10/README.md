# B2-R10 — UNIFIED DISCHARGE & SESSION CLOSURE

**Status:** **HUMAN-APPROVED / FROZEN 🔒 (2026-12-04)**, not a default. One opt-in flag, `&b2ud=1` (with `&b2c=1`), run
over R9's `&b2tb=1&b2ti=1`; frozen as built at game code `feaca08`. Baseline: FRIX `d3925da` (Pages #326; R9 code
`a08a7c0`).

## The HUMAN verdict on R10 (verbatim, 2026-12-04)

> B2-R10 is APPROVED / FROZEN. The unified five-pellet discharge is the final accepted Super targeting design.
> Individually directed pellets remain permanently rejected. […] Preserve the entire approved B2 package. Approval
> does not authorize promotion to the production default. This closes B2 development. Do not propose further
> targeting refinements […].

- **B2 development is closed.** The approved B2 package: the R5 aura, the R6 physical impact, B2RE, `b2pf`, `b2fc`,
  R9's intent and R10's unified fan (`&b2aura=1&b2a=B2RE&b2pf=1&b2fc=1&b2tb=1&b2ti=1&b2ud=1` on the closure base).
- The verdict was recorded as documentation only; no suite was re-run for it. The evidence below stands at `feaca08`.

## The HUMAN verdict on R9 (verbatim)

> Bro I never wanted individually directed pellets this is so much waste and actually looks bad everytime I just
> couldn't notice in gameplay. I don't even like that it breaks the visuality of the super making it all different.
> I like everything else I approve.

- **Individually directed Super pellets are HUMAN-REJECTED.** That supersedes every earlier instruction about
  directed Super projectiles.
- **Where the error came from:** the mechanic came from a design-direction error in the briefs supplied by
  ChatGPT, which the iterative review accepted. It is not an implementation failure; Claude built it as specified.
  R7–R9 then spent rounds on its consequences: asymmetric trajectories, overlapping pellets, extreme angular
  redirection and lock-slot limits. R10 restores the unified fan rather than improving per-pellet targeting.
- **Everything else is approved** (per the B2-R10 brief): R9's directional intent and camera response, R8's
  cancellation fix, R7's visibility fix, alongside the frozen Electric Ascension, the R5 aura and the rest of the
  package. Recorded in HANDOVER §0 and CLAUDE.md.

## Playtest links

All three carry V2C, P1, P2-A3, B2-R4 (`b2=B&b2r=4&b2iso=1&b2c=1`), the aura, `b2pf=1`, `b2fc=1` and `b2a=B2RE`.

| Condition | What it is | Link |
|---|---|---|
| **R10** | R9's intent + the unified fan | https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1&b0=R10 |
| R9 (historical) | R9's intent + directed pellets | https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b0=R10R9 |
| Diagnostic | R10 + the pellet trajectory overlay | https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1&b2pd=2&b0=R10DIAG |

Deployed: `FRIX` at `5b7461b`, Pages run #327, success; the game code is `feaca08`. The Pages host can't be reached from the container. `smoke-b2r10` §0 boots these query strings and reads the modes they select.

## What R10 changes (`source.diff`: 2 files, +30 / -6)

- **`systems/b2Super.js`, the `_superBlast` wrapper:** with `b2ud` it returns into the shipped `_superBlast`
  before the `playerSuperBullets.fire` override that substituted lock bearings.
  - Every Super, tap or hold, is the shipped fan: -15 / -7.5 / 0 / +7.5 / +15° around the one committed heading,
    from the shared muzzle. The shipped pellet art, size, speed, range, damage, pierce and knockback are unchanged.
  - The ice-violet release flash (`coolFlash`) still wraps the blast.
- **R9's heading rule is untouched.** It now chooses one direction for the whole fan:
  - a tap aims at the nearest enemy;
  - a hold aims at the first lock;
  - a deliberate pivot, a drag or the mouse turns the fan;
  - incidental input is ignored and neutral keeps the aim;
  - the anchoring, the camera's response, the release commit, the wind-up and the cancellations are R9's.
- **Indicators:** the cone, the acquisition brackets, the lock diamonds with their violet core, the lock / release
  / drop pops, the impact ring and every lock sound stay. Under `b2ud` two marks are not drawn, because they read
  as one pellet per enemy:
  - the tether from the hero to each lock (on the hold and on the release);
  - the per-lock pips.
- **The five-lock cap** only limits how many marks are shown. It can't hold the fan back, because no slot assigns
  a pellet.
- `systems/debug.js`: the `b2ud` flag. With it absent every R9 line runs as before.

## The fan, measured (`targeting/`, tool `tools/ud.mjs`)

The B2-R9 matrix: 29 staged, killable scenarios through the real input paths (touch hold and drag, F, WASD, the
analog stick, the mouse), the same inputs tick for tick, R9 and R10 each in a fresh page. Launch offsets come from
the pellet diagnostic, recorded to 0.1°.

- **Every R10 cast, all 29: five pellets at exactly -15 / -7.5 / 0 / +7.5 / +15°, none directed.**
- **R9's intent is unchanged:** on every scenario the owner, the transitions and the committed heading are
  identical on R9 and R10.
- **The R9 column is identical to the published R9 matrix** (`docs/evidence/b2-r9/targeting/matrix.json`), so
  the historical flag behaves as before.
- **Effective damage over the 29 casts: R9 77118, R10 79622 (+3.25%); kills 137 → 146.** Nothing was compensated.
  - Gains, where R9 bunched pellets onto locks and left gaps:
    - T2 / T3a / T3b crowd holds: 6716 → 6930;
    - T13 weave and T14 wind-up swing: 6716 → 6900;
    - T4a strafing: 4590 → 6716.
  - Losses, where a directed pellet reached a target the fan misses: T10a moving targets 2240 → 1792, and T12
    retreat 6930 → 6746.
  - Everything else is equal.

| scenario | owner / heading | R9 launch offsets (directed) | R9 damage / kills | R10 damage / kills |
|---|---|---|---|---|
| T1 quick tap at the nearest (aligned line of 5) | tap / 0° | -15, -7.5, 0, 7.5, 15 (0) | 2240 / 5 | 2240 / 5 |
| T2 stationary hold, no adjustment (forward crowd of 12) | initial / 0° | -12.5, -10.3, 0, 0, 12.5 (4) | 6716 / 10 | 6930 / 12 |
| T3a hold + incidental stick drift (force 0.3, wandering ±90) | initial / -4° | -14.6, -11, -0.2, 0.6, 14.8 (5) | 6716 / 10 | 6930 / 12 |
| T3b hold + short side taps on the keys (6 ticks = 100 ms, then 10 neutral) | initial / -9° | -12.3, -8.5, 0, 1.7, 13.2 (4) | 6716 / 10 | 6930 / 12 |
| T4a strafing at +90 from before the press, through the hold (crowd ahead) | initial / -55° | -4.6, -1.2, 0.3, -2.8, -7.5 (5) | 4590 / 7 | 6716 / 10 |
| T4b strafing at +90 from before the press, a 2nd group along the strafe | initial / -90° | -15, 0, 0, 0, 15 (2) | 1344 / 3 | 1344 / 3 |
| T5a deliberate 45 deg stick pivot (1 ahead, 3 at +45) | pivot / 45° | -15, 0, 0, 0, 15 (2) | 1344 / 3 | 1344 / 3 |
| T5b deliberate 90 deg stick pivot (1 ahead, 3 at +90) | pivot / 90° | -15, 0, 0, 0, 15 (2) | 1344 / 3 | 1344 / 3 |
| T5c deliberate 180 deg stick pivot (1 ahead, 3 behind) | pivot / 180° | -15, 0, 0, 0, 15 (2) | 1344 / 3 | 1344 / 3 |
| T5d deliberate 90 deg pivot on the KEYS (F held + WASD) | pivot / 90° | -15, 0, 0, 0, 15 (2) | 1344 / 3 | 1344 / 3 |
| T5e deliberate 180 deg pivot on the KEYS (F held + WASD) | pivot / -163° | -15, -7.5, 2.5, 7.5, 12 (2) | 1344 / 3 | 1344 / 3 |
| T6 pivot to +90, then the stick back to neutral before the release | pivot / 90° | -15, 0, 0, 0, 15 (2) | 1344 / 3 | 1344 / 3 |
| T7a explicit drag to +90 while the stick retreats to -90 | explicit / 90° | -15, -7.5, 4.7, 4.2, 5.4 (3) | 1344 / 3 | 1344 / 3 |
| T7b drag to +90, the drag back to centre, then the stick at -90 | explicit / 90° | -15, 3.1, 2.4, 2.7, 15 (3) | 1344 / 3 | 1344 / 3 |
| T8 mouse aim at +90 while walking (WASD) to -90 | explicit / 90° | -15, -7.5, 3.5, 3.9, 4.5 (3) | 1344 / 3 | 1344 / 3 |
| T9 five slots filled ahead (a tight cluster), then a 90 deg pivot to 3 more | pivot / 90° | -15, -7.5, 0, 7.5, 15 (0) | 1344 / 3 | 1344 / 3 |
| T17a analog pivot 15 deg off a group at +90 (stick at +75), a long hold while walking | pivot / 143° | -15, -7.5, 0, 7.9, 15 (1) | 448 / 1 | 448 / 1 |
| T17b analog pivot 20 deg off a group behind (stick at 160), a long hold while walking | initial / -13° | -15, -7.5, -0.2, 7.5, 15 (1) | 448 / 1 | 448 / 1 |
| T18 pivot into a crowd of 12 at +90 (1 grunt ahead, nearest) | pivot / 90° | -15, -7.5, 0, 7.5, 15 (0) | 6034 / 10 | 6034 / 10 |
| T19 pivot to 3 grunts at +90 (-8, 0, +8 deg), the centre one killed before the release | pivot / 90° | -20.8, -7.5, 0, 7.5, 20.8 (2) | 1344 / 3 | 1344 / 3 |
| T10a moving targets (8 grunts at full speed), hold no input | initial / -10° | -15, -3.1, 0, 3.9, 17.6 (3) | 2240 / 5 | 1792 / 4 |
| T10b moving group at +90, stick pivot, wind-up while they move | pivot / 172° | -15, -7.5, 0, 7.5, 15 (0) | 896 / 2 | 896 / 2 |
| T11a close ring of 6 at 80 px, hold no input | initial / 0° | -15, -7.5, 0, 7.5, 15 (0) | 448 / 1 | 448 / 1 |
| T11b close ring of 6, analog stick turning a full circle | pivot / 176° | -15, -4, 0, 7.5, 15 (1) | 1344 / 3 | 1344 / 3 |
| T12 retreat: hold, then the stick straight away from the crowd (nothing behind) | initial / 5° | -8.5, -0.6, 0.1, 9, -9.1 (5) | 6930 / 12 | 6746 / 11 |
| T13 weave: hold, strafing +90 / -90 every 14 ticks (233 ms), nothing at the sides | initial / -12° | -8.2, -4.8, 3.7, 5.2, 16.3 (5) | 6716 / 10 | 6900 / 11 |
| T14 release, then the stick at 180 through the wind-up (forward crowd) | initial / 0° | -11, -9.2, 0, 0, 11 (4) | 6716 / 10 | 6900 / 11 |
| T15 wide group ±40 at 300 px, analog sweep -40..+40 | pivot / -15° | -15, -7.5, 0, 7.5, 15 (0) | 448 / 1 | 448 / 1 |
| T16 R7 row 8: a lock on the left (170 px), then the stick ahead to 3 grunts | pivot / 0° | -15, 0, 0, 0, 15 (2) | 1344 / 3 | 1344 / 3 |

## Matched films (`films/<id>/sheet.jpg`, `films/<id>-ov/sheet.jpg`; tool `tools/r10film.mjs`)

Rendered frames, the same inputs on both rows (R9 above, R10 below): late in the hold, the wind-up, and two flight
moments. The labels list each pellet's launch offset. `-ov` sheets add the diagnostic's trajectory overlay.

| film | R9 launch offsets | R10 launch offsets |
|---|---|---|
| `A1` a held cast at an aligned line of 5 | 0, 0, 0, 0, 0 (4 directed) | -15, -7.5, 0, 7.5, 15 |
| `T2` a stationary hold into a crowd of 12 | -12.5, -10.3, 0, 0, 12.5 (4 directed) | -15, -7.5, 0, 7.5, 15 |
| `T5b` a deliberate 90° stick pivot | -15, 0, 0, 0, 15 (2 directed) | -15, -7.5, 0, 7.5, 15 |
| `T5c` a deliberate 180° stick pivot | -15, 0, 0, 0, 15 (2 directed) | -15, -7.5, 0, 7.5, 15 |
| `T7a` an explicit drag while the stick retreats | -15, -7.5, 5.2, 4.6, 5.9 (3 directed) | -15, -7.5, 0, 7.5, 15 |
| `T8` mouse aim while walking away | -15, -7.5, 0, 4.1, 15 (1 directed) | -15, -7.5, 0, 7.5, 15 |
| `T19` a pivot whose anchor dies | -20.8, -7.5, 0, 7.5, 20.8 (2 directed) | -15, -7.5, 0, 7.5, 15 |

- **A1 (aligned line):** R9 aims all five pellets down the line (0 / 0 / 0 / 0 / 0), one stacked bolt. R10 fires the
  fan.
- **T2 (crowd):** R9 bunches four pellets onto locks and leaves a gap; R10 spreads evenly through the crowd.
- **T5b / T5c / T7a / T8 (pivots, drag, mouse):** the whole fan turns to the chosen heading and stays symmetrical.
  R9's pellets collapse onto the group or splay unevenly.
- **T19:** R9 throws its outer pellets to ±20.8° after a dead anchor; R10 keeps ±15°.
- In every hold frame R9 draws tethers from the hero to the locks; R10 draws the cone and the lock diamonds only.
- R10's offsets are the fixed fan in every film, as in the matrix.
- The films are rendered runs, and rendering consumes randomness, so enemies drift slightly and R9's directed bearings
  can differ by under a degree from the unrendered matrix (T7a, T8). Both rows of a film share the same inputs and
  rendering.

## Verification (`suites/`)

**`smoke-b2r10`: 57/57.** By section:
- §0 flags (6).
- §1 frozen audio (5): `B2RE` bit for bit at 44.1 and 48 kHz, every audio module byte-identical to `803155a`,
  and R10 / DIAG play `B2RE`.
- §2 parity (6): R10 and DIAG match R9 tick for tick in 3 seeded fights with Super taps and Broken Wings.
- §3 one fan (18): 16 staged scenarios, R9 vs R10. Each R10 cast is the fixed fan with R9's heading. A tap and a
  hold give the same geometry, and acquired targets never move a pellet.
- §4 ballistics (4): pierce and straight flight, range, walls, and Vader's catch, on held R10 casts.
- §5 indicators (2): no tether or pip under `b2ud` (R9 draws them); the same locks, lock sounds and cone.
- §6 cancellation (11): the R8 flows plus pause and death, on the R10 link.
- §7 restarts (1).
- §8 scope (4).

| suite | result |
|---|---|
| smoke-b2r10 | 57/57 |
| smoke-b2r9 | 65/65 |
| smoke-b2r8 | 64/65 in the chain: the float-residue check (`R7 vs R8 kits`, first 11 ms: −204.3 dB vs the R7-vs-R7 reference −217.3 dB; the check requires ≤ reference + 3 dB). Standalone rerun: **65/65** (`run-all-reruns/smoke-b2r8.txt`). Audio modules are byte-identical to `803155a` (`smoke-b2r10` §1). |
| smoke-b2r7 | 58/58 |
| smoke-b2r6 | 54/55: §4 needs `--old=<d3ecad6 build>`, not given in the chain (known; passed 3/3 against `d3ecad6` in R9) |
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
| smoke-fx-p2a3 | 85/85 |
| smoke-controls | PASS |
| smoke-restart | PASS (16 checks) |
| run-all | see below |

**46/52** under the R1 default (`run-all.txt`; R9 recorded 48/52). The R10 code runs only inside
`installB2Super`, which `b2Flagship` installs behind the B2 flags, so no run-all suite reaches it. Each failure was
re-run standalone and, where it failed again, on `d3925da` (the R9 deploy) from a worktree on :5174
(`run-all-reruns/`, `status.txt`):
- champion-placement, captain-closeout: inherited (R9's record; register #9).
- captain-step: **passes standalone** (24/24).
- nemesis: fails standalone **and on `d3925da`**, the same check ("VOLATILE damages the player who killed it up
  close"), failing in eleven earlier logs on older builds too.
- vanguard-front: failed standalone once, then passed 3/3 on HEAD. On `d3925da` it passed once, then failed 1 of 3
  with the same check (the opening lanes separating the pair). Intermittent on both builds.
- readability: HEAD failed 2 of 4 runs (standalone plus 3 repeats), `d3925da` 2 of 4, with different checks each time
  (two zones, planted wind-up, settle distance). Intermittent on both builds.
- deflect passed this time (it failed in R9's run).

## Harness timings (for the testing-infrastructure audit, HANDOVER register #30)

- The covering chain (17 suites plus the films, sequential): 08:49–10:32 by log times, about 1h43m. Slowest: smoke-b2r4 16m11s, smoke-b2r3 12m25s,
  smoke-b2r5 6m50s, smoke-b2r6 6m45s.
- `run-all`: 71m52s summed over 52 suites (R9: 68m48s). Slowest: champion-placement 462s, captain 248s, captain-state
  229s, harrower 216s, encdbg 207s, vanguard-screen 205s.
- Classification: about 45 min of standalone reruns and HEAD vs `d3925da` repeats for three intermittent suites.

## What R10 does not change

R9's heading rule and camera response, the wind-up, the cancellations, damage, speed, range, pierce, knockback,
the pellet count, the art, muzzle, flash and reactor, the audio, the economy, `b2pf` and `b2fc`. `smoke-b2r10` §8
checks that every frozen module is byte-identical to `d3925da`.

## Files

- `source.diff`: the whole source change.
- `tools/ud.mjs` (the matrix, from `b2-r9/tools/ti.mjs`), `tools/r10film.mjs` + `tools/tile.py` (matched frames).
- `targeting/matrix.json`, `matrix.log`; `suites/`; `run-all.txt`.
- `tests/smoke-b2r10.mjs`.
