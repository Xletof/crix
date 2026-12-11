# Design doctrine

How gameplay and visual changes get decided. This file holds working rules that hold across systems, not the status
of any one system (that lives in `HANDOVER.md` §0).

## Requirements, interpretations and new mechanics

Recorded 2026-12-02, after the HUMAN rejected individually directed Super pellets (B2-R10).

- **Keep explicit HUMAN requirements separate from agent interpretations.** A brief may mix the HUMAN's words with
  an agent's (or another assistant's) reading of them. Label which is which, quote the HUMAN verbatim, and treat
  the interpretation as a proposal until the HUMAN confirms it.
- **A new gameplay mechanic needs explicit authorization.** A refinement of an approved system may not add a
  mechanic the HUMAN never asked for. Per-pellet target assignment on the Super was one such mechanic. It came in
  through the briefs, and the HUMAN later said they never wanted it.
- **Preserve signature geometry and behaviour, not only the artwork.** The Super's identity is its symmetrical
  five-pellet fan as well as its pellet art. Moving a single pellet off the fan changes the weapon, even when every
  sprite is untouched.
- **When repeated refinements fix consequences of the same mechanic, reassess the mechanic.** R7 to R9 each
  addressed something directed pellets caused: asymmetric trajectories, overlapping pellets, extreme redirection
  and lock-slot limits. A chain like that is a signal to ask the HUMAN whether the mechanic belongs, before
  polishing it again.
- **Automated correctness is not creative correctness.** Tests, matrices and damage totals show that a mechanic
  works as specified. They cannot show that it is wanted. Only a HUMAN handset verdict approves a gameplay or
  visual system.

## Outcome-driven method — ADOPTED 2026-12-11

**Status: adopted by the HUMAN (EFI-2 brief §12), as proposed by the Engineering Foundation Initiative on
2026-12-10.** It adds to the rules above and replaces none of them. The Dec 2 rules, every HUMAN approval and freeze
rule in `CLAUDE.md`, and the rule that only a HUMAN handset verdict approves a gameplay or visual system stand as
written. Where a principle below seems to conflict with one of those rules, the rule wins.

- **Define the goal beyond the task.** Name the outcome a task serves before choosing its method. For a
  performance task that is a smoother game on the HUMAN's phones, not "fewer uploads per frame". Report outputs
  as outputs, and never present them as the outcome. The outcome can only be measured on the handset.
- **Identify the key decisions early.** List the few choices that would be expensive to reverse (a default, a
  frozen system, an engine-level change, a release gate). Spend the evidence there, and decide the rest by
  convention.
- **Use the methods of the relevant experts.** Examples: deterministic replay and judge-based equivalence from
  compiler and renderer testing; mutation testing to prove a check can fail; GC-trace allocation accounting from
  runtime engineering; test-impact analysis from large CI systems.
- **Seek independent disproof.** Every equivalence claim needs a second, independent judge. Every judge needs a
  mutant it must reject. Test the instrument before trusting its verdict: in this initiative the pixel judge
  itself turned out to vary between runs of one build.
- **Borrow from other disciplines when the local toolbox is thin.** Examples: a ledger with closed periods (from
  accounting) for scope claims that must stay true; memoising the pure part of a computation and re-executing the
  impure part (from compilers) for the Graphics cache.
- **Grant autonomy within boundaries, and state the boundaries.** A brief that names what may not change (frozen
  systems, defaults, the player's experience) can safely leave the method open. Work stops at those boundaries,
  never past them.
- **Challenge the premise, with evidence.** When a measurement surprises, first ask whether the measurement is
  right: an isolation cell may not be the same fight, and a stepped harness may run a wall-clock tween. Correct
  the interpretation beside the original evidence. Never edit the evidence itself.
- **Optimise for outcomes, not activity.** A smaller verified change beats a larger unverified one. A proposal
  that waits for the HUMAN beats an integration that pre-empts them. Name what was not achieved as plainly as
  what was.
- **The HUMAN owns the player experience.** Autonomy covers method: instruments, tests, internal architecture and
  lossless optimisation. What the player sees, hears and feels is decided by the HUMAN on the handset. Agreement
  between agents, reviewers or judges is evidence about correctness, never approval of the experience.
