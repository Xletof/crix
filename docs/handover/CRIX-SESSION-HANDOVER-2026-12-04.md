# CRIX / FRIX — session handover, 2026-12-04

Closes the B2 flagship-weapon cycle (B0 instrument through B2-R10 unified discharge). Next focus: **B2
unified-discharge acceptance gate; then mobile performance diagnosis and optimization on iPhone 12 and Samsung
Galaxy A08; preserve approved B2; testing-infrastructure audit (register #30) as supporting work; B3 deferred.**
`HANDOVER.md` §0 stays the single source of truth for status; this file records the closure and the next
session's boundaries. Trust `git` over any hash here.

> **Addendum (2026-12-04, next session):** the HUMAN approved B2-R10. `&b2ud=1` is HUMAN-APPROVED / FROZEN 🔒 as the
> final Super targeting design; B2 development is closed; promotion to the default is not authorized. §0 records it.
> The "CANDIDATE — AWAITING HUMAN" rows below are historical.

## 1. Repository state (verified 2026-12-04T11:39Z)

| ref | commit | note |
|---|---|---|
| session branch `claude/exciting-albattani-pkmdra` | `7239efb` | this handover's commit follows it |
| canonical dev `claude/relaxed-faraday-swav9o` | `1f0230c` → this handover's commit | 187 commits behind HEAD and an ancestor of it; fast-forwarded with this handover |
| `FRIX` (Pages, live build) | `7239efb` | Pages run #329 (`deploy.yml`) success |

Undeployed build inputs on HEAD: none (`FRIX` lacks only this handover). Uncommitted work: none.
Note: a fresh container's clone was shallow (50 commits), which made the ancestry check report a false
divergence; `git fetch --unshallow origin` cleared it.

## 2. Completed this session (`1f0230c..7239efb`)

Status per §0 "Fresh session?" and the B2 entries in CURRENT STATUS; evidence under `docs/evidence/`.

- B0 combat telemetry `?b0=<label>` — VALIDATED — NOT APPROVED (an instrument) — `b0-combat-baseline/`.
- B1 `?b1=G|M|S` — played, NOT approved — `b1-combat-experiments/`.
- B2-1 `?b2=A|B` — HUMAN-ACCEPTED — NOT FROZEN: B2-B the preferred balance (§0) — `b2-flagship/`.
- B2 closure, TEMPER, REACTOR OVERLOAD, B2-R2…R4 — superseded steps toward the current package
  (`b2-closure/`, `b2-r2/`…`b2-r4/`).
- B2-R5 aura `&b2aura=1` — HUMAN-APPROVED / FROZEN 🔒 (CLAUDE.md, 2026-11-20) — `b2-r5/`.
- B2-R6 Reactor Thunder physical impact `&b2a=B2RT` — HUMAN-APPROVED / FROZEN 🔒 (2026-11-30) — `b2-r6/`.
- B2-R7 pellet visibility fix `&b2pf=1` — HUMAN-APPROVED / FROZEN 🔒 (2026-12-02 verdict) — `b2-r7/`.
- B2-R8 Electric Ascension `&b2a=B2RE` (at `803155a`) — HUMAN-APPROVED / FROZEN 🔒 (2026-12-01); cancellation
  fix `&b2fc=1` — HUMAN-APPROVED / FROZEN 🔒 (2026-12-02) — `b2-r8/`.
- B2-R9 directional intent `&b2tb=1&b2ti=1` — HUMAN-APPROVED / FROZEN 🔒 (2026-12-02); its individually directed
  pellets REJECTED — `b2-r9/`.
- B2-R10 unified discharge `&b2ud=1` — CANDIDATE — AWAITING HUMAN — code `feaca08`, closure `5b7461b`…`7239efb` —
  `b2-r10/README.md`.
- Recorded, not implemented: next-focus block (§0 "NEXT SESSION FOCUS — MOBILE PERFORMANCE"), register #30,
  `docs/engineering/design-doctrine.md`.

## 3. Latest HUMAN decisions

> "Bro I never wanted individually directed pellets … I like everything else I approve." — 2026-12-02 — rejected
> directed pellets; approved R9's intent, R8's cancellation fix, R7's visibility fix (CLAUDE.md, §0).

> "our next target is optimizing performance because on my iPhone 12 and my Samsung Galaxy A08 the performance is
> not good like earlier builds." — 2026-12-02 — sets the next target; B3 deferred.

> "Our iteration cycles are becoming prohibitively expensive … Do not weaken tests, change gameplay, silently skip
> failures or implement a testing overhaul in this session." — 2026-12-02 — register #30, audit only.

Older verdicts: §0 and `docs/handover/CRIX-SESSION-HANDOVER-2026-11-09.md`.

## 4. Boundaries

| item | flag / where | status | authority |
|---|---|---|---|
| Unified fan | `&b2ud=1`, `src/systems/b2Super.js` | CANDIDATE — AWAITING HUMAN | none yet |
| Approved B2 package (aura, B2RT impact, B2RE, b2pf, b2fc, R9 intent) | `&b2aura=1 &b2a=B2RE &b2pf=1 &b2fc=1 &b2tb=1&b2ti=1` | HUMAN-APPROVED / FROZEN 🔒 | CLAUDE.md "Human gates"; 2026-12-02 quote above |
| Individually directed Super pellets | (R9 without `b2ud`) | REJECTED — do not reintroduce | 2026-12-02 quote |
| R1 production default | no flags | HUMAN-APPROVED / FROZEN 🔒; changing it is its own HUMAN decision | CLAUDE.md |
| Mobile performance work | — | next target (quote §3); concrete scope NOT yet briefed | 2026-12-02 quote |
| Testing-infrastructure audit | register #30 | DEFERRED — supporting task, audit only | 2026-12-02 quote |
| B3 explosive shotgun | — | DEFERRED / NOT AUTHORIZED | §0 next-focus block |

## 5. Play it

- R1 (production, no flags): https://xletof.github.io/crix/
- R10 candidate: https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1&b0=R10
- R9 (historical): same base with `&b2tb=1&b2ti=1&b0=R10R9`; diagnostic: add `&b2pd=2` to the R10 link.

## 6. Defects and blockers

- `run-all` 46/52 at game code `feaca08` (`docs/evidence/b2-r10/run-all.txt`, classification in its README):
  champion-placement and captain-closeout inherited (register #9); nemesis, vanguard-front, readability
  intermittent on HEAD and on `d3925da`; captain-step passes standalone.
- Register #10 (seeded-replay divergences, ticks 741 / 1280) unresolved.
- smoke-b2r8 float-floor flake (64/65 in chain, 65/65 standalone) — `tests/README.md`, B2-R8 rig.
- Register #30: test iteration cost (covering ~1h43m + run-all 71m52s in R10).

## 7. Next session — B2 acceptance gate, then mobile performance

- **Authorized scope:** the HUMAN named the target: "our next target is optimizing performance because on my
  iPhone 12 and my Samsung Galaxy A08 the performance is not good like earlier builds." Concrete scope (which
  build, which measurements, what may change) is *not yet stated; the HUMAN's brief at session start defines it.*
- **Open HUMAN questions:** the B2-R10 handset verdict (`&b2ud=1`). No handset FPS figure, regression commit or
  root cause is known; none may be assumed.
- **Read first, in order:** this file; `HANDOVER.md` §0 "NEXT SESSION FOCUS — MOBILE PERFORMANCE", CURRENT STATUS
  and register (#30); `docs/evidence/b0-combat-baseline/README.md` (handset recorder); `docs/engineering/testing.md`
  (harness limits); `docs/evidence/b2-flagship/README.md` (last relative perf capture).
- **Guarding tests:** `tests/smoke-b2r10.mjs` 57/57 and the B2 covering suites (`docs/evidence/b2-r10/README.md`
  table) at game code `feaca08`; perf rigs `tests/diag-*-perf.mjs` (container-relative only).
- **Suggested skills:** none.
- **NOT authorized:** promoting R10 or any B2 flag to the default; changing how an approved system looks, sounds or
  plays for performance without the HUMAN; B3; implementing the test overhaul; plus every frozen system, flipping
  any default, force-pushing or moving `FRIX` without a finished change.
- **Unfinished / uncommitted work:** none.

## Bootstrap — paste into a new Claude Code session

```text
You are continuing CRIX / FRIX (repo Xletof/crix; canonical dev branch
claude/relaxed-faraday-swav9o; Pages deploys only from FRIX → https://xletof.github.io/crix/).

1. git fetch origin claude/relaxed-faraday-swav9o FRIX (if the clone is shallow,
   git fetch --unshallow origin first). Your branch must contain
   origin/claude/relaxed-faraday-swav9o (this handover's commit or later): if
   `git merge-base --is-ancestor origin/claude/relaxed-faraday-swav9o HEAD` fails,
   run `git merge --ff-only origin/claude/relaxed-faraday-swav9o`; if that fails,
   stop and ask me.
2. Read docs/handover/CRIX-SESSION-HANDOVER-2026-12-04.md, then the NEXT SESSION
   FOCUS block, the CURRENT STATUS block and the UNRESOLVED-WORK REGISTER of
   HANDOVER.md §0 (grep the headings; do not read the whole file). CLAUDE.md
   loads automatically.
3. Next focus: the B2-R10 unified-discharge verdict (&b2ud=1, awaiting me), then
   mobile performance on iPhone 12 and Samsung Galaxy A08; testing-infrastructure
   audit (register #30) as supporting work; B3 deferred. Authorized scope: none
   yet beyond the stated target — wait for my brief.
4. Hold: the approved B2 package and every frozen system; the R1 default; no
   directed Super pellets; no invented FPS figures, regression commit or root cause.

If this message carries no task brief, summarize the refs, the frozen
boundaries, the open candidates and the next focus, then STOP.
```
