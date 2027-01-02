# G1: the Gunners and Riflemen that stood still when the player hid (`?gunners=g1`)

CANDIDATE, opt-in, 2027-01-02. Not approved; the plain link is unchanged. Code: `src/systems/gunnerRelease.js`. Test: `tests/smoke-gunners.mjs`.
Measuring: `tests/diag-gunners.mjs`. Play: https://xletof.github.io/crix/?gunners=g1

## The defect, confirmed at `9835ab3`

1. `_maybeFireAt` returns without a line before it counts `fireCd` down, so a line cut inside the 300 ms warning freezes the shot with `_warnFlashed` on.
2. `_tickSwarmLegs` reads both: under 160 ms left he stands, above that he crawls at 30%, until the player shows himself.
3. The second half is real too. The gun's glow runs on its own clock and is out 360 ms after the warning began; the shot is not. So the player who steps out
   is shot at with no warning on screen, 0 to 300 ms later: 398 of the 403 shots measured after a cut line were unlit.

## What changes in play

A line gone for 150 ms without a break ends the warning: the shot is dropped, the glow goes out, he walks on, and the next line starts a whole 300 ms warning.
A shorter gap is a flicker: every step and the shot are today's, and the glow waits with the shot, so it is lit when he fires.

Why 150 ms: of 470 cut warnings measured, 32 were gaps of 150 ms or less and 393 were longer than 300 ms. Hiding is long, a flicker is short, and little lies between.

## Measured

R0's six ordinary-progression cells, 3 seeds, 60 s each, two pilots, god mode, rules of R1 (`matrix.csv`). The fights part after the first dropped shot, so totals
compare tendencies, not the same events.

| | hiding pilot, today | with G1 | ordinary pilot, today | with G1 |
|---|---|---|---|---|
| longest standstill without a line | **52.2 s** | **3.0 s** | 3.5 s | 1.3 s |
| runs with one over 5 s (of 18) | 5 | 0 | 0 | 0 |
| shots | 2425 | 2542 | 2629 | 2696 |
| their hits on the player | 2229 | 2287 | 1997 | 2072 |
| shots after a cut line, and how many unlit | 175, 171 | 23, 1 | 228, 227 | 17, 0 |

The 3.0 s left is not the planted shot: an Elite Gunner against a crate (Hangar s10, seed 1001) whose legs keep choosing a step into it. Frozen v2.2, not touched.

## Found on the way, not touched

About one shot in eleven (465 of 5054 today, 499 of 5238 with G1) is fired after its glow went out because a HIT held it back (the stagger pauses the cooldown, not the
glow). No line was lost, so it is outside G1.
