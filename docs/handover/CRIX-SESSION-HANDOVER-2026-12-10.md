# CRIX / FRIX — session handover, 2026-12-10

Closes the B2 verdict record and the PERF-0 / TEST-0 diagnostic phase. Next focus: **autonomous Engineering
Foundation Initiative: lossless performance optimization, testing architecture, resource lifecycle,
observability, isolated engineering prototypes.** `HANDOVER.md` §0 stays the single source of truth for status;
this file records the closure and the next session's boundaries. Trust `git` over any hash here.

## 1. Repository state (verified 2026-12-10T06:41Z)

| ref | commit | note |
|---|---|---|
| session branch `claude/magical-einstein-0xm4t5` | `7c105ae` | this handover's commit follows it |
| canonical dev `claude/relaxed-faraday-swav9o` | `7c105ae` | equal to the session branch; fast-forwarded with this handover |
| `FRIX` (Pages, live build) | `7239efb` | Pages run #329 success (`deploy.yml`, verified via `gh api`) |

Undeployed build inputs on HEAD: none (`FRIX` lacks documentation, tests rigs and evidence only; game code is
still `feaca08`). Uncommitted work: none.

## 2. Completed this session

- B2-R10 verdict recorded — HUMAN-APPROVED / FROZEN 🔒 — `7f117c3` — `docs/evidence/b2-r10/README.md`.
- PERF-0 diagnostic: rigs `tests/diag-perf0.mjs`, `tests/perf0-report.mjs` — IMPLEMENTED — NOT VALIDATED
  (harness only; syntax-checked and run, no suite) — `9f69d0e`.
- PERF-0 findings, historical comparison, handset protocol, optimization plan — AGENT-RECOMMENDED (container,
  software GPU; no handset figure) — `7c105ae` — `docs/evidence/perf-0/README.md`.
- TEST-0 audit (register #30) — AGENT-RECOMMENDED — `docs/evidence/perf-0/test0-audit.md`. New register #31
  (restart listener accumulation).

## 3. Latest HUMAN decisions

> "B2-R10 is APPROVED / FROZEN … Approval does not authorize promotion to the production default. This closes B2
> development." — 2026-12-04

> "Do not implement production optimizations. Do not promote B2 … Do not begin B3." (PERF-0 stop gate) — 2026-12-04

Older verdicts: §0 and `docs/handover/CRIX-SESSION-HANDOVER-2026-12-04.md`.

## 4. Boundaries

| item | flag / where | status | authority |
|---|---|---|---|
| Approved B2 package incl. R10 | `&b2ud=1` and the R5–R9 flags | HUMAN-APPROVED / FROZEN 🔒 | quote above; CLAUDE.md |
| R1 default | no flags | HUMAN-APPROVED / FROZEN 🔒 | CLAUDE.md |
| Production optimization patches | `src/` | NOT AUTHORIZED until a HUMAN brief | PERF-0 stop gate, 2026-12-04 |
| Optimization plan rows 1–4 (HUD hp text, restart listeners, Graphics tessellation cache, pre-warm) | `perf-0/README.md` §6 | AGENT-RECOMMENDED | none |
| Test tiers, opt-in `?perf=1` recorder, side deploy of an old build | `test0-audit.md` §6, `handset-protocol.md` §5–6 | AGENT-RECOMMENDED; need HUMAN decision | none |
| Handset runs P0A/P0B/P0E | `handset-protocol.md` | pending HUMAN | none |
| B3 explosive shotgun | — | DEFERRED / NOT AUTHORIZED | §0 |

## 5. Play it

- R1: https://xletof.github.io/crix/
- Handset probes: P0A `?b0=P0A`; P0B `?visualPilot=v2c&polish=p1&fxPilot=p2a3&b0=P0B`; P0E: the B2-R10 link in
  `docs/evidence/perf-0/handset-protocol.md` §2.

## 6. Defects and blockers

- Register #31 (new): scene listeners accumulate per restart; #30: test cost audited, tiers await HUMAN.
- Register #9/#10 and the smoke-b2r8 flake unchanged. No handset measurement exists.

## 7. Next session — Engineering Foundation Initiative

- **Authorized scope:** *the focus is named by the HUMAN's `/crix-handoff` command ("autonomous Engineering
  Foundation Initiative …") but its scope is not yet stated; the HUMAN's brief at session start defines it. Do
  not infer it from this file, and do not treat "autonomous" as authorizing any frozen-system, default or
  presentation change.*
- **Open HUMAN questions:** handset runs; `?perf=1` recorder; side deploy of an old build; test tiers; first
  optimization brief.
- **Read first, in order:** this file; `HANDOVER.md` §0 (PERF-0 bullet, register #30, #31);
  `docs/evidence/perf-0/README.md` (§2 harness traps, §4, §6); `docs/evidence/perf-0/test0-audit.md`;
  `tests/README.md` "PERF-0 rigs".
- **Guarding tests:** none run this session. Rigs: `tests/diag-perf0.mjs`; for any future change, run the suites
  that cover it (`smoke-restart` for lifecycle work).
- **Suggested skills:** none.
- **NOT authorized:** production optimization without a brief, any visual/audio/gameplay change to approved systems,
  weakening tests, frame caps or resolution changes, B3, promoting any flag; plus every frozen system, flipping
  any default, force-pushing or moving `FRIX` without a finished change.
- **Unfinished / uncommitted work:** none. Vite dev server (:5173) from this session may still be running.

## Bootstrap — paste into a new Claude Code session

```text
You are continuing CRIX / FRIX (repo Xletof/crix; canonical dev branch
claude/relaxed-faraday-swav9o; Pages deploys only from FRIX → https://xletof.github.io/crix/).

1. git fetch origin claude/relaxed-faraday-swav9o FRIX. Your branch must contain
   origin/claude/relaxed-faraday-swav9o (this handover's commit or later): if `git merge-base
   --is-ancestor origin/claude/relaxed-faraday-swav9o HEAD` fails, run `git merge --ff-only
   origin/claude/relaxed-faraday-swav9o`; if that fails, stop and ask me.
2. Read docs/handover/CRIX-SESSION-HANDOVER-2026-12-10.md, then the CURRENT STATUS block and the
   UNRESOLVED-WORK REGISTER of HANDOVER.md §0 (grep the headings; do not read the whole file). CLAUDE.md
   loads automatically.
3. Next focus: autonomous Engineering Foundation Initiative (lossless performance optimization, testing
   architecture, resource lifecycle, observability, isolated prototypes). Authorized scope: none yet — wait
   for my brief.
4. Hold: B2-R10 and the approved B2 package; the R1 default; every frozen system and approved presentation/audio;
   no handset figure, regression commit or root cause may be invented; B3 deferred.

If this message carries no task brief, summarize the refs, the frozen boundaries, the open candidates and the
next focus, then STOP.
```
