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
