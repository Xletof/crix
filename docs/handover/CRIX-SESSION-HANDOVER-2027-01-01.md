# CRIX / FRIX — session handover, 2027-01-01

Closes the interface renovation and the new controls (move stick, feet, red Super key, blade key): both approved, live and frozen. Next focus: **none named**.
`HANDOVER.md` §0 stays the single source of truth for status; this file records the closure and the next session's boundaries. Trust `git` over any hash here.

## 1. Repository state (verified 2027-01-01, 23:23 UTC)

| ref | commit | note |
|---|---|---|
| session branch `claude/vigilant-wright-1xt319` | `5ab1057` | this handover's commit follows it |
| canonical dev `claude/relaxed-faraday-swav9o` | `0cbf600` before this handover | an ancestor of HEAD: fast-forwarded with this handover |
| `FRIX` (Pages, live build) | `5ab1057` | Pages run #359 success |

Undeployed build inputs on HEAD: none (`FRIX` lacks this handover's documentation only). Uncommitted work: none.

## 2. Completed this session

- The interface: menus, HUD, touch controls, words — HUMAN-APPROVED / FROZEN 🔒 — live at `1265255`, verdict recorded in `24e54d7` — `docs/engineering/ui.md`, `docs/evidence/ui-audit/README.md`.
- The move stick with its ring, his feet, the red Super key, the blade key — HUMAN-APPROVED / FROZEN 🔒 — built `fa6dd1a`, `b43af1d`; the default since `5cd9ec2` — `docs/engineering/feel.md`, `docs/evidence/feel-f1/README.md`.
- The thumb not heard after a hit (register #41) — fixed in the live game with the stick.

## 3. Latest HUMAN decisions

> "Okay all is approved" / "Yes, I played it" — 2027-01-01 — the new interface.

> "Okay the button is good I also want rework on blade super button. I pick first feel and my only feedback is it should follow finger a little little less fast." — 2027-01-01 — `f1`, the red key; asked for the calmer ring and the blade key.

> "All perfect put it all live and the session should close with crix handoff" — 2027-01-01 — the stick, the movement and both keys go live; this handoff.

Asked how the game's speed felt against before: "About the same" (an impression, not a measurement). Older verdicts: §0 and `docs/handover/CRIX-SESSION-HANDOVER-2026-12-31-2.md`.

## 4. Boundaries

| item | flag / where | status | authority |
|---|---|---|---|
| Move stick, ring, feet, red Super key, blade key | `feel=f1` in `FULL`, `src/systems/look.js`; `src/feel/` | HUMAN-APPROVED / FROZEN 🔒 as built at `b43af1d` | "All perfect put it all live", 2027-01-01 |
| The controls from before | `?feel=off` | kept, not the default | to restore them: take `&feel=f1` out of `FULL` |
| The interface | `src/ui/`, menu scenes, `HUD.js` | HUMAN-APPROVED / FROZEN 🔒 as built at `1265255` | "Okay all is approved", 2027-01-01 |
| Merging the effects session's notes and tools | branch `claude/festive-feynman-ls71ht` (`0a43212`) | NOT AUTHORIZED | asked, not answered |
| Clearing out the Star Wars content | — | DEFERRED | on hold, as the HUMAN's closing message lists it |
| The "10x performance" work | — | run separately, outside this session | the same message |

Everything frozen in `CLAUDE.md` "Human gates" and §0 stays frozen.

## 5. Play it

- What everyone gets: https://xletof.github.io/crix/
- The same with the old controls: https://xletof.github.io/crix/?feel=off ; bare R1: https://xletof.github.io/crix/?look=r1

## 6. Defects and blockers

- Register #42 (new): four B2 suites fail their tick-for-tick fight checks, on the previous build too; cause not investigated.
- The full run is not green: 62 of 74 passed beside `smoke-feel` (114 of 114) and `smoke-default` (43 of 43), at `5cd9ec2`. All 12 failures sorted in §0's first block; none is new against `b43af1d`.
- No phone has been measured: mobile performance is open. The keys' sheet is 512 x 1024 (2 MB of texture), painted once at load.

## 7. Next session — none named

- **Authorized scope:** *not yet stated; the HUMAN's brief at session start defines it. Do not infer it from this file.*
- **Open HUMAN questions:** whether to merge `claude/festive-feynman-ls71ht` (notes, docs and test tools; no file under `src/`; it also edits `HANDOVER.md` and docs, so expect conflicts).
- **Read first, in order:** this file; `HANDOVER.md` §0 (first two blocks, CURRENT STATUS, register); `docs/engineering/feel.md` for anything near controls; `docs/engineering/ui.md` for anything near the interface.
- **Guarding tests:** `tests/smoke-feel.mjs` 114/114, `tests/smoke-default.mjs` 43/43, `tests/smoke-ui.mjs`, `tests/smoke-controls.mjs` pass, all at `5cd9ec2`; `tests/scope-ledger.mjs` OK.
- **Where briefs come from:** the HUMAN now prompts CRIX through their `crix-dev-hub` chat; a relayed message carries their words in the envelope, and only those words are theirs.
- **Suggested skills:** none.
- **NOT authorized:** merging the effects branch, removing Star Wars content, changing the stick, feet, keys or interface; plus every frozen system, flipping any default, force-pushing `FRIX` or moving it without a finished change.
- **Unfinished / uncommitted work:** none.

## Bootstrap — paste into a new Claude Code session

```text
You are continuing CRIX / FRIX (repo Xletof/crix; canonical dev branch
claude/relaxed-faraday-swav9o; Pages deploys only from FRIX → https://xletof.github.io/crix/).

1. git fetch origin claude/relaxed-faraday-swav9o FRIX. Your branch must contain
   origin/claude/relaxed-faraday-swav9o (5ab1057 or later): if `git merge-base --is-ancestor
   origin/claude/relaxed-faraday-swav9o HEAD` fails, run `git merge --ff-only
   origin/claude/relaxed-faraday-swav9o`; if that fails, stop and ask me.
2. Read docs/handover/CRIX-SESSION-HANDOVER-2027-01-01.md, then the first two blocks, CURRENT STATUS and
   the UNRESOLVED-WORK REGISTER of HANDOVER.md §0 (grep the headings; do not read the whole file).
   CLAUDE.md loads automatically.
3. Next focus: none named. Authorized scope: none yet, wait for my brief.
4. Hold: the move stick, his feet, the red Super key, the blade key and the interface are approved and
   frozen; claude/festive-feynman-ls71ht is not approved for merging; clearing out the Star Wars content is
   on hold; the 10x performance prompt runs separately.

If this message carries no task brief, summarize the refs, the frozen
boundaries, the open candidates and the next focus, then STOP.
```
