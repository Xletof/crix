# CRIX / FRIX — session handover, 2026-12-31

Closes the cinema session: a capture rig, four films, and the new CRIX logo in the films and on the title screen. Next focus:
**renovation of the whole interface: every menu, card and the HUD**. `HANDOVER.md` §0 stays the single source of truth for status;
this file records the closure and the next session's boundaries. Trust `git` over any hash here.

## 1. Repository state (verified 2026-12-31 13:08 UTC)

| ref | commit | note |
|---|---|---|
| session branch `claude/inspiring-knuth-cjaizb` | `5a236e9` | this handover's commit follows it |
| canonical dev `claude/relaxed-faraday-swav9o` | `d1803e0` | an ancestor of the session branch; fast-forwarded with this handover |
| `FRIX` (Pages, live build) | `04c85ec` | Pages run #354 success |

Undeployed build inputs on HEAD: none (`FRIX` lacks documentation only). Uncommitted work: none.

## 2. Completed this session

- Capture rig, ROUNDS, and PATCH NOTES / COUNT / COLORS, each wide and tall: tooling, no game file — HUMAN-ACCEPTED — NOT FROZEN — commits
  `fca4557`…`4333bbe` — `docs/evidence/cinema/`. The MP4s were handed to the HUMAN and are not in Git.
- New CRIX logo on the title screen, shipped without a flag on HUMAN instruction — CANDIDATE — AWAITING HUMAN (phone look) — `04c85ec` —
  `docs/engineering/ui.md`, "The logo".
- The interface documented as it ships: map, traps, a picture of every screen — `5a236e9` — `docs/engineering/ui.md`, `docs/evidence/ui-baseline/README.md`.

Between the previous handover (2026-12-10) and this session: the engine fixes, M1, W1 / W2, S1, F1, Z1, C1. Their records are the blocks at the top of §0.

## 3. Latest HUMAN decisions

> "These are fucking perfect. So good, so good." — 2026-12-31 — COUNT (both cuts) and the tall COLORS; PATCH NOTES had not been delivered yet.

> "Please renovate the logo in the new art language we have [...] a bit more like boom, strong" — 2026-12-31 — the closing logo of the films.

> "yes, put the new logo on the title screen" — 2026-12-31 — ships it in the game, for everyone.

> "We will now handle all the UI and MENU we need big audits research and renovation." — 2026-12-31 — the next focus. Whole brief: `docs/evidence/ui-baseline/README.md`.

Older verdicts: §0 and `docs/handover/CRIX-SESSION-HANDOVER-2026-12-10.md`.

## 4. Boundaries

| item | flag / where | status | authority |
|---|---|---|---|
| Title logo | `src/title/`, no flag | CANDIDATE — AWAITING HUMAN (it ships) | instruction above |
| P1 banners, Super-ready gauge | `&polish=p1` | HUMAN-APPROVED / FROZEN 🔒 | §0, 2026-11-05 |
| P2-A3 weapon presentation, HUD readouts included | `&fxPilot=p2a3` | HUMAN-APPROVED / FROZEN 🔒 | §0, 2026-11-09 |
| B2 Super: targeting, aura, audio | `&b2ud=1` and its flags | HUMAN-APPROVED / FROZEN 🔒 | `CLAUDE.md`, 2026-12-04 |
| `HUD.js`, `SuperButton.js`, `Joystick.js`, `controlLayout.js`, `config.js`, `GameScene.js`, `main.js`, `src/data/` | frozen FILES (`tests/scope-ledger.mjs`) | NOT AUTHORIZED to edit; a flagged seam over them is the pattern so far | `docs/engineering/ui.md` |
| The pixel-art looks the interface should match | `&motion=m1&world=w1&model=s1&shots=f1&zones=z1&carry=c1` | CANDIDATE — AWAITING HUMAN | §0, one block each |
| Making any look the default | — | NOT AUTHORIZED | `CLAUDE.md` "Human gates" |

## 5. Play it

- R1 (production, no flags): https://xletof.github.io/crix/
- The full look, all candidates: https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1&motion=m1&world=w1&model=s1&shots=f1&zones=z1&carry=c1 (`world=w2` for the other arenas)

## 6. Defects and blockers

- Register #40 (new): labels wider than their buttons or lying on their sliders. #23 and #25: a banner clips, the duel bar runs under the pause button.
- Register #31: restarts leak scene listeners; new screens must not add to it.
- Harness: the rigs name a browser this container lacks (register #20; symlink in `tests/README.md`).

## 7. Next session — interface renovation

- **Authorized scope:** AUTHORIZED NEXT, in the HUMAN's words: "handle all the UI and MENU we need big audits research and renovation [...] catch the VIBE and represent
  that on the menu and UI as well [...] our design language and how good games and gaming UIs look [...] our own unique and not generic. Still intuitive and smart in design like the videos."
  These words do not name a frozen system and do not change the default look.
- **Open HUMAN questions:** which arenas (W1 or W2); a word on S1, C1, the warning zones and the Super's color; the title logo on the phone; whether the renovated interface should
  ship to everyone like the logo or start behind a flag; whether the frozen HUD and touch controls are in scope as files or only through a seam.
- **Read first, in order:** this file; `HANDOVER.md` §0 CURRENT STATUS and register; `docs/engineering/ui.md`; `docs/evidence/ui-baseline/README.md` and its picture;
  `docs/engineering/models.md` (the shape language); `docs/evidence/cinema/THREE_FILMS.md` (the type, pace and humor the HUMAN liked).
- **Guarding tests:** `tests/smoke-title.mjs` — 15/15 on the tree committed as `04c85ec`; `scope-ledger` clean at `5a236e9`. `smoke-controls`, `smoke-dialogue`, `smoke-restart`, `smoke-polish-p1`: not run this
  session; last full suite 54/58 at `a581d83`, its failures named in §0 (C1). Before / after pictures: `tests/shot-ui.mjs`.
- **Suggested skills:** none.
- **NOT authorized:** new mechanics, changes to how the touch controls respond, the approved banners and gauges, publishing the films; plus every frozen system, flipping any
  default, force-pushing or moving `FRIX` without a finished change.
- **Unfinished / uncommitted work:** none. No server left running.

## Bootstrap — paste into a new Claude Code session

```text
You are continuing CRIX / FRIX (repo Xletof/crix; canonical dev branch
claude/relaxed-faraday-swav9o; Pages deploys only from FRIX → https://xletof.github.io/crix/).

1. git fetch origin claude/relaxed-faraday-swav9o FRIX. Your branch must contain
   origin/claude/relaxed-faraday-swav9o (5a236e9 or later): if `git merge-base --is-ancestor
   origin/claude/relaxed-faraday-swav9o HEAD` fails, run `git merge --ff-only
   origin/claude/relaxed-faraday-swav9o`; if that fails, stop and ask me.
2. Read docs/handover/CRIX-SESSION-HANDOVER-2026-12-31.md, then the CURRENT STATUS block and the
   UNRESOLVED-WORK REGISTER of HANDOVER.md §0 (grep the headings; do not read the whole file), then
   docs/engineering/ui.md and docs/evidence/ui-baseline/README.md. CLAUDE.md loads automatically.
3. Next focus: the whole interface, every menu, card and the HUD. Authorized scope, my words: "We will now
   handle all the UI and MENU we need big audits research and renovation. Everything clicks until now we
   have to catch the VIBE and represent that on the menu and UI as well. Our design language and how good
   games and gaming UIs look and we will make better the best one because it's ours, own unique and not
   generic. Still intuitive and smart in design like the videos."
4. Hold: frozen files stay unedited (HUD, touch controls, config, GameScene: a flagged seam only); the approved
   P1 banners and Super gauge, P2-A3 and B2 keep their looks; the default look does not change without my word;
   only my phone verdict approves anything.

This is a task brief: begin with the audit and the research.
```
