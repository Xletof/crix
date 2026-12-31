# CRIX / FRIX — session handover, 2026-12-31 (2)

Replaces `CRIX-SESSION-HANDOVER-2026-12-31.md`, written an hour earlier: the HUMAN has since answered its questions. Next focus: **renovation of the whole interface**.
`HANDOVER.md` §0 stays the single source of truth for status. Trust `git` over any hash here.

## 1. Repository state (verified 2026-12-31)

| ref | commit | note |
|---|---|---|
| session branch `claude/inspiring-knuth-cjaizb` | `61ca034` | this handover's commit follows it |
| canonical dev `claude/relaxed-faraday-swav9o` | `078bd22` | fast-forwarded with this handover |
| `FRIX` (Pages, live build) | `04c85ec` | Pages run #354 success |

Undeployed build inputs on HEAD: none (`FRIX` lacks documentation only). Uncommitted work: none.

## 2. Completed since the first handover

- Verdicts recorded in §0, `CLAUDE.md`, the rules and the engineering pages — `61ca034`.
- What CRIX is, in words and stills — AGENT-RECOMMENDED reading of approved works — `docs/engineering/identity.md`, `docs/evidence/cinema/three-films.jpg`.

Everything else this session did: the first handover, §2.

## 3. Latest HUMAN decisions

> "NEW UI goes live everyone. HUD and everything goes in the audit everything is subject. W2 was perfect perfect lock it in and approve. ITs so good gave a language much better than before. They are so good
> perfect I love it actually the latest works and the videos are CRIX's EXACT soul." — 2026-12-31 — read item by item in §0, "HUMAN VERDICTS, 2026-12-31".

## 4. Boundaries

| item | where | status | authority |
|---|---|---|---|
| New interface, shipped to everyone without a flag | menu scenes, HUD, touch controls | AUTHORIZED NEXT | quote above |
| The frozen interface files and the approved P1 banners, gauge and P2-A3 readouts, as interface | `docs/engineering/ui.md` | open to this renovation; record each edit with `scope-ledger.mjs --authorize` | "everything is subject" |
| W2 arenas | `&world=w2` | HUMAN-APPROVED / FROZEN 🔒 | "lock it in and approve" |
| Fighters, fire and Super, zones, even rounds, title logo | `&model=s1&shots=f1&zones=z1&carry=c1`, `src/title/` | HUMAN-APPROVED / FROZEN 🔒 | "so good perfect I love it" |
| M1 motion | `&motion=m1` | HUMAN-ACCEPTED — NOT FROZEN | "the latest works"; not named |
| Making the approved look the default game | — | NOT AUTHORIZED: not answered yet | `CLAUDE.md` "Human gates" |
| How fights play, how inputs respond, camera, Vader, B2 | the same files included | HUMAN-APPROVED / FROZEN 🔒 | `CLAUDE.md` |

## 5. Play it

- What everyone gets today (R1 and the new logo): https://xletof.github.io/crix/
- The approved look: https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1&motion=m1&world=w2&model=s1&shots=f1&zones=z1&carry=c1

## 6. Defects and blockers

- Register #40, #23, #25 (labels and banners that do not fit), #31 (restarts leak listeners), #20 (browser path of the test rigs).
- The cost of the full look on a phone was never measured. It matters if it becomes the default.

## 7. Next session — interface renovation

- **Authorized scope:** the brief and its answers, verbatim: `docs/evidence/ui-baseline/README.md`.
- **Open HUMAN questions:** does the approved look (W2 and the rest) become the default for everyone? The new interface ships to everyone, and without that it stands on the old arenas.
- **Read first, in order:** this file; `HANDOVER.md` §0 "HUMAN VERDICTS, 2026-12-31", CURRENT STATUS and register; `docs/engineering/identity.md` with its pictures; `docs/engineering/ui.md`;
  `docs/evidence/ui-baseline/README.md`; `docs/engineering/models.md`.
- **Guarding tests:** as in the first handover, §7. No suite was run since: only documentation changed.
- **Suggested skills:** none.
- **NOT authorized:** new mechanics, a change to how a fight plays or an input responds, publishing the films; plus every frozen system outside the interface, flipping any default, force-pushing `FRIX`.
- **Unfinished / uncommitted work:** none.

## Bootstrap — paste into a new Claude Code session

```text
You are continuing CRIX / FRIX (repo Xletof/crix; canonical dev branch
claude/relaxed-faraday-swav9o; Pages deploys only from FRIX → https://xletof.github.io/crix/).

1. git fetch origin claude/relaxed-faraday-swav9o FRIX. Your branch must contain
   origin/claude/relaxed-faraday-swav9o (61ca034 or later): if `git merge-base --is-ancestor
   origin/claude/relaxed-faraday-swav9o HEAD` fails, run `git merge --ff-only
   origin/claude/relaxed-faraday-swav9o`; if that fails, stop and ask me.
2. Read docs/handover/CRIX-SESSION-HANDOVER-2026-12-31-2.md, then in HANDOVER.md §0 the block "HUMAN
   VERDICTS, 2026-12-31", CURRENT STATUS and the UNRESOLVED-WORK REGISTER (grep the headings; do not read
   the whole file). CLAUDE.md loads automatically.
3. Then learn the soul before designing anything: docs/engineering/identity.md, and LOOK at
   docs/evidence/cinema/three-films.jpg, docs/evidence/world/*.jpg and docs/evidence/ui-baseline/screens.jpg.
   Then docs/engineering/ui.md.

The task, my words: "We will now handle all the UI and MENU we need big audits research and renovation.
Everything clicks until now we have to catch the VIBE and represent that on the menu and UI as well. Our
design language and how good games and gaming UIs look and we will make better the best one because it's
ours, own unique and not generic. Still intuitive and smart in design like the videos." And: "NEW UI goes
live everyone. HUD and everything goes in the audit everything is subject. W2 was perfect perfect lock it in
and approve. [...] the latest works and the videos are CRIX's EXACT soul."

Hold: W2, the fighters, the fire, the zones, the even rounds and the logo are approved and frozen; how a fight
plays and how an input responds does not change; the default arenas and fighters do not change unless I say so
here; frozen interface files may be edited for this, each edit recorded with scope-ledger --authorize.

Begin with the audit and the research.
```
