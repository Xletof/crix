# Frix — project handover

Orientation for a session starting cold. `CLAUDE.md` carries the standing rules;
this file is the map and the state.

*Note (2026-11-02): the instruction system was restructured. Every reference in
this file to a trap or rule "in `CLAUDE.md`" means the pre-restructure file
(`git show 7d67bed:CLAUDE.md`); that content now lives, by subsystem, in
`docs/engineering/` (index: `docs/engineering/README.md`).*

Last verified against `3dcf45f` (2026-07-29). Everything below was read out of
the code at that commit, not remembered.

---

## 0. WHERE THINGS STAND — read this first

*Updated 2027-01-02 (G2, the squad: Gunners and Riflemen that find a way round cover, work in pairs and react, behind `?gunners=g2`, awaiting the phone verdict: next block. Before that the same day, G1, `?gunners=g1`, played on the phone: HUMAN verdict, not fixed. Before that, 2027-01-01, HUMAN verdict: the move stick, his feet, the red Super key and the blade key are approved, live for everyone and frozen: the block after. Before that the same day, HUMAN verdict: the new interface is approved after playing it on the phone, and is frozen. Before that, 2026-12-31, HUMAN verdicts: W2 and the whole new look approved and made the default, the interface renovation authorized; the films, the title logo: below. Before that, C1: the HUMAN asked for evenly spaced bullets however he runs, and a gun that moves with him while he runs: both done, `&carry=c1` and inside `&motion=m1`, opt-in, on `FRIX`, awaiting the phone verdict. Before that, Z1: the HUMAN liked the bullets on the phone and the new Super, asked for the Super's old white and red plasma with reflections, then "continue to rings and warning zones": both done, `&shots=f1` and `&zones=z1`, opt-in, on `FRIX`, awaiting the phone verdict. Before that, F1: on the HUMAN's word "Start on bullets", every bullet, flash, impact and the Super are drawn in the game's own pixel art, `&shots=f1`, opt-in, on `FRIX`, awaiting the phone verdict. Before that, S1: the HUMAN liked the living arenas, found them flat and some fighters shapeless; the arenas got depth and the fighters are repainted, `&model=s1`, opt-in, on `FRIX`, awaiting the phone verdict; next, in their words, bullets, enemy bullets and firing. Before that, W: the living arenas, two opt-in candidates, `&world=w1` and `&world=w2`. Before that, M1.2: the HUMAN rejected M1's slide, asked for a step dash, diagonal animations, a better side run, and a dash that looks right while firing any other way; all of it is on `FRIX` as `&motion=m1`, awaiting the phone verdict; the slow-then-fast start is fixed in the default game on the HUMAN's instruction (2026-12-30, engine fix `clock`); the engine fixes, now eight, are ON BY DEFAULT on the HUMAN's instruction, `?eng=off` turns them off; Title font fixed on the HUMAN's instruction, shipped default; EFI-2 handset round CLOSED by the HUMAN, no verdict given; EFI-2 stays opt-in on `FRIX`; B2-R10 HUMAN-APPROVED / FROZEN; B2 development closed; the focus: mobile performance). Pages builds only from `FRIX`, so the live build is
whatever `FRIX` points at: check `git rev-parse HEAD origin/FRIX` rather than
trusting a hash written here, and `git rev-parse --abbrev-ref HEAD` for the
branch name. This line has named a stale branch three times — trust the
command, fix the line.*

### G2 — THE SQUAD: GUNNERS AND RIFLEMEN THAT COME ROUND (2027-01-02) — CANDIDATE, OPT-IN `?gunners=g2`, AWAITING THE PHONE VERDICT

> "the gunners are not fixed" (the phone verdict on G1). Then, for Gunners and Riflemen: "They always find a way around cover to reach the player. No freezing, no pacing at a wall. [...] one holds attention while another comes from the side. [...]
> push when the player hides too long, back off when hurt. [...] Complex only where the player feels it as fun. Swarmlings stay a mindless endless swarm. Shots stay readable, with full warnings. This reopens their frozen movement and AI, nothing
> else frozen. Opt-in flag and phone test link; the normal link stays as is until played and approved." (HUMAN's brief, put into words by their crix chat and sent with their Allow, 2027-01-02 11:15Z.)

- **The real cause, two halves.** Inside their band the frozen v2.2 legs only ever try STRAIGHT walks. Behind a container there is none, so a blind step into the crate is all that is left, for good. And they ask SIGHT whether a walk is clear: over a
  hole in the floor sight is free and the floor is not, so they walk into its edge. G1 fixed a third thing (the planted shot) and its measure, "stands still", could not see a man who paces 2 px against a wall.
- **The recorded container, 60 s:** three Riflemen of five never saw the player and were boxed in for up to 57.2 s, with G1 as without it; now the first line comes after 0.5 to 1.2 s and nobody of the 20 is boxed in for more than 0.3 s.
- **In play:** the man you are busy with holds you from the front, one (two from four up) swings round to the side. Stay out of sight of most of them for 2.5 s and they close in from both sides. Bring one under half while a mate has you and he runs for
  cover, once, and comes back. No shot without a lit gun, none begun from off the screen.
- **Links:** https://xletof.github.io/crix/?gunners=g2 ; a plain link has none of it. Seam `src/squad/` (`nav.js`, `squad.js`) from `spawnEnemyAt`; `Enemy.js` untouched; swarmlings, nemeses and every other role untouched.
- **Cost:** 1.1 to 1.5 µs a man a tick, today's 1.4; 24 men at once 0.2% of a frame (this container, not a phone).
- **Numbers, method, checks, what is not checked:** `docs/evidence/squad-g2/README.md`. The full suite was not run. **Test:** `tests/smoke-squad.mjs`. **Films** of the staged scenes, before and after: `tests/film-squad.mjs`; the HUMAN
  asked to watch them on one private page, newest on top, which the HUMAN has. **Subsystem notes:** `docs/engineering/enemies.md`, "The squad".

### G1 — THE GUNNERS THAT STOOD STILL WHEN THE PLAYER HID (2027-01-02) — PLAYED, HUMAN VERDICT: NOT FIXED. Superseded by G2; `?gunners=g1` stays as a comparison

> "fix the gunners that stand still when the player hides (register #6, gate G1). Only this. [...] Behind an opt-in flag with a phone test link, like ?feel=f1. The normal link keeps playing as today until the fix has been played and
> approved." (HUMAN's brief, put into words by their crix chat and sent with their Allow, 2027-01-02 09:58Z.)

- **In play:** an ordinary v2.2 Gunner or Rifleman whose line is gone for 150 ms inside his warning drops that shot, walks on, and gives a whole 300 ms warning before the next. A shorter gap changes nothing but the glow, which waits with the shot.
- **Both halves of the defect confirmed.** Longest standstill 52.2 s today, 3.0 s with it (that one an Elite pressed on a crate, another frozen quirk). Shots after a cut line came unlit 398 times of 403; now 1 of 40.
- **Links:** https://xletof.github.io/crix/?gunners=g1 ; a plain link has none of it. Seam `src/systems/gunnerRelease.js`; `Enemy.js` untouched, no new random draw.
- **Numbers, method, what was left alone:** `docs/evidence/gunners-g1/README.md`. **Test:** `tests/smoke-gunners.mjs`. **Asked of the HUMAN:** does it play right, and does it go live for everyone.
- **Checks:** `smoke-gunners` 72 of 72 (its five sections run apart). The production bundle was played on an emulated phone from the title to a death: no error. Pass: `default` 43, `feel` 114, `motion-m1` 82, `carry` 102, `bulwark` 92,
  `roster-gunner` 72, `gait-v2` 16, `move-v2` 9, `restart`, `encounters`, `leak`, the scope ledger, the build. `stuck-audit` 37 of 40: the same three "only these files changed since 04cd882" claims fail on `9835ab3`. The full suite was not run. No phone was used.
### THE MOVE STICK, HIS FEET, THE RED SUPER KEY AND THE BLADE KEY — HUMAN-APPROVED / FROZEN 🔒, LIVE FOR EVERYONE (2027-01-01)

> "All perfect put it all live and the session should close with crix handoff" (HUMAN, after playing `?feel=f1`, answering "should the stick, the new movement and both buttons go live?"; sent to this session with their Allow, 21:57Z.)

- **Live and frozen as built at `b43af1d`:** the `f1` stick with the calmer ring, his feet, the red Super key, the blade key. `feel=f1` is part of `FULL` in `src/systems/look.js`, so a plain link has it. Nothing about their look or feel changed on the way.
- **The old controls:** `?feel=off` (the full look with the stick, feet and keys from before). To make them the default again, take `&feel=f1` out of `FULL`. Literal links (`?look=r1`, `?baseline=…`, any link that names a part of the look) keep them unless they name `feel`.
- **The thumb not heard after a hit** (register #41) is fixed in the live game with it.
- **Checks when it went live:** `smoke-feel` 114 of 114, `smoke-default` 43 of 43. The full run at `5cd9ec2` (74 suites besides those two, three at a time) is NOT green: 62 passed, 12 failed. Each of the 12 was run again alone, on this build and on `b43af1d`:
  - `music-tiers`, `b2r8` and `flight` pass alone on both.
  - `boss-moves` and `champion` fail by chance on both (an unseeded fight; a move asked for while the Champion is already casting is refused). `pathing` fails on both (its sampler: efficiency 1.07).
  - `b2r9` and `b2r10` fail on both, only "every audio module is byte-identical", as on record. `b2r4`, `b2r5`, `b2r6`, `b2r7` fail on both: register #42.

**The second round, as it was put to the HUMAN:**

> "Okay the button is good I also want rework on blade super button. I pick first feel and my only feedback is it should follow finger a little little less fast. It moves a lot with finger we just need to pitch it down like find sweet
> spot and research. I feel like saying 15% less." (HUMAN, in their crix-dev-hub chat, relayed word for word, 2027-01-01 21:37Z.)

- **Decided:** the feel is `f1`; the red key is good and stays as it is. `f2` was not picked and is left as played.
- **Built, both on `?feel=f1`:** the ring takes 85% of a pull past its 68 px lead, and the thumb is never more than 80 px out (13 to 22% less ring travel over simulated thumbs; turning back after a very long push 183 ms, was 167). And the
  blade key (`src/feel/BladeKey.js`), on every `?feel=` link: light runs up his blade with each hit, full it springs out past the rim, three marks count the chain. Touch, charge and chain are the shipped ones.
- **Checks of this round:** `smoke-feel` 113 of 113; `ui`, `controls`, `restart`, `default`, `b2c`, `leak`, `enemy-frozen` pass; without the link three seeded fights of 420 ticks (fire, super, cycle) are `bc6db25`'s tick for tick. The full suite was not run.
- **Asked of the HUMAN then (answered above):** is the ring's follow right now; is the blade key right; then, whether all of it goes live for everyone.

**The first round, as it was put to the HUMAN:**

> "Okay I definitely want to make the super button red and glowing better when filled. Also the filling animation of button should be reworked. One major and another thing is that when we touch control thumb control: pushing it very small
> makes character walk very slow like its fully proportionate. This makes it hard midgame when accidentally pushing very small and we go slow. We should audit this and come up with a better way to implement into CRIX as movement is key for
> us. We don't want to just plug holes we want to punch holes in mountains and actually deliver high experience." (HUMAN, in their crix chat, relayed word for word.)

- **Links:** `?feel=f1` (try first) and `?feel=f2`: full speed from a 1 mm push, a ring that follows the thumb, new feet, and the red key. `f1` lets the thumb go 68 px from the centre, `f2` 44: `f2` turns sooner, `f1` holds a line better.
  `?feel=key` is the red key alone; `&key=old` the shipped key. **A plain link has none of it**: the live game stays as it is until the HUMAN has played these (asked for in the same message, in the words of the session that relayed it).
- **Audit, numbers, pictures:** `docs/evidence/feel-f1/README.md`. **Rules and traps:** `docs/engineering/feel.md`. **Test:** `tests/smoke-feel.mjs`; measuring: `tests/diag-stick.mjs`.
- **A bug in the live game, found by the audit and left alone there** (register #41): a thumb lifted or turned in the 110 ms after a hit is not heard, and he runs on. Fixed under `?feel=`.
- **Asked of the HUMAN then (answered above):** which of the two feels, or neither; whether the red key and the stick go live, together or apart. Not asked for and not touched: top speed, enemies, the aim stick, how the Super is tapped and aimed.
- **Without the link nothing changed:** five seeded fights of 420 ticks are `1265255`'s tick for tick. Frozen files edited, on record: `Player.js` (two seams), `HUD.js` (which class is built), `b2Super.js` (one factor, 1 without the flag).
- **Speed on the phone, for the record:** asked how it felt compared with before, the HUMAN answered "About the same" (relayed by the same crix chat, 2027-01-01, about the interface at `1265255`). An impression, not a measurement: no phone has been measured.
- **Checks:** `smoke-feel` 83 of 83. Pass: `ui`, `controls`, `default`, `camera`, `motion-m1`, `b2c`, `b2r8`, `restart`, `clock`, `carry`, `polish-p1`, `leak`. Not green, as before this work: `vader` ("the power CUTS"), `b2r9` and `b2r10` ("every audio
  module is byte-identical"). `clock` failed one timing check while four lanes ran and passed alone. The full suite was not run. The production bundle was played by two scripted thumbs on an emulated phone, 20 s each on `f1` and `f2`: no error, no
  missing file. Cost of the link in the seeded fight (this container, software rendering): the same draws and uploads, script and drawing 2.4 to 2.6-2.8 ms a frame. No phone was measured.
### THE INTERFACE — HUMAN-APPROVED / FROZEN 🔒 2027-01-01 (RENOVATED AND SHIPPED TO EVERYONE 2026-12-31)

> "Okay all is approved"

Asked whether that meant the new interface, after playing it on the phone: "Yes, I played it". (Both given in the HUMAN's crix chat and relayed to the session that built it, 2027-01-01.)

- **Frozen, as built at `1265255`, the build that was live:** every menu and card, the HUD, the banners and gauges, the touch controls with their default places, the kit (`src/ui/`) and the words (`ui/voice.js`). Reopening any of it takes an
  explicit HUMAN instruction that names it.
- **Approved as a whole.** Seven things had been put to the HUMAN (the feel of the menus; reading the HUD in a fight; teeth at the edge instead of the red wash; the knife and slice button's new place; the blast door; the one SURE?;
  speed). None got an answer of its own, so none may be quoted as praised on its own.
- **Speed: nothing was said and nothing is measured on a phone.** The approval is no performance result; mobile performance stays as open as it was.
- **It covers the interface only**: no other item in §0 that waits for a verdict was part of the question.

What was asked for, and what was built (written 2026-12-31, before the verdict):

> "We will now handle all the UI and MENU we need big audits research and renovation. Everything clicks until now we have to catch the VIBE and represent that on the menu and UI as well. [...] we will make better the best one because
> it's ours, own unique and not generic. Still intuitive and smart in design like the videos."

- **Audit and research:** `docs/evidence/ui-audit/README.md` (the research rests on search summaries: the network blocked the pages). **Design, rules, kit, traps:** `docs/engineering/ui.md`.
- **Built:** one kit (`src/ui/`): the films' alphabet as a bitmap font, icons, lids, lamps, doors, one 512x512 sheet. Every menu, card, the HUD, the banners, the gauges and the touch controls are made from it. No flag.
- **Unchanged:** how a fight plays and how an input answers. The seeded fight, Vader's fight and a cycle of pause, slicing, room change and restart are the previous build's tick for tick (600, 500, 420, 420 and 620 ticks: fire, Vader, the Super, a dense wave, the cycle), with the random draws of Phaser's
  object ids kept apart: the old HUD drew one for every canvas text it made. **One touch area moved:** the button for the knife and the slice went from (360, 960) to (276, 950), because it lay on the blade's button.
- **Behaviour that did change, on purpose:** RESTART and QUIT ask once; the red wash over the whole picture (low health, Vader enraged) is gone for teeth at the edge and a red lip on the beam; between rooms a blast door shuts in the time
  of the white fade and the dark closes on him in the time of the black one; ONE MOMENT. stands until the title is there; the briefing is four cards.
- **Cost:** production bundles, this container, software rendering, plain link, one run each beside other jobs: draws a frame 19.6 to 18.5, buffer uploads 482 to 76 KB a frame, texture uploads 19.9 to 11.9 KB, script in update 1.5 to 1.0 ms,
  in render 2.5 to 1.4 ms (medians). It says which way, not how much, on a phone: **no phone has been measured**.
- **Frozen files edited, each on record in `tests/scope-authorizations.json`:** `HUD.js`, `SuperButton.js`, `Joystick.js`, `FX.js` (the numbers' lettering, two menu sounds) and nothing else: the labels in the world are
  re-lettered from outside (`ui/signs.js`), `src/entities/`, `config.js`, `main.js` and the data are as they were.
- **Replaced approved parts, on "everything is subject":** P1's banner module (its rules live on in `ui/call.js`) and P2-A2 / P2-A3's second-weapon panel (now icon, count and a lamp a pull). The files are still there.
- **Tests:** new `tests/smoke-ui.mjs` (29 checks; `--selftest` breaks each section and each notices). Full run on the final HUD, two suites at a time: **56 of 63, not green**. `flight`, `pathing`, `boss-moves`, `readability` and `vader` ("the power CUTS")
  also fail on the previous live build `cbd57c0`, run beside it. `captain-step` ("not one step followed a cast") fails by chance: ten seeded Captain fights are the same on both builds and four of the ten trip it on either. `b2r10` wanted four
  Supers of a seed that now gives three (corrected there and in `b2r8`, `b2r9`); what is left in `b2r9` and `b2r10` is "every audio module is byte-identical", which names `b2Flagship.js` as before and now `FX.js` for its two menu sounds.
  Outside the full run, pass: `b0`, `b1`, `b2`, `b2c`, `b2t`, `b2r8`, `fx-p2a`, `fx-p2a2`, `fx-p2a3`, `polish-p1`, `gait-v2`, `motion-m1`, `visual-pilot`, `bulwark`, `bulwark-stuck`, `marksman-stuck`. `bulwark-angle` fails 3 of 75 and
  `marksman-angle` 1: checks on what one seeded stream makes the approved AI do; `cbd57c0` fails the same four, with the same numbers, once its letters' draws are kept apart (`lettersApart`, `tests/ui.mjs`).
  Not run: `integration-r0` (needs a `2ab24af` server), `b2r`, `b2r2` to `b2r7`, `demolisher`, `roster-*`, `move-v2`, `stuck-audit`. The production bundle was driven by taps on an emulated phone: no error, no missing file.
- **Left:** the "!" over a guard's head keeps its web font (`Enemy.js` is not edited).

### HUMAN VERDICTS, 2026-12-31 — THE NEW LOOK IS APPROVED AND IS THE DEFAULT, THE INTERFACE IS NEXT

> "lock motion and make the full look default for everyone"

- **The default is the full look.** A plain link gets V2C, P1, P2-A3, the B2-R10 Super, M1, W2, S1, F1, Z1 and C1 over the R1 gameplay rules. One new file decides it, `src/systems/look.js`, read once by
  `BootScene`; no part of the look and no frozen file changed.
- **It changes the fight for players**, not only the picture: W2's floor plans and holes, the B2 Super and its economy, evenly spaced rounds. All of it approved before.
- **Old links keep their meaning:** a link that names any part, or a baseline, is taken literally over bare R1. `?look=r1` is bare R1, the default from 2026-11-03 to 2026-12-31. "Opt-in" and "not the default" in the
  blocks below are history.
- **The hero on the title** is the new one with it; he is drawn smaller there so that he clears the tagline and the score.
- **Tests:** `tests/smoke-default.mjs` 40/40: the link rule, every part live, the plain link equals the long link over 900 ticks, four rooms load, run and restart. Full suite (59) on the plain link: **37 pass, 22 fail**.
  The 22 were written for the old look (old rooms' furniture, the shipped Super, hidden shipped drawings, "no flags" meaning R1) and now ask for `look=r1` (21; the 22nd was too short a wait in the new suite); rerun, 18
  of the 22 pass. The other four on `look=r1`: `vader` failed under load and passes alone (116/116); `pathing`, `deflect` and `boss-moves` also fail on the previous live build `04c85ec`, run beside it. **Not green.** Looked at one
  by one for the plain game: the rifle pickup is B2's approved OVERCHARGE, the "leaked" pod lines are permanent layers of the look, a nemesis dash is cut short by W2's new cover (full length on W1's plan).
- **It costs more than bare R1.** Production build, this container, software rendering, MIXED at sector 6, two runs each: script 5.4 to 5.7 ms a frame against 3.8 to 3.9, 100 and 106 frames in 6 s against 128 and 125,
  start-up script 1.3 s against 0.8, heap about 46 MB against 20. Says which way, not how much, on a phone.
- **Older suites after their links were changed:** `motion-m1`, `visual-pilot`, `polish-p1` pass; `b2r10` fails only on its known authorized `b2td` diff; `integration-r0` only for want of a `2ab24af` server. Stopped before they finished
  or never started: `fx-p2a3`, `b2r9`, `b2c`, `gait-v2`, `roster-2b`, `marksman-angle`, `bulwark-angle`, `b1`, `b0`.
- **Not measured: what the full look costs on a phone** (A08, iPhone 12). `?perf=1` on the plain link measures it; `?look=r1&perf=1` is the comparison.

Earlier the same day:

> "NEW UI goes live everyone. HUD and everything goes in the audit everything is subject. W2 was perfect perfect lock it in and approve. ITs so good gave a language much better than before. They are so good
> perfect I love it actually the latest works and the videos are CRIX's EXACT soul."

The third and fourth sentences answer two questions: which arenas, W1 or W2; and how the title logo, the repainted fighters, the evenly spaced bullets, the warning zones and the Super's color look on the phone. So:

| item | status since 2026-12-31 |
|---|---|
| W2 arenas and floor plans, `&world=w2` | **HUMAN-APPROVED / FROZEN 🔒**. W1 was not chosen: a comparison flag |
| Title logo, `src/title/`, no flag | **HUMAN-APPROVED / FROZEN 🔒** |
| Repainted fighters `&model=s1`; fire and Super `&shots=f1`; rings and warning zones `&zones=z1`; even rounds `&carry=c1` | **HUMAN-APPROVED / FROZEN 🔒**, as built at `04c85ec` |
| M1 motion, `&motion=m1`, with round 3's step dash | **HUMAN-APPROVED / FROZEN 🔒** ("lock motion") |
| New interface | authorized; built and live the same day; **HUMAN-APPROVED / FROZEN 🔒 2027-01-01**: the block above |

- **These approvals win over the headings and "open" lines in the blocks below**, which keep their text as history.
- **Interface (then not started; done since, see above).** Brief and pictures: `docs/evidence/ui-baseline/README.md`; map, traps, how to record an edit to a frozen file: `docs/engineering/ui.md`; the soul in
  words: `docs/engineering/identity.md`.

### CINEMA — A CAPTURE RIG AND A REEL (2026-12-30) — TOOLING ONLY, THE GAME IS UNCHANGED

- **HUMAN request:** beautifully directed, authentic footage for devlogs, trailers, shorts and documentaries, and a rig that can film it again.
- **`tools/cinema/`** (manual: its `README.md`): a second camera inside the running game, any commit from its own worktree, one simulation tick a frame, sound rendered with the
  picture. Nothing under `src/` or `tests/` was touched and nothing here is part of a build.
- **Plan, shot list, manifest, contact sheet, director's note:** `docs/evidence/cinema/`. The footage itself is not in the repository (size): it was handed over as ZIPs and
  `shoot.mjs` + `export.mjs` make it again from the commits named in the manifest.
- **Filmed:** 40 shots (56 clips with the matched versions, 75 files, 3 half-speed variants), ten builds from `e74def1` (first day) to `37b0273`. The interface and clean views of both
  gameplay runs are the same fight tick for tick; a refilmed clip gives the same picture MD5. No suite was run: no game file changed (`scope-ledger`, `enemy-frozen` clean, build OK).
- **Seen while filming:** the ceiling fans' shadows in Detention move the floor by 4 to 8 steps of brightness out of 255: nobody will see them on a phone. Not changed.
- **What it is not:** offline frames say nothing about performance; directed clips are not playthroughs; filming a candidate approves nothing. Every open verdict below is still open.
- **ROUNDS, the film (2026-12-31, HUMAN request: "your film"):** 1:49, native 4K, edited, scored and mixed from code in `tools/cinema/film/`; sources, builds and what is directed:
  `docs/evidence/cinema/ROUNDS.md`. A 0:26 upright cut goes with it. The MP4s were handed over, not committed. The word CRIX on the lane floor and the droid's routes exist only in the film. No game file changed.
- **THREE MORE FILMS (2026-12-31, HUMAN request: "at least three", each horizontal and vertical, "like a devlog", "more humor", less zoom):** PATCH NOTES (devlog, 966 commits in one run to the right),
  COUNT (launch trailer) and COLORS (a first reader), each as a 4K wide and a 1080x1920 tall cut. Editor, shot lists, edits and scores: `tools/cinema/films/`; every claim made on screen, what is staged, builds:
  `docs/evidence/cinema/THREE_FILMS.md`. They show the six candidates that still await a phone verdict and approve none. No game file changed. HUMAN on COUNT and the tall COLORS: "perfect" (PATCH NOTES not yet seen then); the closing CRIX logo was then repainted in the current pixel art
  (`films/mark.py`) and, on HUMAN instruction the same day, put on the game's title screen for everyone, no flag (`src/title/`; approved since). HUMAN on ROUNDS: "perfect", closest shots "too zoomed", characters "more centered".

### C1 — EVENLY SPACED ROUNDS, AND THE GUN MOVES WITH HIM (2026-12-30) — OPT-IN, APPROVED 2026-12-31

- **HUMAN verdict on Z1:** "Rings do help". Not a freeze and not a change of default. Nothing said yet about the warning zones or the Super's new colour.
- **HUMAN request:** rounds bunch up when he runs the way he shoots and spread when he runs the other way: "I want to fix this physics and also how it's presented."
  And: "look at the gun while we're running. It stays too stable. There's no bob."
- **`&carry=c1`** (goes on top of the others; also works alone, on the pistol and the rifle pickup): every ordinary round of his in the air flies at its own speed plus his
  along its line. 100 px apart standing, running at the target or backing away (were 100, 62, 138). **It changes the fight**: rounds are faster when he runs in (1380 px/s) and
  slower when he backs away (620). Hits are the same except on a man who keeps turning back while he backs away: 48 of 60, was 51.
  The Super, the pod, enemy fire, damage, reach and hit circles are unchanged. B2 stays frozen as built; this sits on top of it.
- **The gun** (inside `&motion=m1`): rides the stride with the hands on it, hangs low when he is not shooting, swings when he turns or stops; with `&shots=f1` rounds
  leave the barrel as drawn. Drawing only: 1040 ticks identical to `273bafb`, in the full look and in the shipped game.
- **Pictures, film, measurements, phone questions:** `docs/evidence/carry/README.md`. **Rules and traps:** `docs/engineering/carry.md`, `docs/engineering/motion.md` ("The gun has
  weight"). **Suite:** `tests/smoke-carry.mjs`.
- **Validation at `a581d83` and `7b61b68`:** full suite at `a581d83`, three suites at a time: **54 of 58, not green**. `pathing` also fails on `273bafb` (the build before this phase). `camera`, `clock` and
  `captain-visual` failed only under that load and pass alone. At `7b61b68` (one line simpler, same drawing): `smoke-carry` parts `gun` and `same` 63/63 (the whole suite was 102/102 at
  `a581d83`), `smoke-motion-m1` 82/82, `smoke-b2r10` 56/57 (its known authorized `b2td` diff), `enemy-frozen` and `scope-ledger` clean, build OK. Phone cost not measured.
- **Still open with the HUMAN:** W1 or W2 (or a mix), a word on `&model=s1`, whether warning zones read faster, the Super's colour, register #39.

### Z1 — RINGS AND WARNING ZONES, AND THE SUPER'S PLASMA (2026-12-30) — OPT-IN, APPROVED 2026-12-31

- **HUMAN verdict on F1:** on spotting and dodging enemy bullets: "Yes very good I like it a lot." On the Super: "I like the new super I just want the
  old colorway and make it better like reflection stuff but the raw plasma energy of white red was better than fire orange. After fixing continue to rings
  and warning zones." Not a freeze and not a change of default.
- **The Super** (inside `&shots=f1`): red plasma round a white core, plasma threads, its image in the deck, glints on the floor and lit edges on bodies and
  props as it passes, its own blast on walls. The red-hot gun while charging is the approved B2 reactor's and stays.
- **`&zones=z1`** (goes on top of the others; also works alone; WebGL only): attack warning zones, rings under every fighter, spawn marks, lock, reload,
  the Super's aim, mines, falling shells, the Captain's field and shock rings, all on the 4 px grid.
- **Drawing only.** A zone's shape, clock and hit test are the game's: 1200 ticks with every kind of zone and real hits are identical, in the full look and in
  the shipped game, and the painted ground matches `Telegraph.contains` to a cell and a half. No frozen file was edited; Vader's moves, the Champion and the
  Super's approved targeting (B2-R10) are drawn, not changed.
- **Audit, pictures, film, phone questions:** `docs/evidence/zones/README.md`, `docs/evidence/shots/super.jpg`. **Rules and traps:** `docs/engineering/zones.md`,
  `docs/engineering/shots.md` ("The Super's light"). **Suites:** `tests/smoke-zones.mjs`, `tests/smoke-shots.mjs`.
- **Validation at `e7d6707`:** full suite **53 of 57, not green**: `pathing` and `boss-moves`, both also failing on `b5cb499` (the build before this phase;
  `boss-moves` fails on a different pair of checks from run to run on either build). `harrower` failed one check under the three-way parallel load and another in 1 of 3 later
  runs, beside a second suite; the other 2 pass, as do 2 of 2 on `b5cb499`. `vanguard-front` failed only under load and passes alone. `smoke-zones` 83/83,
  `smoke-shots` 96/96, `smoke-models` 158/158, `smoke-world` 134/134, `smoke-motion-m1` 82/82, `smoke-b2r10` 56/57 (its known authorized `b2td` diff),
  `enemy-frozen` and `scope-ledger` clean, build OK. Phone cost not measured.
- **Not in this language yet:** Vader's saber (frozen), the aura's arcs (approved), off-screen arrows, damage numbers, bars over heads, touch buttons.
- **Still open with the HUMAN:** W1 or W2 (or a mix), a word on `&model=s1`, register #39.

### F1 — THE FIRE IN PIXEL ART (2026-12-30) — OPT-IN, APPROVED 2026-12-31

- **HUMAN:** "I want to move to things that are not the same language as rest of the game now. Like bullets and enemy bullets, firing."
  Then: "Start on bullets".
- **`&shots=f1`** (goes on top of the motion, arena and model flags; also works alone): every round, muzzle flash, strike, the marksman's sight
  line, the mini-bosses' weapons, the Captain's rifle, the hero's stream, rifle and Super, Vader's parry, catch and returned Super, the cluster
  pod. One upright 4 px grid, five shades a colour, a shape per weapon, out of the drawn barrel and into what is hit.
- **Drawing only.** Rounds, hit circles, speeds, timing and the fight's random stream are the game's: 1040 ticks with every kind of round are
  identical, in the full look and in the shipped game. Weapon presentation (P2-A3), B2 and projectile sizes stay frozen as shipped; no frozen file was edited.
- **Audit, pictures, film, phone questions:** `docs/evidence/shots/README.md`. **Rules and traps:** `docs/engineering/shots.md`. **Suite:** `tests/smoke-shots.mjs`.
- **Validation at `c88ebb4`:** full suite **54 of 56, not green**: `pathing` and `deflect`, both also failing on `886a1c3` (the build before this
  phase); `deflect`, known to be intermittent (`tests/README.md`), failed in 3 of 4 runs alone here and 3 of 3 there. Three more (`clock`, `vanguard-front`, `vanguard-reinforce`) failed only under the
  three-way parallel load and pass alone. `smoke-shots` 92/92, `smoke-models` 158/158, `smoke-world` 134/134, `smoke-motion-m1` 82/82, `smoke-b2r10` 56/57
  (its known authorized `b2td` diff), `enemy-frozen` and `scope-ledger` clean, build OK. Phone cost not measured.
- **NEXT (HUMAN):** rings and warning zones: done as Z1 above.

### S1 — DEPTH IN THE ARENAS, AND THE FIGHTERS REPAINTED (2026-12-30) — OPT-IN, APPROVED 2026-12-31

- **HUMAN verdict on W, round 1:** "Very very good. I am very astonished by the scope and details … a lot of things that lacks depth
  even though art is good it all looks too flat … I love the new additions I don't want any quality diminish and I just want depth
  and contrast so we can see the edges of things more". And: "ONE MORE CRUCIAL FEEDBACK … some models losing their shape because it
  is small and it is pixel art I want you to audit and find those and fix those best way." Not an approval or a freeze, and no
  choice between W1 and W2.
- **Depth**, inside `world=w1` and `w2`: one main light for every room, hard shadows one way, the deck darkest, tops lighter, edges
  drawn from height. Visible edge of an object: 34 to 69% before, 73 to 82% now.
- **`&model=s1`** (goes on top of either): the five troopers and their elites, the swarmling, the three mini-bosses and Vader
  redrawn shape first on the same sheets; the hero and the Shock Captain keep their approved drawing, cleaned up and lit; guns drawn
  on the pixel grid; mini-boss traits as gear you can read. Drawing only: the seeded fight is identical.
- **Authorized by this brief as candidates only.** Roster visuals, Vader, the hero and the Captain stay frozen as shipped; no
  frozen file was edited.
- **Audit, pictures, film, phone questions:** `docs/evidence/world/depth.md`. **Rules and traps:** `docs/engineering/models.md`,
  `docs/engineering/world.md` ("Depth"). **Suites:** `tests/smoke-models.mjs`, `tests/smoke-world.mjs`.
- **Validation at `2232edc`:** full suite **53 of 55, not green**: `pathing` and `boss-moves`, both also failing on `ed76107` (the build
  before this phase). Five more failed only under the three-way parallel load and pass alone. `smoke-models` 158/158, `smoke-world` 134/134, `smoke-motion-m1` 82/82,
  `smoke-b2r10` 56/57 (its known authorized `b2td` diff), `enemy-frozen` and `scope-ledger` clean, build OK. Phone cost not measured.
- **NEXT (HUMAN):** bullets and firing: done as F1 above.

### W — THE LIVING ARENAS (2026-12-30) — W2 APPROVED 2026-12-31, OPT-IN; W1 NOT CHOSEN

- **HUMAN brief:** "I want to dramatically audit the next visual overhaul the levels and textures. WE can do outstanding jobs
  more alive environments and better levels. Create the most ambitious plan aiming biggest jump in quality. I want you to make
  candidates and show me."
- **W1** (`&world=w1`): the four arenas repainted and lit by their own lamps, with life in them. Same floor plans; the fight is
  identical tick for tick. **W2** (`&world=w2`): the same look on four new floor plans, with holes that stop walking, let fire
  over, and are cleared by a dash. Both go on top of the M1 link.
- **What they are not:** a default, an approval, or an edit of a frozen file. The arenas stay frozen; this brief authorized
  candidates. W2 changes how rooms play: cover, routes, sight lines.
- **Audit, pictures, film, the seven-step plan, phone questions:** `docs/evidence/world/README.md`. **How it works, traps:**
  `docs/engineering/world.md`. **Suite:** `tests/smoke-world.mjs`.
- **Open:** the choice between W1 and W2, or per room; the cost on the A08 and the iPhone 12 (not measured); then the plan's
  step 2 (fighters lit by the room), which touches frozen roster visuals and needs the HUMAN's word.
- **Tests:** `smoke-world` 116 of 116 checks. **Full suite 50 of 54, not green:** boss-moves, pathing, music-tiers (each also
  fails on the previous live build `ab5eb3e`, run beside it) and vanguard-front (one check under load, 30 of 30 alone).
  `smoke-motion-m1` 82 of 82; `smoke-b2r10` fails only on the authorized `b2td` diff. Details: the evidence page, section 6.

### M1 — MOTION AND IMPACT (2026-12-29) — APPROVED / FROZEN 2026-12-31

- **HUMAN brief:** "I want to audit and overhaul the visual effects and animations. More animations for enemies and
  player (dashing is simple tween now could be dash animation and better visuals) … I want a good audit and set our
  quality level much much higher."
- **HUMAN verdicts:** round 1 "Almost everything is perfect its very good", **REJECTED: the flying dash**. Round 2 "The
  animations you did are very good", **REJECTED: the slide** ("I wanted a STEP DASH like we have on that enemy"). Not an
  approval or a freeze of the rest; no default changed.
- **Asked for round 3:** the step dash with XLR8's (Ben 10) way of starting and stopping, not his speed; not stretched, "like a unit
  dashing"; diagonal animations; a side walk whose feet do not face away from each other; and, "MOST IMPORTANT", a dash that
  looks right while firing in any other direction.
- **Round 3 (M1.2), awaiting the phone:** helmet, trunk and gun face the aim; legs, lean and cape follow the travel, for all 64
  pairs, running, shooting and dashing. The dash bursts off the line, runs and skids to a halt; its speed, distance and timing
  are the game's. A burst and a thump of its own (`&m1snd=0` off).
- **The slow-then-fast start the HUMAN saw** was found here and fixed for everyone on 2026-12-30 (engine fix `clock`, register #38).
- **What it is:** `&motion=m1`, live only over P1 (`visualPilot=v2c&polish=p1`). New painted animations for the hero
  (run, dash, breathing, hurt, melee, somersault, death) and every ordinary enemy (breathing, flinch, shot, bite, four kinds of
  death, spawn), new pixel explosions, blood, smoke and debris, and no more full-screen flashes for everyday events.
- **What it is not:** a default, an approval, or a change to any frozen file. It draws over them. Vader and the Shock
  Captain are drawn as before. The fight is identical tick for tick.
- **Audit, films, numbers, phone questions:** `docs/evidence/motion-m1/README.md`. **The quality bar and how the layer
  works:** `docs/engineering/motion.md`. **Suite:** `tests/smoke-motion-m1.mjs`.
- **Link:** the B2-R10 closure link plus `&motion=m1` (written out in the evidence README).
- **Full suite for round 3: 50/55, not green:** vader (one sampling check), flight, pathing, fx-p2a3 (section 7), b2r10 (the
  authorized `b2td` diff). None is new: vader, flight and pathing also fail on the previous live build `2af1b01` in reruns side by
  side; the other two failed the same way in round 2 (table in the evidence README). The M1 suite: 89/89 checks.
- **Open:** the phone verdict on the step dash, the run and the sound; the cost on the A08 (not measured); three default-build
  defects this work found (register #35, #36, #39).

### NEXT SESSION FOCUS — MOBILE PERFORMANCE (HUMAN, 2026-12-02)

- **The HUMAN's report, verbatim:** "our next target is optimizing performance because on my iPhone 12 and my
  Samsung Galaxy A08 the performance is not good like earlier builds."
- **Handsets:** Apple iPhone 12 and Samsung Galaxy A08. **Both now have B2-R10 figures** (EFI-2 bullet below,
  `docs/evidence/efi-2/handset-results.md`). The rest of this list, down to PERF-0, is as written on 2026-12-02,
  before any phone was measured.
- **What is known:** performance on both handsets is worse than on earlier builds, as the HUMAN plays it. Which
  build or link, which scenes and how much are NOT known.
- **What is NOT known:** there is no measured handset baseline for the latest configuration (the B2 closure links
  or R1), no FPS figure, no regression commit and no root cause. None may be assumed.
- **Instruments already in the repository:**
  - The B0 recorder (`?b0=<label>`, on in every B2 playtest link) logs real frame times on the handset: a
    `frameMs` histogram, long frames over 100 ms, the user agent and DPR. On game over its report offers Share
    JSON (`docs/evidence/b0-combat-baseline/README.md`, handset instructions). This is the cheapest real
    measurement.
  - Container rigs: `tests/diag-arena-perf.mjs`, `diag-vader-perf.mjs`, `diag-b2-perf.mjs`,
    `diag-fx-p2a-perf.mjs`, `diag-polish-p1-perf.mjs`, `diag-visual-pilot-perf.mjs`.
  - Earlier relative captures: `docs/evidence/b2-flagship/` (B2 vs the approved presentation, software GL with a
    4x CPU throttle), `combat-vfx-p2a3/perf.txt`, `combat-visual-polish-p1/perf.txt`,
    `visual-identity-v2c/perf.txt`, and the aura's per-frame cost in `b2-r5/`.
  - Each of those says the same thing: a container comparison, not a phone measurement. The B2 flagship README
    says outright that a handset has not been measured.
- **Harness limits** (`tests/README.md`, `docs/engineering/testing.md`):
  - Headless Chromium on a software rasteriser runs at 6–20 fps and is load-sensitive.
  - Two runs of an identical build differ by about 6.5% in frame time (`diag-vader-perf`). Read object, display-list
    and tween counts, not absolute frame times.
  - A container cannot reproduce an A08's GPU or an iPhone's thermal behaviour.
- **Boundaries:**
  - Optimization must preserve every approved or frozen system (CLAUDE.md "Human gates"; the B2 package as
    approved 2026-12-02 above).
  - Performance work that changes how an approved system looks, sounds or plays needs the HUMAN's say.
- **THE ENGINE FIXES ARE THE DEFAULT (2026-12-29, HUMAN: "Make fixes the default").** Tokens: `lc31`, `hudtext`, `gfx`, `b2td`,
  `tex`, `nofx`, `floor`. Evidence: `docs/evidence/perf-tex/default-on.md`. **Eighth, 2026-12-30 (HUMAN: "Fix the normal game"):
  `clock`**, one game speed from the first frame (register #38). Unlike the others it changes timing: that is its purpose.
  - `clock`, full suite: **50 of 56, not green:** boss-moves, deflect, readability, pathing, music-tiers (each also fails on the
    previous build `1ead759`, run side by side) and b2r10 (the authorized `b2td` diff). Two rigs had leaned on the
    slow start and were corrected, checks unchanged: the stepped ones (register #37) and `smoke-captain-closeout`, which now
    passes 6 of 6 here and 3 of 3 on `1ead759`. Counts: `docs/evidence/motion-m1/clock.md`.
  - No `eng` parameter = all eight. `?eng=off` = the game without them. `?eng=<tokens>` = exactly those, so older links that
    name tokens keep their meaning. **Older reference links (no `eng`) now run WITH the fixes: add `&eng=off`.**
  - Decided with the A08's freeze after a restart unexplained (`floor` suspected) and its GPU loss open (register #33). The
    link without `floor`: `?eng=efi2,b2td,tex,nofx`.
  - The gameplay default (R1) and the opt-in presentation packages (V2C, P1, P2-A3, B2) are unchanged.
  - Full suite 45/52, not green: boss-moves, flight, pathing, vanguard-front, readability, vader and deflect, and all seven
    fail on the previous build too.
- **GPU-LOSS RECOVERY (2026-12-29, HUMAN: "Build GPU recovery"): opt-in `?eng=on,keep`, NOT a default.** Evidence and limits:
  `docs/evidence/perf-tex/keep.md`. Container only: after five real GPU kills per run every texture and text is the same bytes.
  - Full suite: 49/52, not green: boss-moves, vanguard-front and vader, one check each; all three also fail on the previous build.
  - Waiting for a run on the Galaxy A08 with `&eng=on,keep&perf=2` and its export. The freeze after a restart there
    is still open (`floor` suspected).
- **PERF-TEX — THE STALLS (2026-12-28):** where `tex`, `nofx` and `floor` come from. Evidence:
  `docs/evidence/perf-tex/README.md`. Written while they were opt-in; "flag off" below is `?eng=off` today.
  - **Finding:** all pixel art is painted and uploaded at 4×4 canvas pixels per art pixel: 50.8 of the 58.2 MB of
    texture at the Title is 16 times redundant. Restarts repaint the Hangar floor on the main thread. Phaser builds 20
    effect shaders and 58.5 MB of framebuffers that nothing uses.
  - `?eng=tex` (textures at true resolution, one upload per frame), `?eng=nofx` (unused effect pipelines not built),
    `?eng=floor` (next floor painted in a Web Worker; Vader's chamber is always painted as shipped). Each its own
    token, none part of `efi2`. No frozen file changed.
  - **Container only, no phone figure:** worst restart frame 3 to 4x shorter in WebGL and 5 to 6x in the Canvas renderer
    (one earlier WebGL run: first restart 2x), page-load frame 1.6x, first run start 1.3x. Room change 1.1x to 1.5x, not
    proven; a sector's last clear unchanged.
  - **Same game:** flag off is identical to `d1803e0` (state, GL stream, pixels). Flag on is identical in state and
    pixels, except the Hangar floor: 15 pixels off by 1/255 (Chrome's `OffscreenCanvas` clips without anti-aliasing).
  - **Full suite 44/52, not green, no failure traced to this work:** boss-moves, champion, flight, pathing, vader and
    deflect fail on `d1803e0` too; captain-step passes standalone 3/3; vanguard-front fails 8 of 24 here and 11 of 24 on
    `d1803e0`. Phase suites outside run-all: 16 of 19; b2r9, b2r10 (audio pin moved by EFI-2) and stuck-audit are older.
  - **GALAXY A08, FIRST CANDIDATE RUN (2026-12-29): the phone LOSES ITS GPU.** `docs/evidence/perf-tex/gpu-loss.md`.
    It runs WebGL (79.6 fps in the one export), then fails: white screen, or, after a reload into the Canvas renderer,
    sprites gone. Both reproduced by killing the browser's GPU process; shipped behaviour, no leak found. Cause on the
    phone unknown. `eng=floor` is SUSPECTED of a ~470 ms freeze 0.5 s after each restart. PERF exports now carry `gpuLog`.
    Next, if the HUMAN tests that phone again: `eng=off`, `eng=efi2,b2td,tex,nofx` and no `eng`, one export each.
  - **PC PAIR AND iPHONE 12 CANDIDATE RUN (2026-12-29), HUMAN: "it was good"** (not recorded as an approval).
    `docs/evidence/perf-tex/device-results.md`. PC: restarts 70 to 90 ms down to 21 ms or less, play at the screen's limit in
    both arms. iPhone: 59.1 fps, no GPU loss, five clean restarts. The A08's restart freeze appears on neither.
  - **Title font FIXED for everyone (2026-12-29, HUMAN: "Fix the title font"):** register #32.
- **B3 (the explosive shotgun) is DEFERRED** until mobile performance is recovered.
- **Supporting engineering task:** the testing-infrastructure audit (UNRESOLVED-WORK REGISTER #30). Test iteration is
  too expensive (R9's `run-all` took 68m48s). Audit only: no assertion, frozen contract or historical evidence may be
  weakened, and it is not a gameplay milestone.
- **PERF-0 / TEST-0 — DIAGNOSTIC PHASE DELIVERED (2026-12-04), AWAITING HUMAN REVIEW.** Diagnostic tooling and
  documentation only: no shipped source changed, no optimization implemented, `FRIX` not moved.
  - Evidence: `docs/evidence/perf-0/README.md` (manifest, harness audit, ladder A–E, ranked attribution, historical
    comparison, optimization plan); `handset-protocol.md` (three B0 links, about 15 minutes per phone);
    `test0-audit.md` (register #30).
  - Tools: `tests/diag-perf0.mjs`, `tests/perf0-report.mjs`.
  - Measured in the container (software GPU; not phone figures):
    - per-frame garbage of 1.3–2.9 MB in every configuration, 96% of it Phaser Graphics re-tessellation;
    - fill cost concentrated in the HUD, Graphics and additive layers;
    - one-off mid-game texture-upload hitches (the P1-A room banner; first-use textures);
    - the HUD hp text re-uploaded every frame;
    - B2 audio node churn;
    - listener accumulation on restart (register #31).
  - The approved B2-R10 package costs no more main-thread CPU per frame than R1 in this harness.
  - No handset figure, regression commit or root cause is established.
  - Next: the HUMAN's handset runs and an optimization brief. Proposed first: the exact, low-risk rows 1 and 4 of
    the plan, then the Graphics tessellation cache with a pixel-identity proof.
- **EFI — ENGINEERING FOUNDATION INITIATIVE — DELIVERED (2026-12-10), AWAITING HUMAN REVIEW.** Opt-in only: nothing
  is a default, `FRIX` was not moved, no handset has measured anything, B3 not started.
  - Evidence and the HUMAN's decisions: `docs/evidence/efi/README.md` (verification levels; §9 decisions).
  - Opt-in candidates, each proven identical to `feaca08` with its flag off (state, GL-stream and pixel judges):
    `?eng=lc31` (register #31: listener growth per restart +9 / +10 → 0 / +1; the heap slope is unchanged and
    unexplained), `?eng=hudtext` (the hp readout's redundant per-frame texture upload removed: about one fewer
    upload per frame, pixels identical), and the `?perf=1` / `?perf=2` recorder for handset A/B runs.
  - The Graphics geometry cache is an isolated lab prototype (`tests/lab/proto/gfxCache.mjs`), not in the game.
  - Testing (register #30): scope ledger v2 with whole-content pins and the restored live-tree freeze, tier 1
    (`node tests/scope-sections.mjs`, 20 contracts, about 7 s), impact selection (coverage map not built), and a
    sim-conversion pilot with mutation proof. `npm run smoke` is unchanged and remains the release gate.
  - Corrections to PERF-0's interpretation: `docs/evidence/perf-0/CORRECTIONS.md` (raw evidence untouched).
  - Closing `run-all` (at `fada6c4`, every suite flag off): **44/52, NOT green, none caused by EFI.**
    - pathing and vanguard-front pass standalone;
    - champion, captain-visual, captain-closeout and champion-placement fail on `feaca08` too, at the same checks;
    - arcgrenade and captel fail intermittently on both builds; arcgrenade is newly seen, register #9.
    - Details: `docs/evidence/efi/raw/run-all-reruns/README.md`.
- **EFI-2 — INTEGRATION, PERFORMANCE RECOVERY & ENGINEERING READINESS — ACCEPTED FOR OPT-IN DEVICE EVALUATION
  (HUMAN, 2026-12-12), DEPLOYED TO `FRIX`; HANDSET ROUND CLOSED (HUMAN, 2026-12-28) WITHOUT A VERDICT.** Not approved, not
  rejected, not frozen, not a default.
  - **HUMAN decisions (2026-12-12, `decisions.md`):** EFI-2 accepted for opt-in device evaluation, including `gfx`,
    `hudtext`, `lc31` and the separate `b2td` correction; the widened HUD.js exception accepted for its reviewed
    font and WebGL-restoration behaviour only; the seven test-assertion repairs and the four-tier workflow accepted
    (impact selection is an iteration aid, not a replacement for full release verification); retirement of
    `smoke-champion` deferred. Not authorized: new optimizations, gameplay changes, default promotion, B3.
  - **Deployed (2026-12-12):** `FRIX` fast-forwarded `7239efb..dbcaeda`; Pages workflow run #330 (`49040746518`)
    succeeded at 23:34 UTC. The live build stamp is `dbcaeda 12-12 23:33`. Application source identical to
    `7c21830`. Deployment check on the live site: PASS, 51 of 51 (build identity, resolved `?eng` tokens, gfx-cache
    activation, PERF DATA export) on the three handset links (`docs/evidence/efi-2/raw/deploy/`). Later commits
    (this record) are docs only and are not deployed: `FRIX` stays at the verified `dbcaeda`.
  - **First handset results (2026-12-22, `docs/evidence/efi-2/handset-results.md`; figures from the HUMAN, confirmed
    against the four JSON files, which are not in the repository):** iPhone 12, ABBA, four sessions on `dbcaeda`. Candidate vs B2-R10: update −52 %, render CPU
    −42 %, uploads −71 % per frame; fps (59.1) and p95 (21.25 ms) identical, both at the 60 Hz cap. HUMAN: "it was
    good both version". This is not a verdict.
  - **Round closed (HUMAN, 2026-12-28).** No more phone files will come. The Samsung gave one usable run, on B2-R10
    only (relayed figures, file not seen here): 83.7 fps, p95 22.25 ms, render CPU 4.62 ms, a 1.2 s first run start
    and 0.6 s per restart. Never measured on a phone: the candidate on the Samsung, and restarts on the candidate
    (`lc31`, `b2td`).
  - **For the next performance session:** the stalls EFI-2 does not touch are Title start (1.0–1.3 s, iPhone), run
    start and room change (0.15–0.34 s, iPhone), a sector's last clear (about 70 ms, iPhone) and the Samsung's run
    start and restarts. The Samsung's draws and uploads read 0, which suggests Phaser's Canvas renderer (inferred, not
    confirmed): check that first, because `gfx` works only on WebGL. The HUMAN will brief this work in a fresh
    session; none of it is authorized here.
  - **What was not done:** no default moved, no approval claimed, B3 not started. Final application source
    `7c21830`; later commits are tests, lab and docs only.
  - **Evidence and decisions:** `docs/evidence/efi-2/README.md` (executive report), `findings.md`, `tests.md`,
    `reviews.md`, `decisions.md` (the HUMAN's decisions), `handset-protocol.md` (iPhone 12, Galaxy A08; the three
    links, the short and the complete ABBA protocol, and how to export the JSON).
  - **The candidate then (part of the default since 2026-12-29):** the B2-R10 link + `&eng=efi2,b2td`.
    - `efi2` = `lc31` + `hudtext` + `gfx`. `gfx` is the Graphics geometry cache, now integrated.
    - `b2td` is the separate B2 teardown exception, its own commit `0870d6a`.
    - Recorder: `?perf=1|2`, with an in-game Export JSON on Pause and game over.
  - **Lab results** (desktop Chromium, software GL; not phone figures):
    - Equivalence: flag-off is EQUIVALENT to `91cc253` and `feaca08` on state, GL stream and pixels, and so is
      every historical comparison flag. The candidate is EQUIVALENT on state and pixels in every workload, the
      handset links included.
    - Cost: CPU frame time −43% to −55%, allocation −53% to −82%, cold-start texture uploads 75 → 15.
    - Memory: per-restart game-object retention is gone with the package; V8 growth on E is 0.129 → 0.056 MB per
      restart.
  - **Testing (register #30):**
    - Repairs: six assertions in five suites repaired with mutant A/B, plus arcgrenade's room-sweep check
      (2026-12-12; v2.2 after two reviews and AB7–AB9, `tests.md` §B).
    - Ledger v4: a re-pin cannot widen a frozen-file exception.
    - Impact map: built from 2 merged coverage runs of the 52 run-all suites and validated (`tests.md` §E; one run
      was shown to be a sample: 20% of spans differ between runs).
    - The four-tier workflow: `tests.md` §F.
  - **Closing `run-all`:** **45/52, NOT green, none caused by EFI-2.**
    - boss-moves, flight, pathing and vader fail standalone AND on `feaca08` and `91cc253`;
    - champion crashes as before;
    - captain-rifle passes standalone;
    - the arcgrenade room-sweep check was defective (it counted the room's population) and is repaired, validated
      separately; 45/52 stays the official result, with no blanket green.
    - Details: README §Integration gate.
- **B2 is CLOSED (HUMAN, 2026-12-04):** B2-R10 (`&b2ud=1`, the unified five-pellet fan) is HUMAN-APPROVED / FROZEN 🔒
  as the final accepted Super targeting design. No B2 verdict is outstanding and no further targeting refinement is
  to be proposed (B2 history below).

### CURRENT STATUS — 2026-11-03 — READ BEFORE TOUCHING ANY CODE

- **R1 — THE INTEGRATED CONFIGURATION IS THE PRODUCTION DEFAULT.** HUMAN
  verdict (2026-11-03) after the R0 handset review: old production vs the
  integrated configuration C — PASS, C preferred; Marksman stuck-B off vs on —
  PASS, the correction accepted; further play incl. SNIPER NEST — PASS, fair;
  "Let's roll." Recorded decisions:
  1. R0 configuration **C is HUMAN-APPROVED for production** and is now what
     a player gets with NO query flags: roster v1, move v22, gait v2,
     `bulwarkStuck=early`, `marksmanStuck=early`, `marksmanAngle=1`,
     `bulwarkAngle=1`.
  2. **Marksman stuck-B (`marksmanStuck=early`) is HUMAN-APPROVED / FROZEN 🔒**
     in that tested integrated configuration (`prog` remains rejected).
  3. T1 (`0b772cf`), T2 (`37135c9`), Bulwark stuck-B (`4f09af6`+`f8ea738`),
     roster v1, gait v2 and movement v2.2 keep their own approvals and stay
     FROZEN — the rollout changed none of them, not a parameter.
  The rollout itself is a CONFIGURATION commit, `7bd6e6f` (`systems/debug.js`
  "THE GAMEPLAY BASELINE" + one call in `BootScene`), separate from those
  gameplay approval commits. **`?baseline=legacy` is the pre-R1 game** (the
  default up to `2ab24af`, tick for tick); each flag still overrides one
  switch (`?marksmanStuck=off` is R0's B). Evidence: R0 notes, "R1" section;
  `tests/smoke-integration-r0.mjs`.
- **KNOWN DEFECT SHIPPED WITH THE DEFAULT — NOT RESOLVED, NOT APPROVED
  BEHAVIOUR:** the v2.2 Gunner/Rifleman planted-shot deadlock (register #6) —
  25–46s blind holds in 5/12 integrated `hide` progression runs. The human
  authorized the rollout without folding a fix in. The proposed separate
  correction is **G1 — v2.2 planted-shot release** (an opt-in seam; reopens
  frozen v2.2) — NOT authorized.
- **VISUAL IDENTITY V2C — HUMAN-APPROVED / FROZEN 🔒 (2026-11-05) as the
  protected visual baseline; OPT-IN (`?visualPilot=v2c`), NOT the default.**
  HUMAN verdict: *"V2C is a pass."* It approves the cumulative V2C package: the
  V2 Mandalorian protagonist, the V2 small green crawling swarmlings, the V2B
  crates, consoles, machinery, material relief and shadows, and the V2C Hangar
  ground (materials, functional zones, surface wear). These are no longer
  candidates. **R1 stays the no-flags production default**: the visual
  approval does not authorize promoting V2C (a separate HUMAN decision). The
  historical comparison flags `?visualPilot=v2` and `?visualPilot=v2b` stay
  functional with their existing outputs. Deliveries, in order:
  - **V2 (`?visualPilot=v2`) — HUMAN verdict 2026-11-04: DIRECTION ACCEPTED,
    NOT FROZEN** *(superseded: its protagonist and swarmling are frozen within
    the V2C approval; the flag stays as a historical comparison)*. The V2
    protagonist and the V2 `swarmling` (skitter drone, `vp-swarm`) were then
    the leading candidates; the white `grunt` Riflemen and the
    V1 roster are satisfactory and untouched. The Hangar pass was judged
    technically clean but too subtle at phone size. Kept exactly as delivered.
    Evidence: `docs/evidence/visual-identity-v2/`.
  - **V2B (`?visualPilot=v2b`) — HUMAN handset verdict 2026-11-04: A DEFINITE
    IMPROVEMENT; its objects are ACCEPTED and must be preserved** (crates,
    consoles, machinery relief, height-projected shadows, lighting direction),
    as are the V2 protagonist and swarmling. Not frozen at the time *(superseded:
    frozen within the V2C approval)*; not a default. One criticism: the floor
    lacks ground feel. Kept exactly as delivered.
    Evidence: `docs/evidence/visual-identity-v2b/`.
  - **V2C (`?visualPilot=v2c`) — delivered 2026-11-04 (`56b10d7`); HUMAN
    verdict 2026-11-05: "V2C is a pass" — APPROVED / FROZEN 🔒.** V2B in every respect (textures and bodies
    byte-identical) except
    the Hangar GROUND: fields from the room spec (lane, apron, staging bay,
    general deck), real slabs (joint, lit catch, chamfer, fasteners, per-plate
    tone), heavy expansion joints, a kick strip at the walls, purposeful wear
    (wheel paths, operator stands, grime at every object's foot, a soot fan
    aft of the shuttle), no hex tiling. Evidence, links, rationale and the
    human questions: `docs/evidence/visual-identity-v2c/README.md`.
  - No flag = R1 exactly: `tests/smoke-visual-pilot.mjs` (R1 / V2 / V2B / V2C
    — textures, bodies, `Math.random` draws, seeded replays, LIGHTS OUT,
    restart and reload; R1, V2 and V2B identical to the V2B build `7a75e1e`).
  - **P1 — Combat Visual Polish: HUMAN-APPROVED / FROZEN 🔒 (2026-11-05),
    opt-in `?visualPilot=v2c&polish=p1`, NOT the default.** HUMAN handset
    verdict, per component: **P1-A mobile banners — PASS; P1-B Super-ready
    indicator — PASS; P1-C player weapons — PASS.** All three are the accepted
    P1 visual presentation layered over V2C; preserve the exact approved
    designs and behaviours (`b73eb40`), and do not reopen them on the earlier
    agent reservations (evidence README "Known limitations"). R1 stays the
    no-flags default; promoting V2C or P1 is a separate HUMAN decision. As
    delivered:
    `polish=p1` is honoured only with `visualPilot=v2c` (ignored with no pilot,
    `v2` or `v2b`). **P1-A** banners (register #23): measured, width-aware type
    scale (60 / 44 / two-line 42px), fitted to the exit tween's 1.16x peak with
    a 24px margin and clear of the pause button; lanes for combo / medal / sign;
    the sector sign's directive inside its plate and its slam on the canvas.
    **P1-B** Super-ready (register #22): the red aura replaced by a segmented
    ground gauge (charging) and a turning ice-white ring with violet pawls
    (ready), ping / spend / suppressed states. **P1-C** weapons (register #24):
    new `p1-*` pistol, rifle and blade in the V2 hero's language, his glove and
    cuff on the grip, bore on the aim ray. Seams only: `systems/p1Banner.js`,
    `p1Paint.js`, `p1Player.js`, one call each from HUD / GameScene /
    PreloadScene; `Player.js` and every frozen file untouched. Proof:
    `tests/smoke-polish-p1.mjs` (V2C / R1 / V2 / V2B identical to `56b10d7`,
    seeded replays A vs B identical). Evidence, links and the HUMAN questions:
    `docs/evidence/combat-visual-polish-p1/README.md`.
  - **P2 — COMBAT VFX & WEAPON IMPACT (HUMAN direction, 2026-11-05)** replaces
    the earlier proposal as the next milestone: *P2 — Arena Visual Identity
    Expansion* (Reactor Junction first) is **POSTPONED, NOT CANCELLED**. P2
    begins with **P2-A — Blaster Fire & Impact Visuals** (the player's ordinary
    pistol and DC-15 rifle: muzzle, projectile, contact on bodies / armour /
    metal / shields); Super and melee effects are a separate P2-B.
  - **P2-A — CANDIDATE, delivered 2026-11-05, opt-in
    `?visualPilot=v2c&polish=p1&fxPilot=p2a`, NOT approved, NOT frozen, NOT the
    default — awaiting the HUMAN handset verdict.** Honoured only with P1 live.
    A seam over the shipped fire / contact code (`systems/p2aFx.js`, textures
    `systems/p2aPaint.js`, one install call each from GameScene / PreloadScene,
    the flag in `debug.js`): the shipped bolt is hidden (texture, body, scale
    untouched) and drawn as a distance-based tracer; the muzzle is pinned to
    the live P1 barrel face; contacts land on the body's rim (riding the
    target), on the cover's collider face over its art, and on a shield's arc;
    the roster-v1 Bulwark field is untouched and the tracer ends on it.
    Replaced particle emissions go to invisible parity twins, so every
    `Math.random` draw is kept. Proof: `tests/smoke-fx-p2a.mjs`; evidence,
    links, diagnosis and HUMAN questions:
    `docs/evidence/combat-vfx-p2a/README.md`. Still not authorized: G1, Gunner
    AI, SNIPER NEST balance, any enemy or content phase, hero detail, actor
    shadows, P2-B (Super / melee VFX), P2 Arena (postponed), propagating V2C
    to other arenas, making V2C, P1 or P2-A the default, or changing any
    approved V2C / P1 design.
  - **P2-A HUMAN PLAYTEST (2026-11-06, a 46.6s handset recording):** the new
    projectiles are much easier to see; the pistol muzzle flash is too subtle
    and is obstructed while the shield or the Super-ready ring is up; the
    rifle's model, projectile and firing are preferred. HUMAN proposal,
    authorized as a candidate: make the rifle presentation the STANDARD
    weapon over the unchanged pistol mechanics, and the rifle pickup an
    OVERRIDE firing mode (its existing three-shot burst). P2-A is NOT approved
    or frozen; it keeps its comparison output (`fxPilot=p2a`).
  - **P2-A2 — PRIMARY CARBINE & OVERRIDE — CANDIDATE, delivered 2026-11-06,
    opt-in `?visualPilot=v2c&polish=p1&fxPilot=p2a2`, NOT approved, NOT
    frozen, NOT the default — awaiting the HUMAN verdict.** Built on the P2-A
    layer (`systems/p2a2Loadout.js`; styles in `p2aFx.js`; textures in
    `p2aPaint.js`; the flag in `debug.js`; no other source file changed). The
    hero always carries the P1 rifle (placed by P1's own hold code); the
    ordinary fire path — pistol ammo, cooldown, bolts, damage, recoil, all
    unchanged — is drawn as the carbine's single-shot STANDARD; the rifle pickup
    (still `'rifle'`, 27 rounds, three-shot burst) is drawn as the OVERRIDE
    module with an OVERRIDE / 3-SHOT BURST HUD readout; in front of the body the
    keylined ignition core draws over the shield bubble. The pistol, its P1
    art and its P2-A effects are preserved for R1 / P1 / P2-A. Proof:
    `tests/smoke-fx-p2a2.mjs`; evidence and HUMAN questions (A: the loadout;
    B: muzzle visibility): `docs/evidence/combat-vfx-p2a2/README.md`.
  - **P2-A2 HUMAN VERDICT (2026-11-06): directionally ACCEPTED for continued
    development — NOT approved, NOT frozen.** Keep its rifle model, STANDARD
    pistol mechanics, OVERRIDE three-shot mechanics, projectile effects and
    muzzle-depth solution; P2-A2 stays byte-identical under `fxPilot=p2a2`.
  - **P2-A3 — OVERRIDE REFINEMENT — CANDIDATE, delivered 2026-11-06, opt-in
    `?visualPilot=v2c&polish=p1&fxPilot=p2a3` (and the STANDARD-discharge A/B
    `&muzzle=sharp`), NOT approved, NOT frozen, NOT the default — awaiting the
    HUMAN verdict on each of four refinements.** Over P2-A2
    (`systems/p2a3Override.js`; the sharp variant in `p2aFx.js`; textures in
    `p2aPaint.js`; flags in `debug.js`; `p2a2Loadout.js` and every other source
    file untouched). (1) The OVERRIDE count and bar follow `secondaryAmmo` on
    every shot (register #28 — read once a frame, the HUD's own refresh re-run
    only on a change, no event added); (2) the readout: the count as the
    panel's largest type, a three-round symbol, the bar cut every three
    rounds, `OVERRIDE` under the panel; (3) the active state: the rifle's power
    cell (magazine + three pips, pixels the P1 rifle already has), an engage
    beat, a flick per round, a low-ammo pulse, and a run-dry beat ending in a
    `STANDARD` tag in the HUD; (4) `muzzle=sharp`: the same discharge with a
    shorter persistence, measured against the current one (not chosen). Proof:
    `tests/smoke-fx-p2a3.mjs`; evidence, measurements and HUMAN questions:
    `docs/evidence/combat-vfx-p2a3/README.md`. Not started: P2-B, arena art.
  - **P2-A3 HUMAN VERDICT (2026-11-09): APPROVED / FROZEN 🔒** — *"Close
    P2-A3 using my final HUMAN verdict as APPROVED. Freeze only explicitly
    approved visuals, preserve all R1/V2C/P1 contracts, and record the
    selected muzzle variant."* Muzzle variant selected: **Sharp**, made the
    P2-A3 default (HUMAN answer: "Make sharp default") — `fxPilot=p2a3` draws
    the sharp STANDARD discharge; `&muzzle=current` keeps P2-A2's flash as a
    comparison flag (`muzzle=sharp` accepted, = default). FROZEN: the opt-in
    configuration `?visualPilot=v2c&polish=p1&fxPilot=p2a3` (all four
    refinements, over the P2-A2 loadout and P2-A effects it carries). Still
    opt-in, NOT the production default (R1). Not frozen by this verdict: the
    standalone `fxPilot=p2a` / `p2a2` comparison outputs, `muzzle=current`.
    No gameplay changed (seeded replays identical to P2-A2 / P1).
  - **NEXT MILESTONE (HUMAN, 2026-11-09): B0 — Combat Baseline: Real-Play TTK
    & Weapon Economy** — *"strictly measurement-only. No weapon, ammo,
    damage, Super, enemy or combat-balance changes are authorized."*
  - **B0 PHASES 1–2 DELIVERED (2026-11-09): THE OPT-IN MEASUREMENT BUILD
    `?b0=1|A|B` — NOT a gameplay change, NOT a default, awaiting the HUMAN
    handset runs A (gun-forward) and B (natural).** Links (V2C+P1+P2-A3 over
    unchanged R1 gameplay):
    `https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b0=A`
    and `…&b0=B`. Records enemy TTK (spawn / first-seen / first-damage to
    death, hits, attacks before death, blocks; survivors apart), STANDARD /
    OVERRIDE / CLUSTER economy (fired, hit, blocked, cadence, empty-ammo time,
    dry presses), Super and melee (charge, held-ready, casts, hits, damage,
    kills), REAL durability by source (overkill and shield blocks apart),
    incoming damage by source, wave pacing and frame pacing; the end-of-run
    DOM report opens on game over (Share / Download / Copy JSON, runs kept on
    the phone, a reload recovers the run). `src/systems/b0Telemetry.js`,
    `b0Report.js`; the flag in `debug.js` / `BootScene`; GameScene gains
    debug attribution tags only (`_shotSrc`, `_hurtBy`, `_dmgSrc` on the
    Vader bullet path and around the volatile blast — `?captel=1` now reads
    volatile chain damage as `other`). Proof: `tests/smoke-b0.mjs`
    (46/46 against `dc7d9ea`; 34/34 re-run after the autosave change; selftest OK); flag off = `dc7d9ea` tick for tick, flag on = off.
    Evidence, definitions, limitations and the handset instructions:
    `docs/evidence/b0-combat-baseline/README.md`. STOP after the instrument:
    no combat change is proposed or authorized before the HUMAN recordings
    and data are analysed.
  - **B0 HUMAN PLAYTESTS (2026-11-10):** runs A and B received (desktop
    Chrome); analysis delivered in chat (the B0 Combat Evidence Report).
    HUMAN clarification: frequent Super use and rapid chaining are FUN and
    INTENTIONAL; self-recharge stays; STANDARD must become more satisfying.
  - **B1 — COMBAT EXPERIMENTS `?b1=G|M|S` (2026-11-10): HUMAN-AUTHORIZED
    EXPERIMENTS ONLY, opt-in, NOT approved, NOT frozen, NOT a default.**
    All three share a STANDARD rifle (10 rounds, 110ms, 260ms sequential
    regeneration, hold-to-fire, damage 120). G: Super R1. M: Super 300/pellet,
    ~90px push, 25% slow 1.5s. S: 150/pellet, ~180px push, 40% slow 2s. The
    changed Super hits ordinary enemies only (nemesis, Shock Captain, Vader,
    afterimages keep R1); one push and one slow per enemy per cast; 600ms
    re-push immunity; no punish multiplier; no charge change; OVERRIDE
    unchanged. `src/systems/b1Combat.js`; flag in `debug.js` / `BootScene`;
    GameScene: the install and one branch at the Super-pellet hit. B0
    telemetry gained input mode, charge sources and the B1 block. Proof:
    `tests/smoke-b1.mjs`. Links, mechanics, limitations:
    `docs/evidence/b1-combat-experiments/README.md`. Awaiting the HUMAN
    recordings and verdicts; no promotion without a separate HUMAN decision.
  - **B1 HUMAN PLAYTESTS (2026-11-11): G, M and S played (desktop Chrome,
    Sectors 1-2); NOT approved.** Verdict: the automatic STANDARD "fires
    more frequently but doesn't look or feel satisfying" (bullets, tracers,
    cadence, feedback, ammunition presentation); the Super "recharges itself
    far too aggressively" and chaining makes each blast less special. Measured
    in the three exports: Super pellets supplied 67.5% / 76.4% / 79.0% of
    credited Super charge; the meter sat ready 63-68% of active time; gun
    charge was 81-82% wasted on a full meter; the hold cadence collapsed
    (9-13% of intervals at the 260ms trickle); hp lost per wave 418-552
    against 253 in B0, one death each in M and S. Two B2 design reviews were
    delivered in chat (analysis only). B1 stays opt-in and unchanged.
  - **B2-1 — THE FLAGSHIP EXPERIMENT `?b2=A|B` (2026-11-12): HUMAN-AUTHORIZED
    EXPERIMENT ONLY, opt-in, NOT approved, NOT frozen, NOT a default.** One
    automatic rifle on a reusable weapon / presentation layer; A = that
    weapon on the R1 Super economy, B = on the DAMAGE economy; `&b2range=1`
    = a firing range; `&b2x.<knob>=<n>` = one tuning value. The weapon: press
    = the stream starts, one 100ms cadence, 65 damage, a 40-round magazine
    in its own state (`PLAYER` untouched) with an automatic 0.9s reload, a
    top-up off the trigger and an instant reload on a Super cast; it picks
    its own target (clear line, lethal bookkeeping, lead, sweep) unless the
    stick is dragged; a round carries the knockback vector (= `Enemy.damage`'s
    90ms AI suspension) only once per target per 600ms (the IMPACT BUDGET;
    enemy AI untouched); the OVERRIDE pickup becomes 80 hot rounds; SPACE is
    the trigger only, the Super is F / ENTER / its button. Economy B: both
    meters fill from durability the WEAPONS removed (Super 1000, Broken Wings
    1600; Broken Wings damage counts at half for the Super, a nemesis at
    0.34, the Super's own damage at nothing; no refund). Presentation
    (HUMAN-authorized to depart from P2-A3 / P1 / V2C WHILE THE FLAG IS ON):
    streak tracers, a charge-driven colour ramp on tracer / muzzle / floor
    light / barrel ember ("the gun is the meter"), a hit hierarchy, rolled-up
    damage numbers, a magazine bar at the hero, a three-band weapon voice with
    a music duck. `src/systems/b2Flagship.js`, `b2Feel.js`, `b2Voice.js`,
    `b2Range.js`; the flag in `debug.js` and ONE `BootScene` line; GameScene:
    the install and ONE branch at the ordinary projectile hit. The B0
    instrument gained recovery (hp / shield by source, lowest hp per wave),
    per-enemy stagger time and a `b2` block. Proof: `tests/smoke-b2.mjs`
    (88/88; flag off = `266b1ac` tick for tick, B1 links included; smoke-b1
    71/71, smoke-b0 46/46; run-all NOT re-run); cost:
    `tests/diag-b2-perf.mjs`. Links, mechanics, measurements, deviations and
    limitations: `docs/evidence/b2-flagship/README.md`. The final verdict
    needs HANDSET play; no promotion without a separate HUMAN decision.
  - **B2-1 HUMAN PLAYTESTS (2026-11-16): B2-B is the PREFERRED balance and
    damage candidate (keep its mechanical tuning); NOT approved / frozen.**
    Verdicts: the Super indicator's progression ("thin red strips into bright
    white firework-like effects") is weak; the Super must fire on F RELEASE;
    holding F must allow locking several targets while pivoting; a CRITICAL
    bug: gun tracers appear detached / beside the hero when shooting empty
    space (firing range).
  - **B2 CLOSURE (2026-11-16), opt-in, NOT approved, NOT a default.**
    (1) TRACER BUG FIXED for every B2 link: b2Feel keyed a body contact by
    the POOLED bullet and never cleared it, so a recycled bullet that missed
    drew its streak ending at its previous life's kill site. Contacts now
    carry the round's generation and are consumed (presentation only;
    `tests/diag-b2-tracers.mjs`: 641 violations before, 0 after, on the same
    instrument; `&b2dbg=1` overlay). (2) CANDIDATE `&b2c=1`
    (`src/systems/b2Super.js`): Super on F / ENTER release; tap = the shipped
    fan at the nearest enemy (the touch release's rule; B2-1's F fired on the
    press along the current aim / facing); hold = targeting (nearest locked,
    mouse or movement pivots a 22-degree cone, 110ms dwell locks, up to 5),
    release = one cast with one directed pellet per lock; the fan's centre
    follows the heading only after an explicit aim (mouse moved 24px, touch
    drag), else the first lock / nearest; cancels on focus loss / pause /
    death / suppression / meter loss / a touch hold the HUD resume reset
    dropped; touch Super button feeds the same machine. Keyboard holds set no
    `superAiming` (no camera lead); touch holds set it as shipped, so the
    frozen camera's lead is unchanged, with the red aim cone hidden.
    Candidate visuals: one
    bolt colour plus a P1-B-blue charge thread and quarter-step rings (no
    white-gold ramp, halos, impact pools or primed rim), ice-white / violet
    cone / brackets / diamonds / tethers, an ice-violet release flash.
    Measured: a 5-lock hold did 1,870 damage / 5 kills vs a tap's 832 / 2 on
    one staged spread crowd (per-pellet damage unchanged). B2-B unchanged:
    seeded `?b2=B` fights = `2ee948c` tick for tick, `B2_DEFAULTS` identical.
    Proof: `tests/smoke-b2c.mjs` 46/46 (smoke-b2 88/88, smoke-b1 71/71,
    smoke-b0 46/46; captel 20/22 inherited, fails identically on 2ee948c;
    run-all NOT re-run); evidence and links:
    `docs/evidence/b2-closure/README.md`. Awaiting the HUMAN handset verdict.
  - **B2 TEMPER (2026-11-16), opt-in `&b2t=1` over `?b2=A|B`, NOT approved,
    NOT a default.** The HUMAN clarified the closure feedback: the idea of the
    gun changing as the Super charges is LIKED; its execution (the heat ramp,
    the spikes, the Super's look) was not. TEMPER is a pixels-only visual
    language (`src/systems/b2Temper.js`, a skin `b2Feel.js` draws through):
    stored energy is cool and lives on the gun, spent energy is warm. Ten
    lamps climb the approved P1 rifle sprite (cyan, sky, periwinkle; FULL =
    the P1-B ready colours; 0 = the approved sprite untouched); bolts keep one
    size and grow a cool tip (no hue ramp: purple is enemy-owned); muzzle and
    contact are frame-keyed pixel animations; the Super is a crown, a hard
    ring, five ice lances on the shipped pellet canvas and a 72ms dim, then a
    barrel that cools. No additive blending. The shipped Super effects still
    RUN and are hidden (so `Math.random` is drawn as in B2-B). Independent of
    `&b2c=1`. Proof: `tests/smoke-b2t.mjs` 37/37 (TEMPER = B2-B tick for
    tick, also on the shipped links with `&b0=`; smoke-b2c 46/46, smoke-b2
    88/88, smoke-b1 71/71, smoke-b0 46/46 against `2ee948c`; run-all and
    captel NOT re-run). OPEN: `&b2c=1&b2t=1` together is intermittently not
    repeatable (one effect a tick late, ~1 run in 6, cause not found).
    Assessment, films, links, limits and three recommendations:
    `docs/evidence/b2-temper/README.md`. Awaiting the HUMAN handset verdict.
  - **B2 REACTOR OVERLOAD (2026-11-17), opt-in `&b2r=1` over `?b2=A|B`, NOT
    approved, NOT a default.** HUMAN direction after TEMPER: the gun houses
    an unstable generator, violet at 0 through magenta and crimson to a
    critical red with orbiting containment threads; B2-B's connected glowing
    stream with TEMPER's slug bodies; a chunky red Super. Pixels only
    (`src/systems/b2Reactor.js`, a second skin on b2Feel's hooks; wins over
    `b2t`). The Super pellet object is untouched and not drawn; a red mass is
    drawn on it. Proof: `tests/smoke-b2r.mjs` 38/38 (= B2-B tick for tick,
    also on the shipped links; smoke-b2t 37/37; smoke-b2c 46/46, smoke-b2
    88/88, smoke-b1 71/71, smoke-b0 46/46 against `2ee948c`). OPEN, inherited:
    the `&b2c=1` fight alone is intermittently not repeatable (a banner a tick
    late at tick 741, 1 in 11 then 0 in 30); not caused by the skins; cause
    not found. `docs/evidence/b2-reactor/README.md`. Awaiting the HUMAN
    handset verdict.
  - **B2-R2 (2026-11-17), opt-in `&b2r=2` (visuals) and `&b2a=A|B` (audio),
    NOT approved, NOT a default.** HUMAN verdict on REACTOR: keep B2-B's
    balance, the reactor gun and its swirl, the Super's speed; fix the
    moving-shooter tracers, glow, abrupt range expiry, the hero's circles, the
    light Super, and the rejected weapon sound. Root cause of the tracer
    complaint: rigid ~100 px rods on their own paths with hard ends (not a
    coordinate bug). R2: short slugs plus a luminous stream band joining
    successive rounds and the live barrel (bends like a hose, nothing dragged
    off its path); a four-frame range-expiry dissipation (visual only; wall /
    hit / cancel distinct); the P1-B ring and the shield bubble hidden (their
    state untouched) for armour arcs at full charge and four shield corner
    plates; a stepped white-faced Super mass with burn-through hits. Audio A
    (heavy energy rifle) and B (plasma reactor): no `Math.random`, voices
    capped, silenced on pause; NOT LISTENED TO by the author. Proof:
    `tests/smoke-b2r2.mjs` 62/62 (= B2-B tick for tick with audio A; the shipped links with `&b0=`);
    smoke-b2r 38/38, smoke-b2t 37/37, smoke-b2c 46/46, smoke-b2 88/88,
    smoke-b1 71/71, smoke-b0 46/46 against `2ee948c`; run-all 47/52, every
    failure inherited or load (boss-moves and readability fail on `d722707`
    too; vanguard-front and deflect pass standalone; champion-placement is
    register #9). The `&b2c=1` intermittent stays unresolved and inherited.
    `docs/evidence/b2-r2/README.md`. Played on the handset with both audio
    kits (2026-11-18): the HUMAN asked to keep its gun, rounds, glow and
    dissipation, to remove the ribbon, the Super masses and the shield plates,
    and to build on audio B — that is B2-R3 below. Nothing in R2 is approved or
    frozen.
  - **B2-R3 (2026-11-18), opt-in `&b2r=3` (visuals) and `&b2a=B2` (audio),
    NOT approved, NOT a default.** HUMAN verdict on R2 (both audio kits
    played): remove the stream ribbon (an electrical cable, not a rifle);
    restore B2-B's original Super visuals (R2's masses rejected); build on
    Audio B (preferred over A): deeper charging and a Super-ready
    confirmation, with the original B kept as the control and a level-matched
    comparison; replace the floating shield plates with feedback on the armour;
    show a full-but-suppressed reactor as unavailable. Five commits, one item
    each: the ribbon off at level 3 (R2 vs R3 sprite read-back identical on
    every tick apart from the ribbon; the stream now reads as separate bolts);
    none of the reactor's Super code installed at level 3 (the cast's objects,
    particles, pellets and camera flashes = B2-B on 90/90 ticks; the gun keeps
    its own wind-up and cooling frames; the P1 ring's spend animation stays
    hidden); a choked reactor under suppression (ruby, cold lens, clamp, a
    strain beat); the shield as a cyan line on the hero's own outer armour edge
    (four-step drain, a sided hit flare, shards on the break; the shipped absorb
    ring hidden); kit B2 (a high-passed depth layer, low-mid body, the
    confirmation on the availability edge, a lock pip; B2_TRIM 0.72: full game
    mix +0.3 LU full-band / -0.2 LU phone-filtered vs B). NOT LISTENED TO by the
    author. Offline-render fix in B and B2 (bed pitch set with setValueAtTime;
    live behaviour identical). Inherited, now measured: with live audio, choosing an
    `&b2a` kit changes the shared random stream against the B2-1 kit (B2-B +
    audio B without a skin = B2-R3 + audio B2 on 780/780 ticks; both diverge
    from B2-B without `b2a` at tick 423) — the game's own sound code draws
    `Math.random` when audio is live; the kits draw nothing; the silent harness
    matches B2-B. The wave-clear flash the HUMAN
    saw is the shipped `GameScene._onWaveCleared` flash, identical in all
    builds. Proof: `tests/smoke-b2r3.mjs` 81/81 (= B2-B tick for tick with audio B2, also with `&b2c=1` and on the shipped links); smoke-b2r2 62/62, smoke-b2r 38/38, smoke-b2t 37/37, smoke-b2c 46/46, smoke-b2 88/88, smoke-b1 71/71, smoke-b0 46/46 (against `40adb64`), P2-A3 scope 4/4, controls and restart pass, production bundle without errors; run-all 42/52: captain-rifle, deflect and vader pass standalone (load); boss-moves, flight (both intermittent), champion, champion-placement, captel, captain-visual and pathing fail on `40adb64` too (champion, captel and captain-visual passed in R2's run the day before and fail today on both builds — an environment change, not investigated); `docs/evidence/b2-r3/run-all-reruns/`. `docs/evidence/b2-r3/README.md`. Awaiting the
    HUMAN handset verdict.
  - **B2-R4 (2026-11-19), opt-in: `&b2r=4` (visuals), `&b2a=B2S` (audio),
    `&b2iso=1` (audio RNG isolation). NOT approved, NOT a default.**
    - **The HUMAN direction:** a finishing pass over B2-R3. Everything the
      HUMAN passed stays exactly as it was: the B2-B balance, R3's rounds,
      dissipation, reactor, the original Super projectiles, the screen flash,
      Audio B2's approved cues, hold-F targeting and the armour shield
      approach.
    - **Seven `src/` commits, each reversible:**
      - `eaa4444` `&b2iso=1`: every `SFX` function runs on a private
        mulberry32 stream during its call. Live audio then equals the silent
        run tick for tick; without it, live audio diverges at tick 51.
      - `9c3711c`: the reactor holds its compressed wind-up from
        `player-fire-super` to `player-super-blast`. R3 showed the empty
        reactor for two frames there. Two `gun-dis` discharge frames follow at
        the blast, then the existing cooling. The blast tick is unchanged.
      - `18649d1` (fix): the discharge frames play only within 70 ms of the
        blast. The blade can hide the rifle during the 70 ms wind-up.
      - `96b4bd5`: the Super's muzzle fireball recoloured to pale pink-white,
        scarlet, crimson and dark ruby. The `explosion` / `muzzle` sheets are
        palette-swapped copies, plus four Graphics colours during the call.
        Pellets, impacts and flash are B2-B's on 90/90 ticks.
      - `f23631d`: a slightly brighter armour shield. Edge alpha is
        0.8/0.85/0.95/1.0 by quarter (R3 0.8), plus a cyan glow on the
        sprite's own dark outline cells at three quarters and full. A
        one-game-pixel sliver shows outside the silhouette on some right-hand
        cells at 400/300. It does not follow the art (it stays on the right
        when the sprite is flipped), so it is a screen-space offset, possibly
        the harness's software renderer. It is documented for the HUMAN to
        look for, not fixed. Values, HP and recharge are untouched.
      - `8e23ff0`, `9f48805`: Audio B2S, which is B2 with a four-phase Super:
        compression, discharge, five separated zips, then merged, queued
        impacts and a decay. B2's approved cues are the same code (render
        difference 1.2e-7, below the renderer's own run-to-run noise).
        Level-matched to the legacy Super (Super window −26.9 vs −27.1 LUFS
        isolated, −26.0 vs −26.7 in a fight; phone filter −33.9 vs −33.1),
        peaking lower. NOT LISTENED TO by the author.
    - **Open, inherited, NOT resolved:**
      - The music loop draws `Math.random` (`FX.js:1166/1681/1723`, from its
        own `setTimeout` loop), so `&b2iso=1` does not make a phone fight with
        music reproducible.
      - Proposed fix for HUMAN approval: a private PRNG for those three
        buffers in `FX.js`. It changes every link including R1, so it is a
        default change.
    - **Found in the evidence rig:** the offline capture renders a 440 Hz
      tone at the start of every full-game capture. B2-R3's fight films carry
      it too. It is silenced before measuring (`tests/README.md`, B2-R4 rig).
    - **Proof:**
      - `tests/smoke-b2r4.mjs` 97/97 (= B2-B tick for tick with audio B2S and the isolation; the wind-up by events incl. suppression, death and the blade; the fireball = B2-B but the named recolour; the shield per value; B2S phases).
      - Against `bfa765f`: smoke-b2r2 62/62, smoke-b2r 38/38, smoke-b2t 37/37,
        smoke-b2c 46/46, smoke-b2 88/88, smoke-b1 71/71, smoke-b0 46/46;
        P2-A3 scope 4/4; controls and restart pass; smoke-b2r3 81/81 (R3 unchanged).
      - The production bundle shows no page errors on the four links.
      - run-all 46/52, every failure inherited or intermittent:
        - champion-placement, captain-closeout and deflect fail standalone on
          `bfa765f` too, on the same checks;
        - boss-moves and nemesis pass standalone;
        - readability failed 1 run in 4 on each build;
        - `docs/evidence/b2-r4/run-all-reruns/`.
      - Deployed: `FRIX` at `7367198`, Pages #309.
    - `docs/evidence/b2-r4/README.md`. Played by the HUMAN (2026-11-20): the best combat run and presentation so far; the B2S Super sound rejected ("the old Super sound with slightly more thickness"); a more enchanted full shield requested. That led to B2-R5 below.
  - **B2-R5 (2026-11-20), opt-in: `&b2a=B2HC` (Heavy Cannon) or `&b2a=B2RD`
    (Reactor Detonation) Super sound, and `&b2aura=1` (enchanted full-shield
    aura, with `&b2r=4` only). Over B2-R4; B2S and the R4 shield are the
    controls. NOT a default.**
    - **HUMAN verdict (2026-11-20):**
      - **The enchanted shield (`&b2aura=1`) is HUMAN-PASS — APPROVED /
        FROZEN 🔒** ("likes it a lot"). Keep its implementation, look,
        intensity, behaviour and rendering exactly as at `d3ecad6`
        (`src/systems/b2Reactor.js`, `R5_AURA`): no more glow, runes or
        particles. Still opt-in, not a default.
      - **Heavy Cannon: rejected as final** — "like a heavy door shutting, or a
        shotgun recorded with a microphone inside a fully sound-insulated
        room": an impact, but acoustically dead, enclosed and one-dimensional;
        no air, room, bass, echo or energy release.
      - **Reactor Detonation: rejected as final** — more electrical, but heard
        as two separate sounds ("WWWUUUOOPPPA" electric + "BUUSH" shotgun),
        not one weapon firing.
      - Final R5 baseline: `FRIX` `d3ecad6`, Pages #313; run-all 48/52 with
        champion-placement, vanguard-front, captain-closeout and nemesis
        classified as not caused by R5. That led to B2-R6 below.
    - **Found:** B2S still played B2's E6 pip falling an octave, falling saws
      and B2's falling-saw cooldown, which explains the verdict. R5's kits play
      none of these, and the rig checks the source.
    - **The sounds:**
      - Heavy Cannon: a crack plus KRA grain, a driven low-mid thump and a
        ~0.4 s roar, a dark room, a compact rattle, a breech.
      - Reactor Detonation: a detonation, a pressure collapse onto a second
        thump under the first, an impulse crackle and a ~0.8 s decay.
      - Both: an 8 ms-attack compressor and a tanh soft clipper, a deeper music
        dip and a brief dip of the other game sounds.
      - In game: loudness matched to B2S within 0.7 LU (by choice; `R5_TRIM` is
        the lever). Phone-band energy +2.0 to +3.1 LU. True peak unchanged.
      - **Not punchier at the onset:** isolated, Heavy Cannon equals B2S and
        Reactor Detonation is 2.4 dB lower. The two kits converged spectrally
        and differ in time structure. NOT LISTENED TO by the author.
    - **The aura:** behind the hero and the rifle, outside the silhouette only,
      irregular, head and shoulders weighted, breathing, up to four motes. Only
      above 300 shield; a hit knocks it out. Deterministic; one Graphics object.
    - **Fixed in review:** the aura drew over the north-facing rifle, the aura
      popped in after a spell at 0 shield, a fade flicker, and the Super bus
      chain (B2S too) left wired after a restart.
    - **Proof:**
      - `tests/smoke-b2r5.mjs` 63/63.
      - Against `7e73dae`: smoke-b2r4 97/97, smoke-b2r3 81/81, smoke-b2r2 62/62,
        smoke-b2r 38/38, smoke-b2t 37/37, smoke-b2c 46/46, smoke-b2 88/88,
        smoke-b1 71/71, smoke-b0 46/46; P2-A3 scope 4/4; controls and restart
        pass; the production bundle shows no page errors on the six links.
      - run-all 48/52, none new:
        - champion-placement and captain-closeout fail on `7e73dae` too, on the
          same checks;
        - nemesis's VOLATILE check fails 2 runs in 4 on both builds;
        - vanguard-front passes standalone;
        - `docs/evidence/b2-r5/run-all-reruns/`.
      - Deployed: `FRIX` at `1a88281`, Pages #312.
    - `docs/evidence/b2-r5/README.md`.
  - **B2-R6 (2026-11-20), opt-in: `&b2a=B2RT` (Reactor Thunder Super sound),
    over B2-R4 and compatible with the approved `&b2aura=1`. R5 Heavy Cannon
    (`&b2a=B2HC&b2aura=1`) is the audio control; B2S the legacy reference. NOT
    approved, NOT frozen, NOT a default.**
    - **HUMAN verdict (2026-11-30), verbatim:** *"I agree with your
      assessment, just electrical initial release can be more like all at
      same time with current nice sound it has, just need more WHHHZZYYU. I
      think impact is very good no problem detected at all. Just one thing
      that I've seen is super projectiles can disappear after hitting enemy
      or I've seen them point somewhere else like they interact with enemies
      in a wrong way. After unloading a super at crowded enemy not all shells
      of super survive it looks like half complete semi arc. Or weirder I saw
      one of the shells ricocheted like started moving different direction."*
      - **R6's physical impact is HUMAN-approved:** the dry transient, bass,
        pressure body, acoustic size, room response and sound identity. The
        earlier concern about its lower measured punch is superseded. Do not
        tune its punch, bass or room further. **That physical impact is
        APPROVED / FROZEN 🔒** (CLAUDE.md's frozen list). B2RT stays
        selectable and unchanged, still opt-in and not a default. Its
        electrical release stays open to refinement (B2-R7).
      - Requested: a more pronounced electrical release ("WHHHZZYYU")
        embedded in the blast, at the same moment; and an investigation of
        the reported Super projectile anomalies. That led to B2-R7 below.
    - **Calibrated first:**
      - On R5's own renders, Heavy Cannon keeps 0.6% of its energy after
        300 ms ("dead"). Reactor Detonation has a second onset at 0.0 dB,
        242 ms after the blast, following a 14-semitone rising sweep ("two
        sounds").
      - R5's Super bus compressor added +6.2 dB of makeup gain and 6 ms of
        latency. It lifted Heavy Cannon's body 6–9 dB against its peak, and the
        crest factor fell 4.6 dB.
      - Voice-kit envelopes are heard for about a quarter of their length.
      - The game's committed wind-up is 117 ms at 60 fps (the 70 ms delayed
        call runs under the cast's slow-mo).
    - **The sound:** one event rendered once per sample rate
      (`systems/b2Thunder.js`, pure and seeded, in a module worker,
      `b2ThunderWorker.js`). `kitR6` keeps only the timing-dependent parts live.
      - An energy-release rush starts on the committed cast, holds until the
        real blast and hands over to the rush inside the event (16 ms, equal
        power).
      - KRA: Friedlander pressure micro-pulses, a dense rasp, barrel modes.
        THOOOM: a pressure punch, a low body whose pitch settles and holds, and
        a saturated low-mid body.
      - Room: diffused early reflections at 17–104 ms, a modulated 8-line delay
        network, low room modes.
      - No bus compressor or clipper. B2's charge bed hands over (fades)
        instead of swelling.
      - Original synthesis only: the network reaches only package registries,
        so no licensed recorded material was available.
    - **Measured (browser path):**
      - Max momentary loudness matched to Heavy Cannon exactly (`R6_TRIM`
        0.70).
      - 7× Heavy Cannon's energy after 150 ms; no second onset; no sweep.
      - The rush continues across the hand-over (+0.6 to +0.8 dB).
      - At matched loudness: sub-bass +1.3 dB, low mids within 0.9 dB over the
        event, but 3.1 dB under in the first 150 ms.
      - The null of the browser path against the render sits at B2's idle
        floor.
      - Phone band 0.6 LU under Heavy Cannon.
      - **The first hit is less prominent than Heavy Cannon's at matched
        loudness** (punch +2.9 dB vs +8.6): the trade-off for the heavier
        body and room. NOT LISTENED TO by the author.
      - Voices in a dense swarm: 28 of 48 against Heavy Cannon's saturated 48.
      - The mix shipped first (`894b209`, Pages #314) had less low end than
        Heavy Cannon and a 3.5 dB rush drop at the hand-over. Both were caught
        in review and fixed before this record.
    - **The approved shield is untouched:** `b2Reactor.js` is byte-identical,
      and every object on screen, the aura's draw commands included, is
      identical per tick to the Heavy Cannon link and to `d3ecad6`.
    - **Proof:**
      - `tests/smoke-b2r6.mjs` 55/55 on the final code.
      - Against `d3ecad6` (run on `894b209`; the final commit changes only R6 data): smoke-b2r5 63/63, smoke-b2r4 97/97, smoke-b2r3
        81/81, smoke-b2r2 62/62, smoke-b2r 38/38, smoke-b2t 37/37, smoke-b2c
        46/46, smoke-b2 88/88, smoke-b1 71/71, smoke-b0 46/46; P2-A3 scope 4/4;
        controls and restart pass; the production bundle shows no page errors
        on the four links, and the worker chunk loads.
      - run-all 47/52, none new:
        - champion-placement, vanguard-front and captain-closeout fail on
          `d3ecad6` too, on the same checks;
        - boss-moves passes standalone; pathing's sampler artefact passes
          standalone;
        - nemesis passed this time;
        - `docs/evidence/b2-r6/run-all-reruns/`.
      - Deployed: `FRIX` at `6bcc4fc` (Pages #314, the second mix), then the
        final mix at `b844cd0` (Pages #316), then this record.
    - `docs/evidence/b2-r6/README.md`. Played: impact approved, more electrical release requested, Super projectile anomalies reported (verdict above). That led to B2-R7 below.
  - **B2-R7 (2026-11-30), two independent opt-in workstreams over B2-R4 + the approved aura. NOT approved, NOT
    frozen, NOT a default.**
    - **A. `&b2a=B2RZ`: R6 Reactor Thunder plus an electrical discharge.**
      - **The layer:** `ZAP` in `systems/b2Thunder.js`, at the blast:
        - an air burst;
        - an arc buzz fixed at the bed's 160 Hz (it never glides);
        - a timbre that holds bright for 18 ms, then darkens through three formants and a moving comb.
      - **How it is added:** rendered by its own seeded generator through a second instance of R6's room,
        under a gain limited to the headroom R6 leaves (ceiling 1.0). R6 is limited by its own curve and
        never harder.
      - **R6 untouched:**
        - every R6 buffer and stem hashes identical at 44.1 and 48 kHz;
        - R6's post-limiter stems are bit-identical inside R7;
        - the rush across the hand-over is R6's exactly;
        - B2RT is unchanged and still selectable.
      - **Measured (browser path):**
        - R7 is +1.4 LU max momentary alone at 44.1 kHz (+1.1 at 48 kHz; +1.0 in the fight), phone band
          +1.8 LU;
        - the electrical part rises +7.8 dB at the blast and is back under the rush by 100 ms;
        - no new onset, no falling glide;
        - the master compressor stays at 0.00 dB on the Super alone;
        - voices 28/48, the same as B2RT;
        - worker render about 200–360 ms, off the main thread.
      - **Found:** R6's described "jet comb" has been inert since R6 shipped; its line is commented out. The
        approved R6 sound is the sound without it. It is left inert and documented.
    - **B. Super projectile integrity:**
      - **`&b2pd=1|2`** (debug): a pellet lifecycle diagnostic and its overlay (`systems/b2Pellets.js`).
      - **`&b2pf=1`:** the one confirmed correction (`systems/b2PelletDepth.js`).
      - **The reproduction matrix:** 17 scenarios, taps and touch holds through the HUD button, plus two real
        fights.
        - Every pellet spawned (5 of 5), kept its heading, speed and rotation exactly, and survived ordinary
          and Bulwark contacts.
        - Each pellet hit each enemy at most once.
        - Every pellet ended by range, wall, Vader's catch or room clear: **no physics or lifecycle defect.**
      - **Root causes:**
        - **"disappear after hitting enemy":** **CONFIRMED presentation defect, on crowds that die.** Pellets
          sit at the shared bullet depth 26 (register: two depth conventions), under the enemies ahead and under
          the death explosions, hit flashes and numbers.
          - Measured by pixels (the scene rendered with and without the pellets), only 0.38–0.45 of each pellet
            is seen while it crosses a real-hp crowd, at 60 and at 30 fps (open lane: 0.91–0.96).
          - Also legitimate ends: cover behind the enemy (30% of pellets in a MIXED fight), Vader's catch, and
            range expiry at 620 px with no end visual.
        - **"half semi arc" and "point somewhere else":** **B2-C hold targeting working as written.** On a phone
          a press of 160 ms or more is a hold:
          - locks persist, and each lock re-aims its nearest fan slot with no angle limit;
          - lined-up locks collapse the fan into one stream;
          - pivots send pellets up to 153° from the fan's centre, crossing behind the hero.
        - **"ricochet":** no pellet ever changed direction in flight; the cross-behind case reads as one.
        - **The muzzle-origin offset** (≤36 px parallel; the muzzle is at radius + 14 = 36 px) cannot miss a
          stationary enemy of any roster radius (min threshold 38 px). No defect.
      - **`&b2pf=1`:** live Super pellets take the approved rifle streaks' depth rule (y + 3) each frame.
        - The share seen in a dying crowd rises to 0.79–0.96.
        - Art, motion and hits are unchanged; the fights are tick-for-tick identical, so balance is
          unchanged.
        - The pellets now draw above the low-depth death and hit effects: a draw-order change.
      - **Options for the HUMAN, not built** (they change the approved targeting): cap a lock's pull from the
        fan's centre; launch a directed pellet from the barrel on its own bearing; spread pellets that share a
        bearing; a range-end fade (new art).
      - **`b2pf=1` fixes only "disappear after hitting enemy".** "Half arc", "point somewhere else" and
        "ricochet" are the hold targeting, unchanged in every link. A quick tap (under 160 ms) is always the
        plain fan; a longer press locks and re-aims.
      - **CONFIRMED lead, not fixed:** a touch hold cancelled by window blur leaves the HUD button holding
        its finger (blur does not pause the HUD). Lifting it commits a fresh tap Super, breaking B2-C's
        "focus loss: no cast" contract.
        - Narrowest fix: in `b2Super.js`, ignore the release of a press that was cancelled.
        - It changes the targeting input, so it is the HUMAN's call. Recorded in the evidence README.
      - **Found while building:** the overlay's 41 Phaser Text labels drew 1,271 gameplay `Math.random` values
        (a UUID per canvas texture) and moved a seeded fight. They are now built under a private stream, on the
        first cast. The trap is in `docs/engineering/testing.md` rule 8.
    - **Links:** base `...&b2=B&b2r=4&b2iso=1&b2c=1&` plus:
      - control `b2a=B2RT&b2aura=1&b0=R7CTL`;
      - A `b2a=B2RZ&b2aura=1&b0=R7A`;
      - B `b2a=B2RT&b2aura=1&b2pf=1&b0=R7B`;
      - C `b2a=B2RZ&b2aura=1&b2pf=1&b0=R7C`;
      - diagnostic `b2a=B2RZ&b2aura=1&b2pd=2&b0=R7DIAG`.
    - **Proof:**
      - `tests/smoke-b2r7.mjs` 58/58.
      - Against `398de56` (B2-R6 final): smoke-b2r6 55/55, smoke-b2r5 63/63, smoke-b2r4 97/97,
        smoke-b2r3 81/81, smoke-b2r2 62/62, smoke-b2r 38/38, smoke-b2t 37/37, smoke-b2c 46/46, smoke-b2
        88/88, smoke-b1 71/71, smoke-b0 46/46; P2-A3 scope 4/4; controls and restart pass. The production
        bundle shows no page errors on the five links.
      - run-all 47/52, NOT green, none new:
        - champion-placement and captain-closeout fail on `398de56` too, on the same checks;
        - captain-rifle and deflect pass standalone;
        - readability is intermittent: it failed 1 of 3 runs here and 3 of 3 on `398de56`, on different
          checks;
        - `docs/evidence/b2-r7/run-all-reruns/`.
      - Deployed: `FRIX` at `47a286c` (Pages #318, success), then this record.
    - `docs/evidence/b2-r7/README.md`.
    - **HUMAN verdict on R7 (2026-11-30), verbatim:** "I like the start of the sound a lot, I already like the
      idle bzz sounds. The thing is it plays like a violin sound when releasing super like a shock sound effect
      in a horror movie and it reminds me of Re on solfege. I need more electrical instead of violin and
      MiFAaaaa on solfege."
      - **R7's opening is approved** ("the start of the sound"), and so is the idle buzz. R6's physical impact
        stays approved and frozen.
      - **R7's release is rejected:** it reads as a violin or horror stinger, a "Re". The HUMAN wants more
        electrical and an upward "Mi–FAaaa".
      - **The HUMAN agrees with the R7 assessment:** keep the `&b2pf=1` visibility correction, restore
        directional coherence for held Supers, and fix the focus-loss release. That led to B2-R8 below.
  - **B2-R8 (2026-11-30), three independent opt-in workstreams over B2-R4 + the approved aura + the R7
    visibility correction (`&b2pf=1`). NOT approved, NOT frozen, NOT a default.**
    - **A. `&b2a=B2RE`, Electric Ascension.**
      - **What made R7 a violin (measured and ablated):** R7's moving comb (0.3 → 2.4 ms, feedback 0.55), on a
        sawtooth through narrow formants (Q 4–5), makes a strongly periodic resonance that FALLS from about 3 kHz
        to 417 Hz (periodicity 0.6–0.8): a falling string glissando.
        - R7's "no falling glide" check had only checked the buzz's own pitch.
        - Removing the comb takes periodicity to 0.34; widening the formants as well takes it to 0.29.
      - **R8 (`ASCEND` in `systems/b2Thunder.js`):**
        - R7's opening, sample for sample, for 12 ms (the same `ZAP` generator and seed), then a 14 ms crossfade.
        - Then a Tesla-coil arc: noise bursts at the buzz rate, rising one semitone and holding.
        - Broad resonances (Q ≈ 1) opening upward; steady pressure through the rise, then ragged.
        - Sparks, and a hiss from gated "zz" to "hhh".
        - No comb, no feedback, no falling resonance.
        - The same additive architecture as R7: its own room, after R6's limiter, under the headroom gain.
      - **Untouched:**
        - R6 and R7 hash as pinned at 44.1 and 48 kHz (every buffer and stem);
        - R6 is inside R8 sample for sample;
        - the idle, charge, ready and lock cues are unchanged (kit-level residue equals R7's against itself,
          and the R5 rig's isolated capture is sample-identical until 34 ms after the release);
        - fight films 900/900 frames identical.
      - **Measured:**
        - loudness R8 − R7 −0.02 LU (48 kHz) / −0.14 LU (44.1 kHz) on the kit path; −0.2 / −0.1 LU on the browser
          captures; phone band below R7;
        - periodicity 0.18–0.20 (R7 0.63–0.67); flatness ≈ 0.30 (R7 0.04–0.06); max tonal prominence 10–12 dB
          (R7 18–21);
        - brightness opens (2.3 → 2.8 kHz) where R7's falls (2.7 → 1.05 kHz);
        - no second attack; voices 28/48 (= B2RZ); worker render about 345 ms.
      - **Exports:** every listening file and stem is at or under −1 dBTP (one common export gain, −3.74 dB, for
        the composite and stems; they still sum to −125 dB). The raw composite's +2.54 dBTP is not in the game
        mix.
    - **B. `&b2tb=1`, bounded directional targeting (with `&b2c=1`).**
      - **The rule:** on a held Super a lock re-aims a pellet only while it is actionable: eligible from the hero's
        position, and within ±22° (`B2C_SUPER.sectorDeg`, the acquisition cone's half-angle) of the committed
        heading. It is checked again at the launch after the wind-up.
      - **Remembered locks** are drawn dim (0.55; no tether, core or pip); their slots fly as the fan.
      - **Unchanged:** taps, the heading rule, the fan, damage, speed, range and economy.
      - **Measured (staged, killable; `targeting/balance.md`):**
        - the backward pellets are gone (worst launch angle 128–180° → at most 20°; five always spawn);
        - forward, aligned and moving crowds are identical;
        - aimed (drag) pivots serve 3 of 4 locks (−25% damage);
        - **un-aimed (move-stick) pivots serve only the first lock (−75% damage in those scenarios).** The fan's
          centre on an un-aimed hold is still the first lock, and most handset holds are un-aimed.
        - Sector width 15–45° changes almost nothing: the loss comes from the heading rule.
      - **Option for the HUMAN, not built:** an un-aimed hold's centre follows the cone when the pivot gained
        locks.
    - **C. `&b2fc=1`, a cancelled press stays cancelled (with `&b2c=1`).**
      - **The idle fallbacks** in `setSuperAimInput` / `releaseSuperAim` let a press that never began act on its
        release. They also let a cancelled press begin again:
        - blur, then lift OR move: a cast;
        - a system touchcancel (delivered as a `pointerup`) committed the Super (found in R8);
        - suppression that ends before the lift: a cast;
        - a hidden page did not cancel.
      - **The fix:** the cancelled press is remembered by its pointer id and touch-down time. Its moves and release
        are ignored, a touchcancel cancels, and hidden cancels like blur.
      - **Real-touch matrix (CDP touch events, 22 cases, without and with the flag):**
        - every legitimate gesture is identical;
        - every cancelled case that cast without the fix (blur then lift / move / drag, hidden, touchcancel,
          suppression ended before the lift) casts 0 with it, with the meter kept and no Super sound;
        - death, still-suppressed, restart and quit were 0 already.
        - Blur and hidden are dispatched synthetically; the touches are real.
      - **Side effect:** a release after a suppression cancel no longer plays the deny cue.
    - **Links** (base `...&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&` plus):
      - control `b2a=B2RZ&b0=R8CTL`;
      - A `b2a=B2RE&b0=R8A`;
      - B `b2a=B2RZ&b2tb=1&b0=R8B`;
      - C `b2a=B2RE&b2tb=1&b0=R8C`;
      - diagnostic `b2a=B2RE&b2tb=1&b2pd=2&b0=R8DIAG`.
    - **Proof:**
      - `tests/smoke-b2r8.mjs` 65/65 on final HEAD, standalone.
      - Covering suites, sequential (`--old` = `1b64c56`): smoke-b2r6 55/55, b2r5 63/63, b2r4 97/97, b2r3 81/81,
        b2r2 62/62, b2r 38/38, b2t 37/37, b2c 46/46, b2 88/88, b1 71/71, b0 46/46; P2-A3 scope 4/4; controls and
        restart pass.
      - smoke-b2r7: 57/58 in that pass. Its condition C diverged at tick 741 while film captures ran beside it;
        §3 standalone passes 8/8. The same tick moved R8's link C once under load, and it matched standalone
        twice. Unexplained; not tested on `1b64c56`.
      - Held Supers with every R8 flag off are identical to `1b64c56` (21 casts, every field).
      - Production: a local `npm run build` plays each link's own render (5/5: own null −184 dB, the other
        −7 dB). The Pages host is unreachable from the container.
      - run-all: **47/52, NOT green, none new.** champion-placement and captain-closeout fail standalone
        and on `1b64c56` on the same checks (inherited). captain-state, deflect and nemesis pass standalone.
        None of them sets `?b2=` (`docs/evidence/b2-r8/run-all-reruns/README.md`).
      - Deployed: `FRIX` at `803155a` (Pages #321, success), then the records.
    - **Recommendation** (`docs/evidence/b2-r8/README.md`, "Recommendation for closing B2"):
      - keep C in whatever closes B2;
      - A is the HUMAN's ear test;
      - judge B by feel against its 75% un-aimed-pivot cost, with the un-aimed heading option as the next
        step if that loss is felt;
      - choosing a link, and any default, are HUMAN decisions.
    - `docs/evidence/b2-r8/README.md`.
    - **HUMAN verdict on R8 (2026-12-01), verbatim:** "I approve the sound it is very good. Violin has
      definitely fully disappeared. I'm happy my interpretation and mimicking was helpful :D. Bounded targeting
      is good but I approve your take."
      - **ELECTRIC ASCENSION (`&b2a=B2RE`) — HUMAN-PASS / FROZEN 🔒 (2026-12-01).** Frozen as built at
        `803155a`: `ASCEND` and `ascend()` in `systems/b2Thunder.js`, its buffers, gain staging, electrical
        contour, R6's physical impact and room response inside it, R7's opening, and the idle buzz, charge,
        ready and lock cues. **The Super audio refinement cycle is CLOSED: no further audio changes.** The
        R6 / R7 kits (`B2RT`, `B2RZ`) stay as historical comparison flags, unchanged.
      - **Bounded targeting (`&b2tb=1`): the direction is approved**, and the HUMAN agrees with the proposed
        heading refinement (un-aimed pivots should follow deliberate intent). That is B2-R9 below. Not frozen.
      - `&b2fc=1` (cancellation) and `&b2pf=1` (pellet visibility) stay in every closure candidate.
  - **B2-R9 (2026-12-01), DIRECTIONAL INTENT: one opt-in refinement of the R8 bounded targeting, `&b2ti=1` (with
    `&b2tb=1&b2c=1`), the final B2 closure candidate. NOT approved, NOT frozen, NOT a default.**
    - **The defect:** R8 drew the cone and acquired locks along the move stick, but an un-aimed hold still fired at
      its first lock, so the bound refused the locks the pivot gained (staged pivots: 1792 → 448).
    - **The rule (`systems/b2Super.js`, "B2-R9"):** one heading, `intentHeading()`, for the cone, the acquisition,
      the actionable split, the release and the launch.
      - Owners: **explicit** (a drag; a deliberate mouse) > a deliberate **pivot** > **initial** (the first lock or
        nearest, R8's rule).
      - A pivot is a stick or key move with force ≥ 0.5 of the hero's live speed, more than 22° out of the cone,
        held 160 ms, toward an enemy inside the new cone, and not a spent direction (the locomotion carried into
        the press, one the cone covers, or the one that made the last pivot).
      - The pivot **re-anchors** the aim to the enemy nearest the stick in that cone, tracked live. Neutral keeps
        it. A dead anchor holds its last bearing. A drag back to centre keeps the explicit aim (R8 fell through to
        the stick).
      - Unchanged: the ±22° bound, the fan, damage, economy, wind-up, art, camera code, audio, `b2pf`, `b2fc`.
      - **Camera consequence:** CameraDirector (frozen, byte-identical) leads along the Super heading during a
        hold, wired as in R8. Under `b2ti` that heading is the intent heading, so the hold's framing follows the
        kept or pivoted aim. In the T7b film it sits about 270 px from R8's. The HUMAN's R9 verdict covers this.
    - **Trade:** after a pivot the cone points at an enemy, not at the stick, and stick moves inside the cone don't
      steer it. A pivot toward empty floor does nothing.
    - **Links** (base `https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&` plus):
      - control (historical unbounded) `b0=R9CTL`;
      - R8 (bounded) `b2tb=1&b0=R9R8`;
      - R9 (bounded + intent) `b2tb=1&b2ti=1&b0=R9`;
      - diagnostic `b2tb=1&b2ti=1&b2pd=2&b0=R9DIAG`.
    - **Proof** (`docs/evidence/b2-r9/`):
      - **Matrix** (29 staged, killable scenarios on the real input paths; original / R8 / R9):
        - damage 90110 / 67336 / 77118 and kills 166 / 119 / 137;
        - widest pellet 180° / 20.7° / 20.8°.
        - Pivots (T5a–e, T6, T16): 448 → 1344. A pivot into a crowd (T18): 448 → 6034. A drag back to centre
          (T7b): 0 → 1344. A dead anchor (T19): 896 → 1344. Incidental input and strafing keep the aim.
        - **Not better:** slots full before a pivot (T9): 2240 → 1344, reproduced and reported, no replacement
          system added. Walking sweep (T15): 1344 → 448. 15–20° off (T17a/b): equal at 448. Kept-aim holds (T3a,
          T3b, T4a, T13) slightly lower, because locks concentrate the pellets.
        - Without `b2ti`, 58 casts are identical to `f5f2213`.
      - **`smoke-b2r9`:** 65/65 (re-run at HEAD on a freshly started dev server). Its audio checks: `B2RE` bit for bit at 44.1 and 48 kHz, and every audio module
        byte-identical to `803155a`. R9 / DIAG = R8 tick for tick in 3 fights.
      - **Cancellation:** R8's 22-flow matrix is identical on the R8 and R9 links.
      - **Covering suites:** all pass, except smoke-b2r6 54/55 and smoke-fx-p2a3 84/85.
        - smoke-b2r6: §4 needs `--old`; against `d3ecad6` it passes 3/3.
        - smoke-fx-p2a3: the tick-1280 flake recurred (register #10); §7 passes 12/12 standalone.
      - **run-all:** **48/52, NOT green, none new** (R8: 47/52). deflect and nemesis pass standalone. captain-closeout fails standalone on the same check as on `f5f2213` (inherited). champion-placement fails standalone, 6/60 twice; `f5f2213` fails 5/60. The extra check (SAME SEED) also failed in R8's run-all on the same game code, and it snapshots a live spawn queue after a real-time wait, so it is timing-dependent (inherited; register #9). None of these suites sets `?b2=` (`docs/evidence/b2-r9/run-all-reruns/README.md`).
      - Films: T5b, T18, T12, T17a, T19, T7b, T2. In T7b the camera frames R9 differently, because it leads
        along the kept drag heading; the hero is on the same spot.
      - Deployed: `FRIX` at `a08a7c0` (Pages #325, success), then this record. The Pages host is unreachable
        from the container, so the four URLs were checked by `smoke-b2r9` §0 against the dev server.
      - Tick 741 (`smoke-b2r7` condition C) was not observed: `smoke-b2r7` passed 58/58 in the covering run.
        That neither resolves it nor makes it inherited. Tick 1280 recurred once (register #10).
    - **Recommendation:** close B2 on the R9 link if the handset agrees, with R8 as the fallback. Full
      configuration: `docs/evidence/b2-r9/README.md`, "The complete recommended closure configuration". The
      closure, any freeze and any default are HUMAN decisions.
    - `docs/evidence/b2-r9/README.md`.
    - **HUMAN verdict on R9 (2026-12-02), verbatim:** "Bro I never wanted individually directed pellets this is so
      much waste and actually looks bad everytime I just couldn't notice in gameplay. I don't even like that it
      breaks the visuality of the super making it all different. I like everything else I approve."
      - **INDIVIDUALLY DIRECTED SUPER PELLETS — HUMAN-REJECTED (2026-12-02).** This supersedes every earlier
        instruction about directed Super projectiles: per-pellet target assignment, lock-driven pellet bearings,
        the R8 bound on them and any replacement of lock slots. The Super is ONE aim, ONE symmetrical
        five-pellet fan.
      - **Where the error came from:** a design-direction error in the briefs supplied by ChatGPT, accepted
        into the iterative review. It is not an implementation failure: Claude built the mechanic as specified.
        R7–R9 then spent rounds on its consequences (asymmetric trajectories, overlapping pellets, extreme
        angular redirection, lock-slot limits). The correction restores the unified fan; it does not improve
        per-pellet targeting.
      - **Approved by the same verdict ("I like everything else I approve"; recorded per the B2-R10 brief):**
        R9's directional intent (tap = nearest; hold = targeting; deliberate pivot, drag and mouse aim; incidental
        protection; neutral retention; anchoring; the camera's response; commit on release), R8's cancellation fix
        (`b2fc`), R7's pellet visibility correction (`b2pf`), alongside the already-frozen Electric Ascension
        (`B2RE`), the R5 aura and the rest of the B2 package. Directed pellets are excluded from that approval.
  - **B2-R10 (2026-12-02), UNIFIED DISCHARGE: `&b2ud=1` (with `&b2c=1`; runs over `&b2tb=1&b2ti=1`).
    HUMAN-APPROVED / FROZEN 🔒 (2026-12-04). NOT the default.**
    - **HUMAN verdict, verbatim (2026-12-04):** "B2-R10 is APPROVED / FROZEN. The unified five-pellet discharge is
      the final accepted Super targeting design. Individually directed pellets remain permanently rejected." and
      "Preserve the entire approved B2 package. Approval does not authorize promotion to the production default.
      This closes B2 development. Do not propose further targeting refinements".
    - **What is frozen:** R10 as built at game code `feaca08` (deployed `5b7461b`, Pages #327): the rule,
      indicators and exclusions below, over R9's frozen intent. Together with the R5 aura, the R6 physical impact,
      B2RE, `b2pf`, `b2fc` and R9's intent it forms the approved B2 package
      (`&b2aura=1&b2a=B2RE&b2pf=1&b2fc=1&b2tb=1&b2ti=1&b2ud=1` on the closure base). Directed pellets stay
      permanently REJECTED. Promoting any of it to the default is a separate HUMAN decision.
    - **B2 development is CLOSED.** The verdict was recorded as documentation only: no code changed and no suite
      was re-run for it (the proof below stands at `feaca08`).
    - **The rule (`systems/b2Super.js`, "B2-R10"):** no lock touches a pellet's bearing. Every Super, tap or hold,
      leaves through the shipped `_superBlast` as the symmetrical fan, -15 / -7.5 / 0 / +7.5 / +15° around the
      one committed heading (R9's intent heading), turning as a unit. The `playerSuperBullets.fire` substitution
      is bypassed; the ice-violet release flash (`coolFlash`) stays.
    - **Indicators:** brackets, diamonds with the violet core, the lock / release / drop pops, the impact ring
      and every lock sound stay. The hero-to-target tethers and the per-lock pips are not drawn, because they
      read as one pellet per enemy. The lock cap no longer affects anything the fan does.
    - Unchanged: R9's heading rule and camera response, damage, speed, range, pierce, knockback, pellet count,
      art, flash, audio, economy, `b2pf`, `b2fc`.
    - **Links** (base `https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&` plus):
      - **R10** `b2tb=1&b2ti=1&b2ud=1&b0=R10`;
      - historical R9 `b2tb=1&b2ti=1&b0=R10R9`;
      - diagnostic (trajectory overlay) `b2tb=1&b2ti=1&b2ud=1&b2pd=2&b0=R10DIAG`.
    - **Proof:** `tests/smoke-b2r10.mjs` **57/57**; the matrix (29 casts, every R10 cast the exact fan, 0 directed; heading
      identical to R9) and matched R9 / R10 films with trajectory overlays in `docs/evidence/b2-r10/`. Damage on the
      matrix +3.25% (77118 → 79622; kills 137 → 146), measured, not compensated. Covering suites 15/17 in the chain;
      smoke-b2r8's float-residue check passes 65/65 standalone, and smoke-b2r6 §4 needs `--old` (known). `run-all`
      **46/52**: champion-placement and captain-closeout inherited; captain-step passes standalone; nemesis,
      vanguard-front and readability fail intermittently on HEAD **and on `d3925da`** (A/B repeats in
      `docs/evidence/b2-r10/run-all-reruns/`). R10's code is reachable only behind the B2 flags.
    - **Deployed:** `FRIX` at `5b7461b`, Pages #327, success (game code `feaca08`). The Pages host can't be reached
      from the container.
- **The full suite is NOT green:** `run-all` **46/52 under the R1 default**
  (camera, champion-placement, vanguard-screen, vanguard-reinforce, deflect,
  readability). None is caused by the rollout: each was re-run standalone as
  shipped and with `baseline=legacy` — screen, reinforce, deflect and
  readability pass standalone under the default; camera and
  champion-placement fail identically under legacy (register #9; R0 notes, R1
  section). No run-all suite was pinned: the suite tests the shipped game.
  B0 build (2026-11-09): 46/52 again, a different set: champion-placement,
  deflect, boss-moves and captain-step (both pass standalone),
  captain-closeout (fails identically on `dc7d9ea`: inherited) and nemesis
  (its VOLATILE check fails 2 of 4 runs on HEAD and on `dc7d9ea`: inherited,
  intermittent) — `docs/evidence/b0-combat-baseline/suites.txt`.
- **Fresh session?** Newest handover: `docs/handover/CRIX-SESSION-HANDOVER-2027-01-01.md`. This block and the register are the orientation.
  Before it: `docs/handover/CRIX-SESSION-HANDOVER-2026-12-10.md` (PERF-0 / TEST-0 closed; B2 closed; the
  top-of-§0 blocks are newer than this paragraph).
  P2-A3 is APPROVED / FROZEN (opt-in, sharp discharge;
  `docs/evidence/combat-vfx-p2a3/README.md`); no candidate is open. B0
  (measurement only): the opt-in instrument `?b0=A|B` is delivered and
  validated; waiting for the HUMAN handset runs A and B and their exported
  JSON (`docs/evidence/b0-combat-baseline/README.md`). Runs A and B were
  analysed; B1 (`?b1=G|M|S`, opt-in experiments) was played and NOT approved
  (`docs/evidence/b1-combat-experiments/README.md`); B2-1 (`?b2=A|B`, the
  flagship rifle and the damage economy, opt-in) was played: B2-B is the
  preferred balance (`docs/evidence/b2-flagship/README.md`); the B2 closure
  (tracer fix, `&b2c=1` F-release targeting candidate) awaits the HUMAN
  handset verdict (`docs/evidence/b2-closure/README.md`); B2 TEMPER
  (`&b2t=1`) was superseded by the HUMAN's REACTOR OVERLOAD direction
  (`&b2r=1`, pixels only); its playtest led to B2-R2 (`&b2r=2`, audio
  `&b2a=A|B`); its playtest led to B2-R3 (`&b2r=3`, audio `&b2a=B2`), and the
  HUMAN's R3 verdict to the finishing pass B2-R4 (`&b2r=4`, audio `&b2a=B2S`,
  `&b2iso=1`; played, best so far), and that to B2-R5 (`&b2a=B2HC|B2RD`,
  `&b2aura=1`; the aura HUMAN-APPROVED / FROZEN, both Super sounds rejected; `docs/evidence/b2-r5/README.md`), and that to B2-R6 (`&b2a=B2RT`, Reactor Thunder Super sound; its physical impact HUMAN-approved, more electrical release requested and Super projectile anomalies reported; `docs/evidence/b2-r6/README.md`), and that to B2-R7 (`&b2a=B2RZ` electrical refinement; `&b2pf=1` Super pellet depth correction; `&b2pd=2` diagnostic), played: its opening and the idle buzz approved, its release rejected as a violin, the visibility correction and the targeting and focus-loss assessment agreed (`docs/evidence/b2-r7/README.md`), and that to B2-R8 (`&b2a=B2RE` Electric Ascension, `&b2tb=1` bounded targeting, `&b2fc=1` cancellation fix; `docs/evidence/b2-r8/README.md`), played: the Electric Ascension sound HUMAN-PASS / FROZEN, bounded targeting approved in direction with the heading refinement authorized, and that to B2-R9 (`&b2ti=1` directional intent; `docs/evidence/b2-r9/README.md`), played: individually directed Super pellets HUMAN-REJECTED, everything else approved, and that to B2-R10 (`&b2ud=1` unified discharge, the one symmetrical fan; awaiting the HUMAN handset verdict; `docs/evidence/b2-r10/README.md`). The latest closure is `docs/handover/CRIX-SESSION-HANDOVER-2026-12-04.md`. `docs/handover/CRIX-SESSION-HANDOVER-2026-11-02.md` holds the approval ledger
  (§3), the Marksman and Bulwark histories (§4–§5), the source map (§6), the
  evidence index (§8) and bootstrap prompts — open the section a task needs.

### THE CAMERA IS COMPLETE, HUMAN-APPROVED AND FROZEN 🔒

**All six passes closed on handset play. Camera development is CLOSED.**
`§21` is the authoritative final state — the semantic model, the complete
frozen tuning, and what may and may not reopen it. Read that one.

| phase | what it added | record |
|---|---|---|
| 1 | mobile-safe viewport, framing overscan decoupled from collision bounds, above-centre anchor, deadzone, two-solver split, fixed zoom | `§12` |
| 2A | lateral movement-intent lead, the X/Y asymmetry, the weighted settle | `§13` |
| 2B | ability intent — Super/melee preview and committed-cast continuity | `§14` |
| 2C | ordinary combat intent from recent resolved shot directions | `§15` |
| 3A.1 | the Vader relationship guardrail — do not let player intent cheaply lose him | `§19` |
| 3A.2 | the passive Vader gaze — who the encounter is about, during quiet moments | `§20` |

*(`§16` is the player-intent freeze, `§17` the original Phase 3 brief and `§18`
the first 3A build the handset rejected as too weak. All three are history now;
`§21` supersedes them as the state.)*

**THE SEMANTIC MODEL, WHICH IS THE THING TO UNDERSTAND FIRST:**

> movement — where my body is going
> ordinary combat — where the active fight is happening
> explicit ability — where I am deliberately committing next
> **passive boss gaze — who the important encounter subject is, when it is quiet**
> **boss guardrail — preserve the player–Vader relationship when the composition would otherwise lose him**
> → safe-area / framing legality → the spring

**GAZE IS PRESENCE. GUARDRAIL IS PRESERVATION.** They are two jobs, two terms,
two filters and two caps, and merging them in code or in prose is the mistake
that would undo this. Every value in `CAMERA` is a handset verdict.

**PHASE 3B IS NOT STARTED AND IS NOT JUSTIFIED.** The long approved Vader fight
demonstrated no framing failure for FORCE PULL, SABER THROW, CHARGE, SLAM,
DEFLECTION or attack-aware zoom. It reopens only from NEW human gameplay
evidence of an actual framing failure — never speculatively.

### THE SABER OWNERSHIP INVARIANT IS HUMAN-APPROVED AND FROZEN 🔒

**ONE PHYSICAL SABER → ONE EXCLUSIVE CLAIMANT AT A TIME.** The DEFLECTION /
SABER THROW overlap reported off the approved Phase 3A.1 fight is **CLOSED** —
handset play confirmed no overlap outbound, none at turnaround, none on the
return, and DEFLECTION resuming naturally once the blade is physically back.
`§22` is the record and carries the invariant, the lifecycle and the root cause.

**`_saberAway` and `_saberOwner` ANSWER DIFFERENT QUESTIONS, AND THAT IS THE
APPROVED SHAPE.** Possession (*where is the blade*) is not exclusive claim
(*which system has the blade's future*). The claim transfers when the throw
COMMITS, not when the sprite detaches 700ms later. **Moving it back to ACT
recreates the original bug** — `§22` says why, in the arithmetic.

### THE FOUR-ARENA ENVIRONMENT PILOT IS COMPLETE. ALL FOUR ROOMS ARE FROZEN 🔒

| room | id | what it is | verdict |
|---|---|---|---|
| Vader Chamber | `boss` | formal containment / boss chamber | **FROZEN** `§10n`, `§10p` |
| Hangar | `hangar` | operational deployment deck | **FROZEN** `§10q` |
| Reactor Junction | `corridor` | infrastructure crossing | **FROZEN** `§10w` |
| Detention Block | `detention` | prisoner-transfer / containment block | **FROZEN** `§10ab` |

Every one of them closed on human handset play. Art, topology where it was
open, normal power, the emergency second state and combat readability are all
approved in all four. `§10ab` is the closeout and carries the reusable
doctrine; do not re-derive it from the individual pass sections.

**Vader himself is frozen** (see `CLAUDE.md`), and so are DEFLECTION and the
global LIGHTS OUT behaviour. **Nothing in this list reopens without NEW human
play evidence**, and a screenshot is not play evidence.

### What Detention's freeze covers

Closed on `e43cc60`, after four rounds of handset play (`2462592` → `a88ee50`
→ `77975da` → `e43cc60`): topology, traversal and cover; normal-power
composition; the cell / `block` perimeter language; the processing gate;
containment lighting; the local blue/amber haze; the flat floor reflections;
the powered console emissive faces; the powered/unpowered console asymmetry
(three of eight); the whole LIGHTS OUT composition; and combat readability with
the Vader hierarchy inside it.

`§10x` is the original pass, `§10y` the emergency-light refinement, `§10z` the
floor reflections, `§10aa` the console faces, `§10ab` the freeze.

**To see it: DEBUG → LOAD DETENTION BLOCK.** Without that button it is the
THIRD room of an endless run (`_arenaCycle` starts at 1: hangar → junction →
detention), which costs two full clears to reach.

### Closed, and not to be reopened by a stale suggestion

- **The `roomLayer` sweep leak is FIXED** — `b339c1f`, shipped, in the approved
  runtime. `_clearRoomEntities`'s three destructive sweeps (enemies, roomLayer,
  grenades) all snapshot with `.slice()` before iterating. A Claude Code
  "Suggested task" card proposing to fix it again is **stale: closed /
  superseded.** Verify in one grep (`slice().forEach` in `GameScene.js`) and
  move on — no leak investigation, no evidence campaign. `§10y` has the shape
  of the bug, which is worth keeping even though the bug is gone.
- **The reactor migration is deferred indefinitely** — the human approved the
  junction's existing silhouette. Not pending, not queued.
- **No further Detention polish pass is queued.** There is no open art item in
  any of the four arenas.

### CLOSED GAMEPLAY BUG — DEFLECTION opened while SABER THROW still owned the blade

**Observed on handset during the approved Phase 3A.1 Vader fight, on multiple
occasions.** The DEFLECTION stance began while SABER THROW still physically
owned/carried the saber — the one-saber/one-owner invariant `CLAUDE.md`
describes (`_saberAway`, `hasSaber()`, `canOpenGuard()`) did not hold in play.

**CLOSED. FIXED IN `§22` AND HUMAN-APPROVED 🔒.** Root cause: possession and
exclusive claim were the same field, and they are not the same moment — the
throw commits 700ms before `_saberAway` is set, and DEFLECTION's 500ms tell fits
inside that gap. The brief it was written as is kept below because its
constraints still hold for anything that touches the blade; `§22` is what
happened and is the authoritative record.

**THE INVARIANT IS ONE PHYSICAL SABER → ONE OWNER AT A TIME.** Do NOT reduce
this to a `SaberThrow vs Deflection` pairwise exclusion — that is the shape of
fix that leaves the next saber-dependent state to rediscover the same hole. The
investigation is about authoritative saber OWNERSHIP and LIFECYCLE:

- while SABER THROW owns the physical blade, DEFLECTION must not claim or use a
  hand saber, and neither may any other state that needs Vader's held blade;
- when the blade physically returns, ownership returns to Vader and
  saber-dependent actions become eligible again.

The scheduler was rebuilt once for exactly this failure (DUE vs ACTIVE,
`_reflectPending` / `_reflectClaimed`, `canOpenGuard()`), so start by asking
which of those gates the throw is slipping past rather than by adding a new one.

**Do NOT change** FORCE PULL + DEFLECTION compatibility (approved and
desirable), DEFLECTION tuning, SABER THROW tuning, Vader move cadence or the
boss scheduler's timing while fixing it.

### Genuinely open technical debt

- **NAVGRID CLEARANCE DISAGREES WITH PHYSICAL CLEARANCE, and we are carrying it
  on purpose.** `NavGrid.build` inflates a body rect by a fixed 23px agent
  clearance, which fits the Ø40-48 rank and file and routes a Ø112 boss through
  slots he cannot physically enter — pathing says yes, physics says no. The
  junction was corrected through LEVEL TOPOLOGY instead and NavGrid was not
  touched. **Deferred engine debt. Do not fix it in an art pass.** Remember it
  when designing a tight space: measure the LARGEST body.
- **Two depth conventions run at once** and ordinary bullets plus the shared
  emitters still sit on flat constants under the whole actor band. Known, not
  scheduled. `docs/engineering/core.md` has the detail.
- **There is no super-TYPE concept.** `superPellets` / `superDamage` are flat
  `PLAYER` constants down one code path; alternative supers need a registry.
- ~~`LIGHTSOUT.consoleGlowAlpha` is a dead placeholder~~ — **stale, corrected
  2026-11-02:** the key and `GameScene._drawConsoleGlow` were already removed by
  the environment pass (see "The placeholder" below and `src/config.js`).
  Nothing to do.
- Dormant code from the game's two earlier shapes is still in the tree — §9.
- **`smoke-captain-rifle` "the burst fires exactly the length it drew" is
  intermittent.** It failed once inside a full focused run during both the
  `§10ar` and `§10as` passes and passed on every immediate re-run, on the new
  build and on the build before it; no rifle code changed in either pass. The
  likely cause is the instrument (a plan still firing when the sample window
  closes is compared as fired < drawn). Carried as test debt — do not read it
  as a rifle regression, and do not touch the rifle over it.
- **SHARED STUCK AUDIT COMPLETE — CORRECTION NOT AUTHORIZED.** (Phase 3A,
  diagnosis only; `src/` untouched.) Record:
  `docs/evidence/shared-stuck-audit/stuck-shared-audit-notes.md`, the role
  matrix beside it, `tests/diag-stuck-audit.mjs` (the instrument and every
  counterfactual, all page-side), `tests/smoke-stuck-audit.mjs` (proves the
  instrument sees the real game). Findings:
  - **TWO false classes**, not one. The FIRST CHECK (reference undefined,
    reads 0px) moves every ordinary role still approaching at 0.6s —
    Rifleman, Gunner, Bulwark (all
    three VANGUARD forms), Marksman, Swarmling, all five nemesis bases
    (the nemesis Demolisher included). And HOLD → RESUME: `spec.behavior`
    is 'swarm' for every enemy, so the check cannot see a deliberate stop —
    a Bulwark / VANGUARD screen / Marksman / v2 settle that holds 600ms
    sidesteps on the first tick it walks again. The Demolisher veto covers
    only the first class.
  - In six real encounters, 87% of the stuck sidesteps actually taken by
    ordinary roles are false (371 first-check, 166 hold → resume, 3 other,
    against 83 on real contact).
  - Legitimate recovery IS necessary (switched off, no role gets round
    cover), and a shared fix delays it ~600ms for cover met inside the
    first window.
  - **VANGUARD:** with the player near the gates, the frozen opening front
    releases on TIMEOUT 4/4 with one opener still far; fixed, 4/4 ESTABLISH.
    The human approved VANGUARD with the bug in it, so any fix changes an
    approved fight.
  - **Do not apply the Demolisher fix globally and do not touch shared
    `Enemy` movement without the human.** The decision gate is in the notes.
  - **Phase 3B CLOSED for the ordinary Bulwark only** — Candidate B
    (`?bulwarkStuck=early`) is HUMAN-APPROVED / FROZEN and still opt-in (its
    section above). Every other archetype still carries both false classes;
    the Marksman's Phase 3C stuck candidates are opt-in and not approved on
    their own (3C's gameplay result was rejected; the approved T1 was reviewed
    with `?marksmanStuck=early` on, which grants it no default).
- **The frozen roles' v1 Elite-death RNG mismatch.** A Gunner / Rifleman /
  Marksman v1 Elite dies with a smaller kill juice than legacy (render scale
  1.0 vs 1.4), so fewer random draws and a different fight after the first
  such death. The Bulwark and Demolisher carry `_threatScale` and are
  draw-identical; the three earlier roles are not, and the seeded replays
  equalize them in the RIG ONLY. Not fixed.
- **The historical Elite collider vs the v1 visual footprint.** Elites keep
  their historical collider at render scale 1. Unchanged; collider redesign is
  not authorized.

### THE ROSTER, PHASE A — ENCOUNTER IDENTITY IS HUMAN-APPROVED AND FROZEN 🔒

**Handset play closed it.** The verdict: the authored archetypes feel very good,
each has a recognisable tactical identity, and after learning them with the
debug labels the human can identify them during normal Endless **with the
labels off** — so encounter identity is genuinely encoded in COMPOSITION rather
than in UI text, which was the whole thesis. The six-enemy roster proved
sufficient to create meaningfully different fights.

`§10ac` is the record. **Do not retune the approved compositions**, the gate
rules, the sector bands or the pressure multipliers without NEW handset
evidence. `?encdbg=1` stays as the evaluation harness.

### SHOCK CAPTAIN V1 IS COMPLETE — HUMAN-APPROVED AND FROZEN 🔒 — THE REFERENCE CHAMPION

**Handset play closed the last open item (the Tactical Step) on `6560c62`.
`6560c62` IS THE FINAL HUMAN-APPROVED IMPLEMENTATION BASELINE** — any later
commit on `FRIX` that is documentation only does not change what was approved.
**Do not polish him again.** Nothing below reopens without NEW human play
evidence.

He is the project's reference for what a Champion-tier authored combatant
FEELS like — clearly above ordinary enemies, a real combatant rather than a
device or hazard carrier, humanoid and readable, tactically mobile, aggressive
but fair, authored without a boss-encounter wrapper, and below Vader. He sets
the QUALITY BAR and the TIER PHILOSOPHY; he is not a template whose abilities
later Champions should copy.

| system | frozen state |
|---|---|
| durability | armour 1900 + body 3400 = **5300**, `armourTake` 0.85, `armourSpill` 0.55, **no Super resistance** |
| rifle | variable 3-6 round bursts, ONE committed corridor snapshotted at late brace, one monotonic sweep, no per-round correction, the approved recoil/body behaviour; the player's dash is the strongest counter |
| tactical step — mechanics | 200px, plant 90 / travel 215 / catch 120ms, cooldown 2800ms, current reason priority (CLOSE > POST-BURST > FIELD > BLOCKED), current destination legality and collision, **no i-frames, never reads Super input** |
| tactical step — visuals | `§10ar` + `§10as`: plant contour → powered release (boot jets) → **three traces** sampled at 0 / ⅓ / ⅔ of the real motion (≈0 / 62 / 124px, live body ≈186 at 60fps), peaks 0.30 / 0.40 / 0.52, lives 200 / 165 / 130ms, out at 0 / 40 / 70ms into the catch, mass `0x4a86ff` with the faint `0x5f9bff` plate hint → body-led catch (`land` pose, leading contour, forward counter-thrust) → ready. The threat ring is never touched |
| Arc Grenade | targeting, radius 132, flight/arm/field/warn, drag, damage 46 / tick 420, cooldown 9000, the physical source device, its live core, hit response and `spent` shutdown — gameplay AND presentation closed |
| damage presentation | authored INTACT / BROKEN / CRITICAL sheets per facing, directional physical damage, smoke and shorts from `CAPTAIN_DAMAGE_ANCHORS`, the reactive-armour absorption language |
| punctuation | four reaction glyphs + the `glyph-throw` intent sign, in the ICE `PUNCT_PALETTE` (`#18264a` / `#8faeff` / `#e8f4ff`) |
| scope | no variants, colourways, second signature or Nemesis replacement. His PRODUCTION PLACEMENT (`§10at`-`§10aw`) is a separate layer, now also **HUMAN-APPROVED / FROZEN 🔒** as Phase B (baseline `a3563a4`); `?champdbg=1` still injects him anywhere for review |

**The step's history, kept because it explains WHY the final version exists:**
v2 read as a water drop (expanding round shapes) → v3 as scribble (hairlines)
→ **v4** (`3383f90`) was the stronger physical direction but still effects
attached to a moving body → **v5** (`f9f138a`, `§10aq`) was REJECTED as a
regression — his ground ring compressed, sheared into a crescent and reformed,
so the shape around him moved instead of him → **v6** (`4ec5931`, `§10ar`)
the body-led correction → **v6t** (`6cff3cf`, `§10as`) three sampled traces →
**v6c** (`6560c62`) the brighter royal-blue trace, **approved**. Two durable
lessons: a persistent identity marker is not automatically an action's motion
language — for fast locomotion, temporal BODY information beats deforming
UI-like geometry; and coherence does not need one primitive to own every beat
— the final step works because animation, propulsion, traces and catch all
describe ONE causal event. **Do not revive ring deformation, ellipses,
crescents, a circular hero frame or floor ripples.**

**The final step's character:** a heavily equipped, highly trained soldier
making an explosively fast lateral reposition with powered assistance and a
controlled physical catch. Not a teleport, not magic, not skating, not a
ground slam, not a shield move, not an automatic Super dodge — and not the
player's dash, which shares only the temporal-silhouette grammar (luminous
cyan, many ghosts, a screen flash) where the Captain's is royal blue, exactly
three restrained traces and no screen effect.

**What his closure unblocks** (none started — the next direction comes from
the human): Champion integration, the Elite hierarchy and its application,
Commander planning, and authored Champion placement (`§10aj` records the
Regular → Elite → Champion → Commander → Vader ladder and the no-random-spawn
rule).

**The history of how he got here follows**, newest pass first after the
foundation.

#### The combatant foundation

**Two candidates were rejected on CATEGORY before this one** — INTERDICTOR and
HARROWER, one that never moved and one that never stopped, both returned in the
same word, *bot*. `§10af` is the two-candidate post-mortem, the seven causes and
the Champion doctrine. The short version: both began from a MECHANIC and found a
body for it afterwards, and the gates ran in the wrong order.

**THE VISUAL / FANTASY GATE PASSED (`§10ag`), THEN THE COMBAT GATE PASSED
(`§10ah`).** Handset review: it reads as a Champion, the silhouette survives real
waves, the movement reads as locomotion rather than sliding, the strafe works,
brace/burst/recoil is readable, it is dangerous with no signature ability, the
reactive armour buys enough time to experience the fight, and it is
*dramatically better than both rejected prototypes*.

**WHAT IS FROZEN** — the silhouette, the 112x120 hierarchy, the walk and strafe
cycles, the brace → fire → recoil structure, the 300-520 engagement band, the
advance / give ground / strafe logic, the three-round burst, the two-layer
reactive armour and `armourSpill`, the anti-stunlock behaviour, debug-only
injection, and Phase A. `§10ah` lists it; do not reopen any of it without a real
regression forcing the issue.

**THE TRANSITION LANGUAGE SURVIVED HANDSET REVIEW; THE SUSTAINED HALF DID NOT.**
B.2.1's rule still stands — **SYMBOL = TRANSITION, BODY / FX = SUSTAINED
STATE** — and the four glyphs (armour break, low health, major hit, target
reacquire), each fired by authoritative gameplay state, are kept. What was
rejected is what the BODY was carrying afterwards: two symmetrical orange embers
read as *an actor with two status lights*, not as a machine coming apart.

**PHASE B.2.2 — `§10ai`** (superseded by everything below). It answered four
handset findings and added the first signature ability:

| finding | answer |
|---|---|
| floating `0` while durability fell | a real bug, diagnosed first. `Enemy.damage` emitted the BODY figure, which is zero while the armour holds. Feedback is now the durability actually removed, blue while the layer eats it |
| sustained damage unreadable | rebuilt ASYMMETRIC / PHYSICAL / ELECTRICAL — one failure site with a non-pulsing dark scorch, blue-white shorts as events, a second site at critical |
| too sluggish / passive | measured at 48% stationary and 619ms from burst end to moving; now 331-366ms, speed 205 → 250. **The engagement band is untouched** |
| rifle too easy to evade | measured at **0 of 21 bolts inside 48px** of a laterally-moving player. Each round now ESTABLISHES, LEADS and BRACKETS on bounded current velocity; 9 of 21 after |
| — | **ARC GRENADE**, the first signature: a physically thrown object with flight, arming and a bounded electrical field that pressures escape space |

**Still no SECOND signature, no variants, no colourways, no Nemesis
replacement. Normal Endless spawns no Champion of any kind.** `?champdbg=1`
spawns the Captain; DEBUG carries four triggers — BIG HIT / BREAK / LOW HEALTH
drive the real `damage()` path, and CHAMP: GRENADE clears the cooldown and lets
the real AI decide.

**TACTICAL STEP v6c — `§10ar`, `§10as` — HUMAN-APPROVED on `6560c62`.**
The handset kept v6's body-led direction, asked for more temporal information
(three sampled traces, `§10as`), then for a brighter trace colour (cobalt
`0x2f5fe8` → royal `0x4a86ff`, pigment not alpha) — and approved that.
Evidence in `docs/evidence/champion-reset/v6c/` (traces `.../v6t/`, v6
`.../v6/`).

**TACTICAL STEP v5 BEFORE IT — `§10aq`. REJECTED ❌.** The ring-deformation
experiment. Kept as history; do not tune it, redraw the crescent or find a
different arc — the handset rejected the family, not the execution.

**PHASE VY BEFORE IT — `§10ap`.** Three handset-named visual
jobs on top of `§10ao`: TACTICAL STEP v4 has no lines at all — the suit flares,
solid jets fire back at the launch and FORWARD as counter-thrust at the catch,
and two segmented stamps mark where he was; the ARC GRENADE source is alive
every frame (a stepwise blue core and internal shorts), powers down in a new
post-danger `spent` phase, and surges when its field hits the player; the head
glyphs move to ICE (`#18264a` / `#8faeff` / `#e8f4ff`). No gameplay value
moved. Evidence in `docs/evidence/champion-reset/vy/`.

**THE FINAL VISUAL CLOSEOUT BEFORE IT — `§10ao`.** Handset play
approved the direction and named three remaining visual issues; this pass
fixes exactly those. TACTICAL STEP v3 — the rejected slam-shaped catch (four
converging brackets, doubled bars, a radial spark fan) is gone, replaced by one
deck bar at the leading boot, forward sparks and a boot flash, and rigid dashed
body streaks now join launch, travel and catch; the step is cobalt, never the
dash's cyan. ARC GRENADE — the landed device speaks: LAND, BLIP, SILENCE, BLIP,
ARMED inside the unchanged 520ms, and live it ticks and fires its prongs in
sync with the circulation. VIOLET ABOVE THE HEAD — all five glyphs moved from
bone to `PUNCT_PALETTE` so they separate from damage numbers and CRIT, a
candidate "character punctuation" register. No gameplay value moved (the suite
pins them as literals). Evidence in `docs/evidence/champion-reset/vx/`.

**THE VISUAL CLOSEOUT BEFORE IT — `§10an`.** Three presentation
jobs and nothing else, on top of `§10am`: THE STEP STOPS SPEAKING IN CIRCLES
(the "water drop" verdict had one cause — two filled circles and three expanding
ellipses at the boots — replaced by chevrons, hard bars, impulse fragments and a
CONVERGING catch, with `_bootY()` corrected from mid-shin to the sole), THE ARC
GRENADE GETS A MIDDLE (three authored device frames, inert -> charging -> armed,
climbed with the activation and stepped back down at shutdown, plus deterministic
travelling packets riding the true radius), and INTENT GETS ITS OWN REGISTER (a
held `glyph-throw` sign over the head for the length of the commitment, cut on
the frame the device leaves his hand — not a fifth reaction and not a
telegraph). No gameplay value moved. Evidence in
`docs/evidence/champion-reset/vc/`.

**THE VISUAL FINISH BEFORE IT — `§10am`.** Handset play approved
the CORE COMBAT FEEL: agile, the tactical step producing genuine dodges, the
variable suppression rifle reading, the recoil absorbed rather than bounced.
**The mechanics are finished and every gameplay value is frozen and untouched**
— 5300 durability, no Super resistance, the step, the rifle and the Arc
Grenade's whole gameplay contract. `§10am` is the delayed visual finish and it
is two things: DAMAGE THAT BELONGS TO THE BODY (three authored sheets painted
per facing, so it turns when he turns — the old build derived its damage point
from `flipX` alone and wore it at the same screen offset whichever way he was
looking), and A FIELD THAT HAS A SOURCE (a real painted device, and a perimeter
of eight true circular arcs between eight projector nodes on the exact gameplay
radius, replacing sixteen arcs between random endpoints).

**CF.2 IS THE PASS BEFORE IT — `§10al`.** Handset
play on CF.1 came back WORKING — much more agile, the tactical step producing
genuinely good dodges including a whole Super dodged through real movement,
aggressive focus substantially riskier, and a Wave 3 rush that killed the PLAYER.
**Survivability is no longer the problem, so the step, the durability and the
Arc Grenade are all frozen and untouched.** CF.2 is two narrow fixes only: the
spray's four shapes collapse to **ONE MONOTONIC SWEEP** (two of the four were
non-monotonic by construction and were 44% of bursts — measured at −159px of
backward travel along a burst's own corridor), and the last of the vertical
firing pump comes out of `lean`, which is screen-vertical precisely because the
Captain faces the player. `§10al` carries both.

**CF.1 IS THE PASS BEFORE IT — same `§10al`.** S1 came back
DIRECTIONALLY SUCCESSFUL: he is harder to erase, the human takes more risk and
dies more often forcing the kill, and the reactive-armour absorption is liked.
So **durability is FROZEN at 5300 and there is still NO Super resistance of any
kind** — S2 is neither started nor justified. The limiting factor moved to CORE
COMBAT FEEL, and this pass is three things: the **tactical step 150 → 200px**
with a five-beat chain (plant + a rising suit preload → push-off → travel → a
**catch on a new `land` frame** → settle) and an explicit priority list that
puts AGGRESSIVE CLOSE PRESSURE first; the **weight language** — the whole-body
scale squash that `Enemy.preUpdate` applied on every hit and every round DAMPED
(it was the biggest single cause of the bounce and it is not in the sprite
sheet at all), `bob` zeroed for every firing pose, the recoil moved up into the
rifle and shoulders, and a firing base that holds through the whole commitment;
and the **rifle**, where a fixed three rounds becomes a variable 3-6 and the
per-round intercept solver is replaced by ONE COMMITTED CORRIDOR snapshotted at
late brace. **B.2.3 is still paused** — directional damaged skins, model-level
deterioration and the Arc Grenade art rebuild are all still required and were
deliberately kept out of a movement and rifle pass.

**S1 IS THE PASS BEFORE IT — `§10ak`.** The telemetry came back and the
diagnosis is precise: he is NOT generally under-durable, he is specifically too
easy to erase under concentrated Super pressure. A focused human removed him in
**4.7s** with 2 casts and 7 of 10 pellets connecting, and he threw **no
grenade**; a player who refused the Super left him relevant for ~25s and 9 of 10
bursts. So S1 is three things and deliberately not a fourth: **durability 4400 →
5300, almost all of it body**; a **150px tactical step** on a 2800ms cooldown
that never reads the player's Super; and **reactive armour with an identity** —
a localized hot-to-white-blue absorption at the real contact point, whose
failure IS the break. **NO Super resistance of any kind**, held back so the
handset can say whether durability and movement were enough. S2 reopens armour
mechanics only if a focused Captain still dies in 4-5s.

**B.2.3 WAS PAUSED HERE, AND THE INSTRUMENT THAT PROVED WHY IS `§10aj`**
(the pause was lifted by the measurements that led to S1, and the directional
damage and grenade art it deferred landed in `§10am`).
Balance thinking had reached "the Captain survives two or three Supers", and
that sentence only means something if a Super is scarce: in real play it can be
used roughly once a second, so surviving three of them may describe three
seconds. **`?champdbg=1&captel=1`** is the instrument — real Super cadence, real
durability removed per source, and whether the Captain gets to perform his kit
before an aggressive player removes him. **It changes NOTHING**
(`smoke-captel` snapshots the whole config on and off) and no balance response
is to be made until the human brings back A/B/C handset runs. `§10aj` also
records, WITHOUT implementing any of it, the Regular → Elite → Champion →
Commander → Vader hierarchy and the rule that Captain placement stays AUTHORED
(no `championChance`, no random spawning).

### THE ROSTER, PHASE B — CHAMPION INTEGRATION. **HUMAN-APPROVED / COMPLETE / FROZEN 🔒** (final gameplay baseline `a3563a4`)

| layer | status |
|---|---|
| Shock Captain V1 | **HUMAN-APPROVED / FROZEN** (`6560c62`) |
| **CROSSFIRE + Shock Captain** (late hangar, wave 3) | **HUMAN-APPROVED / FROZEN 🔒** — played repeatedly on `1b7c84d` |
| VANGUARD + Shock Captain (mid hangar, wave 2) | **HUMAN-APPROVED / FROZEN 🔒** — hard but fair (`a3563a4`) |
| VANGUARD close screen (`§10au`, hold 140 / resume 165) | **HUMAN-APPROVED / FROZEN 🔒** — it solved the ~290px flank stall it was built for |
| VANGUARD opening front (`§10av`) | **HUMAN-APPROVED / FROZEN 🔒** — 2 openers / establish 200 / timeout 3000 / stall 7000 / lane 60 |
| VANGUARD reinforcement + surge fix (`§10aw`) | **HUMAN-APPROVED / FROZEN 🔒** (`a3563a4`) — `shieldSlot: 5`, 4 guaranteed shields in 8 events; surge queue protection stays |
| Phase B integration as a whole | **HUMAN-APPROVED / COMPLETE / FROZEN 🔒** — final gameplay baseline `a3563a4`. Final verdict: VANGUARD hard but fair, close footwork and flanking work, the extra shield preserves the formation without becoming shield spam, C remains excellent |

**The handset verdicts, in order.** On `5a97fd4`: A (VANGUARD + Captain) fun,
the Captain belongs in the formation; C (CROSSFIRE + Captain) more chaotic and
dangerous and still fun; B exposed the ~290px shield cleanup stall. On
`1b7c84d`, played repeatedly with fresh pages: **C is very good — dangerous,
chaotic in a good way, readable, fun, at one point "an anime fight" — and is
FROZEN**; the 140px screen worked and is kept; and repeated A runs exposed a
NEW problem the screen was never meant to solve: **the backline arrived before
the shield front had established**, so the player shot exposed bodies, built a
Super and deleted the shields before the wall was ever the question.

**On `d3766eb`:** C still very good and still FROZEN; A's staged opening works
and the shields are effective — but the fight felt light on shields: once the
opening pair broke it read as the Captain plus exposed bodies, because only
three shields were guaranteed. **`§10aw`** guarantees one more later shield
inside the same budget and fixes a surge that could steal the authored queue
(the Captain's token included) during the front hold.

**The previous correction was `§10av` — the VANGUARD FRONT.** The drip holds
after the two opening shields until they establish (both within 200px of the
player), are breached (one killed) or time out (3000ms of game time after the
second EXISTS); the opening pair approach on small left/right lanes. Queue,
budget, placement, screen values, Captain and CROSSFIRE are untouched.
**It also found a harness confound**: `&wave=2` used to keep the hangar's five
authored opening enemies (4 grunts + a shooter) on the floor — bodies a real
wave 2 never has, because wave 1 cannot clear with them alive. Every A/B run
before this pass had five exposed targets from second zero. `&wave=` now omits
them (debug only).

| case | where | URL |
|---|---|---|
| A — VANGUARD + Captain | sector 8, hangar, wave 2 | `?encdbg=1&room=hangar&sector=8&wave=2` |
| B — VANGUARD, no Captain | same | `?encdbg=1&room=hangar&sector=8&wave=2&nochamp=1` |
| C — CROSSFIRE + Captain (FROZEN, regression control) | sector 16, hangar, wave 3 | `?encdbg=1&room=hangar&sector=16&wave=3` |

`&nofront=1` on A or B restores `1b7c84d`'s opening timing and unlaned
opening pair with the 140px screen still ON; `&noscreen=1` is the older, 290px
shield experiment. They are separate switches on purpose.

**The Captain himself did not change** — V1 stays HUMAN-APPROVED / FROZEN /
REFERENCE CHAMPION, and `smoke-champion-placement` diffs his actor, grenade,
moves, art, the `Enemy` base class he inherits and the CHAMPION config block
against `6560c62`. If placement play shows a problem, the order of suspects is
placement → ordinary budget → composition → the Captain, and the last one is
the human's call.

Not started, and not to be started on the strength of this pass: the Elite
redesign, Commander design, a second Champion, new arenas, Nemesis
replacement.

### ROSTER PHASE 2 (2A + 2B) — **CLOSED, HUMAN-APPROVED / FROZEN 🔒** (`e2e4109`)

Closed on handset review. Do not reopen any of it without NEW human gameplay evidence.

- **GUNNER** (`shooter`): Regular + Elite production art, weapon art and
  integration, **fire v5** (3x3 chamber rotor: feed → wind → compress →
  one-frame snap → empty).
- **RIFLEMAN** (`grunt`): Regular + Elite art (Elite = same man, graphite
  kit), compact carbine, body/animation direction.
- **MARKSMAN** (`sniper`): Regular + Elite art (lean; Elite = precision
  hardware, no width), precision rifle, muzzle/bolt alignment (drawn muzzle =
  the bolt's first drawn leading edge, `muzzlePastPivot`), existing sniper
  laser/lock untouched.
- **MOVEMENT v2.2** (Gunner + Rifleman only): destination ownership,
  committed legs, settles, spacing, current combat pressure. Marksman keeps
  its own sniper movement. Doctrine: CHOOSE USEFUL SPACE → COMMIT → SETTLE →
  PERFORM ROLE.
- **GAIT v2** (all three roles), handset verdict *"Perfect, it is very
  good."*: one-pelvis articulated side gait, front/back weight transfer, both
  feet facing one way, distance-driven cadence, walk/idle hysteresis, retreat
  (walk played backwards), strafe frames. **No further gait polish.**

**Defaults vs opt-in.** Every flag is still OPT-IN and defaults to legacy:

| Flag | Effect |
|---|---|
| `?roster=v1` | production art for the roles (all five since Phase 2D) |
| `?move=v22` | movement (`v2` / `v21` also exist) |
| `?gait=v2` | gait |
| `?colliders=1` | debug footprints |

Making them the default is a separate, unstarted human decision. The approved
handset state is
`?roster=v1&move=v22&gait=v2&encdbg=crossfire&room=corridor&sector=14&wave=1`.

**Rejected; do not rediscover:**
- the old Elite full-body gold tint / 1.4 enlargement as the v1 language;
- the old Bulwark blue half-arc presentation;
- clear polished-glass shields;
- cartoon-eye Bulwark faces;
- a detached / giant side-leg stride;
- opposite-facing or duck feet;
- a fixed 14fps walk independent of travel;
- v2.1 permanent personal lanes (superseded by v2.2);
- reopening Gunner fire without concrete gameplay evidence.

Records:
- `docs/evidence/roster-gunner-v1/gunner-v5-move-v22-notes.md`
- `docs/evidence/roster-2b/rifleman-marksman-v1-notes.md`
- `docs/evidence/roster-gait-v2/gait-v2-notes.md`

### BULWARK PRODUCTION INTEGRATION (`shielded`) — **HUMAN-APPROVED / FROZEN 🔒 — PHASE 2C CLOSED** (`cd4b0e9`)

**Final handset verdict on `cd4b0e9`: "Playtest pass all three."** Circling a Bulwark
no longer produces a wrong body facing or false backward-following; sustained rapid
fire against several Bulwarks stays readable and satisfying; real VANGUARD with the
Captain stays playable and coherent. **The whole vertical slice is frozen:** the
Regular and Elite bodies (wedge helmet, cold unbroken visor, Elite projector
machinery), the short sidearm and its muzzle alignment, gait v2; the 4px-cell
hard-light field — geometry, directional coverage, orientation-invariant strength,
near/far body depth, weapon-under-shield layering, the frosted pale blue/white
identity, the navy keyline, one field size for both tiers; the normal absorption
(compressed red contact, local dent, twin travelling crests, the broader pressure
envelope, membrane flex, red → coral/pink → white, independent rapid-hit layering);
the Super (puncture, open gap, reconnect, zipper, snap, pale recovery wave); the
display-facing correction (wrapped presentation angle, gameplay `_shieldFacing`
unchanged); VANGUARD compatibility and the frozen gameplay. **The human approved the
current effect strength, rapid-fire waves included. No further ripple, facing or
performance revision without concrete NEW evidence.** The rounds below are how it
got here.

**Handset round 1 (on `d9e2d6d`):** the body, Elite machinery, gait, sidearm, the
field's geometry concept, the absorption and the Super tear were broadly approved.
There was ONE blocker: **the shield changed strength as he turned.** It was corrected
on `5169399` (near/far decides depth only), and that correction is approved and kept.

**Handset round 2 (on `5169399`):** three things were left, all presentation. All
three are answered in the final visual integration pass, approved on round 3:
1. **WEAPON < SHIELD.** The sidearm, its pip and its discharge were drawn ON the field
   where they crossed it.
   - Side-on, body > far > gun > body is a cycle.
   - Fix: the far cells on the gun's own footprint go to a third layer (`farW`) just
     above the weapon. Every other far cell stays under the body.
   - The pip, the discharge and `farW` share one stack on the overlay's depth
     (`WEAPON_STACK`).
2. **The ripple.** A block now reads CONTACT → TRAVELLING WAVE → CONVERSION → SETTLE.
   - Two narrow red crests run opposite ways along the curve on one wave engine.
   - Behind each crest is a wake coloured by the time since the crest passed:
     red → coral → pink → white.
   - The Super keeps PUNCTURE → OPEN → HEAL and adds RE-STABILISE: pale crests from
     the healed seam on the same engine.
3. **CRIX material.** The field is now built from 4px CELLS on the bearer's own pixel
   grid:
   - three value masses (face / shoulders / tips) and two hard bands;
   - a one-cell bright rim, a one-cell NAVY keyline and navy caps beyond the tips;
   - one stepped current pulse;
   - no gradients, panes, seams or sheens.
   - The band is flat, R−11..R+6: 16px at every compass facing (18 on the
     diagonals), where the lean made it 19 / 17 / 15. The south apex is ~3px
     thinner; this is reported for the human to judge.

Record: `docs/evidence/roster-bulwark/bulwark-v1-notes.md` § Final visual integration.

**Handset round 3 (on `bfb4a86`):** very close. Approved and protected:
- the body, sidearm, gait, material, geometry and orientation invariance;
- the layering, the absorption colours, rapid layering and the Super architecture;
- VANGUARD and the gameplay.

Two issues remained, both answered in the final correction, approved on the final gate:
1. **The ripple read as a narrow bar.** The crest was one 3.4px Gaussian, about one
   cell. Each wave now has two scales: a narrow bright crest (4px σ) inside a broad soft
   pressure envelope (6px ahead, 11px behind: 25.5px wide against a 12px crest).
   - The envelope densifies and brightens the frost and flexes the membrane outward by
     up to 4px (one cell), letting go behind the pulse.
   - The wake thins toward the outer edge as it ages instead of filling the band like a
     slab.
   - The Super's recovery uses the same grammar, pale.
2. **The Bulwark sometimes kept the wrong body facing and walked backwards.**
   - Cause, proved: `_shieldFacing` is accumulated, never wrapped, and `_facingSuffix`
     classified raw degrees. On the human's own path the shield reaches a south-west
     player through west (−225°), and every bearing after that drew WEST (−450°, north,
     drawn west): 309 of 381 frames wrong, 142 walking backwards.
   - Fix: display-only (`systems/bulwarkFacing.js`). The facing, the sidearm's flip and
     its draw order come from the wrapped angle; in range it is an exact no-op;
     `_shieldFacing` and `_aim` are never written.
   - Now 0 wrong frames on the human path and on three-lap circles both ways.

Record: the notes' § Final correction.

Built as one vertical slice behind `?roster=v1` (body, sidearm, field) and
`?gait=v2` (the shuffle). **Presentation only; `src/entities/Enemy.js` was
UNTOUCHED** at `cd4b0e9`; since Phase 2D its only change is the Demolisher's veto
inside `EnemyBomber`, and every other class, `EnemyShielded` included, is still
byte-identical to `3ce5680` (`tests/enemy-frozen.mjs`). Record and
evidence: `docs/evidence/roster-bulwark/bulwark-v1-notes.md`. Gate:
`tests/smoke-bulwark.mjs` (90 checks, standalone like the other roster smokes; the
final correction's 12 include display-facing and wave guards, 7 of which fail on
`bfb4a86`):
- the orientation guards, rewritten for the cell field;
- WEAPON < SHIELD twice over, by structure and by magenta pixels at 16 facings × 2
  tiers.

The pixel guard is what caught the flipped gun. The renderer-agnostic measure is
`tests/diag-bulwark-layering.mjs`: `5169399` draws 5415 gun pixels over the field,
NEW draws 0.

| piece | where |
|---|---|
| body R/E (`ro-blw-R/E`, 33 / 51 frames), sidearm (`ro-w-blw-R/E`), `BULWARK_GAIT`, `BULWARK_CORE` | `src/systems/rosterPaint.js` (appended) |
| sidearm firing (cold pip on the frozen 300ms warning, 1-frame cold discharge, 1px kick) | `src/systems/bulwarkSidearm.js` |
| the FROSTED HARD-LIGHT CURTAIN — a scene-side 4px-cell renderer on the frozen seams; `farW` puts the cells the gun crosses above it | `src/systems/bulwarkCurtain.js` |
| hook (`art.bulwark` → `_rosterFx = 'sidearm'`, `_weaponFx`, `_curtain`, display facing) | `src/data/rosterArt.js` |
| the displayed facing (and the sidearm's flip / draw order) from the WRAPPED shield angle | `src/systems/bulwarkFacing.js` |
| block / pierce routed to `e._curtain` | `GameScene.handleBulletEnemyHits` (the block branch only) |
| curtain radius **46 for both tiers** (was 55 for the Elite) | `src/systems/shieldContact.js` |

What the human is judging (the approved concept, now built):

- **Body:** broad pale steel-blue, an angular wedge helmet with ONE unlit cold
  slit, the projector on the LEFT forearm, the sidearm in the RIGHT hand, a
  generator on the back. Elite = the same man with a bigger ringed gauntlet,
  a brace, a conduit, a finned generator and a steel yoke; no size, no tint,
  the historical 92.4px collider at render scale 1.
- **Sidearm:** a 28px pistol on an armoured forearm. Its drawn muzzle sits at
  the bolt's first drawn leading edge (74.0 vs 73.5px; Elite 83.0 vs 82.5).
  Known and frozen: the gun follows the SHIELD facing while the bolt flies at
  the player — usually 0° apart, occasionally large while the shield is still
  turning.
- **Gait v2:** a heavy tactical shuffle — one pelvis, hips 6 columns apart,
  3-column legs, 4px boots, a LOW swing ('L', one row), a compact stride, and
  a 40px cycle.
- **Field:** 4px cells on the bearer's pixel grid, on exactly facing ± 1.35
  rad, tapering to points at the coverage.
  - The material is three value masses, two hard bands, a one-cell bright rim
    and a one-cell navy keyline with caps beyond the tips.
  - Depth: the near half draws over the body, the far half under it, and the
    far cells on the gun above the gun — all at the SAME strength. FAR =
    BEHIND THE BODY, never FAR = WEAKER.
  - **Block:** contact smear + 5px dent → twin red crests travelling opposite
    ways along the curve → a wake red → coral → pink → white → settled, as
    independent local events.
  - **Super:** bloom → split + peel → an open gap held to ~420ms → stitches →
    zipper → snap → pale recovery crests from the seam → one projector pulse.
    One tear per volley: the central pellet wins, near ones merge, others
    prick.
- **One author:** under v1 the legacy clang + sparkle do not draw, but the
  sparkle's random draws are still made into an invisible twin emitter, so
  the RNG stream — and the fight — is identical (A/B: without it the seeded
  VANGUARD replay diverges). A Bulwark ELITE's death is the legacy death too:
  the kill juice sizes its burst by `_baseScale` (1.0 for v1 art), so the v1
  Elite carries `_threatScale = 1.4` for that read.

**FLAGGED, NOT CHANGED — a pre-existing roster-v1 leak in the frozen roles:**
the Gunner / Rifleman / Marksman Elites die with fewer random draws under
`?roster=v1` than under legacy, for the same reason (Gunner E 235 vs 195), so
a v1 fight stops being draw-identical to legacy after one of their Elites
dies. The fix is one line in `_makeElite` and would change their v1 death
juice back to the legacy size. Not done: they are frozen. The human decides.

**Known weak at 1x** (in the notes): a full Super usually KILLS a Bulwark, so
the tear is mostly seen on Elites and glancing Supers. The first ~250ms of a
real Super is the frozen generic hit FX. Blocked bolts still cross ~17px
inside the field before gameplay kills them (predictive hiding deliberately
NOT added). Facing north, a dead-centre seam (zipper, snap) is mostly hidden
by his helmet — body occlusion, kept; the crests carry a block out to his
shoulders (0.68-0.91 of the south view, was 0.07-0.40). The band is ~3px
thinner at the south apex than the approved vector band (16 vs 19px).

**Nothing else moved:** VANGUARD 140 / 165, front, lanes, queue and
composition, shield arc / turn / hp / economy, the three frozen roles, the
Captain, Vader.

### DEMOLISHER PRODUCTION (`bomber`) — **HUMAN-APPROVED / FROZEN 🔒 — PHASE 2D CLOSED** (`23bf202`)

**Final handset verdict on `23bf202`: "Decent enough to approve and freeze."**
The remaining minor animation imperfections are accepted. Do not begin another
Demolisher correction; nothing below reopens without NEW human play evidence.
Records: `docs/evidence/roster-demolisher-v1/demolisher-v1-notes.md` (the
slice) and `docs/evidence/roster-demolisher-v1/correction/demolisher-correction-notes.md`
(the correction and its A/B against `785999f`). Gate: `tests/smoke-demolisher.mjs`.
Commits: `785999f` slice · `a7d18d2` side-gait anatomy · `fca7fa5` false
stuck-recovery correction · `23bf202` evidence and docs.

**Frozen:**

- **Regular:** squat explosive-carrier silhouette; angular blast helmet (one
  slot, no dome, no mouth); reinforced collar; solid containment chest plate;
  twin carried canisters on a harness frame; asymmetric hip charge rack;
  orange / graphite equipment identity; weaponless — he IS the weapon.
- **Elite:** the same production scale; reinforced canister cages, graphite
  containment framing, upgraded support hardware (valves, clamp, unlit
  detonator), a protected (hooded) warning indicator — better-issued
  containment, never a gold rank tint or an enlargement. Historical 75.6px
  collider at render scale 1.
- **Warning:** proximity-driven arming indication read from the frozen
  telegraph's own `t` and `_bombPulse` (the legacy whole-body tint swallowed —
  one author); front and back canister visibility; pulse progression; payload
  heat; the imminent state; the Elite's warning strength. **The handset
  approved the Elite warning explicitly — do not reopen brightness or
  intensity.**
- **Explosion integration:** contact and death detonation presentation, the
  body consumed at once, attachments cleaned up, the existing explosion FX,
  every gameplay value preserved.
- **Locomotion:** the corrected profile run (hip under the torso at x 12,
  compact +4 / 0 / -3 stride, low swing under the pelvis, a toe-cap at the
  east end of both boots, WEST mirrored), the existing front/back gait, the
  distance-driven cadence (80px cycle, 32fps ceiling). **The somewhat
  mechanical fast shuffle is accepted — no speculative gait v1.2.**
- **False stuck-recovery correction** (the ONE authorized `Enemy.js` change):
  `EnemyBomber._vetoFalseStuck` re-measures the base's FIRST stuck check from
  the spawn point, so an unobstructed charge no longer sidesteps at 0.6s; the
  random draw is kept; legitimate later recovery is untouched; legacy and
  roster-v1 Demolishers share it; the nemesis is excluded; every other
  archetype is unchanged. `tests/enemy-frozen.mjs` is the narrowed guard.

**Accepted limitations** (acknowledged, not open):

- **A. Gait** — at speed a short, rapid shuffle with limited knee
  articulation.
- **B. Obstacle recovery** — a Demolisher that meets genuine cover inside its
  first stuck-check window recovers ~600ms later than before (on the base's
  second check). The fix favours no false lateral movement in open charges.
- **C. Legacy Elite collider** — the historical collider relationship is
  unchanged; collider redesign is not authorized.
- **D. RNG fixture caveat** — the old-vs-new replays equalize a known v1
  Elite-death RNG difference in the FROZEN earlier roles (Gunner / Rifleman /
  Marksman). It is not fixed; it is separate debt (below).

### FIVE-ROLE ORDINARY ROSTER PRODUCTION — **COMPLETE, HUMAN-APPROVED / FROZEN 🔒**

| Phase | Role | Status |
|---|---|---|
| 2A | Gunner (`shooter`) Regular / Elite | HUMAN-APPROVED / FROZEN |
| 2B | Rifleman (`grunt`) Regular / Elite | HUMAN-APPROVED / FROZEN |
| 2B | Marksman (`sniper`) Regular / Elite | HUMAN-APPROVED / FROZEN |
| 2C | Bulwark (`shielded`) Regular / Elite | HUMAN-APPROVED / FROZEN |
| 2D | Demolisher (`bomber`) Regular / Elite | HUMAN-APPROVED / FROZEN |

Also approved and frozen with them: Gunner fire v5; movement v2.2 (Gunner and
Rifleman); gait v2 across all five production roles, including the
Demolisher's own cadence; the Bulwark hard-light curtain and its complete FX
system, its display-facing correction and its VANGUARD integration.

This closes PRODUCTION VISUALS for the ordinary roster. It does NOT mean an
Elite gameplay redesign, a default rollout or the technical debt is done.

**Defaults are unchanged.** `?roster=v1`, `?gait=v2` and `?move=v22` all
remain OPT-IN; the default game is legacy, except for the separately approved
Demolisher false-stuck gameplay fix, which is not behind a flag. Do NOT enable
roster, gait or movement globally — that is a separate human decision — and do
not delete legacy art or the old debug flags.

### PHASE 3B — BULWARK STUCK-RECOVERY CORRECTION. **HUMAN-APPROVED / FROZEN 🔒 — CANDIDATE B (`?bulwarkStuck=early`), STILL OPT-IN**

Handset verdict on Candidate B: *"Yes it does, approved."* That covers
movement (approach, hold and resume read as deliberate; the unexplained
sideways movement is gone), navigation (it still recovers on real walls,
crates and furniture) and VANGUARD (the corrected opening is fair,
challenging and enjoyable, Captain included). Final implementation
`4f09af6` + `f8ea738` (`src/systems/bulwarkStuck.js`); evidence closed on
`79f243a`. Record: `docs/evidence/bulwark-stuck-v3b/bulwark-stuck-candidate-notes.md`.

This is a MOVEMENT milestone, separate from the Bulwark's VISUAL production
freeze (Phase 2C, `cd4b0e9`, below) — both are frozen, for different things.

| flag | status |
|---|---|
| *(none)* | **the default** — the frozen game, `690ed9b` tick for tick, draw for draw |
| `?bulwarkStuck=early` | **B — HUMAN-APPROVED / FROZEN** |
| `?bulwarkStuck=prog` | A — experimental, REJECTED for production, kept as the comparison path |

**What B is, frozen:** it reviews each frozen base 600ms check at the top of
the bearer's next AI tick and never arms on its own clock or draws a random
number. It stands down the two FALSE classes (the first check after real open
travel; a window in which the AI commanded movement on under half its
decision time — intent read from the AI's own `_moveToward` calls, never from
velocity), KEEPS an arm while the body is pinned (50ms commanded contact run
under 30% progress) or pressing into the face it is blocked on, and ARMS a
check the base declined when the 50ms pinned run holds — at the base's
instant, for its 600ms, at its 1.1x speed, in the direction it last drew. The
recovery itself is the base's own. Installed from `spawnEnemyAt` for
`shielded && !legacyArt` only: free, screen and opener, Regular and Elite.
Never the nemesis shielded, and no other archetype. `Enemy.js` and every
entity are byte-identical; `smoke-stuck-audit` §0 allows exactly the four
files.

**VANGUARD with B is HUMAN-APPROVED.** The openers form the screen more
reliably — an accepted consequence. Every VANGUARD number is untouched and
frozen: hold 140, resume 165, establish 200, timeout 3000, stall 7000, lane
60, queue and Captain order, shield arc and 2.6 turn, blocking and the Super
economy. No balance change is authorized.

**Measured (mechanical, not a fun verdict):** false first sidestep and every
hold → resume sidestep gone in all five forms, ~600ms earlier arrival in the
staged lanes; staged obstacles reach the player 188 / 183 / **195** of 200
(baseline / A / B); VANGUARD front establishes 11 / 16 / **16** of 36 — a
measured consistency gain, not a promise every opening establishes — and the
first shield stands alone with the player 0.3-0.5s longer near the gates;
live, B cuts Bulwark sidestep time ~33s → ~16s per six fights with contact
time at or below baseline (A grinds cover ~33% longer). Hits, blocks and
kills move within run-to-run noise. Perf: 12 Bulwarks, 0.68 / 0.58 / 0.62 ms
per tick — noise.

**Accepted limitations — not reasons to reopen:** wide walls are still the
base's random-direction recovery (B helps, does not replace NavGrid); an
Elite that meets cover just after the first check gets A's timing; B's armed
recoveries reuse the last drawn direction (no new draw — sometimes helps on
walls; retained); encounter-level outcomes differ downstream of corrected
movement (authorized). **The shared defect is NOT fixed for any other
archetype.**

**Default activation is NOT AUTHORIZED** — making `early` the default is a
separate rollout decision, like `?roster=v1` / `?gait=v2` / `?move=v22`. Do
not delete A or the baseline path as cleanup. Nothing here reopens without
NEW handset evidence.

### PHASE 3C — MARKSMAN STUCK-RECOVERY CORRECTION. **CANDIDATES OPT-IN — HANDSET REJECTED THE GAMEPLAY RESULT (see 3C-B below) — NOT APPROVED, NOT FROZEN**

Record: `docs/evidence/marksman-stuck-v3c/marksman-stuck-candidate-notes.md`
(metrics, five 1x videos, the decision on B). Module
`src/systems/marksmanStuck.js`; installed from `spawnEnemyAt` for
`sniper && !legacyArt` only (Regular and Elite; never the nemesis Marksman).
`Enemy.js`, `EnemySniper`, the laser, the config and every encounter are
byte-identical; `smoke-stuck-audit` §0 allows exactly the five opt-in files.

| flag | status |
|---|---|
| *(none)* | **the default** — the frozen game, `f752b3f` tick for tick, draw for draw |
| `?marksmanStuck=early` | B — candidate, the recommended one; **not approved** |
| `?marksmanStuck=prog` | A — candidate; fails two real-cover tests (below) |

**The rule (both):** review each frozen 600ms check at the top of the
Marksman's next AI tick, never arm on its own clock, never draw. Stand down
the FALSE arms: the first check after real open travel (F1), and a window
whose decision time was under half APPROACH — the band HOLD (a deliberate
`setVelocity(0,0)`) and the RETREAT (a commanded `setVelocity` move the
recovery cannot serve, logged as `retreatBlocked`). Intent is the tick's own
command, never measured motion. **B adds**, on two failed tests: KEEP an arm
while the body is approach-pinned or pressing (a console met inside the first
window — A delayed real recovery a whole window), and ARM a check the base
declined when approach-pinned (cover met head-on after a moving window — at
the base's instant, its 600ms, its last drawn direction). A retreat and a
sidestep step are never pinned evidence.

**Measured (mechanical, not a fun verdict):** every false F1 / HOLD / RETREAT
sidestep gone in all ten staged transitions, Regular and Elite; hold-only
sequences byte-identical to baseline; the charge, lock, locked angle,
cooldown, LOS cancel, retreat speed and band thresholds identical in every
mode. On cover B reaches the band exactly as often as the frozen game in
every obstacle cell, with mean time-to-band from 0.4s faster to 0.6s slower;
A falls short in three cells (console inside the first window: B ==
baseline, A +600ms; 90px cover head-on B 12/12, A 10/12; 320px wall B 9/12
== baseline, A 6/12 — Regular and Elite pooled, 12 runs a cell). In SNIPER
NEST, per live Marksman-minute: sidestep time 3.23s → A 0.67 → B 0.99, fire
rate and cancels unchanged, locks that skated 10 → 0, cover contact 1.50s →
A 2.20 → B 1.59. All five evidence films are verified tick for tick against
the metrics' headless replay.

**Default activation is NOT AUTHORIZED. Nothing is frozen.** Rifleman,
Gunner, Swarmling, Nemesis and the shared movement change are not started.

### PHASE 3C-B — TACTICAL ENGAGEMENT FAILURE (Marksman + Bulwark). **DIAGNOSED — MARKSMAN HALF ANSWERED BY T1 (HUMAN-APPROVED, below); FREE-BULWARK HALF IS T2**

The handset played MIXED, Detention, sector 12, wave 2 on the 3C URL and
rejected it: *"They keep waiting instead of attacking me or going around
visual obstacles. I don't even notice much between original and candidate B.
It feels like snipers only have push pull tied to me, nothing else."* —
*"Shielded enemies do same."* The recording was not available to the
diagnosis; everything is a RECONSTRUCTION (same URL, real spawner, real room,
seven autopilot player behaviours, 123 encounter runs, 72 staged).
Record: `docs/evidence/tactical-engagement-audit/` — start at
`failed-handset-analysis.md`.

**It is not a stuck-recovery problem, and neither stuck candidate can fix
it.** Both roles HOLD on distance alone — the Marksman anywhere in 300..640,
the free Bulwark inside 290 — and never ask whether they can shoot from there.
In MIXED the Marksman stands still with its line cut **42.6%** of its life
(41.0% on the handset URL), the Bulwark **20.1%**; the Gunner and Rifleman in
the same fights, whose approved v2.2 movement chooses spots by whether a shot
exists, **4.7% and 2.1%**. A reachable firing spot existed in every blind
sample (the long Marksman holds: a straight-line step along its own band, a
median 40px at some moment, 119px of NavGrid path). The player was
NavGrid-reachable in all 33,160 samples. Concealment near cover is dead (a
colliding player can never get inside the 48.4px bush radius).

**Proposed, not implemented** (`tactical-recovery-proposal.md`): T1 a
Marksman firing-angle recovery, T2 a free-Bulwark pressure-angle recovery,
both per-instance seams over the frozen classes (`tests/enemy-frozen.mjs`),
opt-in, sharing one pure spot search built from `_standable` / `_hasLOS` /
`_scoreSpot`'s body test; VANGUARD screens excluded by construction; T3
(reachability-checked `_navigatePath`) only on evidence. **The gameplay
problem is OPEN.** Also found, frozen code, reported only: v2.2's
plant-for-the-shot deadlocks a Gunner whose line drops in the last 160ms of
its warning (16-28s blind holds, Hangar).

### PHASE 3C-T1 — RESPONSIVE MARKSMAN TACTICAL ENGAGEMENT. **HUMAN-APPROVED / FROZEN 🔒 — `0b772cf` — OPT-IN (`?marksmanAngle=1`), NOT A DEFAULT**

**The handset verdict, verbatim:** *"Exactly as: it reacts promptly, its
repositioning looks intentional, it doesn't fall back into conspicuous robotic
pauses, and SNIPER NEST remains challenging but fair. My test result is
pass."* All four acceptance criteria passed: it reacts promptly when its line
is lost; its repositioning reads as intentional; it does not return to
conspicuous robotic pauses; SNIPER NEST stays challenging but fair. **The
residuals below — occasional turn-arounds, the overwatch holds and the higher
Marksman pressure — are ACCEPTED inside that verdict and are not open for
speculative polish.** The approved implementation is `0b772cf`; nothing in
`marksmanAngle.js` or `firingSpot.js` moves without NEW handset evidence, and
a change to the shared `firingSpot.js` must prove the Marksman's deterministic
reference scenarios byte-equivalent.

**Approval boundary.** It was reviewed with `?marksmanStuck=early` on, so the
approval covers the T1 behaviour and its integration in that configuration.
It does NOT grant the stuck candidate a default rollout, and **both flags
stay opt-in**. No Marksman gameplay change is authorized.

**Carried test debt.** The last full `run-all` (at `0b772cf`) was **49/52 —
NOT green.** `smoke-nemesis` passed standalone (load only);
`smoke-music-tiers` passed 2 of 3 standalone (its boss-3 bed level wanders
0.0342-0.0352 around the threshold); `smoke-champion-placement` failed 4 of 4
standalone on `0b772cf` and passed 1 of 1 on `95adb1f` — a probe showed the
queue AS BUILT is `shooter, shooter, captain, shooter` every time and the
suite reads `_spawnQueue` after a fixed 600ms sleep that races the first drip
at 14-15fps, so 0 or 1 events have been consumed. A frozen system's suite,
reported and not edited. A normal-speed full run is still owed.

The human authorized T1 and rejected its proposed 700ms idle wait before it
was built (*"1–2 seconds to wait idle and freeze before moving is still too
laggy and robotic"*). Record: `docs/evidence/marksman-angle-t1/` — start at
`t1-candidate-notes.md`; five films, each verified tick for tick.

| flag | status |
|---|---|
| *(none)* | **the default** — the frozen hold, `95adb1f` tick for tick and draw for draw (MIXED and SNIPER NEST, seeded) |
| `?marksmanAngle=1` | **HUMAN-APPROVED / FROZEN 🔒** (`0b772cf`) — still opt-in; independent of `?marksmanStuck=` |

**Two files, one install line, `Enemy.js` untouched.**
`src/systems/firingSpot.js` is a pure spot search (arcs around the player on
the band [340, 610], `_standable`, `_hasLOS`, a full-body straight walk or a
reachability-checked NavGrid route, claims, failed spots, a bounded lead on
where the player is going). `src/systems/marksmanAngle.js` shadows the
ordinary Marksman's own `_tickSwarm` (installed after the stuck candidate,
`sniper && !legacyArt` only), calls it FIRST and unchanged, and only ever
writes `setVelocity` at the frozen speeds, in the hold and approach bands,
with the line cut and no charge running. **The rule:** evaluate on the first
blind tick (no idle wait; only an overwatch hold already running, or the
approach band's live stuck sidestep, defers it) → confirm 140–260ms by the length of the walk (held
while the player's own motion is about to bring them back into the line) →
commit to ONE spot and walk there facing the player → abandon only for a
reason (line opens, retreat, a stale spot after 450ms — unless the target is
mid-crossing, then stop and watch — a failed walk, arrival still blind) →
OVERWATCH (hold the angle 1.4 / 2.2 / 3.0s) after three target-caused
re-plans in 3s. No `Math.random`, listeners, timers or tweens.

**Measured (the bot is not the balance authority):** staged in the real
Detention room, the blind-console acceptance case went from 0 shots in 20s
to evaluation 0ms, first movement 233ms, 21 shots a minute (Regular and
Elite); clear line, crossing-behind-cover, retreat-into-cover and no-spot are
tick-identical to the frozen game. In the reconstructed MIXED (Detention s12
w2, 7 pilots × 3 seeds) Marksman blind standing went 36.5% → 7.0% on the
rejected handset URL + the flag, longest blind hold 35.7s → 3.3s, first
movement median 150ms / p90 233ms; SNIPER NEST 51.9% → 6.9%, 36.1s → 2.5s.
Marksman hits on a god-mode player rise ~1.5× (MIXED) and ~2× (NEST) — **a
harder encounter, with no weapon number changed.** Residuals the handset has
to judge: about 1.3 visible turn-arounds (>120°) per Marksman-minute in
encounters, most after a half-second walk;
an adversarial re-hider can keep ONE Marksman blind for 20–30s while the
others shoot them; overwatch holds of up to 3.0s.

**Default activation is NOT AUTHORIZED** (a separate rollout decision, as for
every approved opt-in flag). The free Bulwark (T2) is its own candidate and
does not touch this one.

### PHASE T2 — FREE BULWARK TACTICAL ENGAGEMENT. **HUMAN-APPROVED / FROZEN 🔒 — `37135c9` — OPT-IN (`?bulwarkAngle=1`), NOT A DEFAULT**

**HUMAN verdict (2026-11-02), verbatim:** *"I completed T2 handset testing,
and all five criteria passed. My HUMAN verdict is APPROVE and FREEZE Phase T2
Free Bulwark tactical engagement in the tested opt-in configuration."* The five
criteria, all passed: (1) free Bulwarks respond promptly to an obstructed
firing line instead of waiting; (2) their repositioning is purposeful, not
chasing or circling; (3) the shield keeps meaningful frontal pressure while
staying flankable; (4) no conspicuous robotic pauses or unacceptable direction
changes; (5) MIXED stays challenging but fair.

**Approval boundary.** Approved gameplay baseline **`37135c9`** (the code is
`cebd6c5` + `104fc69`; `37135c9` added only evidence and docs, and `src/` is
identical across `104fc69..37135c9`). Tested configuration:
`?roster=v1&gait=v2&move=v22&bulwarkStuck=early&bulwarkAngle=1`, and in MIXED
also the approved T1 `marksmanStuck=early&marksmanAngle=1`. The approval covers
the WHOLE candidate as built — position scoring, the 150–250ms confirmation,
commitment, failed-spot memory, the shield-facing invariants, the 600ms KEEP,
the 1.2 / 1.8 / 2.4s BRACE, the frozen cooldown left as it is, and the
VANGUARD / nemesis exclusions. **Do not retune any of it; nothing reopens
without NEW human play evidence.** It does NOT make `bulwarkAngle=1` (or
`bulwarkStuck=early`) a default, and it grants nothing to `?marksmanStuck=`.
The edge cases recorded below (circling a console, KEEP, the reacquire→warn
delay) are ACCEPTED limitations, not reasons to reopen.

The free-Bulwark half of 3C-B: the frozen free Bulwark walks straight at the
player to 290px and then STANDS, line or no line (20–21% of its life standing
blind in MIXED, holds of 30s+). Record: `docs/evidence/bulwark-angle-t2/` —
start at `t2-candidate-notes.md`; five films, each verified tick for tick;
`t2-responsiveness-metrics.csv`.

| flag | status |
|---|---|
| *(none)* | **the default** — the frozen hold, the pre-T2 build tick for tick and draw for draw (MIXED and both VANGUARDs, seeded) |
| `?bulwarkAngle=1` | **HUMAN-APPROVED / FROZEN 🔒** (`37135c9`) — still opt-in; free Bulwarks only (Regular and Elite); independent of `?bulwarkStuck=`, approved WITH `bulwarkStuck=early` in the tested configuration |

**One new file, one install line, `Enemy.js` untouched.**
`src/systems/bulwarkAngle.js` shadows the bearer's own `_tickSwarm` (after
the stuck candidate), calls it FIRST and unchanged, and only ever writes
`setVelocity` at the frozen `cfg.speed` while the geometric line is cut.
Installed from `spawnEnemyAt` for `shielded` with neither `legacyArt` (the
nemesis) nor `vanguardScreen` (screens AND openers). Its search is its own —
arcs round the player on [140, 280] (inside the frozen 290 hold), within 60°
of its bearing, current range or closer first and farther out only when
nothing closer has a line — reusing T1's walk and reachability tests through
two exported helpers (`clearOf`, `route`); T1 proved byte-equivalent (34/34).
**The rule:** evaluate on the first blind tick → confirm 150–250ms (held while
the player's own displacement is bringing them back) → one committed walk →
re-plan only for a reason (line opens, a stale spot after 450ms unless the
target is crossing back, a failed walk, arrival still blind) → BRACE (1.2 /
1.8 / 2.4s) after three target-caused re-plans in 3s → KEEP a spot it has
fought from up to 600ms for a moving target → no stop-go (finish through a
sliver of a line, resume within 400ms, decide at once after a walk, ease in
from the motion it has, hold ground while braced or keeping) → a stable,
bounded fallback when no spot exists. **It never writes the shield, the gun,
the cooldown or config**: `smoke-bulwark-angle` §6/§7 reproduce the frozen
turn law and cooldown law bit for bit on every AI tick. No `Math.random`,
listeners, timers or tweens.

**Measured (the bot is not the balance authority):** staged, the
blind-console acceptance case went from 0 shots in 20s to evaluation 0ms,
moving 200ms, first shot 2.2s, 36 shots/min (Regular and Elite); clear line,
a flank loop, a VANGUARD screen and a no-spot pocket are tick-identical. In
MIXED (7 pilots × 3 seeds, stuck-B on in both halves) free-Bulwark blind
standing 21.4% → 2.9%, longest blind hold 34.6s → 1.4s, shots 22.1 → 27.6 a
minute, hits on a god-mode player 22.9 → 27.0 a minute; with the approved T1
on in both halves 20.4% → 2.7%, 34.6s → 1.4s; T1's own numbers unchanged.
VANGUARD ± Captain: 18/18 seeded runs identical. Residuals, ACCEPTED inside
the human verdict: a player CIRCLING one console gets fewer Bulwark shots and hits than
the frozen hold (the frozen Bulwark happens to stand where the shadow is
narrowest), with rear exposure 1.0% → 4.6% there; KEEP holds up to 600ms for a
moving target; 15–19 destinations per Bulwark-minute; 0.29–0.37 turn-arounds
per Bulwark-minute. **The frozen cooldown does not run blind**, so a Bulwark
that walks to a line still waits ~0.5–0.9s (median) for its warning —
measured, NOT changed; whether the free Bulwark's cooldown should run blind
is a separate human decision that has not been asked for.

**Test status.** `smoke-bulwark-angle` 75/75; every targeted regression
green against its own named frozen build (Bulwark, both stuck candidates, T1,
the stuck audit, roster seams/2b/gunner, movement v2.2, gait v2, Demolisher,
VANGUARD reinforce, encounters, encdbg, Champion placement); build OK.
**Full `run-all` 47/52 — NOT green**: `smoke-camera`, `smoke-deflect`,
`smoke-vanguard-front`, `smoke-vanguard-screen`, `smoke-captain`, each A/B'd
alone against the pre-T2 build `b1ab701` and reproduced there (or passing on
both) — frame-rate measurements on a container running slower than at T1.
The previous three (`smoke-nemesis`, `smoke-music-tiers`,
`smoke-champion-placement`) passed this time. The debt is CARRIED.
**`smoke-encdbg` needs a FRESH dev server** — it read 31/33 on one with six
hours of HMR edits behind it and 33/33 after a restart.

**T2 IS CLOSED.** Approved and frozen as above; opt-in; no default
activation is authorized. The cross-session continuity record for this whole
tactical-AI sequence is `docs/handover/CRIX-SESSION-HANDOVER-2026-11-02.md`.

### The recommended next area of work

**Superseded 2026-12-02:** the next focus is MOBILE PERFORMANCE ("NEXT SESSION FOCUS" at the top of §0); B3 is deferred.

**Superseded 2026-11-05:** the HUMAN authorized **P1 — Combat Visual Polish**
(CURRENT STATUS, Visual Identity bullet). The list below is the older menu.

**PHASE 2D IS CLOSED and five-role ordinary roster production is complete**
(above). **No milestone is started or authorized.** The next direction comes
from the human; the candidates, none begun:

- **R0 was approved on the handset and rolled out as the default (R1,
  2026-11-03).** The one candidate gate it left, NOT authorized: *G1 — v2.2
  planted-shot release* (reopens frozen v2.2, register #6).
- **T1 AND T2 ARE CLOSED — HUMAN-APPROVED / FROZEN, both opt-in** (above).
  No next tactical phase is selected. No shared AI redesign, VANGUARD tactical
  change or other archetype is started; the unresolved-work register below
  lists candidates, none authorized.
- **Shared swarm stuck-detection correction** for the OTHER roles — the
  AUDIT IS DONE (debt list above). It is a separate human decision at the gate
  in its notes. No shared `Enemy` change without the human.
- **Elite gameplay redesign** — content. Elites today are the production art
  over the historical gameplay scale and collider.
- **Production roster default-rollout assessment** — whether `?roster=v1`,
  `?gait=v2` and `?move=v22` become the default game.
- **Commander / Lieutenant planning** — content; unblocked by the Captain's
  closure, not started.

The older standing options are still honest: more arenas (an application of a
proven language), the super registry, and the flat-depth cleanup. Additional
Champions also wait on the human. Pick with the human. Do not start one on the
strength of this list.

### UNRESOLVED-WORK REGISTER (2026-11-02)

Nothing here is authorized. Statuses: **HUMAN-ACCEPTED** (part of an approved
behaviour — do not reopen speculatively), **DEFERRED** (confirmed, not
scheduled), **INVESTIGATION REQUIRED** (observed, not proven), **TEST
INFRASTRUCTURE DEBT**, **SEPARATE APPROVAL REQUIRED** (a change to frozen or
approved behaviour needs its own human gate).

| # | item | kind | status | source |
|---|---|---|---|---|
| 1 | Marksman stuck-recovery B (`?marksmanStuck=early`) — **RESOLVED 2026-11-03: HUMAN-APPROVED / FROZEN in the integrated configuration** (R0 handset test 2, PASS) and part of the R1 default. History: 3C's gameplay result was rejected; T1's approval did not cover it; R0 measured it (no false skates, fewer sharp turns, better long-wall clearance, no cost) and recommended its own gate. `prog` stays rejected | approval gap | CLOSED — APPROVED | Phase 3C section; `integrated-combat-r0/` §9 and R1 |
| 2 | A Marksman retreat pinned on cover is not recovered (logged `retreatBlocked`; the base recovery only serves the approach) | confirmed defect | DEFERRED | `marksman-stuck-v3c/marksman-stuck-candidate-notes.md` |
| 3 | The free Bulwark's `fireCd` does not count down while the line is cut, so a reacquired line waits ~0.5–0.9s (median) for the WARN | frozen pipeline behaviour | HUMAN-ACCEPTED inside T2; changing it is SEPARATE APPROVAL REQUIRED | T2 notes, "cooldown finding" |
| 4 | T2 gives less pressure than the frozen hold against a player circling one console (MIXED circle pilot hits 33.5 → 20–24.5/min, rear exposure 1.0% → 4.6%) | accepted limitation | HUMAN-ACCEPTED | T2 notes, known limitations |
| 5 | T2's 600ms KEEP and 1.2 / 1.8 / 2.4s BRACE | approved behaviour | HUMAN-ACCEPTED — do not reopen speculatively | T2 notes |
| 6 | v2.2 Gunner plant-for-the-shot deadlock: a Gunner whose line drops inside the last 160ms of its warning stands still for good (16–28s blind holds measured in the Hangar). R0: in ordinary progression with a hiding player it appears in 5/12 integrated runs (Gunners and a Rifleman, 25–46s, 100% of held ticks the plant), never in the pre-R1 default; SHIPPED IN THE R1 DEFAULT by human decision (rollout without a fix) — still a defect, not approved behaviour; gate G1 AUTHORIZED and built 2027-01-02, opt-in `?gunners=g1`, HUMAN verdict "not fixed": behind cover the legs have no way round at all; G2 (`?gunners=g2`) replaces them | confirmed defect in frozen code | G2 CANDIDATE — awaiting the HUMAN's phone verdict; still live in the plain link | `squad-g2/`; `gunners-g1/`; 3C-B; `tactical-engagement-audit/`; `integrated-combat-r0/` §8 |
| 7 | Cover's bush registration can never hide a colliding player (56.5px reachable vs a 48.4px radius) | confirmed defect | DEFERRED | 3C-B; `tactical-engagement-audit/` |
| 8 | `NavGrid.findPath` returns a one-node path AT THE TARGET when no route exists, so a caller following it walks straight at the target (its own comment: it "reads as broken AI"); T1/T2's `route()` treats that fallback as no route; and NavGrid's fixed 23px clearance routes large bodies through gaps they cannot enter | engine debt | DEFERRED | `src/systems/NavGrid.js`; "open technical debt" above |
| 9 | Full `run-all` 47/52 at T2 (camera, deflect, vanguard-front, vanguard-screen, captain), 49/52 at T1 (nemesis, music-tiers, champion-placement); all frame-rate-sensitive, each T2 failure reproduced on `b1ab701`. R0 (standalone, new container): the four T2 failures other than deflect pass; deflect passes on re-run; `smoke-champion-placement` fails 5/60 twice and identically on `b1ab701` — it reads `_spawnQueue` 600ms after `_wave`, by which time the first lead spawn has been dequeued (`_waveSpawned` 1), so the Captain reads one slot early; in-game order is authored. R1 (new default): `run-all` 46/52 — camera, champion-placement, vanguard-screen, vanguard-reinforce, deflect, readability; standalone A/B against `baseline=legacy` shows none is the rollout (camera and champion-placement fail identically under legacy; the screen settles at 114px in either baseline; the rest pass standalone). **EFI closing run (2026-12-10): 44/52.** A new entry, `smoke-arcgrenade`'s death-sweep check: it counts every live hazard, so the grenade of the second, `?champdbg=1`-injected Captain fails it intermittently on both builds (HEAD 3 of 5 pass, `feaca08` 1 of 4; in 12 of 12 probes the dead Captain's own field was gone). Scoping the count to that Captain's grenade is proposed, not made (`docs/evidence/efi/raw/run-all-reruns/`) | test flakiness under a slow runner; a snapshot-timing read | TEST INFRASTRUCTURE DEBT | T2 / T1 sections; R0 notes §11a |
| 10 | Two unexplained evidence-film divergences under concurrent load (T1 cover-hop panel, tick 479); only films verified tick for tick were published. R0: it also happens in PLAIN HEADLESS replays on an idle machine — `mixed:circle` seed 16839 (C / `t1bw`) takes 48 extra draws at tick 956 in 2 of 16 replays; cause not found (no real clock, load, render or in-loop asynchrony). P2-A3 (2026-11-09): one `smoke-fx-p2a3` section-11 R1 SWARM TIDE replay diverged at tick 1280 (98/99; re-run 15/15). B0 investigation (2026-11-09): 270 replays of that fight (30 idle, 240 at 4x concurrency) on 356b5df / dc7d9ea / HEAD gave one outcome per build, identical across builds; not reproduced; kept as an unconfirmed harness flake (`docs/evidence/b0-combat-baseline/README.md`; `tests/diag-replay-determinism.mjs` keeps per-tick state for the next occurrence). B2-R9 (2026-12-01): recurred once, in the covering run: `smoke-fx-p2a3` §7, SWARM TIDE production BC vs P2-A2, first divergent tick 1280 (84/85). §7 standalone: 12/12. The fight sets no `b2` flag. Not captured with per-tick state (`docs/evidence/b2-r9/README.md`, harness notes) | renderer/harness | TEST INFRASTRUCTURE DEBT — INVESTIGATION REQUIRED | `tests/README.md` (T1 and R0 sections); R0 notes §12 |
| 11 | A long-running Vite dev server with HMR edits serves a module twice (`smoke-encdbg` 31/33 → 33/33 after restart) | harness trap | TEST INFRASTRUCTURE DEBT | caveats below |
| 12 | Shared stuck detection: both false classes (first check, hold → resume) remain for every role except the Bulwark (3B) and the Marksman (stuck-B, both in the R1 default) | shared defect in frozen `Enemy.js` | SEPARATE APPROVAL REQUIRED | `shared-stuck-audit/` |
| 13 | Gunner / Rifleman / Marksman v1 Elite-death RNG mismatch (smaller kill juice → fewer draws) | confirmed divergence | DEFERRED | "open technical debt" above |
| 14 | `_castNemesisMove` treats a cancelled move handle as live (latent; nemesis can go inert) | latent bug, legacy | DEFERRED | `docs/engineering/core.md` |
| 15 | `_applySectorScaling` computes a wave `count` nothing reads (enemy count never scaled by sector) | known, deliberately carried | DEFERRED — a balance decision | `docs/engineering/encounters.md` |
| 16 | `DebugScene._skipWave` leaves `arenaActive` false | debug-only bug | DEFERRED | `docs/engineering/encounters.md` |
| 17 | `smoke-captain-rifle` "burst fires exactly the length it drew" intermittent | instrument | TEST INFRASTRUCTURE DEBT | "open technical debt" above |
| 18 | Default rollout of `?roster=v1`, `?gait=v2`, `?move=v22`, `?bulwarkStuck=early`, `?marksmanStuck=early`, `?marksmanAngle=1`, `?bulwarkAngle=1` — **DONE 2026-11-03 (R1, `7bd6e6f`)** on the human's instruction; `?baseline=legacy` keeps the pre-R1 game | rollout decision | CLOSED — HUMAN-APPROVED | R1; `systems/debug.js` THE GAMEPLAY BASELINE |
| 19 | T1 Marksman pressure outside Detention: in the late-band Junction SNIPER NEST (sector 14+, five Marksmen) T1 raises Marksman damage ×2.6 pooled (×5+ on a hiding player) and Marksman double hits (≤500ms) ~7x; T1 was reviewed only in Detention s8/s12 | unreviewed fairness | HUMAN-ACCEPTED (R0 handset: further gameplay incl. SNIPER NEST judged fair, 2026-11-03) — do not rebalance without a human instruction | `integrated-combat-r0/` §6 |
| 20 | Rigs hard-code `chromium-1194`; this container ships 1243 (symlink fix in `tests/README.md`, R0 section) | harness environment | TEST INFRASTRUCTURE DEBT | `tests/README.md` |
| 21 | Visual Identity V2 (`?visualPilot=v2`) → V2B (`?visualPilot=v2b`) → V2C (`?visualPilot=v2c`, V2B with a new Hangar ground). **RESOLVED 2026-11-05: "V2C is a pass" — the cumulative V2C package is HUMAN-APPROVED / FROZEN** as the protected visual baseline, opt-in; v2 / v2b stay as historical comparison flags | look-development | CLOSED — APPROVED; a default or propagation to other arenas are SEPARATE APPROVAL REQUIRED | `docs/evidence/visual-identity-v2/`, `-v2b/`, `-v2c/` |
| 22 | The player's Super-charge aura is red-orange (`0xff4020`), the enemy threat rings' family: at full charge the hero reads as an enemy (observed in the V2 pilot evidence; the pilot left it alone) | effects / HUD hierarchy | **P1-B HUMAN-APPROVED / FROZEN 🔒 2026-11-05 — PASS** (`?visualPilot=v2c&polish=p1`, opt-in, `b73eb40`); the HUD Super button's red ready glow is unchanged (a separate question) | `combat-visual-polish-p1/` |
| 23 | Objective / room banners overflow the 720px canvas (`SLICE TERMINALS FOR SUPPORT` clipped at both edges; human's recording) | HUD layout | **P1-A HUMAN-APPROVED / FROZEN 🔒 2026-11-05 — PASS** (`?visualPilot=v2c&polish=p1`, opt-in, `b73eb40`); the shipped banner (R1 / V2C) still clips | V2 notes; `combat-visual-polish-p1/` |
| 24 | The V2 hero carries the previous generation's weapon overlays (no outline, no hand, a stretched pistol for a rifle) | character presentation | **P1-C HUMAN-APPROVED / FROZEN 🔒 2026-11-05 — PASS** (`?visualPilot=v2c&polish=p1`, opt-in, `b73eb40`) | `combat-visual-polish-p1/` |
| 25 | The nemesis duel bar runs under the pause button (bar x 48–672 at y 122–136; button 646–706) — a shipped HUD overlap found during P1-A, not changed by it | HUD layout | **RESOLVED 2026-12-31** by the interface renovation: the bar ends at x 632, the pause lid begins at 646 | `ui-audit/` |
| 26 | Player fire and impact presentation: the shipped muzzle flash is hidden inside the P1 barrels and under the actor band, pistol and rifle bolts are one rigid bar shaped like enemy fire, body contacts float up to ~30px in front of the body (30px bolt hitbox), and every contact on cover is drawn UNDER the cover art | effects | **P2-A CANDIDATE 2026-11-05** (`?visualPilot=v2c&polish=p1&fxPilot=p2a`, opt-in) — awaiting HUMAN verdict; R1 / V2C / P1 unchanged | `combat-vfx-p2a/` |
| 27 | Shield-bearers WITHOUT the roster-v1 field (a nemesis Bulwark, legacy art) answer a block with the `healingSparkle` (blue bubbles rising) — the healing language for a block | effects | addressed in the P2-A candidate only (a shield contact); shipped unchanged | `combat-vfx-p2a/` |
| 28 | The HUD's secondary readout never refreshes the rifle's round count while firing (`secondary-ammo-changed` is emitted on equip / empty and per cluster throw, not per burst bolt): it shows 27 until the rifle empties | HUD | shipped behaviour kept under R1 / P1 / P2-A / P2-A2; **RESOLVED in the HUMAN-APPROVED P2-A3 configuration (2026-11-09, `fxPilot=p2a3`, opt-in)** — the count and bar follow every round by reading `secondaryAmmo`, no event added. Since 2026-12-31 true in every configuration: the HUD follows the count itself | `combat-vfx-p2a3/`, `ui-audit/` |
| 29 | P2-A pistol muzzle flash too subtle and obstructed by the shield bubble (rim at the barrel's radius, drawn at y + 3) and the Super-ready ring (HUMAN playtest 2026-11-06) | effects | addressed in P2-A2; **RESOLVED in the HUMAN-APPROVED P2-A3 configuration (2026-11-09, sharp STANDARD discharge, P2-A2's depth solution)** (rifle barrel face, keylined core over the shield in front of the body); P2-A unchanged | `combat-vfx-p2a2/` |
| 30 | **Testing-infrastructure audit (pending; HUMAN-requested 2026-12-02).** Iteration cycles are too expensive: R9's `run-all` alone took 68m48s, and each B2 round adds a sequential covering pass of 16–17 suites before it (B2-R9: about 1h38m, 10:40–12:18 by its log times). To investigate, without weakening any assertion, frozen contract or historical evidence: overlap between historical suites (many B2 suites re-prove the same flag-off parity and frozen-file scope); browser start-up cost (most suites boot a fresh Chromium context or page per check); real-time waits (`waitForTimeout`, wall-clock snapshots such as champion-placement's live spawn queue, the source of its SAME SEED flake); deterministic stepping (`__adv`) as the default; lightweight unit or contract tests for pure modules (audio renders, flag parsing, registries) in Node without a browser; dependency-based suite selection (map `src` files to the suites that exercise them, from `tests/README.md`); and safe isolation (parallel runs with separate dev servers or contexts, given the 6–20 fps harness's load sensitivity). A supporting engineering task, not a gameplay milestone: mobile performance stays the primary focus. B2-R10 timings (2026-12-02): covering chain about 1h43m (08:49–10:32, 17 suites plus films), `run-all` 71m52s (summed suite times), then about 45 min of standalone reruns and HEAD-vs-`d3925da` repeats to classify three intermittent failures (nemesis, vanguard-front, readability) that fail on both builds. Nothing implemented in B2-R10. **TEST-0 audit delivered 2026-12-04** (`docs/evidence/perf-0/test0-audit.md`), from existing logs plus a static scan, nothing changed or re-run. Findings: the 10 slowest suites are 52% of `run-all`; fixed sleeps are ~10% (422 s), and the rest is mostly real-time in-page polling at the harness frame rate; only 1 of 52 `run-all` suites steps the game, so the other 51 pay the software rasteriser (~85% of frame wall time); 15 B2 suites re-prove the same flag, scope, restart and parity contracts each round, superseded candidates included; the smoke-b2r8 residue check compares against a single float-noise draw (a contract fragility; not changed). It proposes a four-tier strategy that keeps today's full chain as the closure tier; the tiers are a HUMAN decision. **EFI tooling delivered 2026-12-10** (`docs/evidence/efi/README.md` §4): tier 1 (scope sections + ledger + Enemy.js guard, 20 contracts, about 7 s; mutation-tested), scope ledger v2 (whole-content pins; the live-tree frozen lists restored as FROZEN_LIVE, with three named candidate exceptions awaiting the HUMAN), impact selection (`tests/impact/`, self-test 17/17; coverage map NOT built, a full-chain run), a sim conversion of smoke-restart's listener contract (11 of 16 checks, 5.8× faster; a planted defect fails both it and the unedited original). No suite, assertion or gate was weakened; run-all is unchanged. **EFI-2 2026-12-12** (`docs/evidence/efi-2/tests.md`): the coverage map IS built (2 merged runs of the 52 run-all suites; a collector defect that made every selection ALL found and fixed) and validated on planted defects and historical commits; selector fixes after an independent review; restart pilot covers all 16 checks; ledger v4; seven assertion repairs with mutant A/B; the four-tier workflow with commands and measured times (§F) | harness | TEST INFRASTRUCTURE DEBT — AUDITED; EFI TOOLING DELIVERED; EFI-2 MAP BUILT; the four-tier workflow and the seven assertion repairs ACCEPTED (HUMAN, 2026-12-12); impact selection is an iteration aid, not a replacement for full release verification; `smoke-champion` retirement deferred | `docs/evidence/perf-0/test0-audit.md`; `tests/README.md`; `docs/engineering/testing.md` |
| 31 | **Scene listeners accumulate on every restart** (PERF-0, 2026-12-04). Each Pause-menu restart adds one Game-scene listener each for `destroy`, `pause`, `resume`, `hack-start/success/fail/cancel`, plus HUD `shutdown`/`resume` (+7 in R1, +8 with B2-R10). Sources: `Terminal` (`scene.events.on('hack-*')`), `juice.js` (`on('pause'/'resume')`, `once('destroy')`), `HUD.create` (`this.events.on('shutdown'/'resume')`). Phaser reuses the scene instance, so stale handlers and their closures survive. `smoke-restart` counts six other events only. Not a per-frame cost. **EFI 2026-12-10:** opt-in candidate `?eng=lc31` releases them at shutdown (growth per restart A +9 → 0, E +10 → +1, the remaining one being `b2Flagship.js`'s frozen `game.destroy` listener); flag off identical to `feaca08`. The retained-heap slope across restarts (0.15–0.33 MB per restart in the container) is NOT changed by it and stays unexplained. **EFI-2 2026-12-12** (`docs/evidence/efi-2/findings.md` §5): the remaining `+1` is B2's teardown subscription, removed by the separate opt-in `?eng=b2td` (census v3: lc31,b2td → 0 growth). Quiesced heap snapshots attribute the per-restart retention to game objects (particle emitters, static bodies, listener records) held through stale handlers; with `efi2,b2td` that retention is gone and what remains is V8 compiled code, which levels off (30 restarts: A 0.029 → 0.012 MB per restart in the second half; E 0.129 → 0.056 overall) | confirmed defect (retention, stale handlers) | LISTENERS + RETENTION: OPT-IN CANDIDATES (`efi2`, `b2td`), AWAITING HUMAN; COMPILED-CODE GROWTH: MEASURED, LEVELLING | `docs/evidence/perf-0/README.md` §4.5 |
| 32 | **The Title drew in the fallback font on every cold load.** FIXED 2026-12-29 on the HUMAN's instruction ("Fix the title font"): `main.js` asks for the three faces and waits, within the 1.5 s cap. Shipped default, no flag; frozen-file diff in `tests/scope-authorizations.json` | fixed, look on a phone not confirmed | CLOSED unless the HUMAN objects | `docs/evidence/perf-tex/README.md` (The Title font, fixed), `tests/lab/font-race.mjs` |
| 33 | **A GPU loss erases every sprite, or leaves a white screen** (Galaxy A08, 2026-12-29; reproduced). Art is painted once into 2D canvases, which the browser blanks. **Recovery built 2026-12-29 (HUMAN: "Build GPU recovery"): opt-in `?eng=on,keep`** repaints the art, pauses the run, and offers a reload when WebGL never returns. Why the A08 loses its GPU is unknown | confirmed defect | CANDIDATE, opt-in; no phone has confirmed it; default is a HUMAN decision | `docs/evidence/perf-tex/keep.md`, `gpu-loss.md` |
| 34 | **Audio distorts at loud moments on the Galaxy A08** (HUMAN, 2026-12-29: "it was always a problem"; flagged for a separate investigation). B2 audio is frozen | reported, not investigated | SEPARATE INVESTIGATION | this row |
| 35 | **Dead enemies are never seen in the default game** (M1 audit, 2026-12-29). The corpse slide and fade run at depth `y - 2000`, below the floor at -10, in every arena | confirmed defect, shipped | FIXED ONLY BEHIND `&motion=m1`; a default fix needs the HUMAN's word (frozen presentation) | `motion-m1/README.md` row 1; suite section 5 |
| 36 | **A hit enemy faces the camera for one tick**, 140 ms after the hit, whatever way he faces (the hit handler plays the front idle, gait v2 corrects it a tick later) | confirmed defect, shipped | FIXED ONLY BEHIND `&motion=m1`; same | `motion-m1/README.md` row 3; suite section 6 |
| 37 | **A seeded SWARM TIDE fight (production baseline, sector 3) stopped repeating itself at tick 1280** (found 2026-12-29). SOLVED 2026-12-30: a test-rig trap, not the game. The stepped rigs left `game.loop.delta` at the page's last real frame time, and the game reads it; two pages holding 15 and 18.33 ms part at exactly tick 1280, two holding the same value never do | solved | CLOSED; every stepped rig now pins the value | `docs/engineering/testing.md` ("Pinned 2026-12-30"); `smoke-fx-p2a3.mjs` 85/85 |
| 38 | **The game started in slow motion on a phone below 60 fps, then sped up** (HUMAN, 2026-12-29: "started slow motion at first second and then … the whole game was faster"). Phaser's `TimeStep.smoothDelta` caps each frame at 16.67 ms for 120 frames after boot and after every return to the page. FIXED 2026-12-30 on the HUMAN's instruction ("Fix the normal game"): engine fix `clock`, on by default; `?eng=off` keeps Phaser's clock. It also drops a hitch instead of playing it back at up to twice the speed | fixed, not yet confirmed on a phone | CLOSED unless the HUMAN objects | `src/systems/frameClock.js`, `tests/smoke-clock.mjs`, `motion-m1/README.md` §1c |
| 39 | **The "slow motion" beats make bodies faster, not slower.** `GameScene._slowMo` sets `physics.world.timeScale` to 0.2 to 0.7, but Arcade multiplies its STEP by it: a smaller value runs more steps per frame. At 0.3 bodies move about 3 times their normal distance per frame while timers crawl. Seven callers: stealth kill, slam finisher, the Super, a boss hit of 400 or more, a multikill of 3 or more, the player's death, room clear | confirmed defect, shipped (measured 19 px a frame against 6.3) | OPEN, not touched: `GameScene.js` is frozen and the fight's feel was approved with it; a HUMAN decision | this row |
| 40 | **Text wider than its button or on its slider** (seen 2026-12-31): RETRY ENDLESS on the endless result screen, CHAMP: LOW HEALTH in debug, the volume labels on their tracks in pause | confirmed defect | **RESOLVED 2026-12-31** by the interface renovation; `smoke-ui` checks every label | `docs/evidence/ui-baseline/` |
| 41 | **A thumb lifted or turned in the 110 ms after a hit is not heard: he runs on with nobody steering** until the next touch event (found 2027-01-01 by the move-stick audit; reproduced in `tests/smoke-feel.mjs`, "the old stick fails this"). `Player.setMoveInput` returns early while `_hurtStaggerMs > 0`; the walk step holds him still in that time anyway | **RESOLVED 2027-01-01** in the default game with the `f1` stick | Still there with `?feel=off` and in literal links (`?look=r1`, `?baseline=legacy`), where the old stick is kept as it was | `docs/evidence/feel-f1/README.md` |
| 42 | **Four B2 suites fail their tick-for-tick fight checks on current builds**: live audio against the silent run (`smoke-b2r4`, `-b2r5`, `-b2r6`) and the diagnostic in MIXED s6 (`-b2r7`). Seen 2027-01-01 at `5cd9ec2`, and the same on `b43af1d`, alone and in the full run. `-b2r6` also needs `--old` for one check, as on record | test failure, cause NOT investigated; since which build unknown | DEFERRED: find out whether live audio really changes a fight or the harness does | `tests/smoke-b2r4.mjs` … `-b2r7.mjs` |
| 43 | The Hangar's own opening (`rooms.js`, 1300,1000) puts a Rifleman INSIDE the W2 container at 1240,970; he walks out of it. His neighbour (1300,400) starts against the recorded container. Seen while measuring G2 | defect, cosmetic | OPEN — arena and encounter placement are frozen, not touched | `squad-g2/` |

### Process and evidence caveats the next session needs

- **SINGLE AGENT. No subagents** on this project unless the human asks in the
  session. Every pass here has been one agent start to finish.
- **Deploy from `FRIX` only, never force-push it**, and fast-forward in the
  same turn as the commit — the human plays the Pages build on a phone, so an
  undeployed dev-branch push is not a finished task.
- **THE SUITE IS LOAD-SENSITIVE, AND A LONE FAILURE UNDER A FULL RUN IS NOT A
  REGRESSION UNTIL IT FAILS STANDALONE.** Across the four camera runs the full
  suite scored 29/35, 35/35, 34/35 and 34/35, and **every failure that was not
  the pass's own fault passed when re-run standalone** — `smoke-boss-moves`
  (twice, on two different checks), `smoke-music-tiers`, `smoke-readability`.
  The rule: re-run the one file before believing it. `smoke-readability`'s
  FORCE PULL wind-up check is the most frequent — `forcepull 0px/s drift ~45px`
  against a 40px bar, where the speed is ZERO so he is in fact planted and the
  allowance is simply tight.

  Do not chase these, and above all **do not modify Vader because of them.**
- **A matched evidence pair needs a camera that is PLACED, not followed.**
  `shot-detention-lo.mjs` and `shot-detention-face.mjs` do this and print the
  scroll at every station; `shot-detention.mjs` does not and has the weakness.
  Kill `HUD.banner`, `cameras.main.resetFX()` and `_sectorTint` at the shutter.
- **One tracked PID, no pattern-matched process discovery.** `CLAUDE.md`'s
  background-process section is the record of what that cost once already.
- **A FILMED RUN IS NOT THE MEASURED RUN UNTIL IT IS VERIFIED (Phase 3C).**
  Rendering, the overlay's `Text` labels (Phaser `UUID()`) and a filming
  camera (gameplay reads `cam.worldView`) all reached the seeded gameplay
  stream, and two films came out different fights from the CSV rows they
  claimed to show. `shot-marksman-stuck.mjs` verifies every film tick for
  tick against the headless replay and fails otherwise; the Phase 3B films
  predate that check. `tests/README.md` has the three mechanisms.
- **A LONG-RUNNING DEV SERVER THAT HOT-RELOADED A MODULE SERVES IT TWICE.**
  After a mid-session edit to `debug.js`, a suite's dynamic import got a
  second module instance and `smoke-encdbg` went 31/33 on a correct build;
  a fresh server gave 33/33. Restart the server before blaming the code.

---

## 1. What this is

**Frix** — a mobile-first, portrait, top-down twin-stick **wave-survival**
shooter. Brawl Stars-style controls, Star Wars / Death Star skin. Phaser 3.90 +
Vite, vanilla JS ES modules, no TypeScript, no framework.

- **Repo:** `Xletof/crix` — GitHub MCP tools are restricted to it
- **Live:** https://xletof.github.io/crix/
- **Dev branch:** `claude/death-star-visual-pilot-olbbqx` — this name changes
  between sessions; if it looks wrong, believe `git rev-parse --abbrev-ref HEAD`
  and correct this line
- **Deploy branch:** `FRIX` — Pages builds **only** from this (see §8)
- **Logical resolution:** 720×1280 portrait, `Phaser.Scale.FIT`
- **Arena:** 1600×1600 world, camera follows the player with aim-lookahead

Every sprite and every sound is generated **procedurally at runtime**. There are
no image or audio assets — pixel art is painted into textures in
`src/systems/pixelArt.js`, audio is synthesised through Web Audio in
`src/systems/FX.js`. The only binary assets in the repo are three webfonts.

> **The game has changed shape twice.** It began as a stealth-infiltration game
> (patrol routes, vision cones, backstab takedowns), became a horde-survival
> game, and is now **wave-clear arena**. Old code from earlier shapes is still
> in the tree and dormant — see §9. If something in the code looks like it
> belongs to a different game, it probably does.

---

## 2. Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # → dist/
npm run smoke      # headless test suite (needs `npm run dev` running)
```

`npm run build` must pass clean before every commit.

---

## 3. Layout

```
src/
  main.js          Phaser config + scene registry
  config.js        EVERY gameplay tunable (single source of truth)
  data/
    rooms.js       4 arena layouts (cover, props, floor + perimeter art,
                   gates, terminals). `walls: []` in every room on purpose —
                   see the comment at the top of the hangar spec.
    mapUtils.js    Nav-lattice snapping, ASCII map expansion (unused),
                   perimeterOpenings() — where the wall band needs doorways
    upgrades.js    15 between-wave upgrade cards
    narrative.js   Intro / interstitial text
  entities/
    Player.js      Movement, aim, fire, dash, super, melee combo, HP/shield
    Enemy.js       Base + 6 archetypes, swarm AI, dormant stealth FSM
    Boss.js        Vader — 3 phases, charge / fan / spawn
    Bullet.js      Pooled BulletGroup: fire() / kill(), _gen identity token
    Grenade.js     Cluster canister — climbs, airbursts
    Terminal.js    Hackable objective
    WeaponPickup.js
    Ally.js        DEAD CODE — imported nowhere (see §9)
  scenes/
    BootScene / PreloadScene / TitleScene / IntroScene
    GameScene.js   The arena loop. 3.6k lines — by far the biggest file
    GameOverScene / PauseScene / UpgradeScene / DebugScene / ControlsScene
  systems/
    HUD.js         Exports HUDScene — a PARALLEL scene, not a scene-file
    FX.js          Particles, screen shake, and ALL audio synthesis
    musicDirector.js  Game state -> music tier/heat; imports no scene
    pixelArt.js    Every sprite texture, painted procedurally
    Joystick / DashButton / MeleeButton / SuperButton   touch controls
    NavGrid / CoverRegistry / BushSystem / RoomManager
    HackMinigame.js
    controlLayout.js  Touch-control positions/scales + localStorage
    debug.js       Module-scope debug flags (god mode)
tests/             Headless Playwright smoke suite — see tests/README.md
```

### Scene model

`GameScene` ("Game") owns the world and Arcade Physics. `HUDScene` ("HUD") is
launched **in parallel** from it and owns the fixed UI camera and touch
controls. They communicate over `GameScene.events`. `HUDScene` lives in
`src/systems/HUD.js`, not in `src/scenes/` — easy to miss.

### The one non-obvious architectural rule

**Body sprites never rotate.** No `setRotation()` on a Player or Enemy body.
Each entity carries a separate `weaponSprite` that orbits it, positioned and
rotated to `_aim` every frame in `preUpdate`. `_aim` is a plain float in
radians. This is how Brawl Stars and Hotline Miami do it; rotating the body
produces the "upside-down sprite" bug. Every weapon overlay texture is painted
**EAST-facing** (barrel along +X) so `setRotation(angle)` orients naturally.

---

## 4. The game loop as it exists now

Four rooms, each a sequence of **waves**. A wave spawns a budget of enemies; the
player must clear them all to advance. Between waves: a breather, a reward, and
an upgrade choice. Room 4 ends with Vader.

- **Spawning** — `ARENA` in `config.js`, per room. Room-level fields are
  per-wave *defaults*; each entry in `waves[]` overrides any of them. Enemies
  emerge at `gates[]` (rooms.js) at least 400px from the player, after a 600ms
  red-ring telegraph.
- **Mix fields** (`shooterMix`, `bomberMix`, `shieldedMix`, `sniperMix`,
  `swarmlingMix`) are **cumulative probabilities**; the remainder is grunts.
- **Modifiers** — `MODIFIERS` in config: `frenzy` (corridor), `darkness`
  (detention), `eliteGuard` (vader).
- **Terminals** are optional risk/reward: hacking grants a support drop but
  triggers an immediate surge.
- **Records** persist in `localStorage` under `crix.stats`.

### Rooms

| # | id | name | modifier | waves |
|---|---|---|---|---|
| 1 | `hangar` | HANGAR BAY | — | 3 |
| 2 | `corridor` | REACTOR JUNCTION | frenzy | 3 |
| 3 | `detention` | DETENTION BLOCK | darkness | 4 (miniBoss on last) |
| 4 | `vader` | VADER'S CHAMBER | eliteGuard | 2, then Vader |

### Enemies

| Type | HP | Speed | Identity |
|---|---|---|---|
| `grunt` | 320 | 230 | Baseline. The damage yardstick — "one shot nearly kills a grunt" means ~290 |
| `shooter` | 450 | 190 | Holds 380px, fires faster |
| `bomber` | 200 | 300 | Suicide charger, 155px blast for 240. **As a nemesis it does not suicide** — see §10d |
| `shielded` | 560 | 140 | ~154° frontal shield, turns at 2.6 rad/s — slow enough that a dash beats it |
| `sniper` | 260 | 150 | Glass cannon. 800ms windup, 260ms locked beam, 220 damage |
| `swarmling` | 60 | 310 | Melee, spawns in packs of 4–6. One primary bolt kills |
| Vader | 12000 | 165 | 3 phases at 100/66/33% |

### Player

HP 1000, speed 380, 2 dash charges (950px/s, 240ms, i-frames).
Primary: 1 bolt, 120 damage, 3 rounds then a 520ms reload.

Three independent meters:
- **Super** (`superHitsToCharge: 4`) — 5-pellet rocket barrage, 600 each.
- **Melee** (`meleeHitsToCharge: 3`) — "Broken Wings", a 3-cast lunging combo.
  The meter is spent on the **first cast only**; casts 2 and 3 are free inside
  `meleeComboWindowMs` (2000ms), so the chain is one ability. The finisher is a
  radial ground slam: 210px radius, 900 knockback, 600ms stun.
- **Dash** — 2 charges, 2800ms recharge.

Secondary weapons (`WEAPONS`, picked up in rooms): `rifle` (3-round burst) and
`cluster` (the pod, §5). There is no `flamethrower` or `detonator` any more —
older docs claim otherwise.

---

## 5. The cluster pod

Worth its own section: it is the most intricate system in the game and the most
recently reworked.

Throw → the canister **climbs** for `riseMs` and airbursts at `burstHeight`
(it never comes back down) → 8 munitions **pop** upward and fan out → each locks
a **distinct** target → they fly a **powered attack run** onto it → detonate.

- **Distinct targets** are assigned at burst time in `clusterSplit`, round-robin
  across living enemies within `fragSearchRadius`. This is the only place that
  can coordinate it — `findNearestEnemy` has no notion of "already claimed",
  which is why every munition used to pile onto the same enemy.
- **The flight is integrated per frame**, not tweened, in `_clusterDive`. The two
  axes are solved by different means and that split *is* the design:
  - **Horizontal** — momentum-limited flight. It leaves the apex carrying the
    pop's outward velocity and the motor cannot turn that instantly, so a
    munition thrown away from its target must bank round. That is the arc.
  - **Vertical** — solved from the horizontal **closing rate**, so altitude and
    range run out together whatever path the horizontal takes. While banking
    outward nothing is closing, so it holds height and spends that time turning.
- **Convergence is guaranteed, not tuned.** The turn rate is floored at the rate
  needed to circle the target at the current range, so the munition always curves
  inside its own approach instead of sling-shotting past.
- **Steering stops inside 40px.** It is committed and dropping. Because rotation
  follows velocity, the close-range turn term would otherwise whip the nose
  through ~3.6 turns per flight on impact.
- The physics body is **never enabled**. Impact is an explicit radius test in
  `_clusterImpact`, which is also what frees the sprite to be scaled freely
  (see the hitbox trap in `CLAUDE.md`).

Three flight models were tried and failed before this one; the reasons are
recorded in comments in `_clusterDive` so they are not retried. If you are about
to "simplify" that method by aiming one 3D vector at the target, read them first.

Damage: 8 × 290 = 2320 per charge, 3 charges. That is a large number —
deliberately, but worth watching against a full arena.

---

## 6. Draw order — the recurring bug

**The game has two depth conventions running at once.** Mixing them up has
caused several bugs.

1. **Y-sorted ground layer.** Actors write `setDepth(this.y)` every frame; walls
   and cover sort by their bottom edge at `y + 56`. In a 1600px arena that band
   spans roughly **150–1656**.
2. **Flat constants** used by nearly everything else: bullets 26, grenade 22,
   particles 0. These sit permanently *underneath* the entire Y-sorted layer.

**Combat text is the asymmetric case.** Damage numbers draw at 30 — *above*
every telegraph (12–14) and *below* the whole Y-sorted actor band. So draw order
alone hides text behind bodies while doing nothing to keep it off a lethal zone,
which is why `damageNumber` tests candidate positions against live telegraphs
itself rather than trusting depth (§10e).

`DEPTH.AIR` (2000, in config.js) is the band for things genuinely flying **over**
the room. Anything in it must add its **ground y** — where its shadow is — never
its rendered y, or draw order drifts as it changes altitude.

> **Closed — do not reopen without new evidence.** This section used to carry an
> open issue: ordinary bullets and the shared particle emitters are still on the
> flat constants, so in principle primary bolts pass *behind* consoles and sparks
> render *under* actors. It was measured against the code on 2026-07-31 and the
> remaining exposure is not observable in play. The cases that WERE visible had
> already been fixed — airborne munitions and the airburst moved to `DEPTH.AIR`,
> `FX.airSparks` got its own emitter, `bladeArc` sorts at `y + 40`.
>
> A projectile can only be drawn on the wrong side of something inside the
> margin where that thing's art overhangs its collider, because a collision ends
> the bullet. Measured:
>
> | | sprite | body | wrong-draw window |
> |---|---|---|---|
> | Walls | 26×26 @4 = 104px | full 104px | **none** — overlap is impossible |
> | Cover / consoles | 28×28 @4 = 112px | 70×70 | 21px |
> | Player | 24×24 @4 = 96px | r22 → 44px | ~26px |
> | Grunt | 20×20 @4 = 80px | r22 → 44px | ~18px |
>
> At bolt speed those windows are **under 20ms — roughly one frame** — and for
> actors the impact FX (depths 32-36) covers the same instant. Walls, the largest
> occluder in the arena, have no window at all. The one lasting case is the
> shared ground emitters at Phaser's default depth 0, which sit under the decal
> RenderTexture (2) and under actors; ground sparks reading as behind the actor
> they came off is correct enough, and FX.js's own comment already judged it
> survivable.
>
> The verdict is that a game-wide re-depth would be risk without a symptom. If a
> future session suspects this again, reproduce it on screen first — it is not
> reproducible by reasoning alone, which is how it stayed open this long.
>
> Loose end left in place: `Bullet.ySort` (`Bullet.js:36,57,68`) is an opt-in
> nothing ever passes. The cluster munition it was added for ended up solved in
> `GameScene` with `DEPTH.AIR + groundY` instead.

---

## 7. Audio

All synthesis, no files. `FX.js` exposes helpers — `tone()`, `noise()`, `sub()`,
`punch()`, `stack()`, `shaper()` — feeding two buses under the user's volume:

- **`sfxBus`** — default for everything, duckable via `duckSfx()`.
- **`meleeBus`** — Riven melee **only**, ~+6dB and exempt from ducking.
  Deliberately reserved; **do not route new sounds to it**. It also has no echo
  send, because a ringing tail was designed out of the melee.

### The music bed

`startMusic()` runs a sub-register pad (A-minor triad at 55/65.41/82.41Hz behind
a lowpass) under **the full 8-bar Imperial March**, in A minor, 4/4 — a 32-beat
phrase, ~14.7s, in `marchBars`. Bars 1-4 are the theme, bars 5-8 the answering
phrase that climbs an octave and lands on the dominant so the loop turns over
instead of stopping.

- **It is scheduled a bar at a time**, not a phrase at a time. Tier and heat are
  read at schedule time, so a wave starting mid-bar takes hold on the next one
  (~1.8s) rather than up to 15s later.
- **Every bar must be exactly 4 beats.** The drum grid is written against a fixed
  bar; a mistyped `len` would drift the kit out of phase with the melody, so
  `startBar` warns on any bar that does not sum to 4.
- **The dotted 0.75/0.25 pairs are the tune.** Flatten them to equal quarters and
  it turns back into elevator music — that has happened here before.
- Voices of the last **two** bars are retained (`musicBarNodes` +
  `musicPrevBarNodes`) so `stopMusic` can cancel a half note ringing across a
  bar line. Verified by `tests/smoke-march.mjs`.

### Dynamic music: tiers, heat and the director

The bed tracks how bad the fight is. Three pieces: `MUSIC` in `config.js` (all
data), `src/systems/musicDirector.js` (game state → musical meaning, imports no
scene), and the synthesis in `FX.js`.

**Phase and heat are deliberately not one number.** GameScene publishes a
discrete **phase** (`wave` / `breather` / `upgrade` / `miniboss` / `boss`) which
is authoritative and picks the band of legal tiers; the director computes a
continuous **heat** which only chooses *within* the combat band. Combining them
fails both ways: a lifecycle floor of 1 at wave start saturates every other
term, and a heat that can outvote the cue means the upgrade picker never goes
quiet. Heat keeps decaying during calm rather than freezing, so the next wave
starts from where the situation actually is.

| Tier | Phrase | Kit | Melody | Tempo | Reached by |
|---|---|---|---|---|---|
| `calm` | — | heartbeat kick | **off** | 0.48s (~125 BPM) | **room clear / upgrade picker / idle only** |
| `combat` | `main` | march, 5 variations | unison | 0.46 (~130) | in a wave *or a breather*, heat below 0.62 |
| `hot` | `main` | drive — shaker 16ths, ride, rimshot | unison | 0.42 (~143) | heat above 0.62 (exits at 0.50) |
| `miniboss` | `climb` | half-time | unison | 0.46 | a mini-boss is alive |
| `boss1` | `main` | half-time | unison | 0.46 | Vader phase 1 |
| `boss2` | `main` | half-time + tamb | **octaves** | 0.46 | Vader phase 2 |
| `boss3` | `main` | half-time + tamb + roll | **octaves** | 0.42 | Vader phase 3 |

**Calm is for a finished ROOM, not a finished wave.** It used to catch every
non-wave phase, so the march dropped out three times a room. The breather needs
no handling of its own: the arena is empty, so heat decays from 1.0 at 0.45/s
and the bed settles `hot → combat` across the 2.5s by itself.

**Phrases** live in `MUSIC.phrases` and a tier names one, the way it names its
kit. `main` is the full 8-bar march; `climb` is its B section as a standalone
4-bar loop — the mini-boss theme, which works alone because it ends on the
dominant, and which is the tensest music in the piece. The bar cursor is
free-running with every consumer taking its own modulo, because an 8-bar and a
4-bar phrase have to be able to swap mid-run.

- **Patterns are 16-character strings**, one char per sixteenth (`.` rest, `x`
  hit, `X` accent, `o` open hat). A kit is numbered variations plus an `order`
  indexed **by bar**, so the phrase-end fill always lands on bars 4 and 8. No
  RNG anywhere — the ear learns the shape and the tests stay deterministic.
- **Half-time reads the same rows at eighth resolution**, so the kit halves
  while the melody is untouched: heavier, not slower. Only the first 8
  characters then fall inside the bar, and `startBar` warns about content past
  index 7 rather than truncating it silently.
- **Tempo is mutable but only changes between bars.** Each bar freezes it, and
  the loop advances its cursor with *the same frozen value* — ramping before the
  cursor advances leaves a gap at every bar line that accumulates. Max 2%/bar.
- **Everything above the base kit lives in 400Hz-8kHz.** This is not taste. Twice
  during this work the obvious louder-and-bigger choice measured *worse on a
  phone*: a driving four-to-the-floor `drive` kit came out darker than the plain
  march, and trimming the hi-hat as part of the "core" cancelled exactly the
  brightness the new layers added, leaving the hot tier at 0.99x the march above
  400Hz. Both were invisible until measured. The hot tier now moves the phone
  band **1.30x** while total level holds.
- **The gain budget** (`MUSIC.budget`) is what stops the busy tier being the
  quiet one under the -10dB/12:1 master compressor: extra layers scale by
  `L^-0.5`, and kick and snare — *not* the hat, and *not* the melody — trim 6%
  per layer. Both exclusions were bugs first. Trimming the hat cancelled the
  brightness the new layers added; trimming the melody made Vader QUIETER as he
  escalated (0.0350 at phase 1 down to 0.0322 at phase 3). The rule that came
  out of it: only trim what is actually competing for the same headroom.
- Heat inputs and weights are in `MUSIC.heat`: kill streak 0.30, enemy pressure
  0.30, player danger 0.25, late-wave 0.15. The streak's staleness is derived
  from `lastKillAge` because `_comboCount` is not reset until the next kill and
  there is no combo-ended event. Smoothing is **slew-limited, not exponential**
  — an exponential never arrives, so the tier threshold would depend on how long
  you had been in a state rather than on the state.
- `resetDirector()` on scene shutdown, because heat and phase live at module
  scope (same reason as the god-mode flag). GameScene gates on
  `musicSampleDue(delta)` before building a snapshot, so the object is only
  allocated on an actual sample rather than every frame.

A master compressor (threshold −10dB, ratio 12:1) glues the mix and pumps hard
when many sources overlap — which is why the cluster's gains were trimmed when
the fragment count went 5 → 8.

**Three things this codebase has learned the hard way:**

1. **"Retro/pixel" here means a falling square wave with per-call `vary`**, not
   bit-crushing. There is no bit-crusher (`shaper()` is a soft tanh clip) and one
   was deliberately not added. `vary` exists so simultaneous copies of a sound
   do not phase-align into one loud blip — it matters when 8 land at once.
2. **Everything must darken and fall.** No rising resonant filter (reads as a
   whistle), no unbounded highpass tail (stays bright and drags the sound up).
   `meleeSlam`'s comments encode these rules; they were expensive to learn.
3. **On a phone, spectrum beats gain.** A handset speaker has almost no output
   below ~400Hz. The saber hum was built from partials of a 110Hz fundamental
   behind a 900Hz lowpass, so its energy could not physically leave the device
   and no amount of gain would have helped. Re-voicing it upward moved the
   phone-audible band (400–1600Hz) **+25.8dB** while the sub band moved only
   6.2dB. If a sound is "too quiet on mobile", measure the bands before
   reaching for the gain — see `tests/smoke-hum.mjs`.

---

## 8. Deploying

**Pages builds only from `FRIX`.** `.github/workflows/deploy.yml` triggers on
pushes to `FRIX` alone. Work lands on the dev branch, so Pages serves a **stale
build** until `FRIX` is fast-forwarded.

The user playtests on a phone against Pages, so a dev-branch push they cannot
play is not a finished task. **Deploy in the same turn as the commit — don't
ask.**

```bash
git push -u origin "$(git rev-parse --abbrev-ref HEAD)"   # the dev branch, whatever it is called
git fetch origin FRIX
git merge-base --is-ancestor origin/FRIX HEAD   # MUST pass
git push origin HEAD:FRIX
```

If the ancestor check fails, **stop and ask**. Never force-push `FRIX`.

Then confirm the build went green — `curl` the REST API, not the MCP tool:

```bash
curl -s https://api.github.com/repos/Xletof/crix/commits/<sha>/check-runs \
  | python3 -c "import json,sys;[print(c['name'],c['status'],c['conclusion']) for c in json.load(sys.stdin)['check_runs']]"
```

Then confirm the run went green (`mcp__github__actions_list` /
`actions_get`). Note that `actions_list` reliably exceeds the tool result size
limit on this repo; recover by reading the saved output file and slicing for
`id` / `head_sha` / `status` / `conclusion`.

---

## 9. Dead and dormant code

Do not assume anything in the tree is live.

| Thing | Status |
|---|---|
| `src/entities/Ally.js` | **Dead.** Imported nowhere. Allies were cut — they were the "unkillable floating weapon" bug and reused other sprites |
| Stealth FSM in `Enemy.js` | **Dormant, not deleted.** Bypassed by a swarm branch at the top of `EnemyShooter.preUpdate`. Patrol routes, vision cones and backstab logic still exist |
| `phase0_qa.cjs`, `phase1_qa.cjs`, `src/reproduce_detection.cjs`, `phase0_baseline_qa.txt` | **Stale.** One-off puppeteer QA scripts from July, superseded by `tests/`. They are the only reason `puppeteer-core` is a dependency — and it is in `dependencies`, not `devDependencies`, so it is installed on every deploy build for nothing. Safe to delete; left in place because removal was not asked for |
| `design_vertical_slice.md` | Historical design spec from the stealth era. Useful as intent, **wrong as description** |
| `WaveManager.js` | Already deleted. Older docs still reference it |

---

## 10. Debugging on a phone

`window.game` is gated behind `import.meta.env.DEV`, so on the deployed build
there is **no console and no other way in**. Hence `DebugScene`, reached from
**Pause → DEBUG**, shipped in production on purpose:

- **Survival** — god mode toggle, full heal
- **Loadout** — give rifle / pod, refill ammo / pod
- **Meters** — fill super, fill melee, refill dash
- **Encounter** — cycle enemy type + spawn ×4, clear wave, skip wave

### Touch-control layout (Pause → CONTROLS)

`ControlsScene` is a layout editor for the five touch widgets — move stick, aim
stick, super, melee, dash. Drag a proxy to move it, tap to select, then the SIZE
slider resizes it. State lives in `src/systems/controlLayout.js`, persisted to
`localStorage` under `crix.controls`.

- **`controlLayout.js` is the source of truth for control geometry, not
  `HUDCFG`.** The `HUDCFG.joystick*` constants are now only the *defaults* the
  store seeds from. Read positions with `getControl(id)`.
- **`scale` is not cosmetic.** Each widget multiplies its `radius` (hit test,
  force normalisation, drag throw, tap/drag threshold) by it, so a bigger stick
  really does have a longer throw. Every widget takes it through `setLayout()`.
- **The sticks float**, so a stick's x/y is only where it *rests* — it does not
  decide where you may touch. Each stick still claims its own half of the
  screen, which is why the store clamps a stick to that half.
- **The button pop tweens multiply `this.scale`.** Anything that writes
  `image.setScale(1)` or tweens `scale: 1` on a touch widget will silently
  resize a customised button back to 100%.
- Ammo pips and the secondary-weapon readout ride with their stick
  (`HUD._layoutChrome()`), so they follow it around.
- `HUD.applyControlLayout()` is what makes an edit take effect mid-run;
  `ControlsScene` calls it on close, along with `setTouchControlsVisible()` to
  blank the real widgets while the proxies are up.

God mode lives at **module scope** in `src/systems/debug.js`, not on the scene or
player, because `PauseScene._restart()` builds a fresh Player — a flag stored on
either would silently switch itself off exactly when you least want it to.

---

## 10a. VADER IS HUMAN-APPROVED AND FROZEN 🔒

**Handset review closed him out on `83dee24`.** Everything in sections 10b–10m
below is the record of how he was built; this section is the verdict on it.
He is not the experiment any more — he is the benchmark. Do not reopen him
because another polish opportunity exists.

| system | state |
|---|---|
| encounter ladder, hp, damage, composition | **frozen** — Vader 1 now reads as a complete Vader, later rungs escalate through composition and decision density, Vader 6 is the strongest, as intended |
| DEFLECTION, the parries, the stance, saber ownership | **frozen** |
| the returned super | **frozen** — 1080px/s, constant, no homing, 44px body, 620ms anticipation, **455 damage** |
| SUPPRESSION | **frozen** — 4000ms, blocks both Super paths and nothing else |
| FORCE PULL + DEFLECTION | **approved combination** — see 10k, do not separate them |
| VANISH | **approved** — the surprise and the reposition both work |
| LIGHTS OUT gameplay, cadence, state ownership | **frozen** — one owner, 2600ms active, 14,000ms post-darkness re-entry, BLACKOUT/ECLIPSE arbitration |
| the dark-arena material state and the secondary vignette | **frozen** |
| Afterimages / ECLIPSE | **frozen** |
| the saber emissive treatment | **approved** — reads as a local light source (10l) |
| the console/environment glow | **PLACEHOLDER** — see 10m |

**Do NOT tune his hp or his progression from bot fight duration.** The measuring
bot never dies and its dps is an uninterrupted ceiling; sizing his pool off it
once shipped a 300,000-hp boss that came back from the phone as "cannot even
dent it". Absolutes are a playtest, and this playtest is done. New numbers need
new human evidence.

## 10b. The Vader fight (as of the four-round rebuild)

Read `docs/POST-MORTEM-vader-moves.md` before touching any of this.

**Two systems drive him, and only one at a time.** His own state machine
(`Boss.preUpdate`: IDLE / CHARGE_WINDUP / CHARGING / SLAM_WINDUP / SLAM /
SPAWNING) and the scripted move runner (`MoveScript` + `src/data/bossMoves.js`).
`actor._performing` is the gate; both AIs yield on it, and `_castBossMove`
refuses while his state machine is mid-attack.

**His attacks, and where each lives:**

| attack | lives in | notes |
|---|---|---|
| SABER COMBO | `bossMoves.js`, `close: true` | default at standoff range; 3 swings + radial slam finisher. Cast from the IDLE branch, not the rotation |
| SABER THROW | `bossMoves.js` | the blade is integrated per frame and HOMES on his live position; the catch ends the flight, not the clock |
| FORCE PULL | `bossMoves.js` | circle zone, `fx.forceVortex` |
| FORCE PUSH | `bossMoves.js` | circle zone, `fx.forceWave` |
| VANISH | `bossMoves.js`, `reactive: true` | OFF the rotation — `Boss.shouldVanish()` fires it on a damage burst, with a lockout |
| CHARGE | state machine | the saber sweeps through the run; ends early on a wall and slams |
| OVERHEAD SLAM | state machine | standing, no dash |
| minion spawn | state machine | |

The green bullet FAN was removed entirely.

**His effects are his own.** `fx.saberSlam` / `fx.saberSweep` (crimson, molten,
scorching) for anything with the blade, `fx.forceWave` (dark, desaturated) for
the Force powers. Do NOT reuse `slamShockwave` or `bladeArc` on him — those are
the PLAYER's Riven melee, and borrowing them made his attacks look like the
thing you had just done to him. **§10f is the current state of that vocabulary**
and is where to look before touching any of it.

**He takes no knockback at all** (`Boss.damage` nulls the vector). Any
displacement drags him off a telegraph he is the origin of.

**Cadence numbers are measured, not guessed** — see the table in the
`attackCooldownMs` comment in `config.js`. The two systems block each other, so
tuning is zero-sum: the highest attacks-per-minute came from starving the
scripted moves.

## 10f. Vader's visual language

The fight was mechanically approved and fun. The problem this section records is
that it did not COMMUNICATE: with the attack-name banner hidden, four of his
seven attacks could not be told apart from their motion, their telegraph and
their effects. Nothing about the combat changed in this pass — no hp, damage,
cooldown, selection, phase threshold, geometry, timing or punish window. What
changed is what each attack says about itself.

**The test that drove it, and it is still the test:** load with `?nonames=1`,
which suppresses the six per-attack callouts and nothing else, and see whether
the move is still identifiable. `shot-vader-language.mjs` produces the sheet.

### The four families, and the one rule each

| family | moves | the rule |
|---|---|---|
| **Saber** | COMBO, THROW, CHARGE, OVERHEAD SLAM | crimson, hot, and it BURNS THE FLOOR. A saber mark has an orientation, so the deck carries the direction of the strike for a beat after the strike |
| **Force** | PULL, PUSH | desaturated violet, and told apart by MOTION rather than hue. Pull contracts, push expands |
| **Displacement** | VANISH | a shear, run one way to leave and the other to arrive. No ring, no circle |
| **The zone itself** | all of them | the telegraph is geometry and is never beautified into a different promise |

**What each move now owns, and why it did not before:**

- **FORCE PULL / FORCE PUSH were the worst pair.** A violet circle and a pale
  blue circle whose kinetic rings BOTH converged inward — because inward was the
  only behaviour a circle zone had, and the first circle move that needed one was
  a slam. So a 420px shove *away* from him was announced by a ring travelling
  *toward* him, and the only thing separating the two moves was the printed name.
  They now share one Force violet; `kinetic: 'in' | 'out'` picks the direction,
  arrowheads ride the ring so it survives a still frame, PULL's vortex gained
  explicit contracting rings, and PUSH's wave carries debris on the front with
  tails pointing back at the origin. The player's body is marked with a violet
  streak along whichever way it is being moved.
- **SABER THROW drew a static lane for a moving weapon**, and its blade drew
  nothing outbound and the PLAYER's `trail()` (bullet motion blur) on the way
  home. The lane's chevrons now scroll at the blade's own outbound flight time,
  the blade has a bespoke crimson streak on both legs, a scar marks the turn, and
  the commit bloom is a `bloom: 'spear'` on the axis rather than the full-width
  fan every lane uses.
- **CHARGE was the same crimson lane, 20px wider.** Its chevrons run at the speed
  HE crosses it, and he drags the point through the deck — a continuous furrow
  drawn between the two points he actually travelled between. The furrow is the
  thing a thrown blade can never produce.
- **OVERHEAD SLAM existed for N milliseconds; it did not LOAD.** `stress: true`
  opens staggered fractures out of the centre and brightens a core across the
  wind-up, the raised blade gathers through `fx.chargeGlow`, and the release is
  `saberSlam(..., 'overhead')` — a real crater, fissures that outrun the ring, a
  dust column after the brightest frame. One call used to serve this, the combo
  finisher and a whiffed rush into a wall.
- **VANISH used `slashSwipe`** — the stealth TAKEDOWN's arc, green by default.
  `fx.phaseRift` now shears him apart where he leaves and back together where he
  lands, with residue only at the departure point. It draws no ring: the landing
  marker stays the only thing allowed to promise a position, which is the bug
  this move already shipped once.
- **SABER COMBO drew one arc three times.** The swings escalate in reach and
  weight and each scores the deck along its own path, so the chain accumulates.

### Traps this pass left behind

- **`Telegraph._flash` will delete the caster** if it is a flat fill and the zone
  originates at his feet. It ramps from the origin now. See CLAUDE.md.
- **`kineticMs` and `kinetic` are per-move statements.** Left at their defaults a
  new move inherits "620ms, inward", which is a claim about it that is probably
  false. Both are cosmetic — `contains()` reads neither.
- **Floor marks accumulate.** `fx._keepScar` is the bound (48) and everything
  drawn into the floor must go through it.
- **The zone FILL is still dragged toward danger-red for every move**, by design
  (a pale trait tint filled a zone with grey smear once). So the Force family's
  violet lives in the outline, the motes and the motion — not in the fill — and
  the outline itself heats toward white in the last quarter. That is the weakest
  remaining part of the family read and it is a deliberate trade, not an oversight.
- **`?nonames=1` is a diagnostic, not a decision.** Whether the names ship is a
  human call that has not been made.

### DEFLECTION is a parry now (added after the pass)

The endless mechanic (`bossMechanics[2]`, so Vader #3 onward) used to answer a
player shot by **killing it and firing a green enemy bolt**: `bullet-enemy`
texture, a flat 437px/s, spawned 50px from Vader on the boss→player line, with a
red `impactRing` at the contact — the same ring the player's own landed hits
draw. So the mechanic read as *Vader shooting back*, the tell said *your shot
connected* at the instant it had not, and a player standing inside that 50px was
never hit by their own shot at all.

It is now a deflection in the literal sense. **The bolt that returns is the bolt
that was fired**: the player's own red `bullet` texture, its own speed, its own
range, leaving from the point on the blade where it was stopped and aimed back
at the player.

Four things to know before touching it:

- **Deflected fire has its own pool**, `GameScene.deflectedBullets`. A red bolt
  cannot live in the green pool — `BulletGroup.fire` re-asserts its group's
  texture on every recycle, and re-texturing after the fact silently resizes the
  hitbox (`setCircle(this.width / 2)`). Same reasoning that gave
  `playerFragBullets` its own pool. **`GameScene.hostileBullets` is the list to
  iterate**, not `enemyBullets` — six places sweep incoming fire (player
  collision, walls, trails, HUD threat chevrons, room clear, the debug purge)
  and the getter is what stops one being forgotten.
- **`Boss.parry(angle)` only asks.** `Boss.preUpdate` rewrites the weapon
  sprite's position, rotation, flip and depth every frame from the bearing to
  the player, so the parry is a flag that block reads — not a tween from the
  scene. One writer. It sets no `_performing`: a deflection is a reflex and must
  be able to happen mid-charge without interrupting the charge.
- **The blade arrives one frame after the flash.** Collisions resolve in scene
  update, which is after `preUpdate` — so on the contact frame the saber has
  already been drawn at rest. 16ms in the hand, but a full frame at the
  harness's ~20fps, and photographing the first qualifying frame gives you a
  picture of a flash with no blade in it. `shot-parry` skips one tick for this.
- **The returned bolt gets the ORIGINAL range, not what was left of it.** The
  remaining range is by definition the distance it has already travelled, and
  the trip home is that distance again — spending it down strands every
  deflection just short of the player.

**Ordinary reflected damage is unchanged and is still the open question.** It is
`round(incoming * 0.5)`, and `incoming` already carries `player.dmgMult` — so a
deflection scales with the player's upgrades, not with Vader. Base is 60 against
1000hp; at the mid-endless `dmgMult` ≈ 14.5 quoted in `config.js` it is ~870.
Deliberately left alone in the stance pass: it is a phone question, not a
harness one.

### DEFLECTION became a STANCE, and the super is caught (pass 2)

Handset review of the above: semantically correct, and *too subtle*. The parry
rotated the blade onto the incoming bearing and pushed it out 30px — which is
almost nothing, because his saber already points at the player and the player is
where the bolt came from. The read was **flash, my shot came back**, with the
flash carrying all of it. The 1400ms window also only ever bought one bolt in
flight against a ~760ms player fire cycle (3 rounds at 120ms + a 520ms reload),
so it was a hidden reflection window rather than a state you could see him enter.

What changed:

- **It is a stance.** `reflectMs` 1400 → **2400**, so a player who keeps firing
  witnesses several parries. `Boss.isGuarding()` is the new gate: while it is
  true, `_castBossMove`, `pickAttack` and `shouldVanish` all refuse, so no other
  saber system can start and fight the guard for his weapon. It suppresses
  STARTS only — anything already running finishes, and the cooldown keeps
  running down underneath, so offense resumes the frame it drops. **Melee is
  untouched on purpose**: the stance is projectile defence, and closing on him
  is the intended answer to it.
- **The blade is visible off-aim while guarding**, at `guardOffsetDeg` (42°)
  with a slow sway. The stance had no read at all with nothing in the air.
- **A parry is a follow-THROUGH.** `PARRY_ARCS` in `config.js` is eight bearing
  families (lateral swats widest, low bats tightest, mirrored left/right);
  `parryPose(arc, u)` in `Boss.js` is the pure curve — contact at `u = 0` (blade
  on the intercept bearing, thrust to full reach, because the bolt is killed and
  the reply fired on that same frame), then follow-through, hold, recovery over
  `parryMs` 190 → **300**. `preUpdate` calls that function and the smoke test
  imports it, so there is one implementation, not two that agree by accident.
- **The super is CAUGHT, not batted.** This is the locked design decision. Five
  pellets each carrying `superDamage × player.dmgMult` returned individually was
  five simultaneous deletions once `dmgMult` reached four figures. Now
  `Boss.absorbSuper()` consumes them, energy visibly gathers at his hand (ONE
  `Graphics`, cleared and redrawn by the same block that owns the saber), and
  after `superAbsorbGraceMs` 380 + `superReleaseMs` 620 he fires exactly one
  slow orb: `bossSuperOrbs` pool, `boss-force-orb` texture, 44px body radius,
  **300px/s** (405 after pass 3, below), no homing, aimed by a snapshot taken at
  release.
- **The orb's damage is bounded and has nothing to do with the player's
  scaling**: `superReturnBase 180 + 55 × pellets`, ceiling `620`. Five pellets =
  **455** against 1000 player hp. **455 IS THE DAMAGE; 620 IS ONLY THE CEILING**
  and it does not bind until eight pellets, which the game cannot produce.
  Reading `superReturnDamageMax` and reporting it as the delivered number is a
  mistake that has already been made once, off a frozen-values check whose label
  invited it; `smoke-vader` now derives 455 from the real config and asserts the
  ceiling is NOT reached, in two separately-named checks. It is a stated ceiling on damage, not a hidden
  cap on intake — every pellet is absorbed, counted, and the orb carries exactly
  what it deals. **This is the number to argue about on a handset.**
- **Three hostile pools now.** `bossSuperOrbs` joins `enemyBullets` and
  `deflectedBullets` in `GameScene.hostileBullets`.
- Beats are ticked on the Boss (`_absorbT`, `_releaseT`), never scheduled: a
  `delayedCall` on a Vader who withdraws fires into the next sector.
- `tests/smoke-deflect.mjs` protects all of it (32 checks; 27 fail on the
  pre-stance build). `tests/evidence-deflect.mjs` is the picture rig — it slows
  `parryMs` to 6s and pins `_parryT` so the real production draw can be
  photographed frame by frame, which a ~20fps harness cannot otherwise do.

**Not done, deliberately:** the encounter ladder is untouched, so DEFLECTION is
still `bossMechanics[2]` (Vader #3 onward). The debug proving ground already
summons any encounter, so handset testing did not need the ladder moved.

### The caught super has flight character now (pass 3)

Handset review of pass 2: DEFLECTION passes, do not redesign it. One weakness —
the held orb reads beautifully, and the moment it leaves his hand it becomes a
bright circle translating from A to B. So pass 3 touches the projectile's
CHARACTER and nothing else. Frozen and unchanged: the stance, its duration and
frequency, the parry vocabulary, ordinary reflection, the absorption rules, one
returned projectile, **455** damage for a five-pellet catch, the **44px** body,
snapshot aim, no homing, and the 620ms of anticipation.

- **405px/s, up from 300** (+35%, the reviewed trial value). Verified not to move
  the hitbox: `Bullet.fire` stretches a tracer by `clamp(speed / 620, 1, 2.2)`
  and 405/620 still clamps to exactly 1, so `scaleX` stays 1 and the body stays
  44px. Damage did NOT move to compensate. A 400px gap now closes in ~1.0s
  against a 380px/s walk and a 950px/s dash.
- **A launch beat**, `superLaunchMs` **110** — carved OUT of the 620ms window,
  not added to it. Over the final 110ms the held shell compresses 30% while its
  white core swells: an opposed pair, because a shell that shrinks on its own
  reads as fizzling out. A directional bias appears on the release bearing, and
  a white `burstDir` fires along it at launch.
- **The wake is three pooled ghosts wearing the orb's own texture**, at FIXED
  DISTANCES behind it (26/52/78px) along its REAL velocity, with falling scale
  and alpha. Distance, not sampled history: a history-based wake's length is a
  function of frame rate — tight at 60fps, strung out over 250px in the ~20fps
  harness, where it stops reading as a wake and reads as three separate objects.
  78px behind a 44px body is the whole claim; nothing here implies a lane.
- **An animated corona**: one `Graphics` redrawn per frame around a local origin
  — rotating jagged tongues, a counter-rotating inner arc, a packed nose on the
  leading edge, decaying trailing blobs and backward-sheared sparks. Four
  objects total for the whole effect (3 images + 1 graphics), created lazily and
  reused forever; nothing is allocated per frame and nothing accumulates.
- **`GameScene._tickSuperOrbs` is the single owner** of everything above, the
  same rule the saber follows. The generic hostile-bullet dot trail now skips
  `bossSuperOrbs` — it was a second, weaker statement about the same motion.
- **Held-state ownership verified in the running game, not reasoned about.** The
  rig shoves Vader 140px mid-hold and measures the orb against the anchor the
  draw code aims for: error stays ~15px through the shove and while he walks
  500px, i.e. one frame of intra-frame lag, not separation. Nothing changed.
- **Offense after the launch is deliberately NOT suppressed.** Measured at
  ~133ms with the orb still in the air — he asks the next question immediately,
  which is the anti-dead-air behaviour the handset review liked.
- **Arena floor grounding was investigated and deliberately omitted.** A moving
  light pool under a projectile is the same vocabulary this game uses for
  telegraphs and floor scars; the brief says omit on any ambiguity.
- `tests/smoke-deflect.mjs` is 40 checks now. `tests/evidence-superorb.mjs` is
  the new picture rig: it slows only the release beats, and its shutter lives
  INSIDE the game (a `postupdate` hook that pauses the scene on the qualifying
  frame) because a `page.evaluate` round trip is wider than the beat being
  photographed.

### The caught super is thrown, not floated (pass 4 — final orb pass)

Handset review of pass 3: DEFLECTION is approved and frozen; the wake, the held
orb, 455 damage, snapshot aim and the no-homing rule are all keepers. Two things
remained. At a flat 405px/s the player could **walk alongside the orb and escort
it** — base walk speed is 380 — and the orb's BODY still read as a bright circle
whose coordinates changed, with only the wake saying anything about motion.

- **Launch → settle → cruise.** *(SUPERSEDED — this model and its pass-5
  successor were both rejected on a handset; the orb travels at one constant
  1080 now. See "DEFLECTION IS FROZEN" below. Kept as the record of what was
  tried.)* `superReturnSpeed` is now the LAUNCH impulse (600), `superReturnCruise` (470) is what it keeps, and the excess bleeds over
  `superReturnSettleMs` (350) as `cruise + excess * (1 - u)^3`. Measured in
  flight: 600 → ~525 at 90ms → ~486 at 175ms → 470 by 350ms → 470 forever. It
  is an impulse being shed, **not** a deceleration: after the window nothing
  slows it, and nothing about it dims or shrinks while it settles. 470 is 1.24x
  the player's walk, so escorting it is out and getting off its line is in.
- **The lifetime contract changed.** It used to die at `superReturnRange` 1500,
  an inherited bullet number that ended flights mid-arena. It now flies until it
  hits the player, hits a wall (`handleBulletWallHits`), or leaves the world —
  an out-of-bounds sweep in `_tickSuperOrbs` at `world.bounds` + 120px. Range is
  a 6000px backstop (the arena diagonal is ~2263) and `superReturnMaxLifeMs`
  5000 is a defensive age cap nothing should reach.
- **The body has a front and a back now.** One `Graphics`, one owner: a compact
  bow shock on the ACTUAL velocity at ~1.06-1.3R that breathes rather than
  sitting there like a nose cone; three shell lobes on non-harmonic rates so
  consecutive frames genuinely differ; two counter-rotating internal arcs;
  seven tongues biased longer at the back and clipped at the front; three
  decaying rear blobs and shoulder sparks shearing outward.
  **`imp` (1 at launch → 0 at cruise) drives the DEFORMATION only** — never
  brightness or size, because the orb at cruise is exactly as dangerous as the
  orb at launch.
- **The sprite's scale is still never touched.** Its rotation is: it precesses
  by `sin(phase)*0.3` about the heading, which a circular body does not care
  about. Scale would have animated the hitbox with the envelope.
- **The held orb keeps its shape and gains restrained motion** — two drifting
  lobes, two orbiting arcs, five tongues collapsing and reforming — and during
  the launch beat it now grows the same bow shock it will wear in flight while
  its shell drags backward, so the launch is a transformation of that object
  rather than a substitution.
- **The wake is unchanged**: three pooled ghosts at 26/52/78px. It was checked
  at the new speeds and needed no adjustment.
- Still no floor treatment, for the pass-3 reason.
- `smoke-deflect` is 50 checks. The curve is asserted against the orb's own
  `_settleT` rather than wall time, so a ~20fps harness cannot make it lie.

### Pass 5 — the velocity sentence, the head, and one saber (final DEFLECTION pass)

Handset review of the whole fight approved the system and returned exactly three
findings. This pass is those three and nothing else; DEFLECTION is frozen after
it.

- **The speed transition was not perceptible.** *(SUPERSEDED — the replacement
  curve below was itself rejected as a concept in pass 6. Kept as the record.)*
  600 → 470 over 350ms as
  `(1-u)^3` measured 537 at 70ms and 478 at 210ms — two thirds of the excess
  gone before the eye had registered a launch, so it read as constant speed. It
  is now **650 → 500 over 550ms** with the excess shed as `1 - smoothstep(u)`,
  which is flat at both ends: it holds near launch for ~100ms, sheds visibly
  across the middle, and eases into cruise. Measured in flight:
  `137ms:627 · 250:585 · 368:538 · 502:503 · 550:500` and 500 thereafter,
  forever. Still an impulse being shed, not a deceleration; nothing dims or
  shrinks while it happens. 500 is 1.32x the player's 380 walk.
  **650 crosses `Bullet.fire`'s 620px/s tracer-stretch threshold for the first
  time**, so the release handler now cancels the stretch explicitly — without
  that the approved 44px hitbox would have grown 5%.
- **The bow shock was a parenthesis.** Two clean concentric crescents in front
  of the body read as a bright `)` stuck on a circle. Deleted — a circular arc
  IS a parenthesis however it is coloured. The leading edge is now made of the
  same material as the rest of the orb: a forward-biased hot core that drifts
  across the leading hemisphere, three unequal filled tongues (one dominant, two
  short, all sliding and swapping length), two ragged polylines of shell folding
  back over the shoulders, and small fragments peeling off the front into the
  wake. Reach is still bounded at ~1.35R, everything is keyed off the ACTUAL
  velocity, and no two consecutive frames photograph the same shape. The held
  orb's launch beat lost its matching arc for the same reason and grew the same
  tongues.
- **Vader could deflect with a saber he did not have.** Real bug, ~26-29s of the
  footage: SABER THROW sends `weaponSprite` across the room (`_saberAway`), the
  reflect clock came due mid-flight, and the guard opened anyway. The scheduler
  now separates DUE from ACTIVE — `_reflectPending` (owed) and `_reflectClaimed`
  (announced, blade reserved) — gated by one contract, `Boss.canOpenGuard()` =
  `hasSaber() && !isGuarding()`. The clock still resets at the due moment, so a
  deferral costs no cadence, and the tell goes up on the frame the blade is
  caught. The claim starts at the TELL rather than at the open, because nothing
  otherwise forbade a throw starting inside the 500ms warning. The inverse was
  already true and is now tested: `_castBossMove` refuses everything while
  guarding, so a throw cannot take the blade off an open stance.
  The audit behind `hasSaber()`: of the five scripted moves only SABER THROW
  dispossesses him. SABER COMBO, VANISH, CHARGE and OVERHEAD SLAM own the
  blade's ANIMATION, which `isGuarding` and `_performing` already arbitrate, and
  a parry is deliberately allowed inside them — it is a reflex, not an attack.
- `smoke-deflect` is **65 checks**. The curve is asserted in three bands across
  the settle plus a half-shed point past u=0.4, because start and end values
  passed on the rejected build. The ownership block fails 6 checks on `98da03f`
  (20 frames of guarding with the blade away, and a bolt genuinely parried by a
  weapon 500px from his hand). Evidence rigs:
  `tests/evidence-superorb.mjs` (case 5 = the settle frame by frame, then three
  consecutive cruise frames of the head) and
  `tests/evidence-saber-ownership.mjs`.

### Pass 6 — one speed, and he throws it (DEFLECTION frozen here)

Handset review approved everything from pass 5 and returned two last changes.

- **The whole launch → settle → cruise concept is gone.** Not retuned — the
  finding was that the falloff has no work to do. All of the fairness is spent
  before the orb exists: the DEFLECTION warning, the visible stored energy, the
  620ms of release anticipation, the silhouette, the snapshot aim and no homing.
  A projectile that slows down afterwards is softening a punish the player
  already had every chance to avoid. It now travels at **`PLAYER.superSpeed`
  (1080)**, referenced from the constant rather than copied, constant from
  release until it hits something or leaves the world. Measured in flight:
  1080 on every sampled frame of every case. The selection rule was the
  semantics — an ordinary deflection preserves the incoming bolt's real speed,
  so `PLAYER.pelletSpeed` (900) is the floor, and the energy actually being
  handed back is a super, so its own speed is the right one. `_settleT` and
  `_impulse` are deleted; the head's amplitude rides on `_ageMs` now, which is
  a VISUAL launch-freshness driver and nothing else. 1080 is 1.74x over
  `Bullet.fire`'s 620 tracer-stretch threshold, so cancelling that stretch (the
  pass-5 fix that saved 5% of the hitbox) is now saving 74% of it.
- **He physically throws it.** The old sequence was absorb → hold → the orb
  acquires velocity while he stands there; handset footage caught an accidental
  frame where an ordinary parry sweep coincided with a release and reported it
  read far better. So the last **260ms** of the unchanged 620ms anticipation is
  now a dedicated power sweep: the blade settles up and off the throw line,
  drives back down through it on an accelerating curve, and the orb leaves on
  the power frame. **200ms** of follow-through after that is the last of his
  saber ownership — offense is eligible the frame it ends, with the orb still
  crossing the room. `superSwingPose(dir, u)` is the pure curve (`u = 1` is the
  launch), `superSwing()` derives the phase from `_releaseT`/`_followT`, and
  `fx.saberSweep` — his own existing crescent, no new pool — fires on the same
  handler as the launch.
  Two mirrored sweeps, not a second eight-family registry: whichever way he
  throws, the blade winds up above the line and chops down through it.
  **The release clock had to move.** It was ticked in `_tickMechanics`, which
  runs after the weapon block, so the blade was drawn from a one-frame-stale
  phase — 90 degrees of error at 20fps, and on the launch frame the orb left
  while the blade was still short of the line. It is `_tickSuperRelease` now,
  called immediately before the block that draws the saber.
  The sweep branch sits FIRST in the weapon block: an ordinary bolt arriving
  mid-throw is still deflected for real, but its gesture defers. A blade already
  sweeping through the throw line is an honest contact motion for a bolt coming
  from the player, who is on that line.
- `smoke-deflect` is **73 checks**. The curve bands are replaced by constant-speed
  checks (every frame within 3px/s of `PLAYER.superSpeed`, and first third vs
  last third within 2px/s, so a curve sampled inside one band cannot pass), plus
  a new section 4c that runs the whole throw on two opposite bearings and
  asserts the sweep ran, the launch sat on the power frame, the blade was
  travelling fastest there, the two bearings mirror, the live blade equals
  `superSwingPose`, one saber only, nothing can seize it mid-gesture, and
  offense returns within a frame of the follow-through.
  Evidence: `tests/evidence-superorb.mjs` case 5 (beats 1-8, gesture in 4x slow
  motion, flight at full speed), case 6 (the same throw at the real clock across
  consecutive frames) and case 7 (beat 9 — off the guard with the orb still
  flying, which needs the real clock because a slowed 800ms follow-through
  outlives the flight).

### DEFLECTION IS FROZEN — human handset verdict on `6b98bbc`

**Read this before touching anything in the three passes above.** A human played
a full natural Vader fight — not a staged diagnostic — and approved the whole
mechanic. It is closed. `6b98bbc` is the approved gameplay checkpoint for it,
and unless the repository has legitimately advanced past that commit, it is the
build any future DEFLECTION question should be asked against.

**The locked contract.**

*Ordinary fire:* the temporary stance; visible directional parries; the returned
shot keeps the player's own red identity and its true incoming speed; aimed back
at the player at parry time; no homing; existing returned-bolt damage; melee
still a valid answer through the guard.

*The super:* pellets are absorbed rather than reflected individually; ONE
accumulated projectile comes back; Vader visibly contains the energy first; a
dedicated saber power sweep physically authors the launch; the orb leaves on the
sweep's power frame; **speed is `PLAYER.superSpeed` = 1080px/s, constant** — no
launch/cruise split, no acceleration, no deceleration, no falloff; snapshot aim;
no homing; 455 damage for a full five-pellet absorption; 44px radius; the
current 620ms anticipation; the current body, corona and rear deformation; the
current three pooled wake ghosts; the lifetime contract of collision / wall /
world exit with defensive cleanup; and Vader resumes offense after the
follow-through rather than waiting for the orb to land.

*Saber ownership:* one saber, one owner. SABER THROW can make DEFLECTION
**pending**, but DEFLECTION may not begin until the blade physically returns.
DEFLECTION claims the saber from its tell through the active guard, and SABER
THROW cannot steal it during that ownership. The super-return sweep owns the
saber only through its launch and follow-through; after that the projectile is
independent and boss offense resumes.

**The fairness rule, established by natural play rather than by argument.** In
one fight a returned super left the player at critical hp and read clearly as
the player's own mistake; a later one at similarly dangerous hp was avoided by
reacting to the tell and leaving the trajectory. That is the intended contract:
**too fast to race, fair enough to evade.** The player solves the attack before
or at launch, never by outrunning the orb afterwards. Any future proposal to
slow the orb down is a proposal to break this, and it has now been rejected
twice on a handset — see the speed trap in `CLAUDE.md` for the four models that
lost (a flat 300, a flat 405, 600->470 over 350ms, and 650->500 over 550ms).

**Do not tune further.** Not the 1080 speed, the 455 damage, the 44px radius,
the 620ms anticipation, the 2400ms stance, the 9s cadence at its current
progression level, the parry families, the power sweep, the orb visuals, the
wake, super absorption, ordinary reflections, or the ownership behaviour. Do
not chase small theoretical seams either — the known one is that the orb detaches
from Vader's hand rather than from the blade itself, 40-80px apart at the power
frame, and the natural handset result beats theoretical perfection. Fix it only
if real play ever shows it.

**One thing that is NOT frozen.** DEFLECTION used to be `bossMechanics[2]`, so it
appeared from Vader #3 onward. That was the CURRENT PROGRESSION STATE, not a
design decision about the mechanic. **The progression pass below moved it to
encounter 1** and changed nothing else about it.

## 10g. The encounter ladder — Vader-3 brain, Vader-1 numbers

The gate after DEFLECTION. Human verdict from repeated handset play: later Vader
is substantially more fun — more behavioural richness, higher decision density,
less psychological dead air — and the first one reads like a tutorial version of
a boss the player only meets properly three encounters later. The target is
*Vader → angrier Vader → increasingly insane Vader*, never *incomplete Vader →
eventually the real boss*.

**Nothing in the fight itself changed.** No attack was added or removed, no FX,
no telegraph geometry, no hitbox, no animation, no DEFLECTION internals, no
player mechanic. This pass is availability, scheduling, cadence and the ladder
table.

### What the audit actually found, and it was not what anyone expected

| n | hp | mechanics carried | scripted rotation | cadence | damage |
|---|---|---|---|---|---|
| 1 | 60,000 | `guard` | throw / pull / push (+combo, +vanish) | 4800 / 1100·950·820 | flat |
| 2 | 69,000 | +`sunder` | identical | identical | flat |
| 3 | 78,000 | +`reflect` | identical | identical | flat |
| 4 | 87,000 | +`blackout` | identical | identical | flat |
| 5 | 96,000 | +`afterimages` | identical | identical | flat |
| 6 | 105,000 | +`disarm` | identical | identical | flat |

Three findings, all measured against the code rather than inferred from banners:

- **The rotation never widened, and never had.** `bossMovesFor` filtered on
  `m.minPhase <= phase || encounter >= 3`, and *every* move in `bossMoves.js` is
  `minPhase: 1` while `phase` is never below 1 — so the left side was
  unconditionally true and the encounter clause could not change a single
  result. It was dead the day it was written, and its docstring
  ("a later Vader opens with things the first one never had") was false.
  **Encounter 1 has always had the whole kit.** Looking for the gap here would
  have cost a round; the note is now in the function.
- **Vader's damage does not scale with the encounter at all** — not contact, not
  slam, not any move. That is *correct* and is now an asserted contract: a later
  Vader is harder because he asks more and harder questions, never because the
  same question costs more.
- **So the entire behavioural difference between Vader #1 and Vader #6 was the
  mechanic list** — and encounter 1's single mechanic, ELITE GUARD, fires
  **exactly once**, three grunts at t=900ms. Measured over a full fight with the
  encounter bot, encounter 1 produced **zero** mechanic firings; encounter 3
  produced seven. That is the "attack A → reset → attack B → reset" report,
  quantified.

### The new ladder

`ENDLESS.bossLadder` — an explicit table of what each rung ADDS, cumulative,
resolved by `bossMechanicsFor(n)` in `config.js` (one producer, called by
`spawnBoss` and by the tests, so a check cannot agree with a stale copy).

| n | adds | the question it introduces |
|---|---|---|
| 1 | `guard`, `sunder`, `reflect` | **complete Vader**: an escort, the floor, and shoot-or-close |
| 2 | `blackout` | the room stops being reliable |
| 3 | `afterimages` | the target stops being reliable |
| 4 | `disarm` | your loadout stops being reliable |
| 5 | `legion` | every phase break costs you the room |
| 6 | `eclipse` | and now they arrive together |

- **Why those three at rung 1.** SUNDERING SLAM is the densest clock in the fight
  (5.2s) and the single biggest filler of dead air; DEFLECTION is the *only*
  mechanic in the whole ladder that changes the player's **verb** rather than
  their positioning. Those two are "Vader-3 brain". They are pulled onto Vader-1
  hp and Vader-1 damage, both untouched.
- **`eclipse` is a composition rule, not an attack.** AFTERIMAGES now brings the
  blackout with it, so "which one is he" and "you cannot see" become one
  question instead of two that coincided by clock luck. Three lines, no new
  pool, no new draw.
- **`bossMechScale`** seasons the mechanic intervals ~18% by rung 6. Deliberately
  small: a late Vader already runs five or six independent clocks, and past a
  point tightening them overlaps telegraphs instead of adding decisions.
  **`reflect` is exempt** — at 0.82 a 2.4s stance every 7.4s is a third of the
  fight with ranged damage punished, which switches ranged play off rather than
  taxing it, and its 9s cadence is part of the frozen contract.

### Two scheduler bugs the dead-air audit turned up

- **A refused scripted-move cast burned the whole 4800ms interval.**
  `_castBossMove` returns null while his state machine is mid-charge, mid-slam or
  mid-spawn; only the *guard* refusal retried early. So a move clock falling
  inside a charge windup threw the cast away and waited a full interval — a
  scripted move silently skipped, at random, several times a fight. Every
  refusal now retries at 400ms. It cannot make him spammier: the cast still only
  lands when he is free, and `_moveT` resets to the full interval from the cast.
- **The exotic clocks opened a full interval in.** DISARM is a 15s clock, so the
  mechanic that *is* encounter 4 could not appear before the fight's fifteenth
  second — a rung a player can finish without ever meeting what defines it.
  `blackout` / `afterimages` / `disarm` now open at 55% of their interval,
  floored at 3s so nothing lands inside the arrival banner or the guard spawn.
  Cadence unchanged; only the first fire moves. SUNDER (already early) and
  DEFLECTION (frozen) keep full intervals.

### Measured, matched, before vs after

`tests/diag-encounter.mjs --mode vader` now records a **decision tape**: every
scripted move, every state-machine commitment and every mechanic firing, all off
events the game already emits. Dead air is the tape's own gaps minus a 1200ms
grace that *is* the punish window — a proxy, and honest about it: it cannot tell
a deliberate recovery from the scheduler losing a turn, only compare two builds
of the same fight. SUNDER gained a `boss-sunder` event for this; it was the one
mechanic that announced nothing, so it was the one nothing could count.

Patient policy, upgrades on, 2 runs per rung, same instrument both sides:

| | before | after |
|---|---|---|
| **enc 1** mechanics carried | `guard` | `guard, sunder, reflect` |
| **enc 1** mechanic firings in a fight | **0** | sunder×4, reflect×2, super caught ×1 |
| **enc 1** actions / min | 13.9 | 34.1 |
| **enc 1** distinct behaviours seen | 5 | 10 |
| **enc 1** dead air | **67%** | 44% |

Encounter 1's profile after the change is encounter 3's profile before it, on
encounter 1's hp and damage. That is the gate, stated as a measurement.

### Hardness: deliberately NOT changed, and why

`BOSS.hp` 60,000 and `ENDLESS.bossHpStep` 0.15 are untouched:
`hp(n) = 60000 × (1 + 0.15 × (n−1))` → 60,000 · 69,000 · 78,000 · 87,000 ·
96,000 · 105,000. Damage: flat at every rung, and now asserted.

**The open hardness question, and it is a phone question.** The matched runs
show late fights measuring *shorter* than early ones — encounter 6 at 12.2s
against encounter 3 at 36.3s — because the player's `dmgMult` climbs 1.7 → 14.5
across the ladder (8.5x) while hp climbs 1.75x. If that holds in the hand it
starves the late rungs of the time their own 10-16s clocks need to appear, which
would flatten exactly the escalation this pass built.

It was left alone on purpose. The bot is a dps CEILING that never dies (see the
long note above `BOSS.hp`), fight length here is documented at 93% spread on an
identical build, and the one time an hp number was set from this harness it
shipped a 300,000-hp Vader that came back from the phone as "cannot even dent
it". **`ENDLESS.bossHpStep` is the lever if the handset agrees.** Nothing else
should move first.

### Traps this pass leaves behind

- **`bossLadder` and `bossMechScale` must stay the same length.** A rung past
  the end of the scale falls back to 1.0 silently; `smoke-vader` asserts the
  lengths match.
- **A mechanic in `_mechanics` with a zero interval never fires.** The flag list
  and the clocks are two different things and the old count-based test passed on
  a build where they disagreed. Assert the clock.
- **Every rung must name an id that exists in the registry**, or the medal
  prints `undefined` and the rung gains nothing. Asserted.
- **`enterBossRoom` in `smoke-vader` pins the free-running clocks after reading
  them.** Encounter 3 used to stop at DEFLECTION and now reaches AFTERIMAGES, so
  a clock coming due inside a staged 500ms window adds clones to a count on some
  runs and not others.
- **The rung-1 banner names no mechanic on purpose.** A medal reading
  "SUNDERING SLAM" on the introduction frames the baseline kit as an upgrade
  over a more basic Vader the player never met.
- **A rig staged at encounter 3 now gets a busier Vader than it asked for.**
  `smoke-deflect` and `smoke-vader` both stage there, and encounter 3 used to
  stop at DEFLECTION — it now also carries AFTERIMAGES and LIGHTS OUT. Three
  extra bodies and the lights going out inside a frame-by-frame measurement is
  noise those rigs never had to survive, so both now pin the clocks they are not
  testing. **`smoke-deflect`'s section 4c is separately load-sensitive and always
  was**: its two gesture-size / handover-timing checks failed identically on the
  pre-ladder baseline on the same box. See `tests/README.md`.

### The endless "soft lock" that wasn't (investigated, no production defect)

A P0 was raised: after Vader withdraws, the exit does not open and walking out
leaves the run in the same Vader sector. `smoke-endless` reproduced it standalone
on the pre-Deflection build too, so it was not the visual work.

**It is not in the game.** The completion contract was instrumented end to end —
`Boss.damage` → `retreat()` → `boss-wounded` → `_enemiesCleared` →
`_maybeCompleteRoom` → `_openDoor` → `doorZone` → `_transitionToNext` — following
the real production route (arena completes, Vader spawns from
`_onArenaCompleted`). It works: wound at t=64852, door at t=68336, walking it
took sector 10 → 11 and room `vader` → `detention`.

The bug was the instrument, in two compounding ways, both now fixed and both
written up in `tests/README.md`:

- it waited a flat 2500ms for a door that takes ~3500ms in this harness, so it
  was **reading the frame rate**, and it could not distinguish a late door from
  an absent one;
- the walk that follows was gated on that same early sample, so a late door
  meant **the walk never ran**, inventing a second failure.

It also never exercised the arena→boss hand-off at all, because it hand-spawned
Vader. It now completes the arena and lets the game spawn him.

**Two soft-locks were injected to prove the rebuilt checks discriminate** —
dropping `_enemiesCleared = true` from the `boss-wounded` handler, and latching
`_roomDoorOpened` in `_onArenaCompleted`'s boss branch. Both are caught now, and
the second was NOT caught before the staging was fixed. If you touch this
contract, re-run that injection rather than trusting a green file.

## 10h. LIGHTS OUT and SUPPRESSION — two mechanics that were not telling the truth

> **SUPPRESSION below is current and frozen. The LIGHTS OUT half is superseded
> by §10i on AESTHETICS ONLY** — its diagnosis of the original bug and its
> measurements are still the record of why the mechanic was invisible; its
> player-tracking pocket was rejected on handset and replaced.


The ladder in §10g passed handset review: Vader 1 reads as a complete fight,
2 is a clean escalation, 4 adds real state complexity, 6 is the climax, and
late fights survive long enough in a human's hands for their mechanics to
appear. **Do not re-open the ladder, the hp, the damage or the cadence.** Two
mechanics on it were separately found to be lying to the player.

### LIGHTS OUT darkened everything except the fight

The mechanic always worked: the clock fired, the banner went up, the overlay's
alpha genuinely reached 1, and `smoke-vader` genuinely asserted it. What it did
not do was make the room darker anywhere the player was looking.

`boss-blackout` reused the vignette authored for the **persistent DARKNESS room
modifier**. Measured on one frozen frame at full strength, that gradient:

| distance from screen centre | darkening |
|---|---|
| centre 200px — where the fight is | **0%** |
| 300px ring | 4.8% |
| left/right screen edge | 13.7% |
| top / bottom of viewport | ~31% |
| corners | ~40% |

Its clear core is 158px and its ramp does not reach 0.45 until radius 572,
which on a 720x1280 portrait screen exists only off-screen. That is *correct*
for what it was written for — an ambient state you have a whole room to notice.
As a 2.6s event it cannot announce itself. The two bottom corners, its darkest
region, are covered by the touch joysticks, which are HUD chrome above the
overlay.

**`DARKNESS.ambient` is frozen as it is** — the room modifier keeps its look.
The boss event now has its own gradient, `DARKNESS.blackout`, and its own
overlay object. Measured on the same frozen frame, by distance **from the
player**:

| r | 0 | 100 | 150 | 200 | 250 | 300 | 400 | whole viewport |
|---|---|---|---|---|---|---|---|---|
| darkening | 0% | 4.6% | 17.4% | 32.6% | 51.4% | 64.8% | 82.1% | **65%** |

Three things about it that are not obvious:

- **The pocket tracks the player, not the middle of the display.** The overlay
  is `scrollFactor(0)` in the HUD scene, and the game camera **clamps at the
  arena bounds** — push into a corner of a 1600px arena and the camera stops
  while the player keeps walking, up to ~270px horizontally and ~508px
  vertically off screen centre. Harmless under a 158px core and a gentle ramp;
  fatal under a 90px core that is at 0.66 by 300px. Measured on the pre-change
  build the player sat **410px off screen centre** in an ordinary probe.
- **`pad` is one number doing two jobs, deliberately.** It is both the overlay
  texture's margin per axis and the cap on how far the pocket may drift, so the
  two cannot disagree — move a screen-sized image and you expose an undarkened
  strip down one side. It is the pass's one new persistent allocation: a
  1080x1920 canvas texture, created once.
- **The onset is a flicker, not a fade.** A 420ms ease is how a room dims; a
  room that loses power stutters and goes. Three tween links on the one image.

### DISARM took something the player was not using

Probed on the real event path, before and after `boss-disarm`: primary fire
returned true and spawned a bolt, the super returned true, melee and dash were
untouched, and in the cluster case the held weapon sprite **did not change at
all**. It removed `player.secondary` — an optional, ammo-limited pickup — while
the pistol the player actually fights with is infinite and was never touched.
With no secondary equipped it returned on its first line: no pickup, and **not
even its own banner**. Secondaries auto-unequip at zero ammo, so that was not a
rare state. The handset reaction was "did it even disarm me?", which was the
correct reading.

### SUPPRESSION is what replaced it

**The internal id is still `disarm`** — the event, the `bossLadder` entry and
`_disarmEvery` all keep their names so the ladder's references stay valid. Do
not re-derive the old behaviour from the id. The player-facing mechanic is
`SUPPRESSED`: both Super activation paths refuse for `PLAYER.suppressMs`
(4000) and **nothing else changes**.

| | during SUPPRESSED |
|---|---|
| primary fire | **usable** |
| movement, dash, aiming | **usable** |
| ranged Super | blocked |
| Broken Wings | blocked |
| super / melee charge | **kept** — a blocked attempt spends nothing |
| secondary weapon | not required, not taken, not dropped |

Four things that are load-bearing:

- **Primary fire is untouched on purpose.** There is no baseline melee in this
  game — Broken Wings is itself a Super — so taking the gun would leave the
  player nothing to do but run in circles until it came back.
- **The gate sits above the charge check** in `tryFireSuper`. Refusing after
  `superCharge = 0` would delete the meter every time a suppressed button was
  pressed, which is the one thing the mechanic must not do.
- **The gate sits above the `inCombo` branch** in `tryMeleeCombo`. Casts 2 and
  3 of a Broken Wings chain skip the meter check, so a gate placed with the
  `meleeReady` test leaves a mid-chain loophole: get one cast off, stay
  suppressed, keep swinging free.
- **It is a delta-ticked countdown on the Player, not a `delayedCall`.** The
  Player object is REUSED across lives — the revive path in `GameScene` puts
  the same one back on its feet — so a callback would be holding a reference to
  a life that has already ended. A field cannot outlive a scene, cannot fire
  into a restarted run, and cannot stack: a repeat activation just rewrites the
  number, which is also the "refresh, never stack" rule.

The HUD **reflects** the rule and does not create it: both buttons take their
not-ready texture plus a locked tint and alpha, and a blocked press pulses
them red. Tint and alpha only — **never scale** — because a touch widget's
scale is the player's own setting from Pause → CONTROLS.

### Why the tests did not catch either one

Both were covered, and both tests asserted the system instead of the
experience. `smoke-vader` checked that `overlay.alpha` rose — true on a
vignette that darkens the playfield by 0% and on one that blacks out the room.
The DISARM checks tested that the secondary was gone, that the pickup landed
outside the 90px magnet, and that collecting it restored the ammo: every one a
fact about **the item**, not one about the player's verbs. And one of them,
"disarming an unarmed player drops nothing", **certified the silent no-op as
correct behaviour** — the test that should have caught the hole signed it off.

They now assert the gradient the fight happens in, and every player verb.
Seventeen of the new checks fail against `3025efd`.

### Traps this pass leaves behind

- **A tween CHAIN is not a tween, and `killTweensOf` does not reliably reach
  into one.** The blackout's flicker holds its handle and stops it explicitly.
- **This harness renders a frame every ~190ms under load** — longer than the
  whole onset — so no wall-clock threshold can tell a hard cut from a soft
  ease. Measured, an in-page `await setTimeout(16)` loop returned ONE sample
  for a 260ms window. The onset is sampled from a `postupdate` hook and
  asserted in FRAMES: the first frame showing any darkening is already near
  full for a cut and still climbing for an ease, which discriminates at any
  frame rate.
- **A photograph of a boss room needs his attack clocks silenced.** Half a
  dozen shots of LIGHTS OUT came back as a full-screen red hurt-flash because
  Vader was mid-charge. And the camera LERPS at 0.22, so a rig that teleports
  the player must `centerOn` too — otherwise the shot catches the player
  outside their own sight radius while the camera catches up.
- **`refreshSuper` still writes `img.setScale(1.18)` and tweens `scale: 1`** on
  the super button — the touch-widget scale trap from `CLAUDE.md`, pre-existing
  and deliberately left alone by this pass. It silently resets a resized button
  to 100%. Not reintroduced anywhere new; worth fixing under a HUD pass.

## 10i. LIGHTS OUT, again — the room loses power

**§10h's version is superseded on aesthetics only.** It was mechanically
correct — 65% of the viewport genuinely darkened, measured — and the handset
review confirmed the original invisibility bug was solved. It was rejected for
what it *looked like*:

> obvious circular visibility mask / flashlight radius / videogame vignette

rather than "the room lost power". A 90px clear core with a 0.88 rim following
the player is a flashlight, and no amount of tuning that gradient changes what
it is. The identity had to move off the player and onto the arena.

### The state, and where it lives

`LIGHTS OUT` is now a **temporary alternate art direction for the room**. The
transformation is multiplicative tints on `GameScene.roomLayer` — the group
that holds the backdrop image, the floor-decal RenderTexture, the walls, the
cover consoles and the props, and holds nothing else.

**That choice is the whole design.** Combat lives outside `roomLayer`, so the
saber, both bullet pools, the telegraphs, the Force effects, the returned super
orb and both silhouettes are exempt *by construction* rather than by an
exemption list. An exemption list drifts when someone adds a sixth effect; a
layer cannot. `smoke-vader` asserts exactly this — that none of those five
objects is inside the tinted group.

Strength comes from `_loClass`, tagged on each object at creation in
`loadRoom`, and resolved against `LIGHTSOUT` in `config.js`:

| class | what | why that strength |
|---|---|---|
| `floor` | backdrop + decal RT | ambient light dies hardest; the baked strip lights ARE the ceiling lighting |
| `wall` | wall tiles | near-black silhouette, still navigable |
| `prop` | shuttle, pod, gantry | machinery keeps a little of itself and its own glows |
| `console` | cover terminals | **the islands of remaining power** — blue screen, LEDs, lit keyboard |

The console is deliberately five times lighter than the floor. A uniform
darkening would score them the same and the emissive hierarchy the whole mode
depends on would be gone with nothing failing.

### Three traps this cost a round each to find

- **A LIGHTER FLOOR TINT TURNS THE ROOM RED.** The Vader chamber's base is
  already `#0a0a0d`; the only *coloured* thing baked into its floor is the
  crimson strip lights and the dais ring. Anything gentle enough to spare them
  leaves a maroon room — and crimson is the danger colour. The saber, the SABER
  THROW lane and every telegraph are red, and they have to be the only red in
  the frame. Measured and rejected at `floor: 0x191e2b`.
- **`_sectorTint` IS AMBIENT LIGHT, and it is additive.** The endless
  per-sector colour wash is an ADD-blended screen-locked rectangle at depth
  9000, up to 0.20 alpha. Additive light above every room object cannot be
  tinted away from below, so a dark arena that leaves it running is a dark
  arena with the lights still on — at sector 30 it was a solid olive wash over
  a room that was supposed to be black. It drops to 0.03 with the room and is
  restored exactly.
- **A `TweenChain`'s config has no `onUpdate` to hand down to its links.** Set
  it on the chain and the scalar animates while nothing ever reads it. It
  photographed as a fully lit room half a second into an *accepted* LIGHTS OUT.
  It goes on every link.

### The vignette is seasoning now

`DARKNESS.blackout` was rewritten from a 90px pocket to broad soft edge
darkening: clear to 300px, 0.027 at 360, 0.33 at the corner. Because it is
broad it **no longer tracks the player** — the pad, the clamp and the per-frame
recentre in `HUD._trackBlackout` are gone. The tight pocket needed tracking
because the game camera clamps at the arena bounds; a vignette that is 0.03 at
the screen's mid-edges cannot strand anybody.

Measured A/B on one frozen frame, sector 30, overlay at full:

| | centre | 200px | 300px | mid-edge | corners | **viewport** |
|---|---|---|---|---|---|---|
| darker | 79% | 87% | 87% | 74–87% | 72–88% | **81%** |

Near-uniform, which is the point: a bubble would show a large centre-to-corner
spread. Compare §10h's version, whose whole identity was that spread.

## 10j. LIGHTS OUT is ONE global arena state

**There were two producers and no owner.** The standalone `blackout` mechanic
runs a clock on `Boss` (`_blackoutEvery`); ECLIPSE rode `boss-afterimages` on a
second, independent one. Both emitted `boss-blackout`, and that handler
unconditionally raised the overlay and armed its own turn-off.

At encounter 6, after `bossMechScale` 0.82, those clocks are 13.1s and 10.7s —
a request roughly every 5.9 seconds against a 2.6s event. Measured on a real
75-second Vader 6 fight on `577761e`:

| | old | now |
|---|---|---|
| activations in 75s | **13** | 5 |
| per minute | 10.3 | 4.0 |
| shortest gap between events | **297ms** | 13,950ms |
| lights re-raised while already on | **3** | 0 |

The handset word for that was "spammed", and it was right.

`GameScene.requestLightsOut(source)` is now the only way in:

```
off ──accepted──► active ──(blackoutMs)──► cooldown ──(lightsReentryMs)──► off
                    ▲                                       │
                    └───────────── pending request ─────────┘
```

- **Cooldown is measured from the END of darkness** (`lightsReentryMs`, 14000).
  The guarantee is about the normal-fight gap, not a period the event eats.
- **One pending request maximum.** ECLIPSE displaces a pending standalone
  BLACKOUT; a standalone BLACKOUT can never displace a pending ECLIPSE, so it
  cannot starve it.
- **Nothing extends an active darkness.** One event, one bounded lifetime.
- `lightsReentryMs` is deliberately NOT scaled by `bossMechScale` — it is the
  floor that keeps the transformation dramatic, so tightening it at rung 6
  would undo the thing it was added for. Same reasoning as `reflectEveryMs`.

**ECLIPSE's clones go with the darkness, not with the clock.** Spawning them
and then being refused the darkness fires the composition's body without its
identity — three clones in a lit room, which is AFTERIMAGES wearing the wrong
banner. `boss-afterimages` on an `_eclipse` Vader now asks the owner and spawns
nothing itself; `_beginLightsOut('eclipse')` spawns them.

**The consequence, stated plainly:** at encounter 6 *every* accepted activation
in the measured run was ECLIPSE, and standalone LIGHTS OUT never won a slot.
Clone cadence there drops from ~10.7s to ~16.7s. That is a real softening of
AFTERIMAGES at rung 6 and it was the deliberate price of ECLIPSE always being
truthful. Rungs 2–5 have no eclipse flag and are completely unchanged.

## 10k. FORCE PULL + DEFLECTION is an APPROVED combination

Recorded from a Vader 6 handset fight so no future pass "fixes" it:

> DEFLECTION makes careless shooting dangerous because shots return; FORCE PULL
> compromises normal repositioning; the player must actively dash laterally and
> fight the pull geometry rather than hold movement or keep firing.

The player's death inside this composition was judged **fair and readable**.
**Do not add an exclusion rule between them**, do not add scheduler logic that
keeps them apart, and do not soften either because they overlap. The combined
question is intentionally difficult and it is now part of the high-tier combat
language.

## 10l. The saber is a light source — LIGHTS OUT only

**Handset verdict on 10i/10j: the structure was approved and the art direction
was not finished.** The room genuinely loses power; nothing in it starts
*behaving* like a light. Vader reads as a black body holding a bright red line.
The arena cannot carry the rest of that yet — it has four consoles and one prop
— and that is the map overhaul's problem. The saber is independent of it.

**Architecture.** Two ADD-blended `Graphics` owned by `Boss`, the same technique
the held-super orb already uses. No shader, no post-processing, no light engine.

| layer | object | depth | what it is |
|---|---|---|---|
| 1 core | `weaponSprite` | `y ± 1` | the approved blade. **Unchanged.** |
| 2 tight bloom | `_saberBloom` | `blade − 0.01` | two capsules barely wider than the blade; makes it incandescent rather than outlined |
| 3 broad spill | `_saberHalo` | `boss.y + 0.5` | six capsules, widest faintest; reaches 2.9 half-thicknesses BACK past the emitter |
| 4 consoles | `_consoleGlow` | 3 | bounded prototype, blue, one Graphics for the room |

Layer 3 sits **above his body on purpose**: light leaves an emitter in every
direction, so it washes over his hand and near shoulder and his silhouette comes
back from the weapon's own light. That is the whole answer to "black body
holding a red line", and it is deliberately *not* a rim light drawn on him —
the brief forbade one and a rim light would survive the blade being thrown away.

**Driver.** `GameScene._darkMix.v`, the arena's own power-failure scalar. It
enters on the 140ms onset stutter and leaves on the 420ms restoration swell and
cannot drift out of phase with the event it belongs to. In normal light it is 0
and neither layer is drawn — the approved saber is untouched.

**Measured, one frozen frame at endless sector 30** (`docs/evidence/saber-glow/`,
matched A/B by hiding the two layers):

| region | Δ luminance | Δ red excess |
|---|---|---|
| the blade | +9.4 | +20.7 |
| darkness immediately around it | +4.0 | +8.8 |
| the wide neighbourhood | +1.3 | +2.9 |
| Vader's own body | +0.3 | +0.8 |
| far corner of the room | **0.00** | **0.00** |
| whole viewport | +0.28 | +0.6 |

The far corner reading exactly zero is the load-bearing one: it is a **local**
light, not a global exposure change, and it does not blow the frame out.

**Two things that cost a round each, both in `CLAUDE.md` as traps.** It runs on
`postupdate`, not `preUpdate`, because a TWEENED pose is a frame stale before
the tween manager steps and SABER THROW spins the blade ~25°/frame. And the
spill's capsules are alpha-ramped rather than even, because an even stack puts
the outermost rim on screen at full step strength and it photographs as a
legible ellipse around the blade.

**Afterimages are unchanged and were not touched.** Clones already carry
`weaponSprite.setVisible(false)` — they have no saber, so they get no glow, by
the contract that was already there. This does not create a new identification
rule; it strengthens an existing one, and the approved signals (threat ring, hp
bar, surviving a hit) are all still what they were.

## 10m. Future arenas are authored in TWO states

**Design doctrine for the environment/map overhaul. IMPLEMENTED for exactly one
arena — see §10n. Everything below is the doctrine; §10n is the proof.**

A polished arena should be authored as two compositions, not one composition
plus a filter:

1. **normal ambient power** — what the room looks like with the lights on;
2. **emergency power** — what is still lit when ambient light dies.

Arena art identifies which elements stay alive in state 2: console screens,
LEDs, machinery indicators, emergency strips, powered signage, door controls,
reactor elements, alarm lamps. LIGHTS OUT should *reveal that second
composition* rather than merely darken the first.

---

## 10n. THE ARENA PILOT — the Vader chamber, in two lighting states

**Status: SHIPPED AND AWAITING HANDSET REVIEW. Not frozen.** One arena only.
Nothing here has been propagated to the other three rooms and nothing should be
until the human has played it.

### Which arena

`ROOMS[3]`, `id: 'vader'`, VADER'S CHAMBER — 1600×1600, `src/data/rooms.js`.
Chosen because it is the room that already had to carry two lighting states,
and because the frozen Vader is the readability benchmark the new art has to
sit underneath.

### What was wrong with it — from the baseline evidence, not from memory

`docs/evidence/arena-pilot/before/`:

- **No large forms.** A flat hex deck edge to edge. The eye had nowhere to go
  and the room read as a texture the fight happened on top of, not as a place.
- **The strip lights were CRIMSON and full-width.** Four 1600px red lines
  across the world at `stripEvery: 520`. That is the danger colour spent on
  décor, in a room where the saber, the SABER THROW lane and every telegraph
  are red and are supposed to be the only red in frame.
- **Nothing was grounded.** The pod and the four consoles sat on the deck with
  no contact shadow and floated.
- **The perimeter was `bare`** — severe by emptiness, which photographs as
  unfinished. At the corners the band was a dark strip with one red line on it.
- **Emergency power had nothing to reveal.** The room went black and the saber
  carried the entire read.

### The three pieces

**1. Baked architecture — `drawArchitecture` in `pixelArt.js`.**
A vocabulary of floor forms painted into the backdrop canvas, driven by
`spec.floor.architecture`:

| tier | primitives |
|---|---|
| LARGE | `region`, `dais` |
| MEDIUM | `trench`, `rib`, `plate`, `inset`, `doorframe` |
| SMALL | `vent`, and `ground` (contact shadows) |

Drawn in list order, so small never lands under large. **Everything in the
vocabulary is FLAT or RECESSED and that is a hard constraint, not a style**: the
backdrop is one image, it can never enter `this.walls`, so nav, LOS and bullet
collision cannot see it — which means a primitive that drew a tall solid mass on
the open floor would be promising cover the room does not have. Machinery lives
in the perimeter band, where the world bounds already are.

Costs one canvas pass at room load and **zero objects and zero draw calls
afterwards**.

**2. Perimeter style `'chamber'`.**
A 320px rhythm of pilaster / recessed bay / machinery block, three values deep.
`bare` was severe by being empty; this is severe by repetition. Relief is kept
SHALLOW on purpose — the world bounds sit at the *outside* of this band, so the
player can stand on it (pre-existing, unchanged), and a wall that read as a tall
solid mass here would be lying about a collision.

**3. `src/systems/EnvLight.js` — the authored emissive layer.**
The real new system, and the answer to "emitters must feel like they emit".

- **Outside `roomLayer`, by design.** That group is the LIGHTS OUT tint's
  subject. A light inside it gets multiplied toward black, which is precisely
  what makes a baked-in screen stop being a light when the power fails.
- **Every source is EMITTER + SPILL, and the spill is shaped like the emitter.**
  `screen` → soft box biased downward; `strip` → long thin halo on the short
  axis only; `led` → compact dot and nothing more; `core` → the one kind where a
  radial pool is the truth.
- **Two independent intensities per source**, `normal` and `emergency`. The
  amber wall strips are `normal: 0` — dead while the chamber has power, alive
  only once the bus drops. **That is what makes state 2 a composition rather than
  a dimmer**, and `smoke-arena` fails if no source has that property.
- **Driven by one scalar**, `GameScene._applyDarkMix`'s `v`. The ambient
  collapses and the authored sources come up on the same clock.

**WHY TEXTURES, NOT GRAPHICS.** The first build drew each spill as a stack of
expanding filled rects with a ramped alpha — the saber halo's own construction,
which works at blade scale. At environment scale it failed: five concentric
rectangles over a 150px wash are five visible bands, and a wall screen
photographed as a television in a box. More steps would not have fixed it; a
stack of hard-edged shapes has edges. The falloff is baked into two 128×128
per-pixel textures instead. The box texture is **separable** (alpha = f(x)·f(y)),
which is what lets one square stretch to a 40×300 strip without the corners
going wrong. Consequence: `setPower` is N alpha writes and **nothing is
re-rasterised**.

### The placeholder

`LIGHTSOUT.consoleGlowAlpha` / `consoleGlowColor` / `consoleGlowRadius` and
`GameScene._drawConsoleGlow` are **GONE**, not retained beside their
replacement. Three structural problems:

- it existed *only in the dark*, so it was a blackout effect rather than a
  property of a powered object — a console is powered when the lights are on too;
- a radial pool is the wrong shape for a monitor, and every source got the same
  circle regardless of what it was;
- it could only ever find the four cover consoles.

`smoke-arena` fails if any of the three config keys or the method come back.

### What the pilot did NOT change, and one number it deliberately put back

`LIGHTSOUT.floor` / `.wall` / `.prop` / `.console` are **unchanged**. They were
raised during the pass (floor `0x12151f` → `0x2e3648`) and it does make the
dais, the nave and the wall bays readable as silhouettes in the dark — the
maroon trap that originally pinned them is genuinely gone, because the pilot
deck has no red in it at all.

They were **put back** because they came out of a handset verdict, `smoke-vader`
freezes them, and making architecture legible in the dark is exactly how
emergency power quietly becomes "the normal room, dimmer". If the handset review
says the chamber goes too black, **this is the number to move**, and
`docs/evidence/arena-pilot/ambient-ab/` is the matched pair at both settings.

### The readability rules the pilot holds itself to

- **Environment light draws at depth 3** (`ENV_LIGHT_DEPTH`), above the floor
  decals and below the actor band. It therefore *cannot* draw over a bullet, a
  telegraph, the saber or an actor. The gate is a depth constant, not taste.
  The polish pass added ONE exemption with its own proof — see §10o.
- **Nothing emissive stands on the fighting floor.** Every source is on the
  perimeter, on a cover console, or on the hero machine in the west aisle.
- **No red in the environment.** Screens are cyan, machinery cores and emergency
  strips are amber, thresholds are cool white, deck paint is steel.
- **No filled circle or ring on the deck.** The pilot briefly had a steel ring
  painted around the dais; it photographed as a thin bright circle centred on
  the boss, which is the shape and placement of a circle telegraph. The raised
  octagon draws that boundary in geometry instead.
- **The central floor stays calm.** Density is pushed to the aisles, the wall
  and the perimeter. Two structural ribs cross the deck and that is all.

### Performance

| | |
|---|---|
| new persistent objects | 48 ADD-blended Images (24 sources × emitter + spill), one room |
| new textures | 3, shared process-wide: two 128×128 RGBA falloffs + a 4×4 emitter face, ≈128KB total |
| new Graphics objects | 0 (the placeholder's one Graphics was removed) |
| per-frame work | **none** |
| at room creation | one extra canvas pass over the backdrop (architecture + grounding), and 48 image constructions |
| at LIGHTS OUT transitions | 48 alpha writes per changed scalar, guarded at 0.004; nothing is re-rasterised |

The backdrop texture itself is the same size it always was — the architecture is
painted into the canvas that already existed.

### How to actually look at it

**DEBUG → LOAD VADER CHAMBER → DEBUG → SPAWN VADER.** (Pause → DEBUG each time;
both buttons close the panel on purpose.)

`SPAWN VADER` alone **deliberately does not change rooms** — its contract is
"put Vader 340px from where I am standing", which is the right tool for looking
at his moves wherever you are. But a fresh endless run starts in the hangar and
the chamber is not reached until **sector 5**, so pressing it on its own shows
Vader in the old hangar art. That cost a live verification round.
`LOAD VADER CHAMBER` loads the room and stops; it never spawns a boss.

Naturally: sector 1 hangar → 2 corridor → 3 detention → 4 hangar → **5 VADER'S
CHAMBER**. That routing is unchanged by the debug button.

### Evidence

- `docs/evidence/arena-pilot/before/` — baseline, 23 frames
- `docs/evidence/arena-pilot/after/` — matched, same camera stations. **This is
  now also the BEFORE of the polish pass** (§10o), because it is the build the
  handset verdict was given on.
- `docs/evidence/arena-pilot/polish-after/` — the same stations after §10o
- `docs/evidence/arena-pilot/ambient-ab/` — the one open question above

The stations are `centre`, `dais-north`, `south-gate`, `corner-nw`,
`corner-se`, `edge-west`, `console-ne` in both states, plus saber / bolt /
telegraph combat frames in both states, the outage transition, ECLIPSE, and one
frame with the endless sector wash left on. Re-shoot with
`node tests/shot-arena-pilot.mjs <tag>`.

**The endless `_sectorTint` is not the arena.** It is an ADD-blended
screen-locked rectangle at depth 9000 up to 0.20 alpha, and at sector 30 it puts
a solid olive film over every pixel. The station shots turn it off so they
photograph the room; `normal-sector-wash` keeps it so the sheet is not lying.

### What protects it

`tests/smoke-arena.mjs`. Eight groups: gameplay geometry frozen as literals,
nothing painted became a physics body, the emissive layer is outside `roomLayer`
and has no bodies and is entirely ADD at one depth, the power state restores
exactly (through `_restoreArenaTints` *and* `_clearLightsOut`), nothing leaks
across three room loads, the placeholder is gone not duplicated, the darkness
clocks and owner are untouched, and the frozen saber glow constants are
untouched. **A/B'd against `1b837d0`: 13 checks fail on the old build and the
geometry / saber / clock checks pass on it, which is what makes them worth
having.**

## 10o. THE ARENA PILOT, POLISH PASS — the hero machine

**Handset review of §10n passed the pilot** and asked for one bounded polish
pass before anyone decides whether this visual language scales. What passed:
the large/medium/small hierarchy, combat readability, the calm centre, the
trench frequency, LIGHTS OUT gameplay, the saber's integration, and the fact
that the room now reads as an interior. What did not: the big round prop looked
placeholder-like, some lights read as bright objects rather than as machinery,
the room had no hero landmark, and the perimeter read as procedurally repeated.

This section is the record of that pass. **It is still a pilot. Nothing here is
frozen and none of it has been propagated to the other three arenas.**

### The hero machine

`paintMeditationPod` in `pixelArt.js` — the chamber's one prop, at (340, 740),
bottom-centre origin, 352×328, so it occupies world x 164..516, y 412..740 with
its housing centre at world (340, 572). **Position, footprint and the 220×120
body are unchanged**; every number above is derived from the sprite at load, and
the evidence rig's camera stations are derived from them too.

Three decisions carry it:

1. **The interior is rectilinear.** Concentric rings inside a circle with radial
   spokes across them is a *dial*, which is where a large round object lands by
   default and is a different flavour of the same "circular UI widget" problem.
   So the circle is only the HOUSING. What sits in its well is a rectangular
   plant block: two overlapping plates, a recessed maintenance hatch with catch
   bolts on the west one, a control bank on the east one.
2. **The seams are uneven.** Five radial seams across the housing ring at
   irregular bearings, not six at 60°, and the widest unbroken plate is
   deliberate — an unbroken face is what makes the broken ones read as joins.
   Three mounting brackets straddle the rim onto the deck at bearings that are
   also not evenly spaced.
3. **Nothing bright is painted on.** The old lid carried one large illustrative
   crescent, which could only ever be an illustration: it lived in a texture
   that LIGHTS OUT multiplies toward black. Every emissive is in the two ADD
   faces below instead.

Material hierarchy: a new `PAL.chMachDark` (`#101319`) is the housing body, with
`chMach` as a narrow twelve-row cap on its north face and one-pixel rims — a
joint, not a highlight. The well is `chSink` with a **lit south inner wall**
(light comes from the north in this game, so a recess catches it on the far
side; inverted, a hole reads as a dome). The first build filled the whole
northern half with the lit tone and the machine photographed as a pale grey
donut, *lighter than the deck it stands on*, which is the opposite of a heavy
object.

**The control bank replaces the red mark.** The old centre was a red horizontal
bar over a red vertical one — literally a lowercase "i", and it read as a HUD
icon. It is now an inset panel with four pieces of believable machine
information and nothing decorative: a dark-glass status display with three data
lines, a recessed two-by-four button cluster, a six-tick segmented readout, and
a lamp row. Two lamps are `chVeridian`; **one logical pixel is `chWarn`**, and
that fault lamp is the only red anywhere in the environment.

### Its light, and why it is allowed above depth 3

Two textures, `prop-pod-glow` and `prop-pod-emer`, painted with the prop in
`PreloadScene` so they can never drift out of registration with it. They reach
the scene through a new `EnvLight` kind, `face`: an ADD Image of an authored
texture, positioned and depth-derived from the live prop in `loadRoom` at
`img.depth + 1`.

**Why a face leaves `ENV_LIGHT_DEPTH`.** The rest of the layer sits at depth 3
so environment light can never draw over combat. A 352×328 opaque prop breaks
that arrangement in the other direction: at depth 3 a source on the prop's face
is drawn entirely *underneath* the object it is lighting, which is the same trap
that made the cover-console wash need a `reach` bigger than the console sprite.
The escape is bounded rather than open: **a face's rectangle is its prop's
rectangle, so the only pixels it can cover are pixels the prop is already
covering opaquely.** Anything a face could hide, the prop hid first.
`smoke-arena` measures that containment against the live prop's bounds rather
than trusting the comment.

The split is by **power state**, not by shape:

| | `prop-pod-glow` | `prop-pod-emer` |
|---|---|---|
| normal power | 0.55 | **0** |
| emergency | 1.00 | 0.95 |
| carries | cyan status display + its wash, two nominal lamps, three cyan tube segments | two amber tube segments, the live readout, the fault lamp |

That is the whole of §6 of the brief: at normal power the machine belongs to the
room; when the bus drops, its material body recedes with everything else and a
set of fixtures that **were not lit a second earlier** comes up.

**Emitter and spill, in two places.** The bright part and its local wash are
painted together in the face texture, in the prop's own space, because that is
the only place a spill can follow this geometry. What goes in the room's own
emissive list is the part of the light that lands on the **deck**: two `strip`
sources at the two arcs' bearings, just outside the housing rim where the prop
texture is transparent, rotated to each arc's tangent. Both carry
**`emitter: false`** — a spill with no source of its own, which is a thing
`EnvLight` did not previously allow and which has exactly one legitimate use.
Left on, the strip's crisp `TEX_FLAT` bar photographed as a second bright object
lying on the floor beside the machine.

### Why none of it reads as a telegraph

**The arcs are segmented.** Three short cyan tubes and two amber ones, cut as
grooves in the material and lit from inside, spanning about 84° of cyan and 56°
of amber on opposite rims — **under 40% of the circumference, in five pieces, at
two colours neither of which is red.** A single continuous lit arc was tried
first and is recorded here as rejected twice over: on the upper-left of a big
circle it re-created the exact illustrative crescent this pass exists to remove,
and a long unbroken arc on a large round object is where a ring starts reading
as a capture zone. Broken segments read as fixtures.

### Room asymmetry

`drawPerimeter`'s `chamber` style now gives each side a **job**, using the same
bay vocabulary at different densities plus a phase offset (0 / 124 / 208 / 62)
so no two adjacent walls resolve their rhythm at the same distance from a
corner:

| side | job | what it does |
|---|---|---|
| north | ceremonial | plain heavy header, **no ribs and no vents** — this wall is behind Vader and should be the quietest thing in that frame |
| west | service | densest: two pipe runs across each bay, a second vent stack, extra louvres |
| east | control | machinery block on **alternate** bays only; the others are shallow terminal recesses with one trim line |
| south | threshold | base rhythm plus a deep portal jamb on every second bay, so the entrance end reads as a row of doors |

The hero machine is on the **west**, not the north, because §4 of the brief
froze its position. So the room's landmark logic is: north is Vader's ground and
the dais, west is the machine and the service language, east is the control
side and is deliberately emptier, south is the way in.

### Medium-form enrichment

Seven baked items, all in the side aisles, all outboard of the service trenches
at x=512 and x=1048, **none on the nave**: a service apron south of the hero
machine (one plate, two recessed slots, a vent), one vertical brace in the
north-west, and a sparser control bay opposite (one plate, one narrow cabinet).
The asymmetry argument again — the west group is a machine being serviced, the
east group is emptier on purpose.

Two existing sources were promoted to LIGHTS OUT landmarks rather than new ones
added: the north-west door-control screen (emergency 0.62 → **0.88**, wider,
longer reach) and the south-east terminal core (0.40 → **0.72**). Their normal-
power figures barely move — **a landmark is something the dark reveals, not
something that shouts.**

### Performance

| | |
|---|---|
| new persistent objects | **+6** ADD Images (48 → 54): 2 prop faces, 2 spill-only strips, 1 new LED × 2 |
| new shared glow textures | **0** — still the same three, ≈128KB process-wide |
| new prop textures | 2 × 352×328 RGBA ≈ **924KB**, resident for the process |
| new baked primitives | 7 architecture items, plus a few `fillRect`s per perimeter bay |
| new Graphics objects | 0 |
| per-frame work | **none** |
| at LIGHTS OUT transitions | 54 alpha writes per changed scalar instead of 48; nothing re-rasterised |

The 924KB is the pass's real cost and it buys one thing: the faces are painted
on the prop's own 88×82 canvas, so their registration with it is structural
rather than arithmetic. Cropping them to their lit region would recover most of
it and would put a hand-computed origin offset between the light and the object
it belongs to. That is the trade, and it is the obvious saving if a phone ever
complains.

### Known remaining limitations — what still looks cheap

- **The cover consoles are still the old art.** Their emissive behaviour is
  fixed; the 28×28 sprite underneath is not, and next to the hero machine it now
  looks like what it is. A console redesign was explicitly out of scope.
- **The housing's lower half is uniform.** The north cap, the well wall and the
  brackets carry the volume read; below the equator the ring is one value.
- **The circle's edge is chunky** at scale 4. Consistent with the game's idiom,
  but it is the first thing you see at phone scale.
- **The endless sector wash still lifts the room** at high sectors (measured at
  sector 30: the graphite ladder compresses and the deck goes blue-grey). The
  machine stays readable and its cyan/amber survive, so it was **not** treated
  as a blocker — see §17 of the brief. It remains an open question for whoever
  owns endless colour grading, not for this pass.
- **`LIGHTSOUT.floor`/`.wall`/`.prop`/`.console` are still the handset's
  numbers** — unchanged again in this pass, for the reasons in §10n.

### Evidence

- `docs/evidence/arena-pilot/hero-before/` and `hero-after/` — 22 matched frames
  each, dedicated to the machine: `hero-close`, `hero-mid`, `room-wide`, a
  three-frame camera pan past it, and Vader / SABER THROW / bolts / telegraph
  beside it, all in both power states, plus both sector-wash frames.
  Re-shoot with `node tests/shot-hero-machine.mjs <tag>`.
- `docs/evidence/arena-pilot/polish-after/` — the §10n station sheet re-shot.
- `docs/evidence/arena-pilot/after/` is the BEFORE for the wide stations.

### What protects it

`smoke-arena.mjs` gained four groups on top of §10n's eight:

- **Face containment.** Two faces exist, each sits directly on top of a
  `prop-pod` at that prop's depth + 1, is ADD-blended, and its bounds are inside
  the prop's bounds. This is what makes the depth-3 exemption safe.
- **The other three arenas opt out.** Each non-boss room is loaded for real and
  must show zero emissive parts, zero additive environment objects, no
  `emissives`, no `floor.grounded`, no `architecture`, no prop `faces`, and not
  the `chamber` perimeter style. A shared painter that quietly defaults to on is
  exactly how one arena's language becomes four.
- **The machine has two states.** One face must be dead at normal power with a
  real emergency figure, and one must be lit at normal power.
- **No red in the environment.** Every authored source colour is channel-tested.
  **Amber is not red** — the first version of this check failed the emergency
  strips, which are the room's most deliberate colour. The separator is how far
  green falls: amber holds it near two thirds of red, danger red drops it under
  a third. The check self-tests against three known reds and three known
  non-reds in the same run, so a threshold that stops discriminating fails
  loudly instead of passing everything.

**Not a test, deliberately: the other three rooms' backdrops were proved
identical by PIXEL HASH, not by reading the diff.** `paintBackdrop`'s panel and
scorch passes call `Math.random`, so the composite cannot be hashed as-is; with
`Math.random` pinned to an LCG for the probe the hashes are stable across runs
and the A/B against `e2f56b3` is exact:

```
hangar     e178a7ff -> e178a7ff   identical
corridor   694185ac -> 694185ac   identical
detention  5f617db1 -> 5f617db1   identical
vader      a3df44ea -> 36b6b6b0   changed, intended
prop-pod   ccad2935 -> 2f2611a5   changed, intended
```

That stayed out of the suite on purpose: baking those hashes in would freeze the
other three arenas' art, and the point is that they are *unstyled*, not that
they are finished. The spec-field opt-out check above catches propagation
without holding anyone's future hangar pass hostage.

## 10p. THE ARENA PILOT, SHAPE PASS — facets, and a reusable console kit

**The pilot itself is settled.** Two handset reviews have now passed the
composition, the large/medium/small hierarchy, the room asymmetry, the calm
central floor, the trenches, the palette, the LIGHTS OUT darkness, the
emergency-power architecture, the saber emissive and combat readability. This
pass answers the last two things review named, and nothing else: the hero
machine's outer silhouette, and the console art the upgraded room exposed.

### The diagnosis, and why it is NOT a filtering problem

The hero prop read chunkier, softer and blurrier in motion than the walls, the
trenches, the consoles and Vader standing beside it. The tempting fix — a
smoother, higher-resolution, antialiased circle — is the wrong one twice over:
it would produce one unusually soft asset inside a deliberately pixelated game,
and it would not address the actual cause.

**The cause is that a large mathematical circle is the one form CRIX's
vocabulary cannot say.** Everything else in this game is hard surface: crisp
horizontals, crisp verticals, exact 45-degree cuts, layered plates. A circle's
edge lands somewhere different against the grid at every bearing, so its stair
pattern has no period, and a big one reads as a low-resolution approximation of
something else. Worse, a curved housing has to smear a light gradient around
itself, and a smeared gradient at this cadence is exactly what "blurry" meant.

The renderer was checked and left alone: `main.js` is already
`pixelArt: true, antialias: false, roundPixels: false`, which is correct — the
last of those is why camera motion glides instead of juddering. Nothing about
the prop was being softened by the engine.

### THE MACHINERY SHAPE DOCTRINE

> A large "round" industrial object should be built as a FACETED ANGULAR OUTER
> HOUSING containing SMALLER ROUNDED FORMS, whenever a big smooth pixel curve
> would clash with the rest of the game's hard-surface language.

This is not a ban on circles. Small circles and rings still render cleanly and
stay valid — the hero machine's own well is still a circle at r=25, and keeping
it is the point: angular housing → round cavity → rectangular equipment is a
better object than any one of those three alone.

### Twelve facets, not sixteen — and that was measured

`POD_SHELL` is twelve vertices, clockwise, in the 88x82 canvas. Every edge is
H, V, 1:1, 2:1 or 1:2, so every edge has an exact periodic stair cadence. No two
runs are the same length: four flats at four different widths (north 26, east
26, south 42, west 34), four unequal diagonals, one deliberately tiny two-step
bevel at the lower-left, and one long 45-degree cut up the north-west.

A SIXTEEN-FACET CANDIDATE WAS BUILT AND PHOTOGRAPHED at identical camera
stations, and is not in the tree. At handset scale its extra four planes are
about six pixels each, which is below the size at which a plane reads as a
plane: the silhouette drifted back toward a circle and took the crispness with
it, and its fixtures went back to reading as curved arcs.
`docs/evidence/arena-pilot/hero-shape/` is the matched pair.

### Three things the faceted shell cost a round each

- **A FACET NEEDS ITS OWN VALUE, NOT ITS OWN RIM.** The first build varied only
  the one-pixel edge treatment per plane and photographed as the same mushy
  ring. The read comes from filling each plane at a different tone: four
  values, north-lit, `ny > 0.85` lit / `> 0.35` mid / sides body / `< -0.35`
  dark. The mid tone (`PAL.chMachMid`) exists for this and nothing else. The
  lit tone stays rationed to the one 26px north flat, because a shell lit over
  half its area comes out lighter than the deck it stands on.
- **FILL BY NEAREST FACET, NOT BY WALKING EACH EDGE INWARD.** Walking an edge
  and stepping along its normal leaves holes on every diagonal — the plane
  bands, the fixture grooves and the brackets all came out as CHECKERBOARDS.
  `facetPoly().nearest(x, y)` answers "which plane owns this pixel" by
  perpendicular distance to each segment; it also gives clean straight mitres
  where two planes meet.
- **WALK A FACET AT 3x THE PIXEL RATE.** A 2:1 edge advances half a pixel per
  step on its minor axis, so a one-step-per-dominant-axis-pixel walk rounds two
  steps onto one pixel and skips the one between. `edge.steps` is
  `ceil(length * 3)` and every walk uses it. This is the same bug as the point
  above wearing different clothes, and it appeared three separate times.

### The fixtures follow the facets

`POD_CYAN` and `POD_AMBER` are `[edge index, t start, t end]` — facet
coordinates, read by the material painter (which cuts the groove) and by both
emissive faces (which light it), so a tube and its light cannot drift apart.
Three cyan on the upper-left planes, two amber on the lower-right ones,
different lengths, with gaps: together well under half the perimeter, on two
opposite arcs, in two colours. A continuous lit circumference on a large round
object is gameplay language — capture zone, boss radius, objective ring — and
that is the whole reason these are broken up and were broken up before.

**LOCAL CONTAMINATION IS A SECOND, WIDER, MUCH FAINTER BEAM.** Review found the
tubes read and the deck spill read, and the armour immediately around a fixture
caught almost nothing. Each fixture is now drawn twice: a tight core in the
groove at inset 3.5, and a beam four times as wide at 28% of the strength
pushed 5px INWARD along that facet's own normal, onto the plate behind it. That
second pass is what makes the light look embedded in the machine. It is
deliberately spent on the machine's own surface and NOT on a bigger floor halo,
which is the cheap way to fake the same thing and the thing that would start
competing with combat.

### The console kit

Three archetypes, one vocabulary, in `pixelArt.js`, with their emitter contract
in `src/data/consoleKit.js`:

| | archetype | for | in the pilot |
|---|---|---|---|
| A | `ch-con-ped-a` / `-b` | freestanding room console | 3 of the 4 cover pillars |
| B | `ch-con-wall` | doors, access points, wall status | **not placed** |
| C | `ch-con-heavy` | machinery rooms, boss chambers | the south-west pillar |

**VARIATION COMES FROM THE FACE, NOT THE SILHOUETTE.** Screen layout, button
arrangement, status lamps, one panel insert. Two consoles of the same archetype
must be recognisably the same product; that is the difference between a kit and
a pile. `conChassis`, `conScreen`, `conLines` and `conKeys` are shared by all
three, so the family resemblance is structural.

**EVERY ARCHETYPE IS 28x28 LOGICAL AT SCALE 4, exactly like the `bush` it
replaces, and that is a collision contract rather than a style rule.** Cover
bodies are frozen at 70x70 and feed the nav grid, the LOS rects and bullet
collision. A heavier console that was also physically wider would be art
promising cover the room does not have — the same trap as painting a solid mass
into the floor backdrop. Archetype C reads heavier through mass, value and
density inside the same footprint.

**ARCHETYPE B IS NOT PLACED.** The chamber's wall bays are painted by the
perimeter pass and its composition is frozen this round; adding wall panel
sprites would be adding environment decoration, which this pass is explicitly
not allowed to do. The archetype exists and `shot-console-kit.mjs` drops one in
FOR THE PHOTOGRAPH ONLY so the vocabulary can be judged whole.

**OPT-IN BY NAME, exactly like `emissives`.** A cover entry may carry a `tex`
and a spec may carry a `coverTex`; a spec that says neither gets `bush`. The kit
textures are painted for every room because textures are global and cheap, and
only a room that asks for an archetype receives one. That is what keeps this
one arena.

**THE CONSOLE'S LIGHT IS DERIVED FROM ITS ART.** `CONSOLE_KIT` declares each
luminous region in the sprite's own logical pixels — the same numbers the
painter used — and `loadRoom` converts them against the console's real
placement. A hand-written screen coordinate is one edit away from glowing where
a console used to be.

**NO RED SOURCES.** Each archetype paints a single-pixel fault lamp into its
texture; none is declared as light. Red is combat language, and a red LIGHT in
the environment is a different claim from a red pixel of hardware.

**RESTRAINT IN THE DARK.** Exactly one region in the kit — the heavy console's
secondary display — is dead at normal power and comes up on the emergency bus.
Nominal lamps do not get louder in the dark at all: a lamp that says "fine" has
no reason to shout, and every LED coming on is what makes a blackout read as a
light show.

### Placement, and one thing the room taught

The heavy console started on the NORTH-WEST pillar, because that is the one
standing with the hero machine. Photographed, it is half covered by the pod's
sprite: the prop sorts at depth 740 and the console at y+56 = 496. It moved to
the south-west pillar — still the room's technical side, and somewhere the
player can see it. **Positions, count and collision did not change**; only which
texture stands on each.

### Performance

| | |
|---|---|
| new persistent objects | +12 ADD Images (envParts 54 -> 66) |
| new shared glow textures | 0 |
| new console textures | 4 x 112x112 RGBA ~= 196KB |
| hero texture memory | unchanged — same 88x82 canvas, same three textures |
| new baked primitives | 0 (the shell replaced the circle in place) |
| per-frame work | none |
| LIGHTS OUT transition | 66 alpha writes per changed scalar instead of 54 |

The faceted shell costs slightly MORE work at paint time than `c.circle` — the
nearest-facet fill is O(pixels x facets) — and exactly nothing at runtime. It is
one canvas pass at preload.

Measured back-to-back on an idle container with the same probe, this build
against `09c485e` (headless, so the absolutes are the container, not a phone —
only the deltas mean anything):

| ms | before | after | after, 2nd run |
|---|---|---|---|
| frame median, normal | 65.2 | 66.9 | 67.3 |
| frame p95, normal | 90.2 | 76.5 | 80.7 |
| frame median, dark | 75.7 | 76.8 | 77.3 |
| frame p95, dark | 100.0 | 102.4 | 99.6 |
| room load | 62.3 | 57.5 | 50.8 |
| `setPower` | 0.1 | 0.1 | 0.2 |
| display list | 88 | 100 | 100 |

Flat within run-to-run noise. The normal p95 came out BETTER after, twice, which
is how you know the spread is the container and not the change.

### Known remaining limitations — what still looks cheap

- **The pedestal's top face is nearly featureless.** Two vent slots and a lit
  near edge; from directly above it is a grey lid.
- **Archetype B is unproven in situ.** It has been photographed standing on the
  deck, which is not where a wall panel goes.
- **The shell's south half is still the quiet half.** The service plate breaks
  the west side; below the well it is one plane and one plinth.
- **Only one console variant axis is used.** The kit supports screen, keys,
  lamps and a panel insert; the pilot spends two variants and stops.
- **The hero's three emissive textures are still ~924KB of mostly-transparent
  canvas.** Unchanged from 10o, and still the deliberate trade for structural
  registration.
- **`LIGHTSOUT.floor/.wall/.prop/.console` are still the handset's numbers.**
  Untouched again.

### Evidence

| | |
|---|---|
| shape candidates | `hero-shape/shape-12/` vs `hero-shape/shape-16/`, plus `compare-close.png` and `compare-lightsout.png` |
| hero machine, final | `shape-after/` (22 frames, matched station-for-station with `hero-after/`, which is now this pass's BEFORE) |
| console kit | `console-before/` vs `console-after/` (14 frames each, same stations) |
| room-wide | `shape-room-after/`, matched with `polish-after/` |

### What protects it

`smoke-arena.mjs` gained two more groups on top of 10n's eight and 10o's four:

- **The console kit.** Four archetypes exist; the chamber uses 2-3 distinct
  ones across its four frozen positions and none of them is off-kit; every
  archetype texture is the same size as `bush`; every placed console renders at
  that size, has a 70x70 body and is still tagged `console`. The derived light
  is checked too: at least eight sources, every one within 60px of a console,
  none of them danger red, at least one dead at normal power, and no `led`
  louder in the dark than at normal power.
- **The hero canvas and its faces are the same size.** 352x328 for all three.
  This is the check that catches a silhouette edit that changed the canvas and
  left the light behind.

Plus the cover FROZEN check was split: positions stay frozen literals,
textures are a separate and deliberately un-frozen question, and the other three
arenas are asserted to still be standing on `bush`.

**And again, not a test: the pixel-hash A/B against `09c485e`.** Same LCG-pinned
probe as 10o, run twice for stability first:

```
hangar     a5aace45 -> a5aace45   identical
corridor   22662abd -> 22662abd   identical
detention  2bf7fbce -> 2bf7fbce   identical
vader      223f86cc -> 223f86cc   IDENTICAL
bush       45afbba5 -> 45afbba5   identical
wall       ac1b5e85 -> ac1b5e85   identical
terminal   56a282e5 -> 56a282e5   identical
prop-pod   1f97aac5 -> 812894a5   changed, intended
```

The Vader backdrop coming back byte-identical is the strongest single piece of
evidence in this pass: the floor architecture AND the whole `chamber` perimeter
are baked into that one texture, so an unchanged hash is proof that the freeze
on the room's composition held. The only shared texture that moved is the hero
prop. `bush` is untouched, which is what the three unstyled arenas still stand
on.

## 10q. THE SECOND ARENA — the Hangar, and whether any of this generalizes

The Vader chamber passed handset review. That answered "is this room good?" and
left the only question that actually matters unanswered: **is there an art
direction here, or one good room?** This section is the second proof point.

**The test was deliberately set up to be failable in two directions.** Build the
hangar out of the chamber's composition and it passes by copying — same floor
architecture, same freestanding hero machine, same wall rhythm, same cyan/amber
placement — and proves nothing. Build it far enough away and it stops belonging
to CRIX. What had to be reused is the RULES; what had to change is the SENTENCE.

### The two rooms, in one line each

| | VADER CHAMBER | HANGAR |
|---|---|---|
| what it is | enclosed technical containment | operational deployment deck |
| its axis | a NAVE running north to a dais | a LANE running west to an exit |
| its landmark | a freestanding 12-facet hero machine | a BLAST DOOR that is part of the wall |
| its deck | nave, aisles, trenches, 380x400 plates | apron, lane, staging bay, recessed TRACKS, 460x430 plates |
| its wall | pilaster / recess / machinery cabinet, 320px | truss column with a bracket foot / panelling, 400px |
| its palette | blue-shifted graphite, dark | neutral gunmetal, two steps lighter |
| its cover | four consoles | three consoles and five cargo modules |
| its dark state | containment machinery + technical consoles | door status, thresholds, one service bay, racking |
| its floor tiling | 120x105 | 160x140 |

`docs/evidence/arena-pilot/hangar-after/compare-arenas.png` is that table as one
photograph, and `compare-arenas-dark.png` is the same pair under LIGHTS OUT.

### What the baseline was

The old hangar was the last unstyled room in its worst light. Four **full-width
amber strip lights** every 260px — a ceiling fixture painted flat on the floor,
and the loudest thing in every frame. An olive-brown deck (`hangBase`) that
photographed as mud, with nothing in it a plate seam could be drawn against. Two
**150px painted circles** on the combat floor, which is the shape and placement
of a circle telegraph. Eight identical `bush` consoles. A `ribbed` perimeter that
is 26px of the same comb stamped 4 x 60 times — the "procedurally repeated"
verdict the chamber already took once. And in LIGHTS OUT: nothing at all, because
every light in the room was baked into a texture the darkness tints toward black.

### THE HERO LANDMARK IS PART OF THE WALL, AND THAT IS THE POINT

The single strongest piece of evidence that the language generalizes is that the
hangar's landmark is **not another hero machine**. It is a segmented blast door
set into the north wall: heavy jambs that out-mass the truss columns, eight
leaves with their own stiffener ribs, an interlocking meeting line, a header, a
hatched sill, and a control station bolted to the west jamb.

It is declared by the ROOM, not hardcoded in the painter —
`perimeter.features: [{ side, at, width, kind: 'blastdoor' }]` — and painted by
`drawWallFeature` in the band's own local space, inside the same clip the
doorway cuts use. A gate cut through the same stretch of wall still opens
through it.

**ITS MASS STAYS DARK.** Three short cool-white fixtures in housings painted for
them, two amber jamb status strips that are dead at normal power, and the door's
amber power head in the control station. Nothing outlines the structure: a lit
perimeter on an object that size is objective-marker language, and this room
already has a real objective marker in it.

The door is on the north wall, west of the north gate, directly in front of the
parked shuttle and at the head of the spur track. That is a sentence: things
come off the door, cross the apron, and get moved down the lane to the exit.

### THE WALL CONTROL PANEL IS VALIDATED IN CONTEXT

Archetype B existed, was photographed on a deck, and had never been mounted on
anything. Two are placed here — one in the blast door's control station, one on
the departure wall beside the exit — and three things had to be built for that
to be honest rather than a sprite parked near a wall:

- **`panelmount`**, the smallest wall feature there is: a bolted plate the room
  declares at the same `at` the panel stands on, so hardware and mounting cannot
  end up in different places.
- **`prop.depth`.** A wall-mounted object is not standing on the deck, so
  sorting it by its y lets it occlude a player hundreds of pixels away at the
  other edge of the room. These carry `depth: 6` — above the floor decals,
  below every actor.
- **`reach` 44 -> 58 on `ch-con-wall`.** The wash has to clear the 112px SPRITE
  or it is drawn entirely underneath the panel and the object reads as bright
  rather than as lighting the wall it is bolted to. The same arithmetic sizes
  every other screen in the kit; this was the one entry never tested against it.

They are **not solid**: no body, no nav cell, no LOS rect. That is the entire
licence for putting art in playable space, and `smoke-hangar` asserts it.

### THE COVER KIT GREW ONE FAMILY, AND IT IS NOT A CONSOLE

Eight terminals in a hangar is a control room with a shuttle in it. So the kit
gained **`paintCoverCrate`** — cargo modules, two variants (one tall, one
stacked and pushed off-centre) — built to the same contract as the consoles:

- **Identical 28x28 canvas.** Bodies are frozen at 70x70; a visually wider crate
  would be art promising cover the room does not have.
- **The same three-plane read** the console chassis uses, so a crate and a
  console side by side are lit by the same sun.
- **NO LIGHT AT ALL.** Crates are not in `CONSOLE_KIT`, so they contribute no
  emissive source. Five of the hangar's eight cover objects simply go out when
  the power does, and that is what keeps the dark state dark.

The one thing they do not share is the palette: hardware is gunmetal, freight is
PAINTED, and paint is how a hangar gets a warm note without spending any of the
emissive budget on one.

The console kit also gained **one bounded FACE variation**, `ch-con-ped-c`, the
deck / manifest terminal: same chassis, same footprint, a wide short display with
five list rows and a scan slot instead of a key block. You read this console; you
do not operate it.

**`ch-` is now the KIT's namespace, not the chamber's.** It is historical — the
kit was born there. Renaming it would touch a frozen room spec for no pixels, so
it stays, and this line is the note that says why.

### A CRATE IS NOT A TERMINAL — and the tint is derived, not listed

All cover used to be tagged `_loClass = 'console'`, the lightest LIGHTS OUT
material. On that tint the crates survived a blackout as pale boxes, brighter
than the machinery around them. The fix asks the KIT rather than a name list:

```js
con._loClass = (cp.tex && !CONSOLE_KIT[cp.tex]) ? 'prop' : 'console';
```

A cover texture that declares no light is unpowered mass. `bush` has no texture
key at all and stays a console, which is what keeps Corridor and Detention
exactly where they were.

Found in the same sweep: **the objective terminal was joining `roomLayer` with
no `_loClass` at all**, which silently drops an object into the generic
darkness strength. It is a powered, screen-lit thing and now takes the console
material. The chamber has no terminals, which is why the pilot never saw it.

### New shared vocabulary — and it is small on purpose

Four additions to shared painters, and every one of them is a PRIMITIVE another
room can use rather than a piece of this room:

- **`track`** (medium). The hangar's answer to the chamber's trench, and
  deliberately not the same object: a trench is a HOLE with a grate over it, a
  track is a pair of rails set FLUSH into the deck with sleepers between them.
  Both recessed, so neither can be mistaken for cover; different claims about
  what the room does. Its LENGTH is what makes it architecture — the 1320px
  east-west run IS the deployment axis.
- **`hatch`** (small). A bolted access plate let into the deck.
- **`region` gained `edge: 'h'`.** It seamed its vertical sides because the
  chamber's regions are all tall. A hangar's are WIDE, and a wide region seamed
  on its short sides draws its boundary where nobody looks.
- **`drawWallFeature`** — `blastdoor` and `panelmount`, above.

Plus a fifth thing that is not a primitive: **`hangar`, the perimeter style.**
Four sides, four jobs, phase offsets of 0 / 150 / 260 / 88 so no two adjacent
walls resolve their rhythm at the same distance from a corner. That is the
chamber's RULE with a different vocabulary — north LAUNCH (a deep header over
plain heavy panelling), west STOWAGE (racking, the densest side, and the side
the cargo faces), south SERVICE (pipe runs and an access-panel cluster), east
DEPARTURE (cleanest; alternate bays are a shallow threshold recess).

Band thickness is **116**, against the chamber's 80. It is art — the world
bounds are unchanged — and it buys the blast door a third more height. Note the
constraint it revealed: **the HUD's top bar covers the first ~20 world pixels of
a north wall as soon as the camera scrolls south**, so the door's fixture
housings sit UNDER the header rather than on it.

### The floor, and what it is allowed to say

`base` is now `hgDeck`, the DECK value, not a recess. The first build based the
floor on `hgRecess` and every authored region then read as a pale rectangle
painted onto a dark one; with the deck as the ground value the apron lifts off
it and the staging bay drops into it, which is what a region is for.

Three large forms and no more: the **launch apron** (lighter, wide, in front of
the door), the **deployment lane** (a broad band on the room's long axis — the
direction stated once at full width instead of thirty times in small markings),
and the **staging bay** (recessed, south-east). Three tracks at three lengths on
two axes. Three plates, LARGER and FEWER than the chamber's. Three hatches.

No landing-pad rings. No baked strip lights (`stripEvery: 0`). Deck paint is
AMBER here where the chamber's is steel, at 0.30 — a stain rather than a signal.

### Red discipline: two prop textures moved

The room's loudest non-combat reds were both in prop art that predates all of
this, and both are hangar-only:

- `paintCraneGantry`'s hazard banding was `PAL.stripRed` — seven crimson bars
  across the beam.
- `paintFuelDrum`'s label block was `PAL.stripRedGlow` — a 24x12 world-pixel
  panel of bright red, three times over.

Both are amber now. The exit door's `[ SEALED ]` bar is still red and stays
red: it is gameplay UI, not environment.

### LIGHTS OUT

**Nothing about the mechanic moved** — not the tint values, the vignette, the
timings, the 14s re-entry, the owner, or the state architecture. What the hangar
adds is a DIFFERENT COMPOSITION out of the same machinery, because its sources
are different systems: the two door status strips and the door's power head, the
exit threshold (much the strongest thing on the east wall once the ambient goes),
the two gate thresholds, one service screen and one machinery core on the south
wall, one segmented run on the west racking, and the two wall panels. Nominal
lamps do not get louder at all. Five of eight cover objects go dark.

### Performance — the number that actually moved

Measured back to back with `tests/diag-arena-perf.mjs` on an idle room, two runs
of the styled build against one of the baseline:

| | hangar BEFORE | hangar AFTER | AFTER run 2 | chamber (for scale) |
|---|---|---|---|---|
| room load | 45.6 ms | 47.9 | 49.0 | 54.8 |
| outage entry | 15.9 ms | 15.3 | 13.7 | 12.4 |
| EnvLight objects | 0 | 58 | 58 | 66 |
| display list | 52 | 115 | 115 | 102 |
| roomLayer | 16 | 18 | 18 | 7 |
| physics bodies | 13 | 13 | 13 | 5 |
| frame median, normal | 77.3 ms | 82.6 | 81.0 | 75.2 |
| frame p95, normal | 88.6 | 92.6 | 88.5 | 86.4 |
| frame median, dark | 88.6 | 90.2 | 91.5 | 89.6 |
| frame p95, dark | 113.0 | 105.0 | 107.8 | 107.3 |

**BE HONEST ABOUT THIS ONE.** The chamber's polish pass came out flat within
noise; this one does not quite. The normal-power median is consistently ~4-5%
higher across both runs, and the reason is not mysterious: the display list went
from 52 to 115 because an unlit room acquired 58 ADD-blended light objects and
two wall panels. That is the SAME cost the chamber already pays — 66 parts, and
it sits at 75.2ms with a far emptier `roomLayer` — so the architecture is not
degrading as it scales; the hangar simply had further to travel, because it
started with no authored light at all. The p95 figures overlap in both
directions and the dark state is unchanged.

**Steady-state per-frame environment work is still ZERO.** Nothing here ticks.
The backdrop is one baked 1600x1400 canvas (8.54MB, unchanged in size — the
whole floor composition and the entire `hangar` perimeter with its blast door
are painted into a texture that already existed), an outage is N alpha writes,
and `setPower` re-rasterises nothing. The texture cost added is three more
28x28-at-scale-4 kit sprites (`ch-con-ped-c`, `ch-crate-a`, `ch-crate-b`): the
cover kit went 196KB -> 343KB, shared by every room for the life of the process.
No new shared glow textures — still a constant 3.

### The test record, stated plainly

The full suite is **30/31**. The one failure is `smoke-deflect`'s "the blade is
travelling FASTEST as it arrives there", and it is NOT this pass: run four times
against `a639ea6` with `src/` stashed, it failed **three of the four**, at
u=0.314 / 0.333 / 1.392 against a `> 0.5` threshold. `peakStepU` is the phase of
the largest PER-FRAME angular step in a 260ms sweep, and at ~20fps that sweep is
about five frames — so which sample carries the biggest step measures the
harness's pacing, not the blade. `tests/README.md` has recorded it as a
suite-load flake since the DEFLECTION pass; this is the first time it has been
A/B'd against a stashed baseline, and the baseline loses too. `smoke-hangar`,
`smoke-arena`, `smoke-vader` (116) and `smoke-readability` (19) all pass.

### What protects it

`tests/smoke-hangar.mjs`, ten groups. Frozen geometry (bounds, the eight
post-`snapAll` cover positions, five prop bodies, spawn/exit/gates/terminals/
pickups/enemies); exactly 13 physics bodies and none of them a wall panel;
layer separation and no `face` exemption in this room; deterministic power
restore through an outage and through a room torn down mid-outage; no leak
across four room loads INCLUDING a round trip through the chamber; the footprint
contract on every kit texture; crates tagged `prop` and consoles tagged
`console`, derived from the kit; the amber-is-not-red channel test with its
self-test; `stripEvery === 0`; and a group that asserts the hangar is NOT the
chamber (different perimeter style, no hero-machine faces, no `dais` or
`trench`, and it must use `track` and `hatch`). Plus the chamber read back and
compared against frozen literals from the other side.

`smoke-arena` now knows there are TWO styled arenas. The hangar is allowed to
have authored light; Corridor and Detention must still build an EMPTY layer and
stand on `bush`.

### Other rooms — proved by pixels, not by reading the diff

Deterministic texture hash, `Math.random` pinned to an LCG, A/B against
`a639ea6` with `src/` stashed:

```
backdrop-hangar      1e7ef30c -> 896d83f6   CHANGED, intended
backdrop-corridor    fae9854a -> fae9854a   identical
backdrop-detention   d8bc6c25 -> d8bc6c25   identical
backdrop-vader       b43d73f1 -> b43d73f1   IDENTICAL
bush                 e8a7342d -> e8a7342d   identical
wall                 7fc0522d -> 7fc0522d   identical
terminal             cff28408 -> cff28408   identical
prop-pod             6fc1b4fb -> 6fc1b4fb   identical
prop-shuttle         429b7c45 -> 429b7c45   identical
prop-core            e0910f56 -> e0910f56   identical
prop-bunk            16c26154 -> 16c26154   identical
ch-con-ped-a         11428d65 -> 11428d65   identical
ch-con-ped-b         cdf55ce5 -> cdf55ce5   identical
ch-con-heavy         7cc99295 -> 7cc99295   identical
ch-con-wall          d3a22895 -> d3a22895   identical
prop-crane           edfafe1d -> 7f72be5d   CHANGED, intended (red -> amber)
prop-drum            351c7a6f -> 7039e8ef   CHANGED, intended (red -> amber)
```

The Vader chamber's backdrop coming back byte-identical is the load-bearing
line: its floor architecture and its entire `chamber` perimeter are baked into
that one texture, so an unchanged hash is proof the freeze held. The three
console archetypes it stands on are unchanged too.

**RESEED THE LCG BEFORE EVERY BACKDROP, NOT ONCE PER PAGE.** `paintBackdrop`
consumes `Math.random` for its panel and scorch scatter, and this pass changed
the hangar's `panels` and `scorch` COUNTS — so on the first attempt every
backdrop painted after the hangar drew from a different point in the stream and
all four rooms' hashes moved. It looked exactly like the pass had leaked into
three arenas it never touched.

Frozen-system diff (`git diff --stat` over `src/entities/`, `bossMoves.js`,
`config.js`, `MoveScript.js`, `Telegraph.js`, `actorMotion.js`, `EnvLight.js`)
is one file and seven lines: the `_loClass` tag on the objective terminal. Vader,
the player, the darkness owner and the light layer itself are untouched.

### Evidence

| | |
|---|---|
| `docs/evidence/arena-pilot/shuttle-before/` | 37 frames on `6b600e4` — five stations in both power states, a ten-frame pan in each, Vader beside the craft, the dark composition, plus `edge-cadence.json` |
| `docs/evidence/arena-pilot/shuttle-after/` | the same 37 on this build |
| `docs/evidence/arena-pilot/shuttle-candB/` | the rejected six-facet wing — three frames and its cadence measurement, kept as the record for the decision |
| `shuttle-normal-ab.png` | the strongest normal-power pair |
| `shuttle-dark-ab.png` | **the strongest LIGHTS OUT frame** — a shapeless dark triangle with one dim blue box, against a craft reconstructible from a canopy, four running lights and two amber docking indicators |
| `shuttle-pan-before.png` / `shuttle-pan-after.png` | **the moving-camera proof.** Three consecutive 14px steps, side by side |
| `shuttle-cand-compare.png` | old / A / B at the same station. **Compare the WING only** — B was photographed before a later nose-cone refinement, so its fuselage is a revision behind and only the facet count is the subject. |
| `shuttle-vader-ab.png` | **the combat-readability frame.** Saber, lane and telegraph over the craft |
| `shuttle-dark-composition.png` | **the Hangar-identity frame.** The same darkness with the blast door in shot and off screen |
| the texture-hash diff | `tests/out/` is gitignored; regenerate with `diag-texture-hash.mjs` per the recipe in its header. The result on this build is quoted above. |

The most concerning frame is `shuttle-after/normal-close.png`: at normal power
the canopy is two cyan bars on a dark box and reads more like a small screen
than like glass. It is restrained, which is what §11 asked for, but it is the
one fixture that has not found its shape.

### Remaining weaknesses — be candid

- **A north-wall landmark is 116px at the top of the screen.** The blast door
  reads well when the player is in the north half and is off-screen entirely
  when they are south of y≈800. That is inherent to a wall landmark in this
  camera, and it is the price of not building a second hero prop.
- **Archetype B still has only one silhouette.** Two are placed, both on
  mountings, both on different walls — but the family has three chassis and
  four faces, and the wall panel has none.
- **The crates read a little like pallets** at close range, because of the
  strapping bands over the pallet foot. At combat distance they read as freight.
- **The east wall is the emptiest thing in the room.** "Cleanest side" was the
  brief and the chamber's control wall made the same trade, but this one has a
  gate at each end and a door in the middle and not much between them.
- **`hgCrate` and the deck ladder are unreviewed numbers.** The crate palette
  was already darkened once from measurement; the rest has never been on a
  phone.
- **The environment language is NOT frozen.** This is the second proof point,
  not the last one. Corridor and Detention are untouched and stay that way.

## 10r. THE SHUTTLE — one legacy asset migrated into the language

Handset review passed the Hangar and named the one thing in it that had not
been rebuilt: the shuttle. Two complaints, and this pass is only those two.

**The craft looked wiggly, and that was measurable.** The old asset drew its
wing edges by advancing a float and rounding it — `outer = 10 + t * 1.15`,
`inner = 10 + t * 0.35`. Rounding 1.15 produces a staircase that steps one
pixel per row except at intervals where it steps two, and the intervals have no
period. Measured off the shipped texture: the doubles landed on the 4th row,
then the 7th, then the 7th, then the 6th, then the 5th. `smoke-hangar` counts
those lone deviations now — a SPIKE is one row that disagrees with both its
neighbours while they agree with each other — and the shipped craft had
**eleven** of them and changed slope **29** times per side. It read as crawl
because it was crawl, and it only started to matter once the room around it had
been rebuilt out of horizontals, verticals and 45-degree cuts.

**THE FIX IS SHAPE LANGUAGE, NOT FILTERING.** No antialiasing, no
`roundPixels`, no texture-filter change, no higher-resolution asset: the rest of
the game renders correctly, and one unusually smooth object inside a
deliberately pixelated game is a worse outcome than the crawl. Every edge on the
craft now comes from a section with a constant integer cadence:

| section | cadence | rows |
|---|---|---|
| nose cone | 1:1 | 4–10 |
| hull chamfers (×3) | 1:1 | 11–14, 25–28, 47–50 |
| hull plates (×4) | vertical | 15–24, 29–46, 51–76, 81–84 |
| stern chamfer | 1:1 | 77–80 |
| wing leading sweep | 2:1 | 25–40 |
| wing tip fillet | 1:1 | 41–42 |
| wing outboard rail | vertical | 43–58 |
| wing trailing cut | 3:1 | 59–68 |

Result: **0 spikes, 13 slope changes** per side, and every one of the 13 is a
facet boundary rather than a rounding artefact. The silhouette is preserved —
same 100x90 canvas at scale 4, same orientation, wingspan within a few logical
pixels, and the collision body (150x190 on the hull) untouched, so you still
walk under the wing.

**TWO CANDIDATES, AND THE MORE FACETED ONE LOST.** A six-facet wing was built
and photographed at matched stations (`docs/evidence/arena-pilot/shuttle-candB/`,
and `shuttle-cand-compare.png`). Breaking the leading sweep into 2:1 / 1:1 / 2:1
puts a kink halfway along the longest edge on the craft, and at handset scale
those planes are short enough that the eye re-reads them as one bowed line. It
also measured worse: 96 texture-row breaks against 88. This is the sixteen-facet
hero housing's lesson on a different shape — **more planes is not more
crispness**.

**THE VALUE LADDER WAS THE OTHER HALF OF THE PROBLEM.** The first rebuild
inherited the `imp*` family the old asset used, which tops out at `#7a7c80`, and
a 400x360 object painted from it photographed as a pale grey moth — lighter than
the deck it is parked on, which is the hero machine's trap exactly. The shuttle
has its own compressed ladder now, placed RELATIVE TO THE DECK (`hgDeck`
`#212328`): fuselage one step above it (`shHull` `#272a31`), wings one step
below it (`shWing` `#1c1e24`), and one trim value (`shTrim` `#454a54`) rationed
to a few pixels of fixture housing. A body carrying two dark planes, not one
pale mass.

Related, and it cost a round: **a one-pixel-per-row outline on a 2:1 edge is a
DOTTED line**, because the outer x jumps two pixels a row. The outline is
dilated from the silhouette itself now — every empty pixel touching the craft is
edge, and no facet has to know which one it is on.

**THE SECOND STATE.** During LIGHTS OUT the craft used to be a flat black hole
where the hangar's identity had been, and the hangar's other landmark — the
blast door — is bolted to one wall and off screen from half the room. It carries
two ADD faces now, the same contract as the hero machine's and for the opposite
reason (the machine got one because it IS the chamber's landmark; the shuttle
got one because losing it erases the room):

- `prop-shuttle-glow` — 0.42 normal, 0.92 emergency. The canopy at the nose, and
  **four running lights and that is the whole set**: two wingtips and two stern
  shoulders. Those are the four corners of the craft, which is both where a
  running light belongs and the minimum set that reconstructs a silhouette from
  nothing.
- `prop-shuttle-emer` — **0 at normal power**, 0.85 under emergency. The docking
  collar and the port service hatch, in amber. That texture is the whole
  difference between "the shuttle is still there, dimmer" and "the umbilical bus
  came up".

**NO OUTLINE, AND THE FACE IS CLIPPED TO THE HULL TO GUARANTEE IT.** A glowing
wing perimeter would flatten the craft into a gameplay marker and delete the
darkness it is standing in. Each fixture is a tight core plus a much wider, much
fainter wash — the plate catching the light — and the whole face is then punched
through the craft's own silhouette, so contamination reads as light ON the hull
and stops at its edge instead of throwing a halo onto the deck. That clip cost a
round on its own: **`destination-in` composites the WHOLE canvas against the
source of that single operation**, so a mask drawn as one `fillRect` per row
erases everything except the last row, and the first build of the face came back
with no lights on it at all. One `beginPath`, N `rect`s, one `fill`.

**Red is gone from the craft.** The old wingtips carried a `ledRed` pixel each —
32 saturated-red texture pixels in a room where red is the saber, the SABER
THROW lane and the telegraphs. `smoke-hangar` scans the texture now.

### What this proves, and what it does not

The generalizable rule is **not** "spacecraft get running lights". It is two
things, both stated in `CLAUDE.md`:

- a long shallow diagonal on a large pixel-art silhouette needs an intentional
  repeated slope cadence, because camera movement exposes an arbitrary one;
- a large identity prop should participate in the room's two-state composition
  when its disappearance would erase the arena's identity.

### The numbers

| | before | after |
|---|---|---|
| silhouette spikes / side | 11 | **0** |
| slope changes / side | 29 | **13** |
| saturated-red pixels | 32 | **0** |
| physics bodies in the room | 13 | 13 |
| emissive parts | 58 | 60 |
| display list | 113 | 116 |
| textures | 1 (400x360) | 3 (400x360) |
| texture memory | 0.55 MB | 1.65 MB |
| room load | 92.7 ms | 62.6 / 61.9 ms |
| frame median, normal | 98.4 | 99.3 / 98.5 |
| frame median, dark | 108.8 | 115.9 / 115.6 |

The frame numbers are two samples on a shared headless machine whose spread
across identical builds has been measured at 20ms on this same room, so the
honest reading is **no measurable cost**; the load figure moving the wrong way
by 30ms is that same noise. What is real is +2 emissive parts, +3 display-list
objects, +1.10MB of texture, and **zero** new physics bodies.

### Frozen, and proved by pixels

`tests/diag-texture-hash.mjs` hashes all 85 generated textures plus one
deterministically-seeded backdrop per room. Between `6b600e4` and this build the
diff is three lines: `prop-shuttle` changed, `prop-shuttle-glow` and
`prop-shuttle-emer` are new. **Every** other texture — every console, every
prop, the crates, the crane, the drums, and all four room backdrops including
`vader` — is byte-identical. The Vader chamber, Corridor and Detention are
untouched, and so is every Vader system: the diff does not reach `Boss.js`,
`config.js` or any darkness owner.

### Remaining weaknesses

- **The lights are unreviewed numbers.** 0.42/0.92 and 0/0.85 were chosen
  against screenshots on a desktop monitor. The one thing screenshots cannot
  settle is whether the cyan wingtips compete with a saber at handset
  brightness.
- **The canopy is the least resolved fixture.** Two cyan bars on a dark box
  reads as a small screen rather than as glass, and at this size the difference
  may not be recoverable.
- **The craft is still symmetrical apart from two hatches.** That was the
  deliberate bound; whether it needs more is a handset question.
- **Nothing else in the hangar was touched**, and the crane and the drums are
  the next-oldest assets in it.

## 10s. THE THIRD ARENA — the Reactor Junction, and a room with no long axis

Handset review passed the Hangar, the shuttle and the Vader Chamber and froze
all three. Two open arenas proved the language COMPOSES. The third room asks
whether it ADAPTS.

### THE ROOM IS NOT A CORRIDOR. Read this first.

The brief for this pass was written for a narrow, directional room. The room
whose id is `corridor` is not one. Its name has always been REACTOR JUNCTION and
that is the true one:

| | chamber | hangar | junction |
|---|---|---|---|
| bounds | 1600x1600 | 1600x1400 | **1400x1400** |
| shape | axial, S→N | axial, W→E | **square, no axis** |
| objective | a dais at one end | a terminal off the lane | **dead centre** |
| entrances | one | three gates + exit | **three gates + exit, on three walls** |
| travel | along the nave | along the deck | **corner to opposite corner** |

It is not narrower than either approved arena. It is the SMALLEST and the only
SQUARE one. Since `bounds`, `spawn`, `exit`, `gates`, the eight cover positions
and the three prop bodies are frozen — and since the whole discipline of this
pass is that visual width and collision width must agree — a narrow hallway
could not be authored here without lying about the space.

**So the spatial test that was actually available is a harder one than
"narrow".** Both approved rooms are axial, and in an axial room composition and
direction are the same decision: put the landmark at one end and the room reads.
A square room with a held centre offers neither. The player arrives in the
south-west, must reach the north-east, and is attacked from three bearings while
standing on the one thing they cannot leave.

The corridor grammar the brief asked for is real and it is all here — bay
rhythm, structural repetition with interruptions, per-side wall jobs, thresholds,
direction without arrows. It just lives in **the walls and the four approaches**
rather than in the room's proportions. The one-sentence definition:

> **THE REACTOR JUNCTION is the crossing where four service ways meet around a
> live containment deck: the architecture is the landmark, the corridor language
> lives in the perimeter and the approaches, and the middle is deliberately the
> calmest floor in the game.**

### What was wrong with the baseline

`docs/evidence/arena-pilot/junction-before/` is the shipped room. It was the
weakest of the four and it failed on rules the other two passes had already
established:

- **NINE FULL-WIDTH SATURATED ORANGE-RED BARS.** `stripEvery: 150` across a
  1400px room, plus four more accents at `accentEvery: 300`. They ran edge to
  edge over the props, the cover, the consoles and the fight, and they were the
  loudest thing in every single frame. Red is the saber, the SABER THROW lane
  and the telegraphs; this room was spending it on wallpaper.
- **TWO CONCENTRIC AMBER RINGS AT r=250 AND r=300, CENTRED ON THE OBJECTIVE.**
  That is the shape, the size and the placement of a circle telegraph, sitting
  on the exact square metre where the boss fight resolves. The chamber pass had
  already killed a ring painted round its dais for this reason; this one was
  bigger and had two of them.
- **EIGHT IDENTICAL CONSOLES IN A PERFECT CIRCLE.** One silhouette repeated
  eight times in the most geometric arrangement available. And because `bush`
  takes the `console` LIGHTS OUT tint, all eight survived a blackout as equally
  pale boxes — the only thing visible in the dark was a ring of identical
  furniture.
- **`perimeter: 'pipes'`** — three horizontal bars and a collar every 96px,
  identical on all four sides with no phase offset. The same "procedurally
  repeated" verdict `bare` and `ribbed` had already taken, and it mattered more
  here, because this room has no hero prop and the wall is most of what it has.
- Rust-brown base at full hex contrast, no architecture, no grounding, no
  emissive layer, no authored dark state at all.

### Spatial hierarchy

**LARGE — the crossing, and the four ways that meet on it.** The one raised
region in the room is a 600x600 plate in the middle, and it is the calmest floor
in the game: no marking, no seam (`edge: false`), no hardware inside it. Every
cover object stands on it and the objective is at its centre. The four
approaches are RECESSED. **Approaches drop, the junction lifts** — that is the
whole directional claim, and it is architecture rather than paint.

The four ways are at four DIFFERENT widths — 304 west, 208 north, 160 east, 160
for the departure spur. A square room composed of four identical arms is a
compass rose; the widths are what make it a place with a busy side and a quiet
one. Three of them are dark service recesses; the fourth, under the exit, is the
only LIGHTER one, because it is not a service run.

**MEDIUM — the plumbing.** A new baked primitive, `conduit`, and it is
deliberately a THIRD object rather than either room's:

| | what it is | whose |
|---|---|---|
| `trench` | a hole with a grate over it | chamber |
| `track` | rails set flush in the deck with sleepers | hangar |
| `conduit` | a large-bore pipe lying in a bed, with flanged collars | junction |

All three are recessed, so none of them can be mistaken for cover — but they say
different things about what the room does, and a passage is the place pipes run
ALONG. **Its cross-section is four hard bands, not a gradient**: a cylinder seen
from above is a smooth ramp of value, and a smooth ramp is the one thing this
game's surface vocabulary does not contain. Four discrete bands read as round at
handset scale and stay in the hard-surface language — the same verdict the hero
housing's facets and the shuttle's wing planes reached from the other direction.

Plus four threshold cross-members, one at the mouth of each way; three deck
plates in the quiet quarters; four doorframes; two recessed maintenance bays.

**SMALL** — three hatches, three vents, sparse and never on the crossing.

### The wall — `junction`, and the corridor grammar

Same RULE as both approved walls, none of their composition:

| | signature | period |
|---|---|---|
| chamber | pilaster / recess / machinery cabinet | 320 |
| hangar | truss column / panelling / bracket foot | 400 |
| **junction** | **PIER AND LINTEL / conduit bank** | **260** |

**THE PERIOD IS THE SPATIAL ARGUMENT.** A passage's structure repeats at a
shorter interval than a hall's, so the bays are tighter here than in either open
arena. That rhythm is what a corridor feels like from the inside, and it is
available in a square room because the band is where the corridor language lives.

**THE SIGNATURE IS THE LINTEL.** Every bay is spanned by a capping beam between
two narrow piers — a structural frame implied overhead, which is the one thing a
top-down passage can say about being enclosed without drawing a ceiling. The
chamber's signature is a pilaster and the hangar's is a bracket foot; both are
things that land on the deck. This one crosses above it.

**THREE BAYS AND ONE INTERRUPTION** (§13's "2–3 are enough"):

- **A STRUCTURAL** — armour plate, deep recess, two vertical stiffeners.
- **B SERVICE** — a conduit bank crossing the bay, with collars.
- **C CONTROL** — a shallow panel recess with information rows.
- **JUNCTION BOX** — on the third bay of the two busy sides only. Heavier,
  squarer, and it breaks the bay's horizontal proportion; that change of aspect
  is what the eye reads as "something different happens here". `bay → bay →
  junction → bay` is what makes repetition read as a system rather than a tile.
  An interruption on a wall with nothing to interrupt is just a fourth bay type,
  so the quiet walls do not get one.

**FOUR SIDES, FOUR JOBS**, with phase offsets 0 / 97 / 171 / 44 so no two
adjacent walls resolve their rhythm at the same distance from a corner:

- **north TRANSIT** — the wall the exit and the north gate are cut through.
  Structural and quiet: two real openings are already the most interesting thing
  on it.
- **west SUPPLY** — the densest. A conduit bank on every bay.
- **east CONTROL** — alternating control recesses and structural bays.
- **south SEALED** — no opening at all. Heaviest armour, fewest events.

### The landmark, and why it is on the WEST wall

`drawWallFeature` grew a second kind: **`interchange`**, where every pipe in the
room converges — entering banks, a heavy manifold with rectilinear valve bodies,
recessed fixture housings, buttresses that out-mass the piers. It is a piece of
the wall, like the hangar's blast door, and deliberately NOT a door: a door is a
promise about leaving, and this is not the wall the player leaves by.

**IT WAS BUILT ON THE SOUTH WALL FIRST AND MOVED, AND THE REASON IS THE
VIEWPORT.** The game camera is inset by `HUDCFG.topBarHeight` and the touch
controls cover the bottom ~200px of the screen. In a 1400-tall room the camera's
centre is pinned inside y [598, 802], so the unobstructed band is roughly
`camTop .. camTop + 896` — which means **world y beyond about 1100 is behind the
joysticks from every position the player can reach.** The south band is never
clear. The first build put the room's landmark and 1040px of its best medium
form down there; both were invisible in play and only showed up in evidence
frames because the rig can put the player at the clamp.

The side walls have no such obstruction, because the controls sit LOW rather
than WIDE. The interchange is now on the west supply wall at `at: 400`, which
puts its southern buttress exactly on the west gate's doorway cut at y 610 so
the opening never eats it — and its core housing lands at world y 400, which is
exactly where the reactor core prop stands. The room's two poles are now north
(where you are going) and west (the machinery), and neither of them is the
middle.

> **A LANDMARK'S PLACEMENT IS A VIEWPORT PROBLEM BEFORE IT IS A COMPOSITION
> PROBLEM.** Solve for what the camera clamp and the touch controls actually
> leave visible, then compose inside that.

### Cover — the third kind, and why five of eight go out

`paintServiceCabinet` (`rj-cab-a` / `rj-cab-b`): louvred doors, a latch, a rack
bay on the B variant, a plinth. 28x28 logical at scale 4, exactly `bush`'s
footprint over the frozen 70x70 body.

**IT IS UNPOWERED, AND THAT IS ITS JOB.** It declares nothing in `CONSOLE_KIT`,
so `loadRoom` tags it `prop` rather than `console` and it simply goes out with
the machinery. Positions, count and bodies are untouched; what changed is which
texture stands on each frozen spot, assigned by FUNCTION:

- the three spots at the mouths of the three feeder ways — **powered hardware**,
  which is where a service junction would put its terminals
- the five that are not — **service cabinets**

Five of eight, the same ratio as the hangar's crates and for the same reason:
most of this room's cover has to leave when the lights do. A room that cannot
use cargo (hangar vocabulary) and must not use eight terminals needed a third
answer, and this is it.

### Authored light — you orient by the DOORS

| room | what its dark state says |
|---|---|
| chamber | containment machinery and technical consoles |
| hangar | a shuttle and the deployment systems around it |
| **junction** | **four lit thresholds and one manifold** |

That is the honest answer for a square room with no long axis and no hero
object: in the dark the player cannot navigate by shape, so the room tells them
where its openings are and which one is the way out. The exit's threshold is the
brightest fixture in the room in both states.

The interchange's two flank fixtures are DEAD at normal power and come up at
0.30 on the emergency bus — hardware that was not lit a second ago, which is the
whole difference between an authored second state and a dimmer. Nominal lamps do
not get louder in the dark at all.

**NO FACES.** The junction authors none, and that is deliberate. The shuttle got
a pair because losing it erased the hangar's identity; §10r says explicitly that
this is a rule about authored STATE, not a template every large prop inherits.
This room's identity in the dark is its architecture, so the reactor core gets
ONE `core` source and nothing more. `smoke-junction` fails if a face appears.

### Direction, without arrows

Five architectural statements about the way out and zero arrows:

1. the departure spur is the only LIGHTER way in a room whose other three are
   recessed
2. it has its own threshold cross-member
3. it is the only place on the floor carrying a painted marking — corner
   brackets, not chevrons
4. its threshold light is the brightest fixture in the room, in both states
5. it is cut through the quietest wall, so nothing on that band competes

A repeated arrow down a passage turns the environment into UI. One marked
threshold says the same thing once.

### Frozen elsewhere, and proved by pixels

`tests/diag-texture-hash.mjs` over 87 generated textures plus a
deterministically-seeded backdrop per room:

```
> tex rj-cab-a 112x112 ...        (new)
> tex rj-cab-b 112x112 ...        (new)
backdrop corridor                  changed
```

Nothing else. `backdrop-hangar`, `backdrop-vader`, `backdrop-detention`, the
shuttle, the hero machine, every console and every prop are byte-identical.
`smoke-junction` re-reads the other three rooms' specs and freezes them as
literals; `smoke-arena` and `smoke-hangar` both still pass unchanged.

### Performance

Measured with `diag-arena-perf.mjs`, before/after on the same container.

| | before | after |
|---|---|---|
| room load | 51.6 ms | 51.9 / 52.0 ms |
| emissive parts | 0 | 52 |
| display list | 52 | 108 / 107 |
| roomLayer objects | 14 | 16 |
| wall bodies | 11 | 11 |
| backdrop | 1400x1400, 7.48 MB | 1400x1400, 7.48 MB |
| new texture memory | — | +98 KB (two 112x112) |
| `setPower` | 14.8 ms | 14.1 ms |
| frame median, normal | 88.4 ms | 94.0 / 95.1 ms |
| frame median, dark | 99.7 ms | 104.7 / 106.3 ms |

The architecture is baked, so it costs canvas operations at load and zero
objects afterwards; the room-load figure is unmoved. The display-list growth is
the emissive layer and the two wall panels. The frame figures rise ~6%, which is
inside this container's documented run-to-run spread (`diag-vader-perf` measured
131.9 and 140.6 ms for identical code) but is reported rather than explained
away — 52 additive images is real work, and the hangar carries 60 at the same
cost.

### Candid limitations

- **The dark state is very dark from the middle of the room.** At the centre the
  camera shows neither the north nor the south band and neither side wall, so
  the only lit things in frame are the three powered consoles. That is
  defensible — §28 asks for exactly that, and the lit consoles do mark the three
  feeder ways — but "orient by the doors" only pays off once the player moves
  toward one.
- **The 260px bay period is unverified in motion on a handset.** The pan
  evidence is 10 frames at ~20fps in a headless browser. Nothing in the wall is
  a shallow diagonal, so the shuttle's failure class is structurally absent, but
  a tighter period is more edges per screen than either approved room has.
- **The reactor core prop and the two struts are legacy assets.** They were not
  in scope and they are now the oldest things in the room, exactly as the crane
  and the drums are in the hangar.
- **The interchange is symmetrical apart from its collar phasing.** Whether that
  is enough asymmetry for a 420px wall feature is a handset question.
- **The emissive numbers are unreviewed.** Every intensity was chosen against
  screenshots on a desktop monitor.

## 10t. THE JUNCTION'S COVER TOPOLOGY — the ring, and why it had to go

`§10s` is the junction's art pass. Handset play **approved that pass** — the
visual identity, the junction reinterpretation, the wall and perimeter language,
the conduit vocabulary, the central restraint, the palette, the cabinet and
console language, the LIGHTS OUT presentation, the colour hierarchy — and
**rejected the room's level design**, which the art pass had deliberately left
alone as gameplay geometry it was not allowed to touch.

That cover freeze is REVOKED. This section is the correction and the record.

### What the room actually was

Eight cover objects in a near-perfect circle around an objective the player
cannot leave. The art pass repainted them — three powered terminals at the
feeder mouths, five unpowered service cabinets — but a repaint cannot fix a
topology. On a handset it read as a furniture carousel: movement dictated by
small gaps, enemies queueing round obstacles, and a boss fighting the desks.

### What was measured

Three diagnostics were built for this. `GameScene.loadRoom` takes a **spec
object**, so a candidate topology is a cloned spec with a different `cover`
array — no source edit, no rebuild, and every candidate is measured by the same
code on the same machine within seconds of the others.

- `tests/diag-junction-topology.mjs` — geometry and nav: clear radius, pairwise
  gaps, how much of the room admits a Ø112 body, gate route ratios.
- `tests/diag-junction-flow.mjs` — real waves at all three gates against a
  pinned player, per-enemy detour, stall and contact over the APPROACH ONLY.
- `tests/diag-junction-vader.mjs` — the frozen boss driven from eight stations
  by his own AI with the move scheduler silenced. §12's benchmark.

Three findings, and the third is the room's verdict:

1. **ALL EIGHT PIECES SAT INSIDE THE CROSSING.** The floor art already declares
   a 600x600 raised region as the junction — the room's whole spatial idea and
   the calmest floor in the game — and every cover body was parked in it. The
   nearest solid face was **205px** from the objective.
2. **THE GAPS WERE VADER-PROOF.** Tightest neighbour gap **90px**, against a
   Ø112 boss (`BOSS.radius` 56, doubled). `NavGrid.build` tests a cell CENTRE
   against a body rect inflated by 23px, so it routed ordinary actors — Ø40-48 —
   straight through slots the largest actor cannot physically enter. **Pathing
   said yes and physics said no.** Only **47%** of the crossing admitted Vader.
3. **SO THE BOSS JAMMED.** Vader closed on the player on **2 of 8** legs. On all
   three feeder approaches he spent **43-46% of frames in bodily contact with
   geometry** and never arrived. North to south he travelled **62px in six
   seconds**. Under a second, heavier-loaded pass he closed **0 of 8**.

Note what this says about instrumentation: the ordinary-enemy flow probe barely
discriminated, because ordinary enemies FIT. A layout can be broken for exactly
one actor size and look fine in every other measurement.

### The rule that replaced the ring

Two relational truths, both asserted by `smoke-junction`, neither of them a
coordinate:

- **THE CROSSING IS THE CLEAR COMBAT ENVELOPE.** No solid body may intersect
  `x[400,1000] y[400,1000]`. Cover lives in the peripheral bands, where the
  room's functions already are. The room's own architecture chose this envelope;
  the topology just stopped contradicting it.
- **EVERY GAP IS A LANE.** 160px minimum between any two solid bodies: Ø112 plus
  the nav grid's own 23px agent clearance on each side, rounded to two nav cells
  so a qualifying gap always contains a fully walkable cell. This is derived
  from the actors and from `NavGrid`, not chosen by eye.

Plus a NOT-A-RING check on bearing and radius spread, because deleting four of
eight and leaving a tidy square would pass both rules above and fail the room.
The bearing half is the one that discriminates: the ring's widest gap between
two cover bearings is **55 degrees** against the shipped layout's **146**. The
radius half needed its bar raised to 0.25 after the ring PASSED a 0.2 threshold
at 0.201 — its pieces sit 254-311px out, which clears a lazy check.

Reinstating the ring through the spec makes `smoke-junction` report **18
findings**, all four relational truths among them.

### The selected layout — four pieces, and only one is lit

| where | texture | powered | why it is there |
|---|---|---|---|
| (920, 360) | `rj-cab-b` | no | north control, offset EAST of the feeder way so the way keeps its full width; pulled in to the crossing's corner so the four radii are uneven |
| (1080, 920) | `ch-con-heavy` | **yes** | the east control station, south of the east way. The room's single powered cover object |
| (280, 920) | `rj-cab-a` | no | west service band, south of the west way. North of it belongs to the reactor core prop, whose 200x120 body owns that pocket |
| (440, 1160) | `rj-cab-b` | no | south-west staging, on the player's route out of spawn. The one piece that exists for the player rather than for the room |

The north-west quadrant carries no cover at all, deliberately: the reactor core
prop is already the mass on that side.

### After

| | ring | shipped |
|---|---|---|
| cover objects | 8 | 4 |
| bodies inside the crossing | 8 | 0 |
| clear radius at the objective | 205px | 357px |
| minimum obstacle gap | 90px | 165px |
| sub-160px gaps | 5 | 0 |
| crossing admitting a Ø112 body | 47.3% | 96.5% |
| feeder gate -> objective, nav ratio | 1.22 / 1.28 / 1.35 | 1.02 / 1.02 / 1.09 |
| Vader legs closed | 2 of 8 | **8 of 8** |
| Vader frames in contact with geometry | 30.6% | 4.6% |
| ordinary enemies stalling | 2.2% | 0.0% |
| ordinary enemy contact, dense wave | 6.6% / 7.4% | 3.0% / 4.4% |
| physics bodies / LOS rects | 11 | 7 |
| emissive parts | 52 | 42 |
| display list / roomLayer | 104 / 16 | 90 / 12 |
| frame median, normal / dark | 126.7 / 149.7 ms | 126.7 / 142.4 ms |
| room load | 39.1 ms | 43.4 ms |
| backdrop / kit textures | 7.48 MB / 343 KB | unchanged |

Frame time is a wash — an identical normal median in a same-session A/B, a ~5%
better dark median, and a load figure whose 4ms difference sits inside the
39-52ms spread the same build gives across runs. The saved objects were not
spent on anything.

### The candidate that lost

A five-piece variant (candidate A plus a cabinet at (780, 1080)) opened the
centre just as well — 346px clear, 165px minimum gap, 98.3% of the crossing —
and closed one more Vader leg. It lost on ordinary-enemy flow: **5.6% and 7.1%**
obstacle contact at the discriminating density against the four-piece layout's
**3.0% and 4.4%**, reproduced across two runs. Its fifth object also had the
least reason to exist — open south field, nothing to relate to. §19: if moving
an object 100px changes nothing tactically, question whether it is needed.

### What this did NOT change

`src/data/rooms.js` is the only source file in the diff. Bounds, walls, gates,
spawn, exit, objective, props, enemies, pickups, floor art, architecture,
perimeter, palette, the emissive layout, EnvLight, LIGHTS OUT and Vader are all
untouched. The other three arenas are untouched and `smoke-junction` reads them
from the same place as everything else.

### Open

- **The dark state lost seven console lights** with the three powered pieces.
  That was the intent — one lit terminal instead of a ring — but whether the
  centre now reads as too empty in a blackout is a handset question, and §22
  explicitly forbids answering it by adding light in this pass.
- **The reactor core prop and the two struts are still legacy assets** and are
  now, with three fewer cover objects around them, more prominent than before.
  Their migration is `§10s`'s open item and stays deferred.
- **The south-west piece is the weakest-justified of the four.** It exists for
  the player's route out of spawn rather than for the room's function, and it is
  the one to question first if the layout is revisited.

## 10v. THE REACTOR EMITS — the junction's last visible lie, and the end of it

`§10u` is the emergency lane guidance. Handset play **approved it**, and
approved the room: the junction stays genuinely dark, the approach fragments
improve orientation, they read as infrastructure rather than a glowing UI lane,
the centre stays black, SABER THROW / PULL / PUSH dominate immediately,
Afterimages stay threatening, and the saber keeps visual priority. Topology,
crossing, feeder connectivity, navigation, normal-power composition, lane count,
lane intensity, central darkness and the global LIGHTS OUT numbers are all
**frozen**.

One thing was still wrong, and it was a truth problem rather than a taste one.

### What the art claimed and what the room did

`paintReactorCore` paints a vertical stack of amber slats behind a grille. That
is a claim: *this machine is running*. In LIGHTS OUT the claim collapsed — the
slats are painted into the prop texture, the prop is in `roomLayer`, and the
blackout multiplies that whole group toward black. The biggest machine in the
room went out harder than the walls, while the interchange fixture 190px away on
the same screen came UP on emergency power. One frame carried both.

**And the reactor's only source could never have been seen.** It was a radial
`core` at (260, 352):

  - the machine's lit slot is at world **x 236..288, y 168..272**. The source sat
    **130px below it**, down at the base skirt;
  - `prop-core` is 304x344 at (260, 400) with origin (0.5, 1), so it occupies
    **x 108..412, y 56..400**, and it sorts at its own y of 400;
  - environment light draws at `ENV_LIGHT_DEPTH` **3**.

So the emitter and all but the outermost ~25px of its falloff were behind the
object they belonged to, and that remainder is the tail of the gradient, which
is nothing. The room's reactor was lit by a light nobody could see. This is the
prop-occlusion trap the hero machine's faces already exist to solve — it was
simply never checked on this prop.

### The fix, and the rule that admits it

`prop-core-glow`: ONE ADD-blended face, painted on the machine's own 76x86
canvas at the same scale 4, so registration is structural rather than a
hand-computed offset. `loadRoom` registers it from the LIVE sprite at the prop's
depth **+ 1**.

**One texture, not two.** The hero machine gets `prop-pod-glow` plus a
dead-at-normal `prop-pod-emer` because fixtures that were not lit come up when
its bus drops. A reactor core has no second composition — the same stack is
simply the only light left in the room — so a second texture would have been the
pod's composition borrowed rather than its doctrine reused. `smoke-junction`
pins the count at exactly one in both directions.

**Four values deep, and the fourth is nothing:**

| layer | what it is | why |
|---|---|---|
| core | the six slats over the painter's own hot band | the emitter |
| recess | a tight vertical wash + a warm rim down both cavity walls | a hole with lit walls is not a rectangle of paint |
| near metal | a wide faint wash on the cylinder, and the two containment-band stubs the slot interrupts | light INSIDE the machine rather than stuck on its front |
| housing | **nothing at all** | the shell stays as dark as the room |

The grille bars are painted by *neither* pass, so they stay dark and the stack
reads as light coming through something. The whole face is clipped to the
housing silhouette with one `destination-in` path, so contamination stops at the
metal.

**THE RADIAL POOL IS GONE AND WHAT REPLACED IT IS ONLY THE SPILL.** A vertical
slotted emitter does not throw a circle. The deck source is an
`emitter: false` vertical strip below the machine — the same contract the hero
machine's two deck spills use, and for the same reason: left on, the crisp
`TEX_FLAT` bar reads as a second object lying on the floor. It is **dead at
normal power**, because it is the one part of this pass that reaches outside
the prop's own rectangle.

### The face exemption's admitting rule just got wider, on purpose

`smoke-junction` §3 used to assert the junction carried **zero** faces, and the
reasoning was sound as far as it went: the exemption was granted to a prop whose
disappearance would erase a room's identity — the shuttle's argument, not this
room's, whose dark identity is its architecture.

Handset play found the hole. The admitting rule is not only *losing it erases
the room*; it is also **IF IT LOOKS LIKE AN EMITTER, IT MUST EMIT.** That is
narrower than a template and it licenses exactly one face here, on the one prop
in this room whose ART makes the claim. It is still not something a large prop
inherits: the junction's cabinets, struts and consoles declare nothing.

### Measured, because "it looks brighter" is not a locality claim

`tests/diag-junction-reactor-light.mjs` — one page load, both scenes paused, the
camera hand-scrolled, a shoot-until-two-frames-are-identical shutter, and the
reactor's own two parts switched off between shots:

| region | emergency mean gain | peak |
|---|---|---|
| the slot | **54.0** | 104 |
| the recess rim | 45.7 | 134 |
| the housing | 7.2 | 134 |
| the deck below it | 1.9 | 32 |
| the crossing | **0.00** | **0** |

Strictly decreasing, ending at literally zero on unrelated room pixels: a local
machine light, not exposure compensation.

**Normal power: 0 pixels changed outside the prop's own rectangle**, and a peak
of 19/255 inside it. The approved composition is untouched; the A/B crop is
indistinguishable at a glance.

### Cost

Display list is UNCHANGED — the `core` it replaces built two Images (radial
spill + radial hot), and the face plus the spill-only strip build two. One new
texture, 304x344 RGBA, ~408KB. `setPower` across the whole 58-part layer
measures 0.01ms and re-rasterises nothing; there is no update hook and no tween,
so per-frame work is zero by construction. Room load is 42-68ms across repeated
loads with the part count flat at 58 — no duplication.

### Two instruments were lying, and both were found the same way

**`_castBossMove` matches the registry id EXACTLY, and the ids are lowercase.**
`cast('saberThrow')` was refused every single time — in this rig and in
`shot-junction-lanes.mjs` before it — so the frame filed as SABER THROW was
whatever the boss's own state machine did next. `§10u`'s combat-hierarchy
evidence was photographed through that bug.

**Staging Vader beside the player KILLS the player,** and `_castBossMove`
refuses outright once `player.alive` is false. Restoring hp is not reviving.
Three frames came back under moves that never ran while every guard the rig knew
about — active move, guard stance, state machine — reported clear, and the
refusal reason printed as `unknown` until `player.alive` was added to it.

Both are the post-mortem's rule in a new costume: **a refused call reads exactly
like a failed one.** Every cast in both rigs is asserted now and prints why it
was refused.

### What is open

Nothing. The handset verdict closed it — see `§10w`.

*Superseded, kept because it is the shape of the question:* until the verdict,
the open item was the reactor's light, The deferred candidate
remains a full **reactor / interchange landmark migration** — and after this
pass the honest answer is that it looks much less necessary than it did, because
the perceived weakness was the machine not behaving like a machine rather than
the machine's shape. See `§0`.

Evidence: `docs/evidence/arena-pilot/junction-reactor-before/` and
`junction-reactor-after/`, matched stations, plus the A/B sheets.

---

---

## 10w. THE REACTOR JUNCTION IS HUMAN-APPROVED AND FROZEN 🔒

Handset play of the final build (`68a76c4`) passed. The room is **closed**. Do
not reopen any of it without NEW human play evidence — not a screenshot, not a
measurement, not a better idea.

### What the verdict covers

Everything. Explicitly frozen, so that a later session cannot argue a piece of
it was merely un-mentioned:

| frozen | where it lives |
|---|---|
| bounds 1400x1400, spawn, exit, gates, objective | `rooms.js` `corridor` |
| the 4-cover topology, its count and its positions | `rooms.js` `cover` |
| the open central crossing, and the 160px lane rule | `§10t`, `smoke-junction` |
| feeder connectivity and enemy flow | `§10t` |
| Vader's navigation inside this room | `§10t` |
| the `junction` perimeter style, its pier-and-lintel rhythm | `pixelArt.js` |
| the conduit floor language, regions, thresholds | `pixelArt.js`, `rooms.js` |
| normal-power palette and composition | `§10s` |
| emergency lane guidance: 8 fixtures, 2 per approach | `§10u` |
| lane intensities, the cool/neutral treatment, the no-crossing rule | `§10u` |
| the reactor's amber emissive face, its normal/emergency values | `§10v` |
| the reactor's local deck spill | `§10v` |
| global LIGHTS OUT values, timing and ownership (already frozen) | `§10j` |

The human's own words on the amber treatment, in motion: bright enough to
behave like powered machinery, local enough not to become an environmental AoE,
amber stays distinct from Vader's hostile red, the deck contamination is subtle,
the normal state stays restrained. And the composition it produces:

> cool guidance = orientation · amber reactor = room identity ·
> crimson Vader = combat threat

Three layers, three jobs, three colours. That is the thing the junction proves,
and it is the standard the fourth arena is measured against.

### The reactor migration is deferred INDEFINITELY

A full reactor / interchange landmark migration was nominally on the table for
three passes. It is now **off** it. The human approved the silhouette as good
enough and said explicitly that no migration is needed. Do not schedule it, do
not call it next, and do not treat "we once considered it" as authorization. It
comes back only if play evidence exposes a real problem.

### The four truths worth more than the room

**TOPOLOGY.** The eight-cover ring failed for three reasons, and all three
generalize: radial symmetry OCCUPIED the crossing, permanent geometry COMPETED
with combat geometry, and the gaps disagreed with large-actor clearance. The
replacement is stated relationally rather than as coordinates — open crossing,
peripheral functional cover, meaningful lane clearance, no furniture orbiting
the objective — because freezing coordinates is exactly what protected the bad
layout for as long as it survived.

**NAVIGATION — recorded engine debt, NOT to be fixed here.** `NavGrid.build`
tests a cell centre against a body rect inflated by a fixed 23px agent
clearance, which is right for the Ø40-48 rank and file and wrong for a Ø112
boss. Pathing said yes where physics said no, and a layout was broken for
exactly one actor size. **The junction was corrected through level topology,
and NavGrid was not touched.** Do not touch it now either. Remember it when
designing a tight space: measure the LARGEST body.

**LIGHTING.** *Declared emitter is not visible emitter.* A source at the wrong
depth under an opaque prop is functionally nonexistent, and it survived every
test in the suite because every test asked whether a source was DECLARED.
Environment validation must prove visual CONTRIBUTION, in pixels — see
`tests/diag-junction-reactor-light.mjs` for the shape of that measurement.

**EVIDENCE.** Two rig bugs, both of which produced photographs filed under moves
that never ran. `_castBossMove` matches the registry id EXACTLY and the ids are
lowercase. And restoring hp is not reviving: staging Vader beside the player
kills the player, and the cast then refuses outright. **A forced-move rig must
assert that the move it names actually began.**

## 10u. THE JUNCTION'S EMERGENCY LANE GUIDANCE — the dark state gets its plan back

`§10s` is the junction's art pass and `§10t` is its cover topology. Handset play
**approved the topology outright** — the centre feels open, enemies spill in
naturally, the furniture-ring problem is solved, Vader has room for his movement
vocabulary, FORCE PULL / PUSH / SABER THROW breathe, the south-west cover stays,
and the normal-power composition is good. All of it is frozen.

One thing came back: **LIGHTS OUT loses too much of the room's junction
identity.** Not a readability complaint — combat was explicitly fine, and the
verdict was not "I cannot see Vader". It was that the room becomes such a black
void that its four-way infrastructure stops reading.

### The problem is the topology pass's own success

The ring was bad level design and it had to go. It was also, accidentally, the
only thing standing in the middle of the room with a shape. Remove it and a
blackout at the objective leaves: the north and south wall bands both outside a
viewport whose camera centre is pinned inside y [598, 802], neither side wall in
frame, and exactly one lit object — the east control terminal, off at the edge.
`docs/evidence/arena-pilot/junction-lanes-before/dark-centre.png` is that frame.
Three of the four powered cover objects went with the ring, which was the intent;
what nobody could see until it was played is that the room's PLAN went with them.

### What was added

Eight `strip` sources on the junction's `emissives` list, tagged `guide: true`.
No new code path, no new texture, no new kind, no baked art. Two fixtures in each
of the four authored floor approaches, **dead at normal power** and modest under
emergency.

| approach | fixtures | colour | emergency | why that voice |
|---|---|---|---|---|
| west / reactor | 60px + 32px | cyan-biased `#a6e0ec` | 0.30 / 0.22 | the service artery; every pipe in the room runs into the interchange at its end |
| north / service | 52px + 32px | cool white `#bcd2ea` | 0.26 / 0.20 | the feeder way under the north gate |
| east / control | 52px + 32px | cool white, one step cleaner `#c6dcf2` | 0.26 / 0.20 | the control side has been the cleaner wall since the art pass |
| departure spur | **72px** + 36px | warm neutral `#f0e6cc` | **0.32** / 0.24 | the way out stays the easiest structure to rediscover |

The exit distinction is a longer segment and a warmer neutral, not a colour that
means "exit" — no green, no arrow. Warm-neutral is not amber: green sits at 96%
of red here, where the danger red the saber and the telegraphs own drops it under
a third, and `smoke-junction`'s existing channel test covers these automatically.

### Four rules held the list down

- **NOTHING ON THE CROSSING.** Not one emitter and not one pixel of spill enters
  `x[400,1000] y[400,1000]`. The composition is lit approach fragments around a
  DARK OPEN CROSSING that combat owns. The check is on the SPILL box, because the
  spill is what reaches the floor — a containment test on the emitter alone
  passes a fixture whose glow lies on the objective.
- **SEGMENTS, NEVER A LANE.** Two fixtures per approach, unequal in length, with
  a gap wider than the shorter one, covering 28-32% of each run and spanning at
  most 70% of it. **This is a SABER THROW problem before it is a taste problem:**
  the throw is a long saturated crimson corridor and it owns line language in
  this game by entitlement.
- **HELD TO ONE EDGE**, never up the middle — the same verdict the north conduit
  already took when it was drawn up the centre of its way. Each set sits on the
  edge its approach's own plumbing is not on.
- **NO BAKED SOCKET.** A recessed housing cut into the backdrop would be visible
  at NORMAL power, in a composition the human just approved, to buy believability
  for something only ever seen against a near-black floor. The recessed read is
  carried by the construction instead.

### The candidate that lost

**A (shipped)** — two fixtures per approach, one long one short.
**B** — three shorter, dimmer fixtures per approach, same edges, same colours,
same containment. B was built as a spec clone in `tests/shot-junction-lanes.mjs`
(`loadRoom` takes a spec object, so a lighting candidate needs no source edit —
the same trick the topology pass used for cover) and photographed at the same
stations minutes apart. **B's three even ticks read as a dash pattern**, which is
the runway language the brief forbids, and each fixture was individually too weak
to read as installed hardware. A's long/short pair reads as two different
fixtures. `docs/evidence/arena-pilot/junction-lanes-cand-*.png` is the sheet.

### Normal power is pixel-identical, and that is measured

Every guide is `normal: 0`, so `setPower(0)` sets all 16 parts `visible = false`
and the renderer draws nothing. `tests/diag-junction-normal-delta.mjs` proves it
in pixels: **0 changed pixels at all five stations**, against a control — the
identical measurement under emergency power — that reports ~5,800.

> **TWO HARNESS LIES COST A ROUND EACH HERE, AND BOTH ARE WRITTEN INTO THAT
> FILE.** A naive before-run/after-run screenshot diff reported 62,000-94,000
> changed pixels on a change that is invisible by construction: `paintBackdrop`
> consumes `Math.random` and nothing seeds it in a live run, so two page loads of
> the SAME build return different floor grime. And inside one page load, a fixed
> `waitForTimeout` after a camera scroll photographs the PREVIOUS station — which
> showed up as two stations reporting hundreds of thousands of changed pixels
> while the three between them reported exactly zero. Shoot until two consecutive
> frames are byte-identical instead. Pausing the Game scene is also not enough:
> the HUD is a separate scene with its own tweens.

`tests/diag-texture-hash.mjs` is byte-identical across all 87 generated textures
and all four backdrops. No baked art changed at all.

### Performance

Same-session A/B with `src/` stashed, on a container measurably slower than the
one `§10t` was measured on — so read the deltas, not the absolutes.

| | before | after |
|---|---|---|
| emissive parts | 42 | 58 |
| display list | 90 | 106 |
| roomLayer objects | 12 | 12 |
| wall bodies / LOS rects | 7 | 7 |
| new textures | — | **none** (the shared box and flat glows are reused) |
| backdrop | 7.48 MB | 7.48 MB |
| kit textures | 343 KB | 343 KB |
| room load | 82.3 ms | 71.4 ms |
| `setPower` | 30.3 ms | 24.4 ms |
| frame median, normal | 158.4 ms | 163.4 ms |
| frame median, dark | 184.6 ms | 180.5 ms |

Sixteen more ADD images, zero new memory, zero per-frame work — `setPower` is
still N alpha writes. The frame figures move by ±3% in both directions, which is
inside this container's spread.

### What `smoke-junction` now asserts, and all of it A/B's

Ten new checks, every one of them run against a deliberately broken build first:
a guide through the objective, a continuous lane down an approach, a fixture lit
at normal power, a guide brighter than the exit threshold, a dashed-line gap
rhythm, and guidance propagated into the frozen hangar. Each produced its own
finding. Intensities were left unfrozen for the handset to judge, and freezing
an unreviewed number is exactly the mistake the cover ring was. **SUPERSEDED:
`§10w` records the handset's verdict — the lane fixtures and their intensities
are approved and frozen with the rest of the junction.**

### Open, and honest

- **The exact centre is a partial answer, and the limit is the viewport.** The
  crossing is 600px wide inside a 720px viewport, so a fixture that obeys the
  no-crossing rule can be at most ~60px into frame from the objective. From dead
  centre the north way's guidance reads and the west way's inboard fragment
  clips the edge; the east way and the spur are off screen. The four-way read
  arrives as soon as the player moves, and it cannot be improved without either
  lighting the crossing or widening the camera.
- **The intensities were chosen against a desktop monitor**, as `§10s`'s were.
- **The exit is in the NORTH-east.** The brief called the departure spur the
  "south/exit route"; in this room the exit is at (1200, 200) on the top wall and
  the guidance was placed against the room, not against the brief.
- **The reactor core and struts are still legacy assets** and still deferred.

---

## 10x. THE FOURTH ARENA — the Detention Block, and whether this is a language

`§10n` is the chamber pilot, `§10q` the hangar, `§10s`-`§10w` the junction. This
is the last unstyled room, and the question it exists to answer is not "does
this room look better". It is **does CRIX have an environmental LANGUAGE, or
three one-off rooms.** The test was set as: reuse the SYSTEMS, reuse none of the
COMPOSITION — same world, different room.

### The room, audited before a word of art direction

The name is a trap and the geometry says so. Every number below was read out of
`rooms.js` and the live scene, not remembered:

| fact | value |
|---|---|
| bounds | **1600x1400** — the WIDEST arena, and the only one whose long axis runs east-west |
| spawn | (150, 700), the west edge |
| exit | (1450, 700) `side: 'right'` — **dead level with the spawn** |
| gates | (800,100) N, (800,1300) S, (1450,300) and (1450,1100) — **two on the east wall**, behind the way out |
| objectives | (500, 450) and (1100, 950) — diagonally opposed, pulled off the walk |
| `walls` | **EMPTY.** Not one solid structure on the deck |
| cover | 8, on a 3/3/2 grid: y=300 x{400,800,1200}, y=1100 x{400,800,1200}, y=700 x{600,1000} |
| props | `prop-post` (260,1230) body 200x110; four bunks, bodies 120x60 |
| perimeter | `cells`, thickness 64 |
| authored floor / light | **none** — no `architecture`, no `emissives`, no `grounded` |

**The plan is a WALK.** Enter one side, leave the other, straight through the
middle, with the two objectives pulling you off the line and reinforcements
coming from behind the exit. That is not a warren of cells, and building the
obvious detention-corridor fantasy here would have been writing a fiction over
a geometry that says something else.

### The viewport decided the composition, again

720x1196 of viewport pins the camera centre inside **x [360, 1240]** and
**y [598, 802]**. Two consequences, and both are structural:

- **The full WIDTH is reachable** — the only arena where that is true. The long
  axis and the visible axis are the same axis here.
- **World y beyond about 1100 is behind the touch controls** from every
  position the player can stand in, and the SOUTH band (y 1304..1400) is
  effectively never in frame at all. The junction lost a whole build to a
  landmark on its south wall; this room's only landmark, `prop-post` at
  (260, 1230), was already under the joysticks and had been its whole life.

So everything that carries is composed east-west, on the north band and the
east wall.

### What the baseline actually was

`docs/evidence/arena-pilot/detention-before/` — 40 frames.

- **SIX full-width saturated CYAN strip lights** at `stripEvery: 220` plus
  three pale accents, edge to edge over the props, the cover and the fight. The
  loudest thing in every frame. The same failure the chamber shipped in crimson
  and the junction in orange-red.
- **No large forms and no medium forms.** A flat hex deck at full contrast,
  twelve faint corner brackets, nothing else.
- **Eight identical `bush` consoles on a grid**, every one lit, every one
  carrying a painted red LED bar. In LIGHTS OUT they were eight equally pale
  boxes and the brightest objects in a room that was supposed to be dark.
- The bunks were painted from the Imperial family's top end and the observation
  post was glazed in a saturated cyan it had no light to justify — both
  brighter than the deck they stood on.

### The one sentence

> **A prisoner-transfer block: a long, deliberately exposed escort floor
> running the full width of the level between two banks of holding cells, from
> the intake end to a sealed processing gate.**

The room's frozen open middle stops being something the art has to work around
and becomes the fiction: **you are meant to be visible while you cross.**

### LARGE, MEDIUM, SMALL

**LARGE — three ideas.** The ESCORT FLOOR: 1408px of raised deck at `deckLit`
0.24, wall to wall on the traverse line, 280 tall, with nothing drawn inside
it. The two HOLDING APRONS: recessed strips in front of the cell banks, each
split into two unequal runs (620 and 634) by a 150px gap that lands exactly
where the room's own north and south gates are — the rhythm comes from the plan
rather than from a decoration. The PROCESSING GATE: the landmark, in the east
wall, described below.

**MEDIUM.** Two secured thresholds where the walk begins and ends; two large
bolted deck plates under the objectives, so the terminals stand on authored
ground; heavy `doorframe` mouths on all four gates; two short recessed service
channels at the bank foot.

**SMALL.** Three hatches and two vents, all of them out at the edges. The walk
carries nothing.

### The perimeter is the identity

`block`, thickness 96 (from 64 — a cell has to be deep enough to be a cell).
Same RULE as all three approved walls, none of their composition:

| wall | signature | period |
|---|---|---|
| chamber | pilaster / recess / machinery cabinet | 320 |
| hangar | truss column / panelling / bracket foot | 400 |
| junction | pier and lintel / conduit bank | 260 |
| **detention** | **cell front / jamb / barred mouth** | **176** |

**The period is the spatial argument, and this is the tightest in the game
because a cell is sized for one person.** **The signature is the bar** — nothing
else in CRIX draws slats across an opening; a chamber bay lands on the deck, a
junction bay crosses above it, this one CLOSES one.

Three modules and one rhythm: `cell cell cell service`, with exactly one SECURE
leaf per long wall — an armoured door with a HORIZONTAL interlock bolt across
it, when every other bar in the wall is vertical, so the bolted cell is legible
from the pattern before any light is involved. Occupancy varies by a fixed hash
of the bay index (never random: a backdrop is repainted on every load, and an
occupancy that reshuffled would make the block a different place each time).
North is the fuller run, south the emptier one — the two long walls are not
each other's mirror.

### The landmark, and the fourth landmark class

**THE PROCESSING GATE**, east wall, centred on the exit at y=700. The chamber's
landmark is a freestanding machine; the hangar's is a door you go through; the
junction's is infrastructure converging on a sealed wall. This one is a
**CHECKPOINT** — a gatehouse with its shutter down and the way out cut through
its middle. Two unequal bastions (the northern one carries a control face), a
lintel house spanning the opening, and slatted shutter reveals either side of a
doorway that is left completely clear.

It is on the east wall because that is where the walk ends and because the east
wall is one of the two the camera clamps let this room show. It is deliberately
NOT a machine: no pipes, no cores, no faceted housing. It is a wall thickened
around a hole.

### The dark state: *the room disappears, but the containment system stays armed*

The fourth emergency identity, and a different KIND of answer from the other
three. The chamber's is powered hero machinery, the hangar's is deployment
systems, the junction's is wayfinding plus an amber reactor. **None of those is
available here and none was borrowed:** this room has no machine, and it does
not need to say where the doors are, because it has one way out and the whole
room points at it. What a detention block has on its emergency bus is LOCKS.

Fourteen sources. Eight cell-lock lamps — five north, three south — cold
white-blue, `normal === emergency`, on SOME cells at irregular intervals and
keyed to the same occupancy the wall painter draws. Two secure-door interlocks,
amber, **dead at normal power**, which are the room's authored second state.
Three gate sources, the brightest in both states. One intake lamp.

**Four rules held the list down, and each is a way this could have gone wrong:**

- **NOTHING AUTHORED STANDS IN THE WALK.** No source and no spill is inside
  x [300, 1280] y [560, 840]. The two lit objects on the walk are the frozen
  cover positions at (600,700) and (1000,700), lit by the shared console kit
  from their own art — that is the CHECKPOINT and it is the composition, not an
  exception to it. What the rule forbids is authored floor light down the
  middle, which would be the junction's cover ring drawn in light.
- **OCCUPANCY, NOT A ROW.** A lamp on every cell is an outline of the playable
  space, and two parallel dotted lines down the long walls is a corridor drawn
  in light. Scattered, they are a handful of doors that still have someone
  behind them.
- **NOMINAL LAMPS DO NOT SHOUT.** A lock says "holding" whether anyone is
  watching. They become the brightest thing in the room by SUBTRACTION, which
  is the honest way for a battery-backed system to win.
- **NO RED, AND NO GREEN EITHER.** Red is three arenas old. Green is new and
  specific to this room: **enemy bullets are green**, and a scatter of small
  green points along both walls during a blackout is incoming fire that is not
  there. `smoke-detention` channel-tests both.

### The cover, and what a frozen grid can still be fixed by

The eight positions are exactly the baseline's. Moving them would be a
level-design pass wearing an art pass's clothes, and the junction's clearance
failure does not exist here — the tightest neighbour gap is 400px against a
Ø112 boss. What changed is WHICH OBJECT stands where:

- **Three powered, five not** — the same ratio the hangar and the junction both
  landed on, and for the same reason: cover that declares nothing in
  `CONSOLE_KIT` takes the `prop` tint and GOES OUT.
- **The three powered are not symmetric** — the two on the walk and one in the
  north-east. The checkpoint being the lit part of the room is the
  composition; a lit ring would be the grid again, in light.

Two bounded kit additions, both on the frozen 28x28 canvas and the frozen 70x70
body: `dt-con-lock`, ONE new console FACE (a lock board, not a display — you
read a lock board at a glance and a terminal by staying at it), and `dt-bench`
in two variants, the unpowered mass.

### Three things that were measured and put back

- **A `sink` inset in the gate mouths was a PIT.** 150x300 of near-black across
  the square metre the player walks through to enter the room — the one lie a
  room may not tell about where it can be walked. The gate approaches are plain
  deck now.
- **A `rib` at 0.55 across the walk was a BARRIER.** 20x14x280 of lit bar at the
  proportion of something to walk round, in the one place the room must not
  suggest there is anything to walk round. 0.34 and thinner.
- **The gate interlocks at 92x6 / 0.66 were UI.** Two crisp white lines either
  side of a doorway stop reading as fixtures. 56x8 at 0.52 is a lamp housing.

### Measured

**Darkness is a comparison, not a threshold** — this deck is a different value
from all three approved rooms, so the only honest check puts them side by side.
Mean luminance under LIGHTS OUT, both scenes paused, sampling the play window
only (the HUD bar and the touch controls excluded, because the joysticks are
the brightest thing on screen in every arena):

| room | station | mean | peak | % over 40 |
|---|---|---|---|---|
| **detention** | the walk, centre | **4.90** | 255 | 1.08% |
| **detention** | objective NW | **4.28** | 204 | 0.83% |
| **detention** | the gate | **9.09** | 208 | 3.09% |
| junction | the crossing | 5.82 | 208 | 1.74% |
| junction | west approach | 7.83 | 210 | 3.51% |
| hangar | centre | 5.65 | 204 | 1.21% |
| chamber | the nave | 3.36 | 204 | 0.45% |

Detention's dark state is **darker than both the junction and the hangar** and
its gate is the one bright place, which is the intent.

**Cost.** 44 EnvLight parts — the FEWEST of the four (chamber 66, hangar 60,
junction 58). Room load 50-85ms, the same band as the other three. `setPower`
across the whole layer **0.0105ms**, re-rasterising nothing. **Zero new
per-frame work**: no update hook, no tween, no shader. Three new 112x112
textures, **147KB** total. Part count flat at 44 across five consecutive loads
and after a tour of the other three arenas.

**Other rooms, hashed.** `tests/diag-texture-hash.mjs`, before against after:
the only differences are the three NEW detention textures, the three re-toned
detention-only props, and the detention backdrop. **The hangar, corridor and
vader backdrops are byte-identical**, and every shared texture — the console
kit, the crates, the hero machine, the shuttle, every perimeter — is unchanged.

### A PRE-EXISTING LEAK THIS PASS FOUND AND DID NOT FIX

`GameScene._clearRoomEntities` sweeps the room layer with
`this.roomLayer.getChildren().forEach((o) => o.destroy())`. `getChildren()`
returns the group's INTERNAL array and `destroy()` removes the member from it,
so the iteration **skips every other element** and one object survives each
room load. Measured: the display list grows by exactly **+1 per load**, and the
survivor here is the hangar's wall console standing in the detention block at
(148, 106). Two lines above it, the enemy sweep already uses `.slice()` for
precisely this reason.

**It is pre-existing and it was NOT fixed in this pass.** Verified on the
pre-change build at the identical +1 rate. Fixing it removes leaked objects
from every room, which means it changes what the three APPROVED arenas draw —
and a shared change that alters an approved room is exactly the case where the
brief says stop and report rather than proceed. It needs its own change with
its own evidence.

### What is open

Everything, until a human plays it. Nothing here is frozen. Specifically not
answered:

- **Whether the cell-lock lamps read at handset scale.** They were raised twice
  against a desktop monitor and are deliberately not pinned by a test.
- **Whether the south bank is worth what it costs.** It is effectively never in
  frame; it is authored as background, at 3 lamps against the north's 5, and
  the honest answer may be that it should carry less still.
- **Whether the north band is tall enough to read.** 96 of thickness is ~70px
  on screen once the HUD bar is subtracted, and the cells are small in it.
- **`prop-post` is still under the joysticks**, and it is unlit on purpose:
  declaring a face on an object almost nobody sees is light spent in the dead
  zone. Moving it is a solid body move, which this pass was not allowed to make.
- **The 3/3/2 cover grid is still a grid.** It is broken by texture and by
  power, not by position.

Evidence: `docs/evidence/arena-pilot/detention-before/` and
`detention-after/`, 40 matched frames each — stations, two motion runs (one
along the walk, one along the cell bank for shimmer), a dense wave in both
power states, and Vader with four asserted casts.

## 10c. The narrative system
## 10c. The narrative system

**The ledger has always remembered; nothing spoke.** `nemesisLedger.js` tracks
who got away, whether it drew blood, how many times you have met and who
inherited a dead one's grudge — and the entire payoff was a 26px medal in the
`score-medal` lane that flew past in one second. A nemesis that nearly killed
you in sector 4 was indistinguishable from a fresh roll. This is the other half.

**Three files, and the split matters:**

| file | what it owns |
|---|---|
| `src/data/nemesisDialogue.js` | the lines, and which one is chosen. Pure — no Phaser, no `Math.random()`, rng injected, same contract as `nemesisLedger.js` |
| `src/scenes/DialogueScene.js` | the card. Knows nothing about the ledger; takes a `{bust, name, color, sub, text, traits}` and renders it |
| `GameScene` | the five hooks, and the queue |

**A line is a gated pool entry, not a switch case.** `{ id, kind, priority,
when(ctx), text(ctx) }`. `pickLine` filters by beat, then by `when` against
ledger state, then drops anything already spoken this run; only when a beat's
whole pool is exhausted does it reset that beat's ids. `priority` lets a line
that knows something specific ("you left me on sector four") beat the generic
one while it is unspoken. `grudgeLine` is still a switch and is still right to
be — four labels on a banner should be stable. Speech should not.

**`ledger.spoken` and `ledger.vader` are on the LEDGER, not the scene.**
`GameScene` is reused across `scene.start()` (see §the note at GameScene.js:83),
so a spoken set on the scene would survive into the next run and silence lines
the player has never heard. `ledger.vader` exists because Vader has no ledger
entry — he is not rolled, carries no traits and never leaves for good — and
"you made me withdraw last time" needs somewhere to read from.

**The card is a FULL STOP.** It pauses Game and HUD and waits for a tap. That is
only affordable because it is rare, and the thing that keeps it rare is
`_nemesisArrivalDialogue` returning null for a nemesis with no ledger entry. **A
first-time stranger raises nothing** — it keeps the banner and trait line it
already had. If cards ever start appearing on every mini-boss spawn, that gate
is what broke; `smoke-dialogue` asserts it directly.

**Who speaks, and where:**

| beat | site | who |
|---|---|---|
| arrival | `_spawnMiniBoss` | a RETURN or an HEIR only |
| death | the `enemy-died` handler | any nemesis — `recordKill` returns the entry, which is the last moment the pre-death state exists |
| it killed you | `_handlePlayerDeath` | respawn path only, never `defeat()` |
| Vader arrives | `spawnBoss` | every encounter |
| Vader withdraws / falls | `boss-wounded` / `boss-died` | `ledger.vader` is written BEFORE the line is chosen |

**Vader gets no card when he kills you** — only the `killedYou` record. Being
made to sit through a speech before you can get back up is the pace cost with
none of the payoff, and he has a line about it waiting for his next entrance.

**The busts are never tinted.** `setTint` multiplies every channel, so a white
stormtrooper helmet becomes a flat wash of the nemesis colour and every
archetype looks alike again — which is the problem the busts were painted to
solve. The colour goes on a glow layer BEHIND the bust, inside the portrait
recess. The recess itself is not decoration: drawn straight onto the plate, the
32x36 art ends at a hard edge mid-shoulder and reads as clipped.

## 10d. Nemesis duels

The verdict that started this: *"I don't want the Nemeses to be same as normal
enemies but just enlarged, they can be killed in 1-2 supers... the explosive
nemesis literally explodes on impact with me."* Four measured causes, four
fixes.

**1. The bomber deleted itself.** `bomber` is a legal nemesis base and
`EnemyBomber` ran stock contact logic — `_detonate()` sets `hp = 0` and calls
`die()`. A body with 6× hp, traits, regalia, a generated name and a ledger
grudge ended its own fight by walking into you, so its entire hp pool was
unreachable. A nemesis bomber now does a **recoiling contact burst** on a
cooldown (`_contactBurst`, `Enemy.js`) instead: it still explodes, because that
is the archetype, but as pressure rather than suicide. `smoke-duel` gates this
directly — it is the cheapest thing in the file to regress by accident.

**2. There was no encounter.** The nemesis was one more wave member with the
trash drip continuing around it. A telegraph is a promise about which patch of
floor is about to hurt and it cannot keep that promise through a crowd, so every
curated move built on top was wasted.

`_beginDuel` expresses the lockout **through the existing wave phase machine**
rather than a new one: the duel wave spends its whole spawn budget up front, so
the drip has nothing to release, and `clearing` then waits on the nemesis
exactly as it would wait on a wave. One state machine, and it already knows how
to end. Trash already on the floor is *dismissed*, not killed — a kill would pay
score for enemies the player never fought and fire every volatile death blast at
the moment the duel is trying to establish its read.

**3. Nothing said it was a fight.** `HUD` now draws a **duel bar** with the
nemesis's name in its own tint and white pips at 66% and 33%, which is where its
phases fire. The bar reads hp **per frame** rather than on a damage event:
damage arrives from bullets, melee, blasts and regen, and an event-driven bar
would desync the first time a new source was added.

**4. Movesets were chosen by trait alone**, two per nemesis, cycled in fixed
order, first cast a full `everyMs` (7.5–11s) after spawn. So an armored grunt
and an armored shooter played identically, and a short fight showed one move.

Identity now comes from the **base** (`KITS` in `nemesisMoves.js`) and traits
graft one move on top (`TRAIT_MOVES`). `grunt` and `bomber` are authored; the
other three draw from the original five while their kits are built — real moves,
not stubs. First cast is 2s in, and cadence tightens per phase.

| move | base | the idea |
|---|---|---|
| SLIDE & SMASH | grunt | Combo. Telegraphs the slide, then telegraphs the smash **again** at wherever the slide actually stopped, so beating the lane earns a decision rather than a free window |
| TRIPLE DASH | grunt | Three links, each re-aimed at where you went after the last |
| MORTAR VOLLEY | bomber | Four shells; answered by moving continuously, not by one dodge |
| MINEFIELD | bomber | Changes the *shape* of the arena rather than threatening one patch |
| CHAIN DETONATION | bomber | r=220 against a 228px dash. Escapable, barely — baited, not reacted to |

### Testing a nemesis without playing to sector 3

The first nemesis a run can meet is at **sector 3** — mini-bosses come only from
the `detention` arena (`ARENA.detention` is the one wave list with
`miniBoss: true`). Checking one change therefore meant playing two rooms first,
every time, on a phone. That is why a dash covering a sixth of its lane survived
a whole pass: nobody replays to sector 3 to watch the same 800ms telegraph again.

`?duel=` drops straight into the fight on load. URL rather than a menu so it can
be bookmarked on the handset and re-opened with one tap, and so a specific fight
can be handed to someone else exactly as it was seen.

```
?duel=1                          a random nemesis, right now
?duel=bomber                     that base
?duel=grunt:armored,colossal     that base with those traits
&move=slidesmash                 it casts ONLY that move, on a 2s clock
&sector=12                       scale it as if the run were that deep
&nodlg=1                         skip the dialogue cards
```

Combine freely: `?duel=grunt:armored&move=slidesmash&sector=12&nodlg=1`

It skips the title, places the nemesis **on screen** rather than at the farthest
gate (`_spawnMiniBoss` puts it there so it can make an entrance, which is right
in play and useless for a debug link), and polls for a live player rather than
guessing a delay — the first version fired against a half-built scene, returned
at its own guard, and did nothing at all silently.

The debug panel (Pause → DEBUG) still has the trait loadouts and FORCE MOVE for
when you are already in a run.

### Traps this pass left behind

- **A chained move can outlive the move that owns it.** Timers resolve coarsely
  on a slow frame, and TRIPLE DASH's third link once *started* after the recover
  beat had already run — so the combo finished in a wind-up pose. Any move that
  schedules its own links needs an `h.over` flag set at the impact beat; a
  generous `actMs` alone is a race, not a fix.
- **`onEnd` on the last link of a chain fires after RECOVER.** Setting a pose
  there unconditionally overwrites the recovery pose.
- **A second zone in the same move must be `anchor: 'world'`** if it marks a
  place rather than a body — otherwise it drifts with the caster's recoil and
  stops being a promise.
- **A dash must not outrun the lane it drew.** The telegraph is a promise about
  which floor is dangerous; a body travelling past its own zone hits players who
  correctly stepped clear. `dashPx` on the move records the intended travel and
  `smoke-moves` asserts both that the dash covers it and that it does not exceed
  `laneLen`. For a combo, `dashPx` is the TOTAL and `dashLinks` says how many
  links to divide it by.
- **`charge()` re-asserts velocity every frame, and the thief was never drag.**
  Setting velocity once and coasting meant every dash in the game decayed almost
  immediately. This entry used to say enemy bodies carry `setDrag(900,900)` and
  that `charge()` suspends it. **That is false** — the only `setDrag` on an enemy
  is `Enemy.js:241`, inside `die()`, for the corpse slide. The real thief is the
  AI: `Enemy.preUpdate`/`Boss.preUpdate` rewrite velocity every frame, so a
  set-and-coast dash is overwritten rather than damped. `charge()` therefore
  re-asserts on a 16ms timer and holds `_movePlanted` for the duration, and the
  general rule survives the correction intact: **restore whatever you suspended
  on cancel as well as on completion**, or a cancelled charger keeps the
  suspension for life.
- **RITE's interrupt is a flat damage bar** (`RITE_BREAK_DAMAGE`), not a
  fraction of max hp. The old `> hpMax * 0.06` scaled the wrong way: the tougher
  the nemesis, the more the interrupt demanded, so the one move whose correct
  answer is offence stopped being answerable on exactly the enemies it mattered
  against.

## 10e. Combat text and the information hierarchy

The screen is loud on purpose. The problem this section records is that at peak
it was loud *undifferentiated* — a crit and a grunt chip were nearly the same
object, so nothing outranked anything, and the fight disappeared under its own
scoreboard. Measured on the build that shipped before this pass
(`tests/diag-combat-text.mjs`, evidence in `docs/evidence/combat-text/`):

| | before | after |
|---|---|---|
| peak concurrent labels | 79 | **28** |
| peak labels overlapping a body | 46 | **14** |
| crowded wave — labels on a body | 42% | **25%** |
| nemesis duel — labels on a body | 43% | **23%** |
| peak labels on a live danger zone | 5 | **1** |
| `Text` allocations at peak | 219/sec | a fixed pool of 26 |

**The intended rank, and it is a gameplay statement, not a style one:** lethal
space (telegraphs) → bodies and weapon action → CRIT → ordinary damage.

### What the system is

Everything below lives in `FX.js` (`damageNumber`, `DMG_TIER`, `DMG_POOL`),
`HUD.js` (`showCombo`, `showBanner`) and the three call sites in `GameScene`.
There is deliberately **no general UI framework** — the problem did not need one.

- **Two tiers.** `minor` 21px/420ms, `major` 34px/780ms. The RATIO is the
  mechanism: making ordinary damage smaller is what makes a CRIT read as
  special. Shrinking everything equally would have bought a quieter screen with
  the same confusion still in it.
- **A fixed pool of 26** is the clutter bound. Not primarily an allocation
  optimisation — it is the only limit that cannot be defeated by a faster
  weapon, a bigger crowd or a longer combo, because it does not depend on hit
  rate at all.
- **One CRIT per contact AREA** (96px / 380ms), re-punched rather than
  restacked. Keyed on position, not entity: per-enemy keying still stacked
  identical labels whenever two foes half a body apart both crit. Only the
  label coalesces — the damage numbers stay discrete, because separate impacts
  are the tactile feedback and merging them is a lie about how many landed.
- **No label on a lethal telegraph.** Candidate slots are scored with each
  zone's own `contains()`, so the check and the hit test cannot drift apart.
- **The combo splash escalates**: routine streaks quick and modest, x10+ the
  full slab, every tenth a white flourish.
- **Lanes arbitrate**: the banner steps clear of the duel readout, the combo
  splash steps clear of the banner.

### Traps this pass left behind

- **A hit on a boss fires TWO damage events** — `boss-hit` *and* `enemy-hit`.
  See the CLAUDE.md trap; this is the one most likely to bite next. It is why
  `boss-hit` now draws no damage number at all.
- **Score the drift destination, not just the spawn point.** The first
  telegraph-avoidance check tested only where a label appeared, and made the
  duel case *worse* than the code it replaced — the drift pushes away from the
  player, which in a duel is precisely the direction of the nemesis and the zone
  it is standing in. Labels were being launched into a telegraph from a start
  position that had been checked and cleared.
- **Tier a counter by MAGNITUDE, never by divisibility.** The first combo
  tiering used `n % 10 === 0`, which drew **x114 smaller than x20** — the
  display contradicting the achievement it was reporting.
- **Anchor to the drawn sprite, not to `cfg.radius`.** `_makeElite` grows the
  collider on a different curve than the art, so a label anchored to the physics
  constant lands inside a big nemesis's chest. Use `_headroom()`; the hp bar had
  the identical defect.
- **Depth is asymmetric** — see §6. Combat text at 30 is *above* every telegraph
  and *below* the whole Y-sorted actor band. That asymmetry is the entire reason
  the telegraph-avoidance check has to exist: draw order will not save you.

---

## 10y. DETENTION'S SECOND STATE — the handset said too black, and what changed

`2462592` went to the phone and came back with most of the room approved:
topology, open traversal, cover layout, normal-power composition, the
cell-block and processing-gate concepts, combat readability and Vader's
gameplay in it. One thing was rejected:

> The room becomes too black and visually empty during LIGHTS OUT. Combat
> remains very readable, but the environment loses too much identity. It needs
> more authored lighting and some attractive floor shine / reflected light like
> the stronger dark states in the other arenas.

### THE RULE THAT WAS WRONG, AND WHY IT LOOKED RIGHT

`§10x`'s first rule was NOTHING ON THE ESCORT FLOOR: not one emitter and not
one pixel of spill inside y [560, 840]. Every argument for it still holds — the
walk is where the fight resolves and the junction's cover ring is what happens
when a room's composition stands in its own way. It was wrong anyway, and the
frame that proves it is `dark-centre`.

**At the room's exact middle the camera shows x [440, 1160] and y [102, 1298].**
The north containment bank is at y 96 — ABOVE the top of that view. The south
bank is at y 1304 — behind the joysticks. So a rule that kept every fixture off
the walk kept every fixture out of the picture the fight happens in, and what
was left at dead centre was the player, two consoles and black. Measured as an
emergency light budget inside that rectangle (intensity x spill area landing in
view) it was **0.003 square megapixels**. It is 0.084 now — 28x.

A room can pass every negative rule it was given and still lose the argument.

### WHAT WAS ADDED: RECEIVED LIGHT, NOT MORE FIXTURES

Fifteen new sources, and **fourteen of them carry `emitter: false`** — a spill
with no source of its own, because the source is a fixture that was already
declared and what is wanted is the light it throws. That is structural, not
stylistic: an `emitter: false` strip draws its soft box and NO `TEX_FLAT` bar,
so there is not one hard edge anywhere in the set and none of it can read as a
painted mark. **THE FLOOR IS NOT GLOWING. THE FLOOR IS CATCHING.** A lit bar
lying on the deck is the full-width cyan strips this room was built to remove.

Every entry is SOURCE -> SURFACE -> FALLOFF:

| source that already existed | surface it now lands on | state |
|---|---|---|
| three of the five north lock lamps | the cell fronts they are bolted to | both, leaning emergency |
| the same three | the deck in front of those cells | both, leaning emergency |
| one south lock lamp | its cell front, and the deck below it | both, weakest in the room |
| the two secure-leaf interlocks | the deck at each bolted door | emergency only |
| the two checkpoint consoles | their own deck, on opposite sides | both, leaning emergency |
| the gate's jamb interlocks | the threshold in front of the doorway | both, strongest catch |
| the gatehouse control face | the bastion it is mounted on | both |
| a new north-bastion interlock | itself | emergency only |

### THE FOUR RULES THAT KEPT IT FROM BECOMING A RUNWAY

**SPARSE AND UNEQUAL.** Three catches under nine north bays, ONE under the
south wall's. A catch is NOT the partner of a lamp — two of the five lit north
bays get none — or the pair becomes a rhythm and the rhythm becomes a lane. No
two catches share a length, a reach or an intensity.

**THE CENTRE OF THE WALK STILL RECEIVES NOTHING**, and the width of that centre
is derived rather than chosen: x [720, 880] is 160px, the junction's own lane
(Ø112 boss plus NavGrid's 23px agent clearance a side), the narrowest gap this
game ever calls open floor. Both console catches stop clear of it by more than
a body width. That is what holds a large black negative space in the middle of
every frame.

**THE GATE'S EXTRA PRESENCE WAS SPENT ON MATERIAL, NOT ON THE PANEL.** The
obvious move for "make the landmark more present" is a bigger screen, and at
that size a bigger cyan rectangle stops being a monitor and becomes UI. The
screen is untouched. What changed is the gatehouse material around it — a
threshold reflection on the deck in front of the doorway and a graze up the
bastion the control face is mounted on. Before, the panel was a cyan rectangle
floating in black; now it is the lit part of a structure.

**AN `led` MAY NEVER BE LOUDER UNDER EMERGENCY THAN AT NORMAL POWER.** The
first build of the new bastion fixture was an `led` at 0.14 -> 0.38 and
`smoke-detention` failed it, correctly: a nominal lamp says the same thing
whether anyone is watching or not. It is a `strip` now — an interlock that
engages when the bus drops, dead at normal power, shaped like the bolt it
belongs to, the same language as the two secure leaves.

### NORMAL POWER

Unchanged in kind. Every new contribution is between 0.04 and 0.11 at normal
against 0.20-0.58 under emergency, and six of the fifteen are `normal: 0`.
`normal-centre`, `normal-gate` and `normal-cells` are matched pairs at
byte-identical camera positions.

### COST

| | before | after |
|---|---|---|
| detention EnvLight parts | 44 | 60 |
| detention display list | 95 | 111 |
| hangar / junction / chamber display list | 110 / 102 / 99 | unchanged |
| textures | — | none added |
| per-frame work | none | none |

`setPower` is N alpha writes on a state change and rasterises nothing, so
sixteen more Images cost sixteen more alpha writes twice per blackout.

### THE EVIDENCE, AND ONE THING THE RIG WAS GETTING WRONG

`docs/evidence/arena-pilot/detention-lo-before/` and `detention-lo-after/`,
eighteen matched frames each, captured by `tests/shot-detention-lo.mjs`.

**A MATCHED PAIR NEEDS A CAMERA THAT IS PLACED, NOT FOLLOWED.** The first two
runs of that rig were not comparable and it took a printed scroll value to see
it: the live follow lerps at 0.22, and at the harness's ~20fps it settled 50px
NORTH of the player on one run and 50px SOUTH on the next — 100px of
disagreement between two halves of a pair meant to differ only in lighting. The
rig now stops the follow and sets `scrollX/scrollY` by hand (the world bounds
still clamp it), and prints the scroll at every station so the next session can
see the pair is matched rather than trust it. `shot-detention.mjs` still uses
the follow and has the same weakness.

### THE ROOM-TRANSITION LEAK, FIXED

`_clearRoomEntities` swept `roomLayer.getChildren().forEach((o) => o.destroy())`.
`getChildren()` returns the group's LIVE array and a destroyed member removes
itself from it, so the splice ran under the loop's index and every other element
was skipped; the `clear` on the next line then dropped the survivors from the
group while leaving them on the scene's display list forever. Measured at +6
display objects per four-room rotation, and visible in play as a hangar wall
console standing in the detention block. Both sweeps now take `.slice()` — the
grenade sweep four lines down had the identical shape. `tests/diag-room-leak.mjs`
is the probe and asserts a fixed point across three rotations.

### WHAT WAS OPEN — CLOSED

The dark state went to the handset, which approved the pass and asked for the
floor (`§10z`) and then the consoles (`§10aa`). **`§10ab` is the freeze.** The
weakness flagged at the time — the western half of the walk, roughly
x [300, 600], where the intake wall's one quiet lamp and the west checkpoint's
catch are all there is — was judged acceptable in play: you are walking AWAY
from the lit end there. It is recorded because it is true, not because it is
open.

---

## 10z. THE FLOOR — why the hazes were not enough, and what a reflection is

`a88ee50` went to the phone. Everything in `§10y` was approved — the cleanup
fix, the darkness level, combat readability, the gate improvement, the local
blue/amber haze, the containment concept — with one thing still rejected:

> The new hazes are cool and should stay, but the room still feels dead. This
> is not the satisfying floor lighting / shine I wanted. I still feel like I am
> walking through blackness between glowing objects.

### THE DIAGNOSIS IS GEOMETRIC AND IT IS IN `EnvLight`

A `strip`'s spill is `len + reach` wide by **`t + reach * 2.6` tall**. Its
softness inflates BOTH axes, so asking for a wide soft catch necessarily asks
for a tall one. Every one of §10y's fourteen catches is therefore a
tall-ish soft mass sitting over the deck — which is exactly what the handset
saw and named: light in the AIR over a floor, not light ON a floor. No
intensity change could have fixed it, because the problem was never the amount.

**A SURFACE REFLECTION IS FLAT.** Long on one axis, shallow on the other, low
in opacity, lying on the plane. The aspect ratio IS the material claim: it is
what says *hard polished deck* rather than *atmosphere*.

### THE `floor` KIND

`EnvLight` gained one case, and it is the only kind whose footprint is stated
outright (`w`, `h`, optional `angle`) instead of derived from an emitter's
dimensions. Same mechanism as everything else — one ADD-blended image of the
separable box texture, whose whole documented property is that it stretches to
any ratio without the corners going wrong. No shader, no per-frame work, no new
texture, and a room that does not ask for one is byte-identical.

**A `floor` SOURCE NEVER CARRIES AN EMITTER**, structurally: the case has no
`TEX_FLAT` branch at all. If the thing casting the reflection can be seen, it
is already declared somewhere above it.

### THE NINE, AND WHAT PAID FOR THEM

| reflection | shape | reads as |
|---|---|---|
| gate threshold, contact | 262x58 | the strongest catch in the room |
| gate threshold, tail | 316x30 at -2° | it reaching further west |
| two north cell fronts | 268x38 at +5°, 214x32 at -4° | light off two lit doors |
| north secure leaf | 150x24 at +3° | the only amber on the deck |
| west checkpoint console | 196x38 | a machine on a hard floor |
| east checkpoint console | 122x28 | barely there, on purpose |
| south bank | 190x28 at -3° | the emptier wall, faintest |
| intake end | 168x34 at +3° | the end you are walking away from |

**THE ROOM DID NOT GET BRIGHTER TO PAY FOR THEM.** Six of §10y's hazes were
turned down by 0.06-0.10 first — the three north deck catches, both console
catches and the gate threshold. The budget moved from volume into surface,
which is the change the verdict actually asked for.

All nine are `normal: 0`. A polished floor throwing a visible reflection is
what a room looks like having lost its ambient and kept two fixtures; under
normal power the deck is evenly lit and there is nothing to reflect. That is
also what keeps the approved normal state untouched.

### THE CORRECTION THAT MADE IT WORK, AND IT IS WORTH THE PARAGRAPH

The first build threw the two north cell reflections north-south, as 46x196
columns — the intuitive direction for light leaving a wall. They photographed
as **SHAFTS OF FOG standing in the room**, which is the same failure the hazes
had, in a narrower costume. HEIGHT IS WHAT MAKES A SOFT SHAPE VOLUMETRIC. They
are 7:1 and 6:1 and shallow now, and they lie down.

They are also CANTED a few degrees off the wall they came from. Level with it
they would have been two short bands parallel to the deck's own long axis,
which is a lane in embryo. `smoke-detention` holds the rule generally: every
reflection at least 3.2:1, no two sharing a footprint, none longer than 420px
so nothing can cross the room.

### COST

| | §10y | now |
|---|---|---|
| detention EnvLight parts | 60 | 69 |
| detention display list | 111 | 120 |
| hangar / junction / chamber | 110 / 102 / 99 | unchanged |
| textures | — | none added |
| per-frame work | none | none |

### EVIDENCE, AND ONE MORE RIG BUG

`docs/evidence/arena-pilot/detention-fl-{before,after}/`, eighteen matched
frames each. `dark-gate` is the clearest pair: before, a rounded blob against
the wall with black deck west of it; after, a long flat sheen running out
across the floor.

**A ROOM BANNER IS HUD TEXT LYING OVER THE FRAME.** `loadRoom` schedules the
objective hint on a delay, so it can arrive minutes into a rig run and
photograph as a headline across the arena — one `dark-centre` was lost to it.
The rig kills the banner at the shutter now, alongside the camera flash and the
sector tint, for the same reason.

### WHAT IS OPEN

Nothing here. Handset play of `77975da` approved the floor treatment and found
one more thing — see `§10aa`.

---

## 10aa. THE CONSOLE — the light was behind it, and why no test could see that

`77975da` went to the phone. The floor treatment was approved and told to stay,
along with everything else in `§10y` and `§10z`. One thing came back:

> The powered consoles currently read like: dark console + LED strip / blue
> light installed behind it + haze around it. The actual screen / illuminated
> controls on the console face are comparatively dark. This is backwards
> physically.

### THE DIAGNOSIS IS A DEPTH CONSTANT, AND THE ROOM WAS BUILT EXACTLY AS
### DESCRIBED

`EnvLight` draws every source at `ENV_LIGHT_DEPTH` — **3** — which is the
project's readability gate: below the whole actor band, so environment light
can never draw over a bullet, a telegraph or the saber. A cover console sorts
at **`y + 56`** under a 112x112 opaque sprite.

So for a console screen declared in `CONSOLE_KIT`:

| part | where it is | what happens to it |
|---|---|---|
| the `TEX_FLAT` emitter bar | inside the sprite's rectangle | **never drawn** |
| the inner half of its box wash | inside the sprite's rectangle | **never drawn** |
| the outer ring of wash | clears the 112px sprite | the only thing on screen |

Which is a light installed BEHIND the console and a haze around it — the
handset's words, describing the construction precisely. It had been that way
since the kit was authored. **No check could see it**, because every check
asked whether a source EXISTED, and the sources all existed. It is the
junction reactor's failure (`§10v`) in a second costume: *ask where the light
actually LANDS, in pixels.*

In a lit room it does not matter — the painted display carries the console. In
a room whose whole dark identity is three islands of remaining power, the
consequence was the only thing left.

### THE ANSWER IS THE REACTOR'S, NOT THE REACTOR'S LOOK

`face` already exists for exactly this and its admitting rule is the junction's
second one: **IF IT LOOKS LIKE AN EMITTER, IT MUST EMIT.** A console PAINTS a
lit display; that is a claim, and `roomLayer`'s tint was multiplying it toward
black with the chassis.

Five ADD textures, painted on the console's own 28x28 canvas at the same scale
so registration is structural rather than arithmetic, registered on the live
sprite at **its depth + 1**. The depth escape is bounded by the same argument
it always was: a face's rectangle IS its host's rectangle, so every pixel it
can reach is a pixel the host already covers opaquely — `smoke-detention` now
measures that containment on the live objects rather than trusting it.

**OPT-IN PER PLACEMENT, NOT PER ARCHETYPE.** Two of detention's three powered
consoles are the SHARED kit (`ch-con-ped-a`, `ch-con-heavy`) and they stand in
the three approved arenas. Nothing about the archetype changed and no shared
texture was touched: `cover[].faces` is a per-placement declaration, plumbed in
`loadRoom` exactly as `props[].faces` already was, and a room that says nothing
gets nothing. `smoke-detention` fails if any other arena is wearing a
`dt-face-`.

### WHAT IS PAINTED, AND WHAT DELIBERATELY IS NOT

Only pixels whose ART CLAIMS TO BE POWERED — the data rows inside a recessed
display, the lock board's indicator wells, a status ribbon. The bezel, the cast
shadow inside the top lip, the key block, the shoulders and the base are
painted by neither pass and stay as dark as the room. That is the reactor's
grille doctrine: the structure has to remain visible OVER the light, or the
display is a lit rectangle pasted onto a machine.

Four values deep, in the physical order: **display → recess wash → near-metal
contamination → nothing.** The haze and the floor reflection are the room's own
authored sources and were already the only thing on screen.

Two withholdings on purpose. The pedestal's and the heavy console's **veridian
nominal lamps are painted hardware and are NOT lit** — green is bullet colour,
and small green points on a dark transfer floor are incoming fire that is not
there. The single-pixel fault lamps stay painted for the reason red always
does.

**TWO TEXTURES, NOT ONE DIMMER**, on the two consoles that have a second
composition. `dt-face-lock-emer` and `dt-face-heavy-emer` are DEAD at normal
power and carry the two regions `CONSOLE_KIT` already declares as
emergency-only — the heavy console's secondary display and the lock column's
status ribbon. The hero machine's contract, reused; the same reason it exists
there.

### THE HAZE WAS TRIMMED, NOT REMOVED

The two authored checkpoint contamination catches came down `0.38 → 0.30` and
`0.28 → 0.22`. They are the CONSEQUENCE of the checkpoint's light and for one
build they were the entire visible half of it; with the face there, carrying
both at full weight is a brighter room rather than a redistributed one. Nothing
else moved. Measured: the centre station's emergency light budget is 0.081
against 0.084 before, and 0.003 on the build the handset first rejected.

### COST

| | before | after |
|---|---|---|
| detention EnvLight parts | 69 | 74 |
| detention display list | 120 | 125 |
| textures added | — | 5 (112x112, ~50KB each) |
| per-frame work | none | **none** — a face is one more alpha write in `setPower` |

The three approved arenas are byte-identical: 66 / 60 / 58 parts, unchanged
perimeter styles, unchanged face counts (2 shuttle, 1 reactor, 0 chamber cover).

### WHAT IS OPEN

Nothing. Handset play of `e43cc60` approved the console faces and froze
Detention whole — `§10ab`.

---

## 10ab. THE FOUR-ARENA ENVIRONMENT PILOT — CLOSED 🔒

`e43cc60` went to the phone and came back approved. **Detention is frozen, and
with it the pilot.** All four arenas are now human-approved:

| room | id | what it is | record |
|---|---|---|---|
| Vader Chamber | `boss` | formal containment / boss chamber | `§10n`, `§10p` |
| Hangar | `hangar` | operational deployment deck | `§10q` |
| Reactor Junction | `corridor` | infrastructure crossing | `§10w` |
| Detention Block | `detention` | prisoner-transfer / containment block | `§10x`-`§10aa` |

What Detention's freeze covers: topology, traversal and cover; normal-power
composition; the cell / perimeter language; the processing gate; containment
lighting; the haze; the floor reflections; the console emissive faces; the
powered/unpowered console distinction; the LIGHTS OUT composition; and combat
readability with the Vader hierarchy inside it.

### THE DOCTRINE, WHICH IS THE ONLY PART THAT TRAVELS

Four rooms were built from one vocabulary and no two share a composition. These
are the rules that produced that, and they are what a fifth room would inherit
— not any room's layout, palette or prop.

- **Architecture and FUNCTION before decoration.** A room is a place that does
  a job; the art says what the job is.
- **Large forms before medium before small.** Every arena's floor is authored
  in that order and the centre is left calm.
- **Reuse SYSTEMS, never COMPOSITIONS.** `EnvLight`, `CONSOLE_KIT`,
  `drawArchitecture`, the perimeter styles and the recessed floor primitives
  are shared. A trench, a track and a conduit are three different claims, and
  borrowing one room's arrangement is the single thing each pass was forbidden.
- **If it looks solid, collision must agree.** Baked floor art may never draw a
  tall mass on the open deck: the backdrop is one image and can never reach
  `this.walls`, so it would promise cover the room does not have.
- **If it looks POWERED, the powered element itself must emit.** A painted
  display is a claim, and `roomLayer`'s tint multiplies it toward black.
- **A DECLARED EMITTER IS NOT A VISIBLE EMITTER.** Twice now a source existed,
  passed every check, and was drawn underneath the object it belonged to — the
  junction reactor (`§10v`) and every console screen in the kit (`§10aa`). Ask
  where the light LANDS, in pixels.
- **SOURCE → CONTAMINATION → SURFACE.** The bright thing, the metal
  immediately around it, then the spill or reflection further out — in that
  order of brightness, always.
- **Floor shine is RECEIVED light, not a glowing floor graphic.** A reflection
  is flat, sparse, unequal and broken; a lit bar lying on the deck is a
  painted mark, which is the failure this whole vocabulary was built to remove.
- **An emergency state preserves DIFFERENT information; it does not dim the
  normal art.** Two independent intensities per source, and at least one region
  per room dead at normal power. Two textures, not one dimmer.
- **Hostile red belongs to combat.** The saber, the SABER THROW lane and the
  telegraphs. No red in any environment. Green is bullet colour and is spent as
  carefully in a dark room.
- **The environment stays subordinate to combat readability.** Environment
  light lives below the whole actor band by a depth constant, not by taste.
- **HUMAN HANDSET APPROVAL CLOSES THE EXPERIMENT.** No amount of passing checks
  or good screenshots does. Four of the five things the human rejected across
  this pilot had a full green suite behind them.

### WHAT IS OPEN

Nothing in the environment. The NavGrid large-actor clearance disagreement
remains DEFERRED ENGINE DEBT and was deliberately not fixed — §0 records it.

---

## 10ac. THE ROSTER, PHASE A — encounter composition. **HUMAN-APPROVED AND FROZEN 🔒** (see §0)

**Status: shipped to `FRIX` for handset evaluation. NOT human-approved. Nothing
in it is frozen and every number in `src/data/encounters.js` is a proposal.**

### The problem, measured rather than asserted

The four arenas are frozen, genuinely distinct spaces, and they **fought
identically**. A wave was `count / maxAlive / spawnRate` plus five CUMULATIVE
PROBABILITY mix fields, and those mixes are near-identical across the game:
`shooterMix` is 0.24-0.28 in every arena, `bomberMix` 0.15 in three,
`swarmlingMix` 0.10-0.15 in all four. Driving the real `_rollEnemyType` 600
times per room/wave (`tests/diag-encounter-ab.mjs`) gives the baseline:

| | grunt | shooter | shielded | sniper | bomber | swarmling |
|---|---|---|---|---|---|---|
| hangar w1 | 62% | 22% | — | — | — | 16% |
| hangar w2 | 63% | 22% | — | — | — | 15% |
| corridor w2 | 32% | 29% | — | 13% | 16% | 11% |
| detention w2 | 24% | 26% | 14% | 12% | 14% | 10% |
| detention w3 | 22% | 26% | 16% | 11% | 14% | 11% |

**Mean pairwise separation across all nine ordinary waves: 0.24, with a MINIMUM
of 0.01** — two waves in the shipped game are the same fight to within a
rounding error. Cross-arena only, it is 0.31. That is the "Sector 14 is Sector 2
with coefficients" complaint stated in numbers, and it was never about the
coefficients: it is that there was only ever one wave.

### What Phase A is

`src/data/encounters.js` — a literal table. **Six archetypes, no framework, no
DSL, no parser, no callback, no director.** An encounter is four ideas:

- **`lead`** — an ORDERED, GUARANTEED opening. This is the entire difference
  between composition and a re-weighted mix: VANGUARD puts shields down FIRST
  and the guns behind them, every single time.
- **`fill`** — the pool the rest of the budget draws from. Weighting is
  expressed by REPEATING an id, deliberately, so there is no second syntax for
  weights and no numbers to keep in sync with the list.
- **`gate`** — `any` / `single` / `split` / `spread`. The spatial relationship.
  `split` is the two most OPPOSED gates the room has, computed from the room's
  own gate list.
- **`countMult` / `maxAliveMult` / `spawnRateMult`** — count, cap and cadence
  as ONE relationship, because pressure is half of what makes a fight a
  different fight.

`fill: null` (MIXED ASSAULT) falls through to the room's own mix roll — the
control, and literally the old code path.

| archetype | gate | the question it asks |
|---|---|---|
| MIXED ASSAULT | any | the general fight — the room, without a thesis |
| VANGUARD | single | break the facing, or go around it |
| SNIPER NEST | spread | crossing the open floor is now a decision |
| SWARM TIDE | split | make space and keep it |
| BOMBER RUN | single | the floor is being taken away from you |
| CROSSFIRE | split | there is no direction that is safe |

### The plan is per-arena BY GEOMETRY

This is the half that matters and it is not a distribution.

- **HANGAR** — open operational deck, west spawn to east exit, room to kite.
  Displacement and body pressure read best where there is floor to be pushed
  across: BOMBER RUN and SWARM TIDE, with a shield line advancing over open
  deck in the later bands.
- **REACTOR JUNCTION** — the only square room, objective dead centre, and its
  **west and east gates are diametrically opposed THROUGH the crossing**
  (1200px apart, the widest pair it has). You cannot hold the middle against
  both, so CROSSFIRE is the composition this room was already shaped for; a
  VANGUARD down one feeder lane is its other native question.
- **DETENTION** — `walls` is completely EMPTY, and its own design note calls it
  a floor you are meant to be visible while crossing. SNIPER NEST is the literal
  statement of that. Its widest gate pair is N/S at x=800, directly opposed
  across the middle of the walk, which is CROSSFIRE's second home.

Bands are three literals — `early` (≤4), `mid` (≤12), `late` — and the arena's
list is indexed by `waveIdx % list.length`, so a ROOM is a sequence of different
fights and the same room at the same band is reproducible. **A handset verdict
has to be about a fight the player can go back and meet again.**

### The result

| | mean separation | min | cross-arena mean |
|---|---|---|---|
| current build | 0.24 | **0.01** | 0.31 |
| Phase A, sector 1 | 0.51 | 0.08 | 0.51 |
| Phase A, sector 20 | 0.58 | 0.02 | 0.55 |

The sector-20 minimum of 0.02 is the SAME archetype appearing in two arenas —
the metric measures composition only and gives no credit for gate geometry, so
a CROSSFIRE in the junction (W/E through the centre) and one in detention (N/S
across the escort floor) score as identical when they are not. The bar is
deliberately harder than the claim.

### The engine side is one method and four fields

`GameScene._resolveEncounter` is the whole of it. **Every exit leaves the old
path intact**: a null encounter clears the queue and the gate plan,
`_nextEncounterType` falls back to `_rollEnemyType`, `_nextEncounterGate`
returns null. That is what makes the layer removable and why the boss room and
the duel wave need no special-casing downstream.

- **THE BOSS ROOM HAS NO ENTRY IN THE PLAN**, so `encounterFor` returns null and
  `vader`'s two escort waves run exactly the code they ran before. Asserted in
  both directions by `smoke-encounters`.
- **The duel wave is refused by the caller** (`wave.miniBoss`). `_beginDuel`
  spends the whole budget up front and sweeps the floor; there is nothing to
  compose. **Nemesis is untouched by this pass in every other respect too.**
- **A preferred gate NEVER overrides the 400px safety.** A player who walks over
  and camps the door gets the ordinary far-gate picker for that one spawn.
- **Sector scaling is untouched** and still runs underneath everything.

### Two traps this pass found

- **`_applySectorScaling` computes a `count` that NOTHING READS.** It sets
  `out.count = round(out.count * (1 + s*0.12))` on `arenaCfg`, but the drip has
  always tested `wave.count` — the raw authored wave object. So **the enemy
  COUNT per wave has never scaled with the sector**; only `maxAlive`,
  `spawnRate`, `eliteChance`, hp and speed ever did. Measured, not reasoned.
  **This pass did NOT fix it.** Routing the drip to the scaled value would be a
  2.56x difficulty spike at sector 14 arriving inside a handset test whose whole
  question is "does composition create tactics?", and a confounded A/B is worth
  less than no A/B. `_waveCount` now carries the budget so the composition layer
  can scale it; pointing that field at `cfg.count` is a one-line change and a
  separate, deliberate balance decision.
- **A SWARMLING SPAWN EVENT IS A PACK OF 4-6 BODIES**, and the drip's
  `living < maxAlive` gate is checked BEFORE the pack lands. So a
  swarmling-heavy composition authored at high `maxAlive` overshoots the cap by
  a whole pack. SWARM TIDE runs the LOWEST cap in the table (0.55x) for exactly
  this reason — the volume is already in the pack size.

### Readability is authored in the DATA, not asserted in a test

Three exclusions are baked into the pools, and two of them were found by the
structural test rather than by taste:

- **No sniper alongside bomber.** An 800ms windup plus a locked beam and a
  155px blast are two different urgent reads; together they are one unreadable
  screen.
- **No sniper in CROSSFIRE.** Its pool was `[shooter, shooter, grunt, sniper]`
  and it scored **0.17 against SNIPER NEST** — the same wave under two names —
  while a 12-event roll put FOUR snipers on detention's coverless floor. The
  surviving distinction is cleaner than the one that failed: CROSSFIRE is
  SHOOTERS from two bearings, SNIPER NEST is SNIPERS from every bearing.
- **No shooter in SNIPER NEST.** Same catch, other direction: with shooters in
  the pool a low-sniper roll came out as grunts-and-shooters, which IS
  CROSSFIRE. A shooter also holds 380px and fires fast, so it occupies the
  sniper's slot while asking none of the commitment the windup asks for.

**None of that is a smoke-test assertion, because none of it is objective.**
What `smoke-encounters` does assert is structure — valid ids, legal gate modes,
bounded multipliers, the boss room's absence, the lead being guaranteed AND
ordered, `split` really being the widest pair, live wiring, sector scaling still
running — plus one discriminator: **no two archetypes may resolve to the same
composition.** That check failed twice on real authoring faults before it
passed, which is the only reason it is worth having.

### Findings for the future Champion work

- **The roster's most overrepresented verb is "walk at the player and shoot".**
  grunt, shooter and shielded are one behaviour at three ranges and three hp
  values; four of the six archetypes above lean on that stack because it is what
  the roster mostly is.
- **THE MISSING VERB IS ZONE CONTROL THAT PERSISTS.** Every threat the six own
  is a body or a projectile — kill it or dodge it and the floor is yours again.
  Nothing in the roster takes ground and KEEPS it, so no composition can ask
  "where are you allowed to stand for the next ten seconds". BOMBER RUN is the
  closest and it is still momentary: the blast resolves and the deck is clean.
  The nemesis MINEFIELD move is the only thing in the codebase that does this,
  and it is locked inside a system that appears once every three or four
  sectors.
- **A second missing verb is a threat that must be answered rather than
  outlasted.** Vader's DEFLECTION is the only mechanic in the game that changes
  the player's VERB; nothing at wave scale does.
- Every archetype above resolves to "shoot the thing" as its answer, at
  different ranges and pressures. That is a real ceiling on what composition
  alone can reach, and it is the strongest argument in this pass for what a
  Champion should be.

### THE TEST HARNESS — `?encdbg=1`

Phase A shipped with no way to tell which archetype was running or to ask for a
specific one, which made it unevaluable: a wave's identity is chosen from the
arena and the sector band, so comparing CROSSFIRE in the junction against
CROSSFIRE in detention meant playing sectors and hoping. `?encdbg` is the same
answer `?duel=` was for nemeses, one system along.

```
?encdbg=1                                overlay on, selection starts at AUTO
?encdbg=crossfire                        overlay on, that archetype pre-selected
?encdbg=sniperNest&room=detention&sector=8    one bookmark = one test case
```

**On screen:** a three-line amber label top-left (SELECTED archetype, the one
actually RUNNING, then room · sector · band · wave), and three buttons stacked
under the pause button — `‹ PREV`, `NEXT ›`, `REPLAY`. Desktop also gets
`,` `.` `/`. Room selection reuses the debug card's existing
LOAD REACTOR JUNCTION / LOAD DETENTION BLOCK / LOAD VADER CHAMBER buttons.

**Four properties, all asserted by `smoke-encdbg` as PAIRS** (absent without the
flag, present with it — "the overlay appears" passes just as happily on a build
that shows it to every player):

- **Without the flag nothing exists.** No overlay object, no screen area taken
  off the fire stick, and a force left set from a previous run is ignored.
- **The force SUBSTITUTES, it never MANUFACTURES.** `_resolveEncounter` asks the
  real `encounterFor` first and returns on null, then swaps. So the boss room
  and the duel wave stay out by the same ABSENCE that protects them in
  production rather than by a second guard that could drift. The test forces an
  archetype hard in the Vader chamber and on detention's duel wave and asserts
  both still resolve to nothing.
- **Forcing uses the real runtime.** `REPLAY` goes through `_startWave`, so the
  wave re-resolves, rebuilds its queue from the archetype's authored lead,
  re-picks its gates and drips through the production spawner. Nothing is
  simulated; the test checks the live queue's opening against the table's lead.
- **The buttons are in the RIGHT half.** The move stick claims the whole left
  half with no `shouldClaim` hook; the fire stick takes one, which is how the
  pause button already lives there. `_overEncBtn` joins `_overPauseBtn`.

**Selection does not touch the wave already running**, and the label says so by
printing SEL and NOW separately: an encounter's queue, gates and pressure are
resolved once at `_startWave`, so applying a change mid-wave would show a
composition the player is not fighting. REPLAY is what makes it immediate;
otherwise it lands on the next wave.

**Two engine notes this turned up.** `DebugScene._skipWave` leaves
`arenaActive` false (`_clearWave` clears it and only `loadRoom` restores it), so
it starts a wave the spawner is off for — pre-existing, noted, not fixed;
`_debugReplayWave` asserts the flag itself. And the replay sweep uses
`_destroyEnemyFully` rather than `damage()`, because the damage path pays score
and detonates every volatile/bomber corpse at the moment the replay is
establishing its read. The cost is `RoomManager.aliveEnemies` drifting upward,
which is the safe direction — driving it to zero would emit `room-cleared`.

**No encounter content changed in this pass.** The table, the compositions, the
gate rules, the bands, the pressure multipliers and the plan are byte-identical
to `6215779`.

### What remains to handset-test

1. Are the six identities recognisable IN PLAY, not on paper?
2. SWARM TIDE's pack-vs-cap interaction — is the tide dense enough to be a tide
   and bounded enough to be readable?
3. VANGUARD's single gate — does a shield line actually read as a facing worth
   flanking, or does it just stack in a doorway?
4. CROSSFIRE appears in all three arenas in the late band, at different wave
   indices. Is that a signature or a repetition?
5. The pressure multipliers (`countMult` / `maxAliveMult` / `spawnRateMult`) are
   authored, not measured. Every one of them is a handset dial.
6. Does the early band still teach the room before it starts asking questions?

---

## 10ad. THE ROSTER, PHASE B — THE FIRST CHAMPION. **HUMAN-REJECTED** ❌

**Status: REJECTED on handset as the Champion quality bar.** Not approved, not
frozen, and not to be tuned — the problem is not in the numbers. The post-mortem
is at the END of this section; the design description below is kept because it
is what failed, and a rejected concept described accurately is worth more than
one quietly deleted.

**The human's verdict, verbatim in substance:** almost stationary; dies
extremely easily to one Super or a few shots; far too slow; too weak even to
qualify as an interesting normal enemy. Wants a substantially better model,
better attacks, better FX, much more combat presence and a more ambitious
special-enemy vision.

**WHAT IS NOT CONDEMNED:** the technology. `MoveScript`'s four beats,
`Telegraph`, `Hazard.js`'s `Barrier`, the `?champdbg` injection harness and
`smoke-champion`'s 37 structural checks are all sound and all reusable. The
cancelled-handle bug this pass found is a real fix and stays. **Tests proved
correctness; the handset proved the design failed, and human evidence wins.**

### The hole it is built for

Phase A's own closing finding, measured rather than asserted: every threat the
six ordinary enemies own is a BODY or a PROJECTILE. Kill it or dodge it and the
floor is yours again. So no encounter composition — however well authored — can
ask *where are you allowed to stand for the next five seconds*. Composition gave
the roster a grammar; it could not add a verb.

**THE INTERDICTOR IS THAT VERB.** A slow siege machine whose entire threat is
spatial.

### What it is, and what it deliberately is not

| | |
|---|---|
| id / sheet | `interdictor` / `champ-interdictor` — its own 28x28x33 sheet, shared with nothing |
| body | Ø60, between the Ø44 rank and file and Vader's Ø112 |
| hp | 1400 — four and a bit grunts. **Not** a sponge |
| speed | 118 — the slowest thing on the floor, below the shielded's 140 |
| ordinary attack | **NONE.** It does not shoot at all |
| moves | exactly two |

- **Not an elite.** `_makeElite` is hp x2.5, scale x1.4 and a gold tint — the
  same enemy, larger, which is precisely the "special enlarged normal enemy" the
  human rejected. The Champion takes none of that path.
- **Not a Nemesis.** No generated name, no traits, no regalia, no grudge, no
  ledger, no duel bar, no dialogue, and none of the fourteen Nemesis moves.
- **Not a mini-boss.** Two moves, no ordinary attack, no room lockout, no bar.

### THE SIZE IS DERIVED, NOT PICKED

`NavGrid.build` inflates a body rect by a fixed 23px per side, so a Ø60 body
needs 60 + 46 = **106px** of gap — well inside the junction's authored 160px
lane, which was itself derived for Vader. **Anywhere Vader can walk, this can
walk**, and `smoke-champion` asserts that arithmetic rather than trusting it.
The navigation debt is carried, not tripped over.

### The two moves, as a semantic pair

**INTERDICT — the space claim.** A 900ms wind-up on the machine (the mast rears,
the emitter lights, the hull settles), a world-anchored lane telegraph aimed at
the player's position **at the start of the wind-up**, then a persistent seam:
460 x 52, 5.5s, growing out of the pylon over 260ms, 90 damage per 460ms of
contact. Cadence 10s, **one seam per Champion, always** — a new one retires the
old, so the claimed floor is bounded however long the fight runs.

- **A LINE, NOT A DISC, AND THAT IS THE DESIGN.** These arenas are lanes, a
  crossing and an escort floor. A disc is something you walk around; a line is a
  side you have to choose. Measured live, one seam claims **0.55% of the arena**
  time-weighted and is present for **50% of frames** — a small, constantly
  moving cut rather than a floor that is covered.
- Aimed at cast, never re-aimed at release: the wind-up is therefore a real
  window and stepping off the line beats it outright.

**PURGE — the punish.** The obvious counter to a floor seam is to stand *on* the
machine that draws it. This closes that answer: a 620ms telegraphed radial burst,
r190, 160 damage, 620 knockback — and it is **conditional**, eligible only inside
240px. Measured: at a 425px standoff it fired **zero** times in 32 seconds; with
the player held on top of the machine it fired **three** times in 16.

### The model

**IT IS NOT A HUMANOID, and that is the whole silhouette decision.** All six
ordinary enemies are troopers — a helmet over shoulders, differing by palette
and a shield arc. A seventh trooper, even a big violet one, is the rejected
concept in a new colour. This is WIDE, LOW, on splayed outrigger feet, with a
TALL OFF-CENTRE MAST carrying a wide emitter yoke. Asymmetric, because symmetry
is most of what makes a shape read as a person.

**THE FIRST BUILD WAS INVISIBLE, AND A SCREENSHOT IS WHAT FOUND IT.** It was
painted from the Imperial family's BOTTOM end (`impDark`/`impMid`/`impGrey`,
#14161c to #2e3038) and photographed as an unidentifiable dark blob on a
#212328 hangar deck: the whole silhouette was there and none of it was visible.
Same family as the shuttle borrowing `imp*`'s TOP end and coming out lighter
than the deck, in the other direction. **Place the ladder against the DECK, not
inside a palette family** — top plates two steps above it, body one, underside
black. A stormtrooper is white and Vader is black; a mid-grey machine sits
between the two things it must not be confused with.

### Violet, by elimination

Green is enemy bullet colour and would read as incoming fire. Crimson is Vader,
the SABER THROW lane and every telegraph. Amber is the arenas' emergency power.
Cyan is their screens. Violet is the one hue not already spoken for, and it is
used on the model's shoulder stripes and emitter, the telegraph outline, the
seam and the ground ring — one claim, said four times. `Telegraph` drags any
authored colour's FILL back toward danger anyway, so the zone still reads as a
threat while the outline and shimmer stay the Champion's own.

### NO BANNER, and that is a quality decision

Vader's moves announce themselves by name. This one must not. The Champion's
claim is that the model, the wind-up and the effect explain the mechanic on
their own — a move that only reads because its name is printed across the screen
has communicated nothing, which is the question `?nonames=1` exists to ask about
Vader. A Champion starts where Vader had to be argued to.

### The seam's four readings, each a construction

`src/systems/Hazard.js`. **WHERE IT CAME FROM** — it grows out of the pylon, one
body-radius in front of the machine (started at the centre, the near anchor is
drawn under a 112px sprite: the same shape as the console whose light was drawn
beneath the console). **WHEN IT BEGAN** — the growth, and `contains()` honours
it, so during those 260ms the far end genuinely does not hurt yet. **WHAT IT
COVERS** — two bright ANCHOR POSTS. A painted mark has no ends; a placed object
does. **WHEN IT ENDS** — the last 1100ms visibly fails: the core thins, the
shimmer runs faster and the whole seam strobes before collapsing.

The spill is five bands, **widest faintest** — an even alpha across a stack of
glow shapes puts a legible edge on screen, which is the saber halo's lesson at a
different scale.

### THE BUG THE TEST FOUND, and it is a general one

**A CANCELLED MOVE HANDLE IS NOT A CLAIM, AND `_castChampionMove` TREATED IT AS
ONE.** `MoveScript.cancel()` deliberately does not clear `actor._activeMove`
(only the `done` path does), so a handle interrupted mid-wind-up sits on the
actor for ever with `phase: 'anticipate'`. A scheduler testing the phase alone
therefore refuses every future cast and **the Champion goes permanently inert
after its first interruption.** `smoke-champion` cancels a move and then asserts
the next one still lands, which is what caught it. This is the same rule
`CameraDirector._bossFramable` already follows for the same field — and
**`_castNemesisMove` still has the untreated version**, which is a live latent
bug in the legacy system, left alone in this pass on purpose.

### Debug harness

`?champdbg=1` injects exactly ONE Champion per ordinary wave, into the real
Phase A encounter. Combine it with the Phase A harness so a whole case is one
bookmark:

```
?champdbg=1&encdbg=crossfire&room=detention&sector=8
```

The overlay's label gains a `CHAMP` line counting what is **alive**, not what
was injected. **Normal Endless spawns none** — there is no entry in any
encounter pool, no branch in `_rollEnemyType` and no chance roll, so the
production path *cannot* produce one rather than being unlikely to.

### THE POST-MORTEM — seven causes, and the arithmetic was available

**1. IT STOPS. `Champion.preUpdate` is `if (dist > holdRange) navigate; else
setVelocity(0, 0)`.** Once it reaches 430px it is motionless by construction,
and the player orbits at a roughly constant range, so in real play it never
moves again. "Almost stationary" is not an impression — it is one `else` branch.

**2. SPEED 118 AGAINST A 380 PLAYER IS NOT SLOW, IT IS ABSENT.** It cannot
close, cannot cut off, cannot follow and cannot threaten by approach. Worse, I
asserted `speed <= min(every ordinary enemy)` in `smoke-champion` — **a design
error frozen into a passing check.** A test that pins a mistake is worse than no
test.

**3. PURGE COULD ALMOST NEVER FIRE.** Its range is 240 and the Champion holds at
430, so it never closes inside its own trigger: only the PLAYER walking in can
arm it. Measured in `diag-champion`: **zero casts in 32 seconds** at a normal
standoff. Half the kit was dormant by construction, and the diagnostic reported
it as the design working.

**4. 1400 HP IS LESS THAN HALF OF ONE SUPER.** The Super is 5 x 600 = **3000
raw**, before `dmgMult` — 2.1x the entire pool at multiplier 1.0, and ~6x by
sector 8. Broken Wings alone is 320/320/700 = 1340 ≈ the whole pool. The combat
loop could not be experienced because the Champion did not survive one
commitment. This was checkable with a calculator and was not checked.

**5. THE SEAM BECAME THE CONTENT.** Anchored, static, 460x52, in a 1600x1400
arena — **0.55% of the floor, measured**. A static line in a room a 380-speed
player crosses in three seconds is walked around, not reasoned about. Meanwhile
it is the only thing on screen that moves or glows, so attention goes to the
graphic and the emitter standing behind it is scenery. **A hazard placed by a
stationary actor belongs to the floor, not to the enemy.**

**6. THE SILHOUETTE PROMISES A STATIONARY INSTALLATION, AND IT KEPT THAT
PROMISE.** Squat drum, outrigger feet, dorsal mast: that is a deployable, an
emplacement, a generator. It is a well-executed drawing of the wrong thing —
the model was honest about a design that was wrong. Feet that splay to plant
cannot also say "this hunts you".

**7. NO BASELINE THREAT AT ALL.** "It does not shoot" was written down as
restraint. Combined with (1), (2) and (3) it means that for roughly eight
seconds out of every ten the Champion is a stationary object doing nothing. Two
moves is a correct budget; two moves and *nothing in between* is not a
combatant.

### What is salvageable, and for what

- **`Hazard.js` / `Barrier`** — sound, tested, and the right primitive. Its
  failure was that a STATIONARY actor placed it. Attach it to something moving
  and the same class becomes a wake.
- **The `?champdbg` harness, `smoke-champion`, the cancelled-handle fix** — keep
  all of it. The harness is how the next concept gets evaluated in a real
  encounter on the first day rather than the tenth.
- **The Interdictor MODEL** — genuinely good art for the wrong role. It reads as
  a deployable installation, so file it as one: a terminal-defence unit, an
  environmental turret, or something a future Champion *deploys*. Do not rebuild
  the next Champion around it because the sprite already exists.
- **The violet identity colour** — unclaimed by any approved system, chosen by
  elimination against bullet green, Vader crimson, emergency amber and screen
  cyan. That reasoning survives the concept that spent it.

### The rule this cost

**A CHAMPION IS NOT A HAZARD WITH HP.** Body, movement, baseline threat,
signature pressure, response, survival and vulnerability have to form ONE loop.
The first candidate had two of the seven and shipped anyway, because each piece
was individually defensible and nothing checked whether they added up to a
fight.

---

## 10ae. THE ROSTER, PHASE B.1 — THE HARROWER. **HUMAN-REJECTED** ❌

**Status: HUMAN-REJECTED on handset play — *"this one looks like a sliding
skateboard bot"*. Reachable only behind `?champdbg=1`; normal Endless spawns
it nowhere. `§10af` is the two-candidate post-mortem and supersedes this
section as the state — read that first. Everything below is how it was built
and what it measured, kept because the TECHNOLOGY is sound and reusable and
because four of its bugs are traps that will arrive again.**

**It is not a Champion candidate any more.** Its honest future, if it has one,
is a light vehicle or an environmental moving hazard — not a combatant.

### The inversion

The Interdictor was a stationary emitter whose floor hazard became the content
(`§10ad`). The Harrower makes the hazard a CONSEQUENCE of movement: the wake is
emitted from the travelled path above `wakeMinSpeed`, so **no movement, no
wake** — a property of the construction, not a promise. There is no `holdRange`
and no stop condition anywhere in `Harrower.js`; the only near-still beat is the
bounded bank, which is the designed vulnerability window.

### Phase B.1 is four verbs

MOVE, PASS, WAKE, BANK. No SWEEP, no RUNDOWN PASS, no projectile, no melee, no
shield, no armour phase. The loop is
`ALIGN → ACCEL → PASS → DECEL → BANK → ALIGN`.

### The pass planner

A pass is a CHORD of the arena, trimmed to a window centred on its closest
approach to the player, validated clear of every body in `this.walls` before it
is promised. It is aimed to pass NEAR the player (`focusNear` 110 / `focusFar`
300), never through them: a line that always bisects the player is a homing
attack drawn as a road. The bearing is frozen at ACCEL and never re-aimed.

**`pass: 560` is derived, not proposed.** The player walks 380 and dashes 950,
so it out-runs a walk and never a dash — the same contract the approved returned
super holds: *too fast to race, fair enough to evade.*

### Measured, all three ordinary arenas, 44s each

| | hangar | detention | junction |
|---|---|---|---|
| moving | 81% | 81% | 81% |
| worst UNINTENDED still | 83ms | 435ms | 335ms |
| passes completed | 8 | 8 | 8 |
| mean pass distance | ~900px | ~830px | ~1060px |
| pass frames on screen | 46% | 60% | 53% |
| wake length (max) | 880px | 858px | 880px |
| live hazard objects | 1 | 1 | 1 |
| cleanup (death / room) | 0 / 0 | 0 / 0 | 0 / 0 |

### FOUR BUGS, AND TWO OF THEM WERE IN MY OWN INSTRUMENTS

**1. `dueMove is not a function`, every frame.** The Champion move-tick loop
gated on `isChampion` and called `dueMove` on everything. The Harrower schedules
nothing, so it threw — and because that loop runs inside `update()`, the abort
**took the rest of the frame with it**, hazards included. It presented as the
new actor being broken. Gate on the CAPABILITY, never on the class.

**2. Only 35% of a pass was on screen.** Chords clipped to the whole arena ran
1172px against a ~720px viewport. A crossing the player cannot see is not a
crossing. `maxPassLen` (940) plus `_trimToWindow` centres the run on the player's
neighbourhood: 35% → ~53%.

**3. THE STAGGER RETURN STOOD IT STILL — the rejected candidate's failure
arriving through a different door.** Every other actor opens with
`if (this._staggerMs > 0) return;`, which is correct for infantry. Copied here it
halted the whole loop while ordinary player fire kept refreshing the timer and
`Enemy.preUpdate` damped the velocity underneath: **up to 4305ms motionless
inside a "pass"**. A Champion whose identity is movement was being stood still by
a pistol. The loop now runs regardless and re-asserts velocity, so a pass cannot
be chip-interrupted. **The craft is interruptible in the BANK, where it is
stopped anyway and takes `bankPunish`** — you cannot stop the run, you punish the
turn.

**4. THE GRIND WATCHDOG MEASURED ITS OWN COMMAND.** It read `body.velocity`
*after* `_drive()` had just written it, so it could never fire, and detention
ground for 2603ms with the guard nominally in place. It measures real
displacement per frame now. Related: the lane was validated on the planned chord
but flown from wherever ALIGN stopped, up to `alignTol` (60px) off it — enough to
clip cover the true lane cleared. The lane is re-laid through the real position
at ACCEL.

**And one bug that was only in the instrument:** the first run reported a 1037ms
"stall", which was the 850ms bank bleeding into ALIGN. The diagnostic now
excludes the designed stops. *A surprising measurement means the instrument is
wrong* keeps being true.

### The rotation exemption, and why it is legitimate

**Body sprites never rotate in this project** — rotating a humanoid produces the
upside-down-sprite bug, which is why every actor carries a separate
`weaponSprite`. A top-down CRAFT rotated to its heading is correct, and is how
every vehicle in the genre works. The Harrower is painted east-facing (the same
convention the weapon overlays use) and driven frame-by-frame rather than through
`anims`, so it registers no animation keys. The exemption is narrow: it applies
to a vehicle, not to a precedent.

### What remains to handset-test

1. Can it be found immediately among ordinary enemies?
2. Does it read as a moving combat machine before the wake matters?
3. Do the passes feel intentional rather than random pathing?
4. Is the wake causally attached — the vehicle's exhaust, not floor rectangles?
5. Does the bank naturally say "there, that is when I hit it"?
6. Readable through CROSSFIRE and SWARM TIDE?
7. **ALIGN is 27-41% of the loop** — is repositioning at cruise interesting, or
   is it dead time between the parts that matter?
8. **Junction has the shortest usable runs**, as the design predicted. Weak
   enough to exclude from future encounter eligibility?
9. `hp: 5200` is an OBSERVATION BUDGET, not balance — see the note in `config.js`.

---

## 10af. THE CHAMPION PROGRAM RESET — two rejections, one cause. **DESIGN GATE**

**Status: BOTH Champion candidates are HUMAN-REJECTED ❌. No Champion is in
development. The program is stopped at a VISUAL / FANTASY gate and does not
resume until a human says, of a picture, "YES, THAT LOOKS LIKE A CHAMPION."**

### THE TWO VERDICTS, VERBATIM

> **INTERDICTOR** — *"The Champion is almost stationary, dies extremely easily
> to one Super / a few shots, is far too slow, and feels too weak even to
> qualify as an interesting normal enemy."*

> **HARROWER** — *"How are these Champions? The first was a stationary bot and
> now this one looks like a sliding skateboard bot. This is not what I was
> expecting or asking for."*

The second verdict is the important one, because it is not about the Harrower.
It is about the CATEGORY. Two candidates, built on opposite mechanical theses —
one that never moves, one that never stops — came back rejected in the same
words: *bot*. The thing being rejected is not a tuning value and was never
reachable by tuning.

| | INTERDICTOR | HARROWER |
|---|---|---|
| what it is | a stationary emitter | a moving craft |
| what it does | places a `Barrier` seam | emits a `Wake` behind it |
| reads as | a hazard carrier | a sliding skateboard bot |
| verdict | ❌ rejected | ❌ rejected |
| technology | sound, kept | sound, kept |
| concept | dead | dead |

**Both are still in the tree, and both stay there.** Normal Endless spawns
neither — no encounter-pool entry, no `_rollEnemyType` branch, no chance roll.
`?champdbg=interdictor` and `?champdbg=1` (Harrower) still reach them. Nothing
about Nemesis was touched by either.

**Stop calling either of them a Champion candidate.** Their honest future, if
they have one, is a different category:

- **INTERDICTOR → an EMPLACEMENT.** A stationary thing that denies ground is a
  fine terminal-defence turret or a deployable an enemy sets up. It was never a
  combatant, and as an emplacement its `holdRange` stops being a bug.
- **HARROWER → a LIGHT VEHICLE or an ENVIRONMENTAL HAZARD.** A craft that
  crosses the arena on a schedule is a good moving hazard and a plausible
  vehicle for something else to ride. It was never a person.

Neither salvage is scheduled and neither is a Champion.

### THE POST-MORTEM — seven causes, and they are one cause

**A. I DESIGNED A MECHANIC AND THEN LOOKED FOR A BODY TO PUT IT IN.** Both
briefs I wrote to myself start from a VERB — "persistent zone control",
"movement whose hazard is a consequence of moving" — and the actor was chosen
afterwards as the cheapest thing that could perform it. That order produces a
delivery device every time. A Champion is a CHARACTER that fights; the mechanic
is what the character does, not what the character is for.

**B. THE EFFECT BECAME THE CONTENT.** In both candidates the thing on screen
that mattered was on the FLOOR — a seam, a wake — and the actor was its emitter.
`§10ad` already recorded this ("a hazard placed by a stationary actor belongs to
the FLOOR, not to the enemy") and the Harrower did not escape it; it only made
the floor mark follow the emitter around. **If the actor were deleted and the
effect kept, would the fight change much?** For both candidates the honest
answer was no.

**C. THE BODY FOLLOWED THE EFFECT.** Having chosen a floor effect, I drew the
shape that made the effect plausible: a squat emplacement for a seam, a low
rotating craft for a wake. Neither is a fighter and neither could have been. The
Harrower even took a documented EXEMPTION from the house rule that body sprites
never rotate — legitimate for a vehicle, and that exemption is exactly the
evidence that I had drawn a vehicle.

**D. I MEASURED MOVEMENT AND CALLED IT PRESENCE.** `diag-harrower` reported 81%
of the fight moving, 8 passes per 44s, worst unintended stationary interval
83-435ms. Every number cleared its bar and the actor was rejected anyway,
because none of those numbers is about combat. *Moving* is not *fighting*.
There was no measurement anywhere of THREAT, of the player's response, or of
whether the thing looked like an opponent — the three things the verdict was
actually about.

**E. TRANSLATION IS NOT LOCOMOTION.** The Harrower slides along a planned chord
at a constant speed, on rails it computed in advance. A person moving is a
person DECIDING: approach, hesitate, commit, reposition, press. Constant-speed
translation along a pre-validated line is what a vehicle does, and it reads as
one however fast it goes. *"Sliding skateboard bot"* is a precise description of
translation without intent.

**F. I REMOVED BASELINE COMBAT ON PURPOSE AND CALLED IT DISCIPLINE.** Phase B.1
was deliberately FOUR VERBS with no attacks, on the theory that if movement was
not compelling alone, attacks would only hide it. That is a good rule for
polishing a fighter and a fatal one for establishing a category: a thing with no
attacks cannot demonstrate that it is a combatant, and a human asked to judge
"is this a Champion" was shown something that could not shoot back. The
minimum viable Champion is not the minimum viable MECHANIC — it must fight from
the first frame it is shown to anyone.

**G. THE GATES RAN IN THE WRONG ORDER.** Both candidates went
concept → implementation → measurement → handset, and both died at the handset
on a question that costs a picture to answer: *does this look like a Champion?*
Two full implementation passes, four real bugs found and fixed, two smoke
suites written, two deploys — and every one of those was downstream of a
question nobody had asked yet. **The visual / fantasy gate is now FIRST.**

### THE CHAMPION DOCTRINE — what a Champion is, from here on

These are the rules that came out of two rejections. They are about the
CATEGORY, not about any one design.

1. **A CHAMPION IS A CHARACTER, NOT A DEVICE.** It is bipedal, humanoid, armed
   and identifiable as a person under armour. The player must be able to say
   *who* that is, not *what* that is.
2. **IT IS A COMBATANT FIRST.** Baseline weapon pressure exists from the first
   build — it shoots, it closes, it can kill you with the ordinary thing it
   does. Signature moves are what make it memorable; ordinary combat is what
   makes it an opponent. Never ship the signature without the baseline again.
3. **THE ACTOR IS THE CONTENT; ANY FLOOR EFFECT IS EVIDENCE OF IT.** Apply the
   deletion test at design time: remove the actor, keep the effect — if the
   fight barely changes, the design is a hazard wearing a healthbar.
4. **MOVEMENT MUST READ AS DECISION.** Approach, hesitate, commit, reposition.
   A constant-speed traversal along a pre-planned line is a vehicle, whatever
   it is drawn as. "Percentage of the fight in motion" is not evidence of
   presence and must never be cited as if it were.
5. **THE ZONE-CONTROL REQUIREMENT IS DROPPED.** It was an invented constraint
   from the Phase B brief, it produced both failures, and nothing about the
   roster needs it. A Champion may control space; it is not required to.
6. **THE VISUAL / FANTASY GATE COMES FIRST, AND IT IS A HUMAN GATE.** Before
   any entity file, any move, any test: a concept sheet at GAMEPLAY SCALE on a
   real arena floor, beside the grunt, the shooter, the player and Vader. No
   gameplay code exists until a human has approved the picture.
7. **1x IS THE ACCEPTANCE AUTHORITY.** The enlarged view is for art inspection
   only. Everything that matters — is it a person, is it bigger than the rank
   and file, is it not Vader, can I find it in a crowd — is decided at the size
   it will actually be played at, on the deck it will actually stand on, under
   the real HUD inset.
8. **IT SITS BETWEEN THE TWO THINGS IT MUST NOT BE.** Troopers are cool white
   (`#dcdce8`); Vader is near-black (`#12121a`). A Champion belongs to neither
   end. The same rule the arenas already carry for props, applied to an actor.
9. **A CHAMPION GETS NO BANNER.** Unchanged from `§10ad`, and it is a quality
   bar: if the model, the wind-up and the effect do not explain the mechanic on
   their own, the mechanic has communicated nothing. `?nonames=1` is the check.

### THE THIRD CANDIDATE — THE IMPERIAL SHOCK CAPTAIN (concept only)

**Nothing is implemented. There is no `ShockCaptain.js`, no move, no config
entry, no test and no runtime path.** What exists is a concept sheet and the
throwaway painter that produced it, under `docs/evidence/champion-reset/`.

**The fantasy.** A line officer of the garrison — the one who gives the troopers
their orders, wearing the same war as they do and better equipment. He is the
rank above the enemies already in the room, which is what makes him legible
without a banner: the player has met his soldiers.

**The read, and the four things that carry it at 1x:**

- **A HELMET DOME WITH A CREST.** Built the way every actor here is built — a
  real circle graded north-to-south, with the bone rank ridge drawn INSIDE the
  dome. A crest standing proud of the helmet was tried and photographed as an
  aerial, or a bun.
- **A NARROW LUMINOUS VISOR SLIT, ELECTRIC BLUE.** The only strong small light
  above the shoulders, and the single fastest identification in the frame. Blue
  is chosen BY ELIMINATION: green is enemy bullet colour, crimson is Vader and
  every telegraph, amber is arena emergency power, cyan is screens.
- **ONE BONE COMMAND PAULDRON, NEVER MIRRORED.** The silhouette is asymmetric
  on purpose; it is the only warm value in the frame and the only thing on the
  body that breaks left-right symmetry.
- **A KAMA, NOT A CAPE.** Mass below the chest without borrowing Vader's
  silhouette.
- **FOUR ROWS OF LEG AND A FOUR-PIXEL GAP** — greave over boot, not a boot cap.
  It is the fastest BIPED read there is, and it is the difference this tier
  exists on: neither rejected candidate had legs at all. An earlier build spent
  three rows on boots alone and the lower body fused with the kama into one
  dark mass.

A compact power/thruster pack sits on his back, which seen from above is NORTH
of the torso and mostly UNDER the helmet — it shows as two dark wings either
side of the dome and throws a small blue flare on the wind-up and the strafe.
An earlier build put two lit nozzles ABOVE the head and they read as antennae,
or as a second pair of eyes competing with the visor.

**The value ladder is placed against the DECK**, per the arena rule: armour
three steps above `#212328`, top planes four. A first build painted him at
`#2e3038` and he photographed as a second dark blob standing next to Vader —
technically between the two, visually one of them.

**Scale: 28x28 logical at x4 = 112x112**, against grunt 80, player 96, Vader
160. Bigger than the rank and file, bigger than the player, unmistakably below
the boss.

**The weapon is a SEPARATE OVERLAY** (22x8, east-facing, origin `(0.15, 0.5)`),
exactly as every armed actor in this game carries one. An earlier concept
painted the rifle into the body sheet, which is a second author for the same
object and also produced a pale slab lying across his chest — the weapon
out-reading the man carrying it.

**The evidence:**

| file | what it is |
|---|---|
| `v2-house-grammar/1x-row-labeled.png` | **the acceptance frame.** grunt / shooter / player / captain / Vader at 1x on the real hangar deck, one foot line, real HUD, real lighting |
| `v2-house-grammar/1x-row-clean.png` | the same frame with the labels off |
| `v2-house-grammar/1x-crowd.png` | the question a row cannot answer — can he be found inside an ordinary wave |
| `v2-house-grammar/poses.png` | twelve poses at 3x, art inspection only |
| `v1-rejected-bars/` | the FIRST concept, kept as the matched pair: stacked horizontal bars, no dome, no limbs, a floating pauldron and a rifle baked into the body |

**The two open questions the concept does not settle**, both flagged rather
than quietly decided:

1. The sheet is twelve poses because "armour intact" IS the front idle; all
   thirteen requested views are covered. A real sheet would be the 33-frame
   actor contract (`POSE_BASE + facingIndex * 3 + poseIndex`), which is an
   implementation decision, not a concept one.
2. The `broken` state changes the SILHOUETTE (the pauldron shears to a stub and
   sparks). That is a deliberate claim that armour damage is visible, and it
   implies a mechanic that does not exist yet. It is drawn because the brief
   asked for it, not because the mechanic is decided.

**The rig is throwaway and is NOT wired into the game.**
`docs/evidence/champion-reset/concept-captain.js` defines
`window.__paintCaptain` and is injected into a page by
`docs/evidence/champion-reset/shot-captain.mjs`. Nothing in `src/` imports
either, `paintCaptain` is not in `pixelArt.js`, and `PreloadScene` does not know
they exist.


---

## 10ag. THE IMPERIAL SHOCK CAPTAIN — the visual gate passes, the combatant gate opens

**VISUAL / FANTASY GATE: HUMAN-APPROVED ✅.** **COMBATANT GATE: CANDIDATE — NOT
APPROVED.** The third Champion candidate is the first to clear the gate that
killed the other two, and it cleared it on a picture rather than on a build.

### THE VERDICT

> *"I like the design of this. If supplied with good, crisp animations and
> effects it could be very good."*

Recorded as approved, and recorded with its reasons so a later pass cannot
quietly undo one of them:

- it reads as a CHARACTER, not a device;
- visibly ARMED, with a two-handed weapon carried rather than mounted;
- humanoid and bipedal — separated legs with a gap, which neither rejected
  candidate had at all;
- distinct from an ordinary trooper without merely being scaled up: the
  asymmetric bone command pauldron, the crested helmet, the kama and the rifle
  make the silhouette, and deleting the size difference leaves it still not a
  trooper;
- above the rank and file and below Vader in the same frame;
- the human explicitly likes the design.

**THE TWO KNOWN WEAKNESSES ARE POLISH NOTES, NOT BLOCKERS**, and they are
recorded so they are not rediscovered as news:

1. **Arm separation.** The off-side arm is one block and the command side is the
   pauldron's own wrap; at 1x the arms are the least legible part of the body.
   Motion helps — the arm now swings with the leg phase and travels through the
   brace/fire/recoil arc — but it is still the weakest limb.
2. **The rifle's SHAPE.** It reads unmistakably as a heavy gun from its carry
   silhouette and its length; its specific outline is less legible than the
   rest. Identified as a gun, not as a *particular* gun.

**The human also sees future variation through textures, armour treatments,
accent/palette changes and equipment.** Prepared for, not built — see
§ *variation*, below.

### THE MODEL, PROMOTED INTO THE RUNTIME

`paintShockCaptain` in `src/systems/pixelArt.js`, in the same house grammar as
every other actor: a high-angle top-down figure — helmet DOME at the north edge,
shoulders below it and wider, chest panel, then four rows of leg at the south.
Vader is 40x40 with a 16px dome, the grunt 20x20 with an 11px one, this is
**28x30 with a 12px one**.

**THE TWO EXTRA ROWS ARE EMPTY FOOTING, NOT MORE FIGURE.** The approved concept
was 28x28, and at that height `SpriteSheet.rect` silently CLIPPED the leading
boot on the two widest walk frames — *the cycle's biggest step was the one with a
foot missing*, which is a walk that reads worse the harder it tries. The drawn
body is unchanged; the rows exist so a real stride has somewhere to land.

**THE VALUE LADDER IS PLACED AGAINST THE DECK**, not inside a palette family:
armour three steps above `#212328`, top planes four. Troopers are cool white
(`#dcdce8`), Vader near-black (`#12121a`). The concept's first build was
`#2e3038` and photographed as a second dark blob standing next to Vader.

**1x SIZES, MEASURED:** grunt 80, player 96, **Captain 112x120**, Vader 160.
Body Ø56, which is DERIVED rather than picked: `NavGrid.build` inflates a body
rect by 23px per side, so Ø56 needs 102px of gap — inside the junction's
authored 160px lane, which was itself derived for Vader's Ø112. **Anywhere Vader
can walk, the Captain can walk.**

**NO WEAPON IS PAINTED INTO THE BODY.** `paintCaptainRifle` is a separate 22x8
overlay on the east-facing / origin `(0.15, 0.5)` contract every armed actor
here uses. `CAPTAIN_MUZZLE_PX` is derived from the overlay's own dimensions
(`22 * 4 * 0.85`) and is read by BOTH the bolt spawn and the muzzle flash, so
the effect and the projectile cannot leave from different places — the
disagreement that made the returned super detach from a motionless Vader.

### THE SHEET IS 51 FRAMES, NOT 33, AND EVERY DIFFERENCE IS THE BRIEF

    dir * 14 + 0   idle A       1   idle B (breath)
                2..7 walk 1..6
                8   brace       9   fire      10  recoil    11  stagger
               12   strafe A   13   strafe B
    42 + dir*3 + p  raise / thrust / recover   (hooks only — no ability exists)

- **IDLE IS TWO FRAMES.** Every other actor here idles on a single frame, which
  is a frozen body between actions. An elite that stands perfectly still between
  bursts reads as a prop. Two frames at 3fps is breathing, not bobbing.
- **STRAFE IS ITS OWN CYCLE.** Playing the forward walk while the body travels
  sideways swings the feet fore-and-aft AGAINST the direction of travel, which
  is the sliding read both rejected candidates died of. A lateral step widens
  and narrows the stance instead.
- **BRACE / FIRE / RECOIL ARE THREE SEPARATE BODIES.** An earlier build
  separated brace from fire by one pixel of arm and they photographed as the
  same frame — which makes a burst a muzzle flash over a static pose. They are
  now three different shoulder heights, three leans and three arm positions, and
  the visor lights ONLY on the frame the shot leaves.
- **THE LEADING FOOT IS LIGHTER.** Two identically-toned blocks swapping places
  read as one shape wobbling. The near foot catching more light is what makes
  the swap legible as a STEP.
- **THE FEET DO NOT BOB.** The ground line is a constant, not derived from the
  torso: deriving it made the whole stance rise and fall with the walk bob,
  which is a body hovering rather than a body whose weight shifts.

### `_ownsAnim` — AN ACTOR MAY DECLINE THE DEFAULT SELECTOR

`Enemy.preUpdate` picks idle / walk / fire / move-pose off the stock 33-frame
contract. An actor whose sheet is a different shape has to be able to DECLINE
that rather than fight it: if both selectors ran, each would overwrite the
other's key every frame and `play()` would restart the animation on every tick —
a body permanently on frame 0 of something. `_ownsAnim` defaults false, so
nothing that existed before the flag can see it, and `_facingSuffix()` is
extracted so the two paths resolve a facing the same way rather than keeping a
second copy that can drift.

### THE COMBAT LOOP IS FIVE NAMED REASONS

`src/entities/ShockCaptain.js`. Every state is something a player could say out
loud about what the Captain is doing:

    ADVANCE      too far to shoot, closing to the near edge of the band
    GIVE GROUND  crowded — backing off down the bearing, still facing you
    STRAFE       in the band, changing the firing angle
    BRACE        planted, weapon up
    BURST        firing
    RECOVER      settling
    STAGGER      a real blow landed

**The engagement band is DERIVED from the portrait viewport**, not invented:
`holdMin` 300 / `holdMax` 520, because the camera shows ~720x1196 with an 84px
HUD inset, so a Captain beyond ~520px is frequently off screen and one inside
~300px is in the player's face. A burst may interrupt a reposition the moment
the shot is available, which is what keeps him dangerous while moving rather
than a unit that walks, stops, shoots, walks.

**THERE IS NO PLANNER.** `_solvePosition` asks three questions in order — too
far, too close, otherwise where is a better angle — and picks a point.
`HANDOVER.md` §10af records what building a pass planner, a path validator and a
chord solver first actually cost.

**HE ALWAYS FACES THE FIGHT.** Facing is aim, and aim is what the animation
selector reads, so a lateral step keeps the body square to the player instead of
turning into the direction of travel. That difference is exactly *moving
sideways while staying combat-ready* versus skating.

### THE HEAVY BURST

Visible brace (380ms), three deliberate rounds at 190ms, crisp recoil, 520ms
recovery, then he moves; 2100ms floor between bursts. **Aim is snapshotted per
ROUND, not per burst** — three rounds all flying at where the player was 600ms
ago is a burst that cannot hit a moving target, and three that home is not a
burst at all.

**A FOURTH HOSTILE POOL.** `captainBullets`, because `BulletGroup.fire`
re-asserts its group's texture on every recycle: a blue Captain bolt in the
green trooper pool is either re-textured after the fact — which silently resizes
its hitbox, since `Bullet.fire` sizes the body from the TEXTURE — or leaks blue
into the next trooper's shot. It joins `hostileBullets`, which is what stops the
split being six places to remember. `bulletSpeed` is 600, deliberately **under
`Bullet.fire`'s 620 tracer-stretch clamp**, so the hitbox is exactly the texture
width.

FX: `weaponMuzzle`'s new `'heavy'` kind — a short braced fan with a white-hot
core and three forward sparks, between the scattergun's cone and the lance's
needle, and deliberately SMALL because it fires three times in half a second and
anything bigger stacks into a wall of light over the man the design is about.
The weapon kick is applied AFTER `Enemy.preUpdate` has placed the overlay: that
block rewrites the weapon's x/y from the aim every frame, so a tween on those
numbers is a second author that loses.

### DURABILITY: TWO LAYERS, AND THE SECOND IS THE POINT

    hp 2600   armour 1800   armourTake 0.85   armourSpill 0.55

The Interdictor's 1400 was 0.47 of ONE Super's 3000 raw, so the first casual
Super deleted the concept before its behaviour could be seen. **A bigger pool is
the wrong answer to that** — it buys observation time by making every bullet
feel weaker, which is the "spongey" failure.

So: a reactive layer that absorbs a concentrated commitment, breaks visibly, and
never comes back. **`armourSpill` is what stops it being a damage wall** —
overkill past the layer carries through to the body at that fraction, so a Super
BREAKS the armour AND hurts in the same instant, which is the qualitative result
the brief asks for. There is no second layer and no regeneration in this gate.

**THE BREAK IS TWO TEXTURES, NOT ONE TINT** — the same contract the hero prop's
dark state holds, and for the same reason: a recolour says *the same thing,
dimmer*, and what has to read here is that a piece of him is GONE.
`champ-captain-broken` shears the command pauldron to a stub, exposes the plate
under it, sparks the shear and dims the visor. `_breakArmour` swaps the texture
AND the animation prefix (`captain` → `captainbrk`), so every key already
playing keeps working.

### STAGGER IS BOUNDED, AND NEVER A STUN-LOCK

`Enemy.damage` sets `_staggerMs = 90` on EVERY hit, and an actor that
early-returns on that field is stun-locked by chip fire — **4305ms motionless,
measured on the Harrower**, which was the Interdictor's failure arriving through
a different door. The Captain does not yield on that field at all. It reacts to
a REAL blow instead: `staggerMinDamage` 260, one visible stagger per
`staggerCooldownMs` 1600, lasting 260ms, and the loop resumes on the frame it
ends. `smoke-captain` fires 24 chip hits and asserts the loop kept running.

### WHAT WAS MEASURED — a live 14s loop, `tests/shot-captain.mjs`

    states       advance 75 · brace 25 · burst 59 · recover 23 · strafe 22
    transitions  advance -> brace -> burst -> recover -> advance -> strafe ->
                 brace -> burst -> recover -> advance -> strafe -> advance -> ...
    shots        12 (four bursts of three)
    animations   idle, walk, strafe, brace, fire, recoil — all three facings

**THAT LAST LINE IS THE ONE THAT MATTERS, AND THE TRAVEL FIGURE IS NOT A KPI.**
`§10af` rule 4 stands: percentage-in-motion is not evidence of presence, and
nothing here optimises for it. The distance is printed because a diagnostic
should print what it saw, not because a number is a target.

### VARIATION — PREPARED, NOT BUILT

`CAPTAIN_PALETTE` names its roles semantically — armour base / highlight / lit /
deep, rank plate, visor, weapon emissive, damage — and `paintShockCaptain` takes
a `palette` override, so a future variant is a palette swap rather than a second
painter. **There is exactly ONE Shock Captain and it is the reference
identity.** No colourways ship. Later variation must carry gameplay meaning; the
Champion tier is not going to become rainbow elites, and the colour semantics
already spoken for elsewhere (green = enemy bullets, crimson = Vader and every
telegraph, amber = arena emergency power, cyan = screens, violet = the rejected
Interdictor) are not available to repurpose.

### WHAT IS DELIBERATELY NOT BUILT

No BREACH STEP. No SUPPRESSIVE SWEEP. No signature ability of any kind, no
progression, no variants, no wave integration, no Nemesis replacement. The pose
assets for a future wind-up exist (frames 42-50, on the house `raise`/`thrust`/
`recover` contract) because the sheet is painted once and a later move must not
have to repaint it — §13 of the brief allows the assets and forbids the ability.

**THIS GATE ASKS ONE QUESTION: is the Shock Captain already a good combatant
with just MOVEMENT, a RIFLE and a DEFENSIVE LAYER?** If the answer is no, a
signature move would only hide it — which is exactly what Phase B.1 proved from
the other direction, by shipping four verbs and no attacks at all.

### THE HARNESS

`?champdbg=1` injects exactly one Shock Captain into each ordinary wave, into
the real Phase A encounter. Combine it with the encounter harness so a whole
test case is one bookmark:

    ?champdbg=1&encdbg=crossfire&room=detention&sector=8

`?champdbg=harrower` and `?champdbg=interdictor` still reach the two rejected
prototypes for a side-by-side, and **anything unrecognised falls back to the
Captain rather than to a rejected one** — a rejected prototype left as the
default is how a handset session ends up reviewing the wrong actor.

**NORMAL ENDLESS SPAWNS NONE.** No encounter-pool entry, no `_rollEnemyType`
branch, no chance roll: the only path is `_maybeInjectChampion`, which returns
immediately without the flag. `smoke-captain` asserts that in both directions.

---

## 10ah. THE SHOCK CAPTAIN — the combatant foundation freezes, and gets a state language

**COMBATANT FOUNDATION: HUMAN-APPROVED / FROZEN 🔒.**
**COMBAT PERSONALITY (Phase B.2.1): CANDIDATE — NOT APPROVED.**

### THE VERDICT ON THE FOUNDATION

Handset combat review closed the Phase B.2 build: it reads as a Champion, the
silhouette survives real waves, the movement reads as locomotion rather than
sliding, the lateral strafe works, brace/burst/recoil is readable, it is
dangerous with no signature ability, the repositioning is credible, the reactive
armour buys enough time to experience the fight, and it is *dramatically better
than both rejected prototypes*.

**WHAT IS FROZEN.** Do not reopen any of it without a real regression forcing
the issue:

- the approved silhouette — helmet dome + crest, narrow luminous visor, ONE
  asymmetric bone command pauldron, reinforced chest, kama, separated legs,
  compact back pack, two-handed heavy rifle;
- the 1x hierarchy: 112x120 against grunt 80, player 96, Vader 160;
- the dedicated walk cycle and the dedicated strafe cycle;
- the brace -> fire -> recoil body structure;
- the 300-520 medium-range engagement concept and the advance / give ground /
  strafe logic;
- the three-round heavy burst;
- the two-layer reactive-armour survivability and `armourSpill`;
- the anti-stunlock behaviour;
- debug-only Champion injection, and Phase A encounters.

**Still no signature ability. Still no variants. Still no Nemesis
replacement. Normal Endless still spawns no Champion of any kind.**

### WHAT WAS MISSING — mechanical states without character reaction

The Captain HAD states and did not visibly EXPERIENCE them. The correction is a
state language, on one rule:

> **SYMBOL = TRANSITION. BODY / FX = SUSTAINED STATE.**

A glyph lives a few hundred milliseconds to announce that something CHANGED and
is then gone. Everything that has to stay true about him is carried by the
actor. A glyph that lingers is a status icon, and a status icon is UI standing
in the world.

**IT IS NOT A PHASE SYSTEM.** Nothing in this pass touches fire rate, speed,
damage or the state machine; `smoke-captain-state` measures a fresh and a badly
damaged Captain and asserts identical speed, identical damage and the same
median in-burst gap. A low-health Captain LOOKS pressured and fights exactly the
same. Making that a berserk phase is a separate decision that has not been made.

### THE VOCABULARY — four glyphs, and no more

`paintGrawlix` in `pixelArt.js`. Authored pixel forms, never text in the HUD
font: rendering `#?!` in a UI typeface over an enemy puts a piece of the
interface into the world.

| glyph | event | source of truth |
|---|---|---|
| `#!` | the armour gives | `armour` crossing zero |
| `#?!` | he is in trouble | body hp crossing `lowHealthFrac` downward |
| burst | that one landed | the SAME threshold the stagger uses |
| `!` | he has the line again | real line of sight, regained |

**PAINTED IN THE CAPTAIN'S OWN BONE**, not a new colour. Crimson is Vader and
every telegraph, green is enemy bullet colour, amber is arena emergency power,
cyan is screens; bone is already his rank plate, so the punctuation reads as
belonging to him.

**THE STROKES ARE SPACED FOR THEIR OWN OUTLINE.** A glyph has to read against a
hangar deck, a dark cell wall and a muzzle flash, so it carries a black
surround — and the first build put the hash verticals two pixels apart with
full-height fills, so that surround MERGED through every gap and the glyph
photographed as a dark slab with bone shapes cut out of it. Two-pixel bars,
three-pixel gaps, single-pixel crossbars.

**OFF THE CENTRELINE, DELIBERATELY.** `fx.damageNumber` spawns at `(x, y - 40)`
and rises straight up, and the frame that causes a reaction is exactly the frame
that also prints a number. The glyph is pushed to the side and held lower than
the label's arc so the two read as two things.

### THE SUSTAINED HALF — and the failure it was built against

**EVERY EVENT-BASED EFFECT IS INVISIBLE MOST OF THE TIME.** The first build's
low-health state was a smoke puff every ~1.2s, a spark every ~2s and a 90ms
visor flicker — and it photographed as an *undamaged* Captain, because a still
frame (and a player glancing at him) catches none of them. If the glyph is the
only thing that ever said "damaged", the damage was UI.

So there is **one mark that is always true**: `_drawEmbers`. Two small pulsing
embers — one at the shear where the pauldron went, one on the body once the
health line is crossed — six pixels of dull heat, breathing rather than
blinking. Restrained enough that a damaged Captain still reads as a Captain,
present enough that he never reads as a fresh one. Not arena amber and not
Vader's crimson: a low, desaturated ember with a white core, which is what hot
damaged metal looks like and is a colour no system here has claimed.

Around it, three independent slow clocks rather than one — a single emitter at
any rate reads as a machine ticking; three unrelated ones read as a body
failing:

    armour broken   sparks at the shear, every 0.9-1.9s
    low health      a venting wisp every 0.4-0.8s, and a visor that cannot hold
    both            still three small things

**`smokeTrail` IS THE WRONG EMITTER AND `ventSmoke` EXISTS BECAUSE OF IT.**
`missileSmoke` is `#3a3a44` at 0.45 alpha for 420ms — DARKER than the `#212328`
deck — and it works for a missile because a missile lays dozens of them along a
path. One of those on a body is a dark speck for four tenths of a second.
`damageSmoke` is lighter than the deck, lives 1100ms and drifts upward, so a
single puff is legible on its own.

**AND IT IS DRAWN AT DEPTH 1900, WHICH IS THE FLAT-CONSTANT DEBT AGAIN.**
Particles default to depth 0, under the whole y-sorted actor band — so smoke
emitted at a body's shoulder is drawn BEHIND that body and is invisible exactly
where it matters. Above the band and below `DEPTH.AIR` is the honest compromise
until that debt is paid properly.

### THE ARMOUR BREAK — five things, in the order they physically happen

The mechanic was already right; what it lacked was weight. All of it is ACTOR
SCALE — this is a plate failing, not a boss phase, so there is no screen flash
and nothing that stops the player reading the fight around him.

1. a hard white ring at his own depth, tight;
2. shards thrown FROM the shoulder that lost its plate and AWAY from it, so the
   debris says which piece went;
3. a short electrical discharge in his own blue — one Graphics, redrawn each
   frame from his LIVE position, so it cannot be stranded where he used to be;
4. the flinch: the stagger pose and its cooldown, taken deliberately rather than
   waiting for the damage threshold to happen to be met;
5. the punctuation, last, on the sequencing queue.

Plus `SFX.captainArmourBreak` — a ceramic crack, a discharge behind it and a low
body thump, carried by its upper partials because handset speakers have almost
no output below ~400Hz.

### SEQUENCING — two marks in one frame is soup

A Super over-committed into a full-armour Captain breaks the layer AND crosses
the health line in the SAME call. `punctSpacingMs` (340) is the floor between
glyphs and the second simply waits; `smoke-captain-state` fires exactly that hit
and asserts both arrive, in order, that far apart.

**A KILLING BLOW ANNOUNCES NOTHING.** Found by that probe killing its own
subject: a corpse must not say it is hurt, and the glyph queued by the same hit
goes with it.

### TARGET REACQUIRE — measured before it was built

The brief's own instruction was not to manufacture AI state for a flourish, so
the question was answered with an instrument first. In a real CROSSFIRE and a
real VANGUARD the Captain holds line of sight **~85% of frames** and loses it
**about twice per 22 seconds**, for **0.5-3.4s** at a time — and in **21-34** of
those frames he was READY TO FIRE AND COULD NOT. That is a genuine engagement
relationship being lost and regained, not an aim angle wobbling, so the
transition is real and earns a mark. Two gates keep it from becoming noise: a
break shorter than `acquireLostMs` (700) is a doorway rather than a loss, and
`acquireCooldownMs` (2600) bounds the rate whatever the geometry does.

### NO TIMERS, AND ONE OWNER

The punctuation queue is DATA ticked in `preUpdate` on the actor's own `_clock`,
not `time.delayedCall`. There is nothing to cancel on death, nothing that can
fire into a destroyed scene, and a paused scene cannot advance it.
`_clearReactions` kills the attached objects and their tweens together, and runs
from `die()`, `destroy()` and the dead branch of `preUpdate`.
`smoke-captain-state` tears the room down mid-flight — with a glyph still rising
and the ember Graphics being redrawn every frame — and asserts nothing survives.

### THE RIFLE POLISH

- **the kick is 19, not 14**, and it is the kick that reads at 1x inside a
  crowded wave: the muzzle flash is over in 95ms and competes with everything
  else on screen, where the weapon travelling backwards lasts through the whole
  gap to the next round;
- **the brace is a CARRY, not a pose** — the weapon is pulled IN toward the body
  while he sets himself and rides back out as the burst runs, so the preparation
  is visible on the WEAPON as well as on the shoulder. At 1x the rifle is a
  bigger shape than the arm holding it.

Cadence untouched: `braceMs`, `burstRounds`, `burstGapMs`, `recoverMs` and
`fireEveryMs` are exactly the approved numbers.

### THE HANDSET TRIGGERS

DEBUG carries three buttons: **CHAMP: BIG HIT**, **CHAMP: BREAK**, **CHAMP: LOW
HEALTH**. Every one drives the REAL `damage()` path with real numbers sized from
the actor's own config — no reaction is invoked directly and no state is set
behind the mechanic's back, so what you are looking at is what a player would
cause. They are no-ops with no Champion on the floor, and there is no Champion
on the floor without `?champdbg=1`.

### WHAT WAS MEASURED — `tests/diag-captain.mjs`, three archetypes

| | crossfire/hangar | swarmTide/detention | vanguard/junction |
|---|---|---|---|
| duration | 55s | 57s | 56s |
| armour / low / reacquire | 1 / 1 / 1 | 1 / 1 / 2 | 1 / 1 / 1 |
| glyphs | 6 (1.1 / 10s) | 7 (1.2 / 10s) | 6 (1.1 / 10s) |
| owned FX peak | 2 | 3 | 3 |
| queue peak | 1 | 1 | 1 |

**~1.1 glyphs per ten seconds** across all three, with the queue demonstrably
sequencing. One owned object remains while he is alive and damaged — the ember
Graphics, which is the persistent half — and that is the expected floor, not a
leak.

**THE MEASURED ACTOR IS MADE IMMORTAL, EXPLICITLY.** Clamping hp in the sampler
is not enough: a 620 hit lands between frames and `Enemy.damage` calls `die()`
before any clamp can run, so the run kept ending at ~13s with the sustained
state unobserved. `die` is stubbed, which is the same choice `diag-encounter`
makes for the player and carries the same caveat — **it measures behaviour over
time and never fight length.**

### WHAT IS DELIBERATELY NOT HERE

No BREACH STEP, no SUPPRESSIVE SWEEP, no signature ability. No aggression
mechanics at low health. No variants and no colourways — `CAPTAIN_PALETTE` still
names its roles semantically so a future variant is a palette swap, and the base
Captain remains the reference identity. No generic status-effect framework, no
new UI system, no reusable emotion engine: the Captain owns its reactions and
they are ~180 lines in its own file.

**Heavier idle breathing at low health was considered and dropped.** The idle
already breathes on two frames, and slowing it means touching `anims.timeScale`,
which reaches every animation the actor plays including the burst — a cadence
change smuggled in as a mood. The embers carry the persistent read instead.

---

## 10ai. THE SHOCK CAPTAIN, PHASE B.2.2 — pressure, deterioration, truth, and the first signature. **SUPERSEDED** — Shock Captain V1 closed on `6560c62` (§0)

Handset play on the deployed B.2.1 build kept the character and rejected four
specific things about it. This pass answers all four and adds the first
signature ability. **It is a CANDIDATE until a human plays it.**

### The verdict that opened this

> the Shock Captain remains the correct Champion concept … keep the model, the
> humanoid elite category, the heavy rifle fantasy, the reactive armour, the
> bipedal walk/strafe foundation, the medium-range role, and the grawlix as
> brief transition language

and then, as findings:

1. the sustained damage state does not read clearly;
2. he feels too sluggish / too passive;
3. the baseline rifle is too easily dodged by simply continuing lateral movement;
4. floating damage sometimes shows `0 0 0` while durability is visibly falling.

Plus a direction: he should feel **swift, solid, responsive, aggressive and
space-pressuring**, and his failure should be electrical — shorts, smoke,
buzzing, crisp mechanical deterioration.

### (4) FIRST: THE `0` WAS REAL, AND IT WAS STRUCTURAL

**Diagnosed before anything else was touched**, because everything downstream is
balance work on top of a number the player cannot trust.
`tests/diag-damage-truth.mjs` drove one hit at a time through the real
`damage()` path — the same call `GameScene`'s bullet collision makes — and
captured at `fx.damageNumber`, which is the only place that knows what the
player was actually shown. On the shipped build:

| case | raw | durability removed | printed |
|---|---|---|---|
| chip / armour only | 40 | **34** | `0` |
| round / armour only | 120 | **102** | `0` |
| exact break | 200 | **142** | `52` |
| body only | 260 | 260 | `260` |
| SPILL — super over-commit | 3000 | **2285** | `485` |
| lethal | 4000 | **210** | `4000` |

**THE CAUSE.** `Enemy.damage` emits `enemy-hit` with the number it was asked to
take off the BODY. `ShockCaptain.damage` intercepts first, lets the armour eat
the hit and hands the parent `toBody`, which is **zero** while the layer holds.
So the renderer printed a perfectly truthful-looking lie. It is not a rendering
nit: the game was telling the player their shots did nothing at the exact moment
it was taking their damage. The other three rows are the same defect in
disguise — the printed figure was always *body* damage, so a break printed the
spill and a killing blow printed the request.

**THE LAW: IF REAL DURABILITY DECREASED, FEEDBACK MAY NOT SAY ZERO.**

`Enemy.damage` now measures what the pool ACTUALLY moved by (`hpBefore - hp`,
so the punish multiplier and the lethal clamp are both inside it) and emits a
third argument — an optional feedback claim produced by `_damageFeedback`.
**Default null, and the handler falls back to `amount`**, so every ordinary
enemy is byte-for-byte unchanged; only an actor that owns a second durability
layer implements the hook. `smoke-captain-damage` asserts that absence directly.

**ONE NUMBER, NOT TWO.** A spill hit is one event to the player, and two
overlapping labels on the frame the armour breaks is the same soup the
punctuation queue exists to prevent. The figure is armour removed plus body
removed; the break FX is what says a layer transition happened, and it says it
far better than a second integer could.

**THE COLOUR IS THE SEMANTIC.** Blue (`#7fd4ff`) while the layer is doing the
work — his own defensive colour, the one the armour bar and the threat ring are
already painted in — and the ordinary hit colour the moment any of it reaches
the body. So *absorbed* and *hurting* are told apart at a glance with no second
label, and the frame the armour breaks is the frame the number changes colour.

**A/B'd against the build it replaces**: 4 of the 9 checks in
`smoke-captain-damage` fail on the shipped tree, including the reported defect
verbatim. A check that passes on the bug is decoration.

### (2) MOBILITY — A HEAVY BODY WITH A FAST BRAIN

**Measured before tuned.** `tests/diag-captain-pressure.mjs`, on the shipped
build: **stationary 48% of the fight**, **619ms from the end of a burst to
moving again**, median speed **205px/s** against a player's 380.

He was not reading as a heavy soldier. He was reading as a slow one, and those
are different things. The distinction the fix runs on is the brief's own:
**BODY = SOLID, DECISION-MAKING = FAST.**

| | was | now | why |
|---|---|---|---|
| `speed` | 205 | 250 | still two thirds of the player's walk |
| `recoverMs` | 520 | 240 | the 619ms statue; a settle, not a cooldown |
| `braceMs` | 380 | 300 | |
| `burstGapMs` | 190 | 165 | |
| `advanceMs` | 1400 | 900 | a commit that outlived its situation |
| `strafeMs` | 900-1500 | 640-1080 | |
| `giveGroundMs` | 800 | 620 | |
| give-ground speed | ×0.86 | ×1 | he was SLOWEST the moment he was rushed |
| `fireEveryMs` | 2100 | 1900 | |

Measured after: **burst end → moving 331-366ms** across every movement policy.

**THE ENGAGEMENT BAND IS UNTOUCHED.** `holdMin`/`holdMax` are in the approved
foundation and this pass does not reopen them.

**NO THRUSTER STEP WAS BUILT.** §9 allowed a short equipment-assisted step *if
improved acceleration and strafe did not already solve it*. They did, and the
step carries the exact risk the Harrower was rejected for — so it is the
cheapest available escalation if the handset still says sluggish, and it is
deliberately not spent yet.

### (3) THE ELITE BURST — ESTABLISH, LEAD, BRACKET

**The handset finding, as a number.** Against a player holding one lateral
direction, `diag-captain-pressure` recorded **21 bolts and not one inside 48px**
— median miss 145-166px. Against a player standing still, 12 of 15 landed inside
48px. **The burst punished standing still and nothing else.**

**THE FIX IS AIM, NOT DAMAGE.** A dangerous miss is still a miss, and raising
`bulletDamage` only makes the one mistake that already gets punished hurt more.
Each round now asks a different question:

| round | lead | asks |
|---|---|---|
| 1 ESTABLISH | 0.15 | essentially where you are — the readable opener, and the shot that makes the next two legible as leads |
| 2 LEAD | 0.85 | modestly short of a full intercept: holding the line walks into it |
| 3 BRACKET | 1.35 | past the intercept, into the continuation — *keep going and I have you* |

**FAIR BY CONSTRUCTION, WHICH IS THREE FACTS RATHER THAN A CLAIM:** it reads
only the velocity the player has right now (no input buffer, no history, nothing
the Captain could not see); the extrapolation is bounded in time
(`leadHorizonMs` 900) and in space (`leadMaxPx` 300); and the round is an
ordinary projectile from the instant it leaves the barrel — never retargeted,
never homed, never hitscan. **The player makes the prediction wrong by changing
their mind, and that is the whole skill interaction.**

**ONE CORRECTNESS BUG FOUND BY MEASURING.** The flight time was solved from the
Captain's CENTRE, and the round starts ~75px down the barrel — a 25% over-lead.
At a 380px engagement the solver wanted 256px of lead where the player actually
travelled 186. It made every coefficient a lie about what it meant: "1.0" was
not a full intercept solution but a quarter past one. It solves from the muzzle
now. **And `leadMaxPx` was 260, which BOUND at ordinary range** — rounds 2 and 3
were both clamped to the same number, so the difference between LEAD and BRACKET
did not exist in play. A cap that binds in normal play is not a bound, it is the
aim.

**RESULT, same harness, 21 bolts per policy** (`<=48px` is "would have hit"):

| player policy | before | after |
|---|---|---|
| standing still | 12/15 (80%) | 16/21 (76%) |
| holding a lateral direction (orbit) | **0/21 (0%)** | **9/21 (43%)** |
| holding a lateral direction (straight line) | — | **7/21 (33%)** |
| reversing every 700ms | 2/12 (17%) | 5/21 (24%) |

Holding one direction stopped being free; changing your mind still works.

### (1) THE SUSTAINED DAMAGE LANGUAGE, REBUILT

**WHAT B.2.1 GOT WRONG, AND IT IS NOT WHAT IT LOOKS LIKE.** The embers were the
right INSTINCT — something must be true in every frame, or a still and a glance
both catch nothing, which is the lesson `§10ah` was built on — and the wrong
FORM. **Symmetrical, round, coloured and pulsing is the vocabulary of a
designed-in indicator**, so that is what a player decodes it as: an actor with
two status lights, not a machine coming apart.

The replacement keeps the instinct and changes all three properties:

- **ASYMMETRIC.** One failure site, on the side that actually lost its plate. A
  second opens on the opposite flank only once the body itself is failing, so
  the deterioration reads as SPREADING rather than as brightening. Nothing is
  mirrored, because damage is not.
- **PHYSICAL.** The always-true mark is a dark **scorch** — three overlapping
  discs at deliberately unequal offsets, so it has the irregular outline the eye
  reads as burnt material. **It does not pulse**, because a burn does not
  breathe, and making it breathe is how the ember became a lamp. It is drawn
  NORMAL-blended: it takes light away, which no additive effect can do.
- **ELECTRICAL.** His own blue-white current shorting across the break, and it
  is **entirely event-driven** — a 130ms snap every second or so, the gap
  re-rolled each time so it never finds a rhythm. *Unstable* is the read, and a
  continuous arc is the opposite of unstable.

Orange survives only as two small irregular points of cooling metal at the
break, well under the electrical in weight. He is a SHOCK Captain; he should
fail like one.

**THE LADDER IS TWO RUNGS AND IT IS NOT A PHASE SYSTEM.**

| rung | what opens |
|---|---|
| healthy | clean armour, stable visor, no smoke, no shorts |
| ARMOUR BREAK | white ring → blue ring → shards → 340ms discharge → a four-arc fracture along the shear → deliberate flinch → `#!` |
| damaged body | site one: scorch, hot remnant, vent smoke every ~600ms, a short every ~1.4s, visor flicker |
| critical | `#?!`, then site two opens; smoke every ~320ms, shorts every ~560ms, the visor much less stable, and one short in three jumps to the rifle housing |

Nothing in either rung touches speed, damage, cadence or the state machine.
`smoke-captain-state` measures a fresh and a badly damaged Captain and pins
identical speed, damage and median in-burst gap.

### THE FIRST SIGNATURE — THE ARC GRENADE

**IT EXISTS TO SOLVE ONE STATED PROBLEM:** the player can orbit through open
floor indefinitely and answer rifle pressure with distance. The rifle asks a
question about the next second; **the grenade asks one about the next patch of
ground.** It complements the rifle and never replaces it — one throw per nine
seconds, against a 1.9s weapon.

**IT IS ONE OBJECT WITH FOUR PHASES, AND THAT IS A LIFECYCLE DECISION BEFORE IT
IS A DESIGN ONE.** A thrown thing that spawns a separate field on landing is two
objects with two owners and two ways to be orphaned, and *a damaging region that
outlives the machine that drew it is worse than no hazard*. One object is
reachable by the three sweeps that already exist — expiry, the Champion's own
death, and `clearHazards` on a room change — and every one of them is
idempotent because none can know about the others.

| phase | ms | `contains` |
|---|---|---|
| FLIGHT — a real travelling object with real altitude, drawn above the actor band with its shadow on the deck | 620 | **false** |
| ARM — landed, casing on the floor, a charge ring contracting onto it at an accelerating blink | 520 | **false** |
| FIELD — the electrical patch | 1900 | **true** inside `radius` |
| WARN — the last 520ms of FIELD, visibly failing so the player can spend it | | true |

**IT IS THROWN, PHYSICALLY.** `CAP.WINDUP` (the `raise` pose, rifle dropped) →
`CAP.THROW` (the `thrust` pose, and the grenade leaves on that frame) →
recover. **The pose hooks painted in B.2 and reserved for "a future signature
action" are what this uses** — frames 42-50, finally spent.

**THE SHAPE IS THE HIT TEST, as everywhere else in `Hazard.js`.** The boundary
is fourteen jagged arcs whose jitter runs **INWARD ONLY** from the true radius,
with a thin honest ring drawn at that radius underneath them — so the painted
edge can never claim ground the hit test does not own. A player who reads the
bright edge and stands one pixel outside it is safe, and `smoke-arcgrenade`
walks a ring two pixels out at eight bearings on every live frame.

**WHY IT IS NOT A RED DISC.** Red is Vader, the saber lane and every telegraph.
This is his electric blue with white cores, told apart from the arenas' cyan
screens by being ANIMATED and on the FLOOR, and from his own body damage by
scale and anchoring: **his failures are small, actor-attached and intermittent;
this is large, world-attached and deliberate.** Same technological family,
different semantic scale.

**SPACE DENIAL FIRST, DAMAGE SECOND.** A 46-damage tick every 420ms and a ×0.62
movement drag while inside. **No stun, no root, no repeated control loss
anywhere in it** — the painful outcome has to come from *choosing* to stand in
electrified ground, never from losing the controls.

**THE DRAG CANNOT LEAK, AND `moveMult` IS NOT IT.** `moveMult` is the permanent
upgrade multiplier and upgrades compound, so a field that scaled it and failed to
restore it — on a death, a room change, two overlapping fields — would cripple a
run for ever. `Player.preUpdate` reads `_envDrag`, applies it and **resets it to
1 in the same breath**; the only write is per-frame, from the field. Nothing
persists it, so nothing can leak it, and a build with no such ground behaves
identically. `smoke-arcgrenade` asserts both halves.

**HE KNOWS WHERE HIS OWN FIELD IS — and deliberately the smallest version of
that which is true.** Not a tactical director. Two facts: a reposition target
inside the field is pushed radially out past it plus a standoff; and while it is
live he takes the strafe side that puts the player BETWEEN him and it, so backing
away from his rifle is backing toward electrified ground. That is the whole
"rifle and grenade are one fighter's two tools" loop, and it is four lines
because anything larger would be a second AI. He will still CROSS his own field
on the way somewhere — a Captain who refused would freeze whenever it landed
between him and his destination, and an elite stepping through his own
electricity for half a second is a man in a hurry where standing in it is a man
who does not understand his equipment.

### Debug

`?champdbg=1` still spawns him. DEBUG now carries **CHAMP: ARC GRENADE READY**
alongside BIG HIT / BREAK / LOW HEALTH. It clears the cooldown and nothing else
— the decision, the range gate, the LOS gate, the wind-up and the lead are all
still the Captain's, so what the human watches is what a player would be shown.
A button that called `_throwGrenade` directly would photograph a throw no player
could ever cause.

### What was NOT built

No second signature. No Champion variants, no colourways. Nemesis untouched.
**Normal Endless still spawns no Champion of any kind.** No general
status-effect framework — the drag is four lines in `Player.preUpdate` and the
deterioration is inside the Captain's own file.

### Instrument bugs found in this pass, all of them mine

- **A fixed sleep is not the only frame-rate meter.** Closest approach is
  sampled on `postupdate` at ~14fps against a 600px/s bolt, so the bolt jumps
  ~43px between samples and a stationary player — whom he cannot fail to hit —
  measures a 44px median miss. The buckets are an ORDERING, never an absolute.
- **A pressure rig cannot measure aim through cover.** The first build ran in a
  furnished hangar; bolts died on crates a third of the way out, so their
  "closest approach" was a point they passed mid-flight and rounds 2 and 3
  appeared to over-lead by 180px. It clears `walls` now.
- **A patrol that walks to the wall measures a retreat, not a strafe.** The
  straight-line policy originally held one world bearing until the arena edge:
  the player crossed the room, the Captain spent 18 of 24 seconds chasing, and
  the three bursts he opened were fired into walls. It patrols a 440px band and
  re-derives each leg perpendicular — because simply REVERSING keeps the bearing
  fixed while the Captain moves, so within a few legs "lateral" has become
  "straight away from him", and a 600px/s bolt chasing a 380px/s player never
  arrives however well it was aimed. Misses larger than `leadMaxPx` can even
  displace an aim point are what gave that away.
- **An immortality stub measures the wrong thing on a lethal hit.** Stubbing
  `die` to keep one actor alive down a whole damage ladder puts hp back ABOVE
  where it started on the killing blow, so the rig reported "0 removed" and
  called a correct build a liar. The lethal case gets a real actor and a real
  death.

---

## 10aj. THE CAPTAIN COMBAT-ECONOMY AUDIT — an instrument, not a balance pass

**NOTHING WAS BALANCED. `CHAMPION.captain` is byte-identical**, and
`smoke-captel` asserts it by snapshotting the whole config, every player damage
input and a freshly spawned actor's live hp/armour/speed with the flag on and
off. B.2.3 polish is PAUSED — no rifle corridor, no damaged-model rebuild, no
Arc Grenade rebuild, no hp, no armour, no tactical step, no second signature, no
variants, no Endless integration.

### The question that stopped the polish pass

Balance thinking had reached *"the Captain survives two or three Supers"* — and
that sentence only means something if a Super is scarce. In real handset play it
can be used roughly once a second, which makes it closer to **high-power
secondary fire** than to an ultimate; "survives three of them" may therefore
describe three seconds. **The name is not evidence.** So: measure what a real
player actually does, and measure whether the Captain gets to perform his kit
before they finish him.

The Super itself is untouched — not its damage, not its charge rate, not its
cadence, not its Vader / DEFLECTION interactions.

### `?champdbg=1&captel=1`

A SEPARATE flag from `champdbg` on purpose: most Champion reviews are not about
numbers and should not have a panel over them. **With `captel` absent nothing is
constructed** — no container, no listeners, no `postupdate` hook, no panel. That
is absence rather than a disabled feature, the same property `?encdbg=1` holds,
and `smoke-captel` checks it by walking the display list rather than by asking
whether the module ran.

### Attribution is CARRIED, never inferred

A damage source guessed from a magnitude is a guess that gets worse every time
the numbers move. `GameScene` sets `_dmgSrc` synchronously around each player
damage call — the same idiom `_superHitCtx` and `_suppressHitSfx` already use,
and it is **exact** because `Enemy.damage` emits `enemy-hit` inline, so there is
no timing window between the tag and the read. Five sources: primary, secondary
(rifle + cluster), super, melee, other.

**And it counts REAL durability, not requested damage.** This is the B.2.2
damage-truth semantics doing the job they were built for: `amount` is what was
ASKED for, which is zero while the armour holds and four figures too large on a
killing blow. Every figure is armour actually removed plus body actually
removed. `smoke-captel` reconciles the attributed total against
`starting durability - ending durability` across a ladder that includes the
lethal blow, because the lethal blow is exactly where a request and a removal
differ most.

### What it records, per Captain

| group | fields |
|---|---|
| time | spawn, first damage, armour break, critical, death; time spent intact / broken / critical |
| durability | armour max, hp max, armour removed, body removed |
| player output | primary shots, secondary shots, cluster throws, melee casts, **Super casts**, **Super pellets that really left the muzzle** |
| landed on HIM | hits and real durability removed, per source |
| Super cadence | every cast timestamp → median / min interval, casts per 10s and per 30s, damage per cast (avg and best) |
| **Captain output** | bursts begun, bursts completed, rounds fired, grenades thrown, fields activated |

**BURSTS BEGUN IS THE BRACE** — the commitment a player can see — so "he started
to shoot and died" and "he never tried" are different rows. That distinction is
§11's whole point: *1 burst, 0 grenades, dead in 3.2s* would prove the Champion
does not exist as designed, and the card has to be able to say it.

### Three things the instrument itself got wrong, all found by probing

- **`arc-field-live` had no owner filter.** `?champdbg=1` injects one Champion
  per WAVE, so two Captains stand on the floor at once — a probe measured four
  grenades thrown and two attributed, while fields counted all four. Damage had
  the same hole: it tested `isChampion` rather than `enemy === S.actor`, so the
  subject was being credited with damage spent on somebody else. The panel now
  says **`2 CAPTAINS — tracking 1`** when it is not alone, because that changes
  how every hit rate on it should be read.
- **The attach leaked its own listeners.** `create()` runs again on a restart
  and `scene.events` survives it, so an attach that only tidied its `postupdate`
  hook would leave a full second set behind and double every counter from the
  second run on. Every listener is remembered and removed.
- **The panel printed straight through the encounter overlay's PREV / NEXT /
  REPLAY buttons.** Those are laid out in `HUD.js` at screen y 196/250/304, and
  the Game camera is INSET by the HUD's top bar — so a screen coordinate is not
  a camera one. The panel's top is now DERIVED from the lowest of those buttons
  rather than picked.

### The readout

A **live one-liner** during the fight (`CAP 7.0s · SUP 4 · 3476 dmg`), throttled
to 4Hz because re-laying a string every frame is real work inside the fight this
is supposed to leave alone; the **full card** when the Captain is gone, which is
the moment there is anything to read. A dashboard over a live fight is a
different experiment.

**IT TAKES NO POINTER AREA.** A tappable panel would need an exclusion point on
the fire stick — a change to a control the player is using DURING the run being
measured, which is an instrument altering its own experiment. It resets on the
next Captain, on a replay and on a reload.

### One figure is approximate, and only one

Damage is bucketed under the most recent Super cast, and at the cadence this
exists to measure, pellets from an earlier cast land after a newer one is
pressed. **The total, the hit counts and the intervals are exact**; read the
per-cast average as an estimate and the best-cast figure as a lower bound.

### Recorded, NOT implemented — the decision context

**THE HIERARCHY.** Regular → Elite → Champion/Captain → Commander/Lieutenant →
Vader.

- **ELITE** is still `hp x2.5 + scale + gold tint + the same AI`, and that is not
  the intended final tier. The direction is that elites inherit some of the
  Captain's **combat COMPETENCE** — decision cadence, purposeful strafe, better
  give-ground, firing discipline — **without** his signature ability, his
  reactive armour phase or his state kit. Not touched in this pass.
- **CAPTAIN / CHAMPION** is a rare AUTHORED encounter anchor: unique model,
  signature ability, head-level hp presentation, no boss bar, normally one at a
  time, not every wave.
- **COMMANDER / LIEUTENANT** is a future handcrafted non-Vader miniboss that may
  reuse the Captain's technology — movement, animation, damage states,
  throwables, state language, ability architecture — but must be a bespoke
  character rather than **Captain × huge hp**.

**PLACEMENT IS AUTHORED AND `championChance` DOES NOT EXIST.** No random Captain
spawning is to be introduced. The direction is placement through the Phase A
grammar (VANGUARD + Captain, CROSSFIRE + Captain, an increasing but still
authored presence in later sector bands, perhaps none in SWARM compositions).
Planning context only; nothing integrated.

### The three runs this instrument exists for

| | instruction | question |
|---|---|---|
| **A NATURAL** | play normally, Super whenever you naturally would, do not focus him | what is his lifespan inside actual gameplay? |
| **B FOCUS KILL** | the instant he appears, kill him as fast as you actually can | what is the minimum practical human kill time? |
| **C NO-SUPER** | fight him aggressively, no Super on him | how much of the fragility is Super throughput specifically? |
| *(D PRESSURED)* | a real CROSSFIRE or VANGUARD, survive first and him second | how long does he live when the wave demands attention? |

**NO DESIRED TTK IS DECIDED, IN CODE OR IN PROSE.** The human brings the numbers
back and the hierarchy decision comes before the survivability mechanism — and
**hp comes last**.

---

## 10ak. THE SHOCK CAPTAIN, S1 — survivability, footwork, and armour with an identity. **SUPERSEDED** — Shock Captain V1 closed on `6560c62` (§0)

Four human handset runs, through `?champdbg=1&captel=1`, produced the first
balance evidence this Champion has ever had. **B.2.3 polish stays paused.**

### The evidence, and the diagnosis it forces

| run | TTK | Super | Captain got to do |
|---|---|---|---|
| natural 1 | ~13.8s | 9 casts, 3601 dmg, **82%** | 2/4 bursts, 7 rounds, 1 grenade |
| natural 2 | ~10.3s | 8 casts, 3956 dmg, **90%** | 2/3 bursts, 9 rounds, 1 grenade |
| **FOCUS KILL** | **~4.7s** | 2 casts, 7 of 10 pellets, 3917 dmg, **89%** | 1/2 bursts, 6 rounds, **0 grenades** |
| primary-heavy | ~25s relevant | primary 3303, **75%** | **9/10 bursts, 27 rounds, 3 grenades, 3 fields** |

**HE IS NOT GENERALLY UNDER-DURABLE. HE IS SPECIFICALLY TOO EASY TO ERASE
UNDER CONCENTRATED SUPER PRESSURE.** The same actor, against a player who
refused the Super, performed nearly his whole kit for twenty-five seconds. Under
focus he never threw a grenade at all. A bigger pool is the wrong answer to
that, and so is a Super multiplier — S1 deliberately ships neither.

**AND THE BOT WAS WRONG.** The harness called him comfortable while a human
removed him in 4.7 seconds. `HUMAN HANDSET COMBAT IS THE BALANCE AUTHORITY` is
now a rule in `CLAUDE.md`, and no smoke test in this pass asserts a TTK.

### A. Durability: 4400 → 5300, and almost all of it in the body

| | was | now |
|---|---|---|
| armour | 1800 | **1900** |
| body hp | 2600 | **3400** |
| total | 4400 | **5300** (+20.5%) |

**WHY NOT IN THE ARMOUR.** The break is the player's reward and it has to stay
reachable inside one committed Super. A pellet is `superDamage` 600 raw, which
removes 510 armour at `armourTake`, so 1900 still falls to four connecting
pellets of a single cast. Inflating the layer would produce *"I used several
Supers and only finally got through his shield"*, which is the one outcome §7
forbids. The body is where time can be bought without making the player's
biggest commitment feel refused.

**THE ARITHMETIC IS OTHERWISE UNTOUCHED.** `armourTake` and `armourSpill` are
the same numbers, and `smoke-captain-step` measures both ratios through the real
`damage()` path rather than reading them back out of the config that set them.
**There is no Super multiplier, pellet reduction, burst resistance, per-hit cap,
damage gate, armour recharge or immunity window** — the same raw damage removes
the same durability whatever fired it, asserted directly. S1 exists to find out
what durability and movement do ON THEIR OWN.

`lowHealthFrac` is the one figure written as a fraction of the pool, so critical
moved 780 → 1020 and is still 30%. That is the `vanishHpFrac` trap arriving
somewhere harmless — checked, not assumed.

### B. The tactical step

B.2.2 declined to build one because improved acceleration had answered "too
sluggish". The focus test changed the question: he presents a stable humanoid
target a player can align on, and **70% of their pellets connected.** This
lowers that through movement rather than hit points.

- **150px**, a **70ms plant** then a **200ms travel**, on a **2800ms cooldown**,
  first available 1.5s after he arrives.
- **The plant is what makes it footwork.** Without it the body simply acquires
  velocity, which is the sliding read both rejected Champions died of. The
  travel plays the **strafe** cycle — the existing lateral gait, and the only
  one whose feet agree with sideways movement.
- **Velocity, not a tween or a teleport**, so the wall collider is still
  underneath and a wrong destination costs a short stop rather than a body in a
  console.
- **No i-frames. No damage change. No invulnerability.**

**IT NEVER READS THE PLAYER'S SUPER, AND THAT IS PROVED TWICE.** Statically, by
grepping the actor for `superAiming`, `superAim`, `superCharge`,
`player-fire-super`, `playerSuperBullets`, `tryFireSuper`, `superReady` and
`isSuper` — if it cannot name the state it cannot branch on it. Dynamically, by
firing **six real Supers at him from a comfortable distance and asserting not
one step followed a cast.** A Captain that sidestepped the button press would be
an unloseable coin flip wearing the costume of skill, and it would make the
whole S1 measurement answer a different question.

**FOUR REASONS, ALL COMBAT GEOMETRY, AND ALL FOUR MEASURED FIRING:**

| reason | when | measured (40s each) |
|---|---|---|
| `close` | the player pushed inside 82% of `holdMin` | 10 hangar / 8 detention |
| `postburst` | a commitment is spent; change the angle | 1 / 3 |
| `blocked` | ready to fire, in range, **no line** for 300ms | 0 / **2** |
| `field` | his own Arc Field is live; take the better side | **1** / 0 |

§11 says use only the reasons that improve behaviour. `blocked` fired zero times
in an open hangar and twice in detention, which is exactly where LOS breaks
live — it is measured B.2.1 state (ready and unable, 21-34 frames at a time),
not a supposition. Rate came out ~19 steps/min against a harness player who
closes on a 7-second schedule, so roughly five in a fifteen-second fight.
**`cooldownMs` is the handset dial.**

**THE INTERRUPT CONTRACT (§14).** Reachable ONLY from the moving states —
ADVANCE, GIVE GROUND, STRAFE, and the frame RECOVER hands back to them. So it
can happen *before* a brace and *after* a burst, and it can never cancel a
grenade already committed to, a burst already firing, a brace already set, or a
stagger. Those are authoritative action beats and a step that ate one would be
animation soup.

**GEOMETRY.** The destination is clamped to the arena, pushed out of his own
live field, re-measured after the clamp (a step that clamps to 8px is a twitch,
not a step) and validated with `_hasLOS` — **the same line-of-sight arithmetic
his firing already trusts**, run against the destination instead of the player.
No second planner. A refused step does not spend the cooldown and does not read
as a pause.

### C. Reactive armour, as something that happens to a suit

The layer was a hidden second health bar with three white particles at the
actor's **centre** — the blue-sticker failure, and it told the player nothing
about where they hit him or why their damage was not landing.

**THE CHAIN, AND THE ORDER IS THE MEANING:** a hot hostile impact mark at the
**real contact point** → converting to a white-blue absorption bloom → a
dispersal along conduction paths that run **across the plate**, not outward,
fading into his own electric blue.

The contact point is real: `knockbackVec` carries the projectile's flight
direction, so the response lands on the plate that met the shot. Three pellets
of one Super arrive on three different plates and produce three separate
responses, which is what "several short conduction paths" is supposed to look
like. A strong hit gets a bigger bloom, four paths instead of two, and a small
plate flinch. **No damage reduction anywhere — implementing anti-Super balance
inside an FX pass would make the handset A/B meaningless.**

**THE BREAK NOW BEGINS AS THE ABSORPTION FAILING.** The suit tries to eat this
one too, at full strength from three plates at once, and cannot — then the
fracture. That is what turns *"his armour broke"* into *"I overloaded his
armour"*. After it, the intact-armour vocabulary is never used again **by
construction**: `_absorbHit` is only reachable from the branch where
`armour > 0`, so the grammar changes because the layer is gone rather than
because a flag says so.

### Three bugs this pass found

- **The overload was suppressed by the volley that caused it.** The absorption
  cap exists so five pellets in one frame are not five blooms — and the break is
  caused by a heavy volley almost by definition, so the cap was full at the exact
  moment the most important absorption in the fight wanted to draw. Measured:
  **nothing rendered on the break frame.** The overload is exempt and clears the
  in-flight responses first, so the failure is the only thing on the body.
- **Two authors for one hit.** The `enemy-hit` handler fires a generic amber
  impact ring at the body CENTRE for any high-hp enemy, which on an armour-only
  hit now competed with the localized response that carries the meaning. It is
  suppressed when the actor speaks for itself — identified by the B.2.2 feedback
  claim, so every ordinary elite is untouched.
- **`smoke-captain` counted the wrong bullets.** Its room-change sweep counted
  every active Captain bolt afterwards, including the freshly injected
  Captain's — it applied "hold the instance" to the actor and not to its rounds,
  and passed only while the new Captain happened not to shoot inside the window.
  It tracks `_gen` identity now.

### Rig lessons worth keeping

- **`delete`, not `= undefined`**, when removing an immortality stub: assigning
  undefined leaves an own property shadowing the prototype and `damage()` calls
  it — *"this.die is not a function"*, which reads like a game bug and is
  entirely the rig's.
- **A `_tick` Graphics draws nothing until its first `preUpdate`**, so pausing on
  the frame an effect is created photographs an empty object. The step's thrust
  impulse was invisible for exactly this reason — the same trap that cost B.2.1
  a whole reaction sheet.
- **Do not zero a cooldown and then measure the spacing it controls.** The rig
  forced `_stepCd = 0` to make a step happen sooner and then read a 200ms gap
  against a 2800ms cooldown, calling a correct build a skater.
- **A fixed `setScroll` is wrong for a station that applies knockback.** The
  overload frame photographed the subject half under the harness overlay.

### What S1 does NOT contain

No Super resistance of any kind — **held back deliberately so the handset can
say whether durability and movement were enough.** No suppression-corridor
rifle, no directional damaged-model rebuild, no Arc Grenade visual rebuild, no
second signature, no variants, no Endless integration, no elite work, no
Commander tier.

**S2 REOPENS REACTIVE ARMOUR MECHANICS ONLY IF** a focused Captain still
reliably dies around 4-5s with 5300 durability and the step. Not before, and it
is not pre-built.

### The comparison to make

| | before S1 | after |
|---|---|---|
| focused TTK | 4.7s | ? |
| Super casts | 2 | ? |
| pellet connection | **70%** | ? |
| real Super damage | 3917 | ? |
| tactical steps | — | ? |
| grenade before death | **0** | ? |
| bursts completed | 1/2 | ? |

---

---

## 10al. THE SHOCK CAPTAIN, CORE FEEL — footwork with a chain, a body with a base, and one burst as one decision. **SUPERSEDED** — Shock Captain V1 closed on `6560c62` (§0)

S1 came back from the handset DIRECTIONALLY SUCCESSFUL and precisely
criticised. He is harder to erase; the human takes more risk and dies more
often forcing the kill; the reactive-armour absorption is liked. So:

**DURABILITY IS FROZEN AT 5300 AND THERE IS STILL NO SUPER RESISTANCE.** Not a
multiplier, not a pellet reduction, not burst resistance, not a per-hit cap, not
a damage gate, not armour recharge, not an immunity window. `armourTake` and
`armourSpill` are untouched. S2 is not started and is not justified: the
limiting factor moved, and this pass is where it moved to.

The handset's remaining complaints were all about FEEL, and they were specific:

| complaint | what it was |
|---|---|
| the step is too short | 150px, and the player could hold almost the same aim relationship straight through it |
| the step looks under-authored | a plant, an impulse and a stop — no launch, no catch |
| he does not deploy it when it matters | `close` fired at 0.82 of `holdMin` and `blocked` outranked `postburst` |
| bouncy, elastic, floaty | see below — three separate causes, one of them not in the sprite sheet at all |
| exactly three rounds every time | a script the player can count |
| robotic / aimbot / Terminator aim | three independent point solutions, one per projectile |

### The bounce had three causes and the biggest one was not the art

MEASURED BY READING THE CODE THE ART SITS IN. `Enemy.preUpdate` owns a scale
channel: a **sine wobble at ±10%** while `_staggerMs` runs, and a **12% shrink**
while `recoilT` runs. `Enemy.damage` sets `_staggerMs = 90` on **EVERY HIT**,
and `_fireRound` was setting `recoilT = 105` on **EVERY ROUND**. So a
5300-durability Champion under sustained chip fire was a rubber sprite for the
whole fight, and the man visibly shrank each time his own rifle went off. That
is "the weapon makes the character hop" and "he jiggles constantly", and no
amount of frame work could have fixed it.

Both depths are TUNABLE FIELDS now (`_staggerScale`, `_recoilScale`) whose
defaults are the shipped numbers, so every other actor in the game is
byte-identical. The Captain asks for 0.025 and 0.035 — present, damped — and
`_fireRound` no longer touches `recoilT` at all.

The second cause was `bob`, a WHOLE-BODY vertical offset that carried the firing
arc: brace 1, fire 1, recoil 2. It is now **zero for every firing pose**. The
third was `lean`, which moved the HELMET ALONE by up to five pixels across a
burst — a bobble head on a static torso. It is halved, and the chest and
shoulders take half of what is left (`tl`), so the whole upper body leans and
the boots take none of it.

**WHAT REPLACED IT, BECAUSE "STOP MOVING" IS NOT AN ANSWER.** The recoil went UP
the kinetic chain, which is where the brief puts it: most of it on the RIFLE (a
separate overlay, `_wKick` 19 → 23), then the SHOULDERS (`sh` deepened — brace
−2, fire 2, recoil 4, settle 1), then the upper torso. And the STANCE now widens
to shoot (two pixels each way instead of one) and **holds that width through the
entire commitment**: brace, fire, recoil and settle share one firing base, so
the one thing in a burst that does not move is the thing standing on the deck.

### 51 → 57 frames, and both new ones are about weight

**`settle` (14)** — the between-rounds correction. A 3-6 round burst that
returns to the full brace after every shot is one pose looped N times, and at
six rounds that reads as a machine cycling. Settle is shoulders most of the way
back but not all of it, so the body is still carrying the last round when the
next one leaves. It is also the middle stage of a three-stage RECOVER (recoil →
settle → idle), which is the damped return §15 asks for in place of a snap.

**`land` (15)** — the tactical step's CATCH. Widest stance on the sheet, torso
two pixels down into the legs, shoulders absorbing, kama pulled in. Before this
frame a 200px displacement ended by switching the velocity off.

`perDir` 14 → 16 and `poseBase` 42 → 48; everything reads `CAPTAIN_FRAMES`, so
the sheet, the animation registration and the selector all moved together.

### The tactical step, v2

**150 → 200px**, the middle of the brief's 180-220 class. The chain is now five
beats and every one of them is visible:

| beat | ms | body | equipment |
|---|---|---|---|
| PLANT | 90 | brace frame — weight set, knees loaded | PRELOAD: blue-white charge across the pack, RISING (it builds into the launch, it does not fade) |
| PUSH-OFF | — | — | five thrust strands at the ORIGIN he leaves behind, plus a flat deck scuff at the launch foot |
| TRAVEL | 215 | strafe cycle — the only gait whose feet agree with lateral movement | TWO echoes, 130ms each, and nothing joining them |
| CATCH | 120 | **`land`** — widest stance, torso down into it | a low FLAT ring on the deck and four sparks at the boots |
| SETTLE | — | the combat loop resumes | — |

**THE HARROWER IS THE NEGATIVE REFERENCE AND THE ECHO IS WHERE IT WOULD COME
BACK.** Two discrete stamps of his own frame at positions he actually occupied,
each dead in 130ms, with no line between them. They say "he was there a moment
ago". A persistent trail would say "he is sliding", which is the word a handset
already used to kill one Champion.

**Cooldown is UNCHANGED at 2800ms.** This pass moves the distance, the
presentation and the priorities; shortening the cooldown on top of all three
would make it impossible to tell which of them the handset is answering.

### The step's priority list, rewritten

It was a chain of whichever test was written first. It is an explicit priority
order now:

1. **CLOSE — aggressive pressure.** The most important use by a distance and the
   one the handset said he was missing. The band widened from 0.82 to **0.95 of
   `holdMin`**, and a player who is still **CLOSING** (≥120px/s of approach,
   measured from real displacement between frames) qualifies from 1.3× out.
2. **POST-BURST** — 0.5 → **0.62**. A spent commitment is the natural moment to
   relocate, and it is what stops "he empties a burst and stands where he was
   already solved".
3. **FIELD** — exploit the route his own grenade just closed.
4. **BLOCKED** — LAST, and it waits **460ms** instead of 300. A step spent
   walking round a console is a step not spent breaking a firing solution, and
   ordinary navigation already solves a blocked line at walking pace.

**IT STILL NEVER READS THE PLAYER'S SUPER.** Distance and approach rate were
both true before the player decided anything this frame, and neither can express
"they are about to fire". `smoke-captain-step` proves it twice, unchanged: a
static grep of the actor for every identifier that could carry the state, and
six real Supers fired at him with zero steps following a cast.

### One burst is one tactical decision

**THE PER-ROUND SOLVER IS GONE.** `_predict` no longer exists. B.2.2 solved an
intercept per projectile — establish, lead, bracket — and it hit, and the
handset called it robotic. It was also **exploitable in a way that is obvious
once it is written down**: three point solutions leave the ground BETWEEN them
uncovered, so a small step and a stop parked the player in the hole between the
establish shot and the lead and beat the whole burst by standing still in the
right place.

At the **commitment moment** — late brace, `_stateMs <= braceMs * 0.42`,
immediately before the first round — `_planBurst` reads the player ONCE and
builds:

- **A CORRIDOR, ANCHORED IN TIME.** Bearing = the movement they are committed
  to. Its NEAR end is 0.6 of where round one would intercept and its FAR end is
  1.15× past where the LAST round would, so one decision brackets the whole
  arrival window. **THE FIRST CUT OF THIS GOT IT WRONG AND THE RIG CAUGHT IT**:
  sized as "0.7 seconds of their travel starting where they are", the whole
  corridor sat BEHIND a player the rounds take 1.3s to reach, and
  `diag-captain-pressure line` measured **3 of 21 rounds inside 48px** —
  continuing was the safe answer, which is exactly the failure B.2.2 existed to
  fix, arriving through a new door. If they are moving under 40px/s the corridor
  becomes a **74px fan ACROSS his own bearing, centred on them** — a route of
  zero length is a point, and a soldier suppressing a point is simply shooting
  at somebody who is not moving. Standing still is not safe.
- **A LENGTH**, drawn from `burstRoundWeights` — 3:18, 4:32, 5:30, 6:20 — with
  one mild context term (§19) that shifts the draw by at most one round: closer
  than 62% of `fireRange` leans long, beyond it leans short.
- **A SPRAY SHAPE**, one of four: `up` (near→far, **44**), `outward` (centre
  then alternating out, 24), `sweepback` (up and part of the way back, 20 — the
  one that covers the same ground twice), `down` (far→near, 12). `up` carries
  the weight because its round order matches the order the rounds ARRIVE in, so
  it is the shape that reads as walking fire along a route; the other three
  trade some of that for covering the ground a player who slows, stops or
  wobbles ends up on. That trade is where the cost of variation is paid.
- **A SIDE BIAS**, ±22px, chosen once and held, opening 16% per round — which is
  what lets the eye see him deliberately walking fire one way.
- **EVERY ROUND'S IMPERFECTION, ROLLED UP FRONT.** ±(13 + 4.5 × round index).
  Rolled here rather than at each shot so the rifle can traverse toward a point
  that will not move under it.

Then he suppresses that plan and **does not look again until the burst is
over**. Nothing after `_planBurst` reads the player's position, velocity or
heading. That is a structural fairness claim rather than a coefficient.

**AND THE RIFLE WALKS.** Facing used to be re-solved to the player every frame,
so between rounds the barrel snapped back onto them and then out to the next
answer — which is precisely what "aimbot" looks like. Inside a brace or a burst
the aim now eases toward the NEXT PLANNED POINT at `corridor.traverse` (0.22)
and nowhere else, so the fire visibly traverses the corridor at a speed the eye
can follow. **If the difference is only visible in debug vectors the design has
failed** (§36); this is the line that makes it visible in the footage.

The BURST animation follows it: fire → recoil → **correct** per round, the first
frame of the commitment still the brace.

### What this pass deliberately did not do

No durability change. No Super resistance. No directional damaged skins, no
model-level deterioration, no Arc Grenade art rebuild, no field polish — those
are still required and still `B.2.3`. No second signature, no variants, no
Endless integration, no elite upgrade, no Commander tier.

### The closeout refinement — CF.2

Handset play on the first core-feel build came back **working**: much more agile,
the tactical step producing genuinely good dodges (including a whole Super
dodged through real movement), aggressive focus substantially riskier, and a
Wave 3 rush that killed the PLAYER even though the Captain eventually died.
Survivability is no longer the problem. Two narrow defects were left.

**THE SPRAY HAD TOO MANY DEGREES OF FREEDOM.** Four shapes shipped, and two of
them are NOT MONOTONIC BY CONSTRUCTION: `outward` walks 0.5 → 0.75 → 0.25 → 1
→ 0, and `sweepback` goes out and comes part of the way back. Together they were
**44% of bursts**. On a handset that is a rifle aiming one way, swinging back
through ground it already covered, and correcting again — choreographed and
erratic. **Measured on the shipped build: a worst backward step of −159px along
the burst's own corridor, across 7 bursts.**

The answer was fewer shapes, not more. What remains is one law with one free
choice:

> **ONE BURST = ONE CORRIDOR + ONE MONOTONIC SWEEP.**

`near` opens at the corridor origin and walks out along the route; `far` opens at
the far end and walks back down it. Both traverse the corridor **once, in one
direction**. `t` is eased (45% smoothstep) so the spacing softens at the ends —
and because a smoothstep is monotonic on [0,1], a non-negative blend of it with
the linear walk **cannot** produce a negative step. That is a property of the
construction, not a threshold.

Everything else is bounded so it cannot compete with the sweep. The side bias is
**constant for the whole burst** (it used to open 16% per round — a second motion
running across the first, which is exactly what read as erratic), the jitter is
**perpendicular only** so it can never move a round backward, and the whole
perpendicular excursion — bias included — is capped at **45% of the along-axis
step between consecutive rounds**. A six-round burst has a tighter step than a
three-round one and therefore gets a tighter group, which is the right way round.

**THE REMAINING VERTICAL PUMP WAS `lean`, AND THE REASON IS GEOMETRIC.** `bob`
was already zero for every firing pose. But `lean` is "along the facing axis",
and **the Captain faces the player** — so the front and back views are the common
ones, and in those, along-the-facing-axis IS SCREEN-VERTICAL. It ran +1 / −2 / −1
across fire / recoil / settle, moving the helmet crown **12 → 8 → 12 texture
pixels, four SCREEN pixels, four times a second.**

Three changes, all of them about WHERE the motion lives rather than how much
there is:

| channel | was | now | why |
|---|---|---|---|
| `lean` (head + half the torso) | 1 / −2 / −1 per round | **1, held for the whole commitment** | he sets into the weapon on the brace and the head moves ONCE when he commits and once when he releases |
| `sh` (shoulders) | −2 → 2 → 4 → 1, a 6px swing per round | **−2 → 1 → 2 → 1** | a RATCHET, not a cycle: the big step happens once at commitment and the shoulders stay LOADED, one pixel between rounds |
| `ao` (arm, along the weapon axis) | 3 / −2 | **4 / −3** | deepened as the vertical came out — seven pixels of arm travel per round, and it is LATERAL within the sprite |

And the rifle, which §13 puts first in the chain, now **ratchets** too: `_wKick`
keeps 55% of whatever is still standing and adds to it (capped at 38), so the
barrel rides progressively further back through a long burst instead of falling
home between every shot. It bleeds at 0.09/ms inside a burst and **0.17/ms
outside one**, so it is home by the time the firing stance releases — damped
mass, no overshoot, no spring. The last round of a burst kicks hardest (27
against 20), which is §16's one firm close.

**MEASURED FROM THE SHEET'S OWN SILHOUETTE**, across brace / fire / recoil /
settle: helmet crown **12, 12, 12, 12**; boot sole **111, 111, 111, 111**. The
head and the base do not move inside a firing commitment. Everything the eye
sees is the rifle, the arms and one pixel of shoulder. `shot-captain-cf` prints
those rows; **nothing asserts them** — §29 is explicit that zero vertical
movement is not the target and the video is the judgement.

### The policy law held

Same rig, 30s per policy, rounds inside 48px:

| policy | CF.1 | CF.2 | required |
|---|---|---|---|
| `still` | 91% | **93%** | heavily punishable ✓ |
| `stepstop` | 39% | **26%** | no magic safe gap ✓ |
| `line` | 25% | **18%** | pressured ✓ (56% inside 96px) |
| `reverse` | 3% | **6%** | strong counter ✓ |
| `dash` | 0% | **0%** | strongest counter ✓ |

The ORDERING is what §27 requires and it is intact. Two honest notes: `stepstop`
and `line` both fell, because a monotonic sweep puts fewer rounds near the middle
of the corridor than `outward` did — and `line` carries its documented rig
confound (a forced reversal roughly every 1.4s against a ~1.3s flight). Neither
was re-tuned. **Changing the corridor geometry in the same pass that simplified
the spray would make the next handset verdict unreadable**, and nothing here is
evidence that continuing is safe: 18% inside 48px and 56% inside 96px is a player
living under constant near-misses.

### What CF.2 did not touch

Tactical step (distance, timings, cooldown, triggers, FX, fairness — all frozen
on the handset verdict), durability (1900 + 3400 = 5300), Super resistance (none,
still), the Arc Grenade's gameplay, the reactive armour, movement speed, the
engagement band, and the burst-length distribution. B.2.3 — directional damaged
skins, model-level deterioration, the engineered Arc Grenade device and field —
is still pending and still deliberately out of a rifle-and-recoil pass.

### Evidence

`docs/evidence/champion-reset/cf/` — **`captain-core-feel-1x.webm` is the
evidence and the stills are its index.** §33/§34 are explicit that a step and a
weight transfer are motion, and that this must not be reviewed against a
vertical-pixel threshold. The stills carry the five step beats (plant+preload,
push-off, travel, **catch**, settle) and the four poses of a firing base.

### Tests, and what they are allowed to assert

The five deterministic policies, 30s each, staged inside the engagement band —
rounds landing within 48px, which at this sample rate is "would have hit":

| policy | inside 48px | |
|---|---|---|
| `still` | **30 / 33 — 91%** | punished hardest, as §26 requires |
| `stepstop` | 14 / 36 — 39% | **the old exploit is gone** — it used to be the safe answer |
| `line` | 6 / 24 — 25% | pressured; see the confound |
| `reverse` | 1 / 33 — 3% | changing your mind after the commitment works |
| `dash` | **0 / 29 — 0%** | dashing out of the corridor works completely |

**`line` UNDERSTATES ITSELF AND THE RIG PRINTS WHY.** It re-derives a
perpendicular bearing every 440px to stay inside the band, which at 380px/s is a
reversal roughly every 1.4s against a ~1.3s flight — so more than half its bolts
have a rig-imposed reversal in the air, and under the corridor law a reversal
invalidates the whole commitment BY DESIGN. Read the ORDERING, never the
absolutes: closest approach is sampled at ~10fps against a 600px/s bolt, so a
stationary player measures a ~44px median miss on a build that cannot miss them.

`smoke-captain-rifle` is new and it protects TRUTH ONLY: one plan per
commitment, a length inside 3-6 drawn exactly once, a spray shape chosen once,
every round drawn from the committed plan, no round re-solving the player, no
homing, and the corridor cleared when the burst ends. `smoke-captain-step`
carries the new distance class and the catch beat. **No test asserts that the
movement looks heavy, and no test asserts a TTK.** `diag-captain-pressure` gained
two policies — `stepstop` (the old exploit) and `dash` — and prints the plan
count beside the round count, because under the rejected law those two numbers
were equal.

---

## 10am. THE SHOCK CAPTAIN, VISUAL FINISH — damage that belongs to the body, and a field that has a source. **SUPERSEDED** — Shock Captain V1 closed on `6560c62` (§0)

Handset play approved the CORE COMBAT FEEL: the Captain is agile, the tactical
step produces genuine dodges, the variable suppression rifle reads, the recoil
is absorbed rather than bounced. **The mechanics are finished and every gameplay
value in this section is FROZEN and untouched** — 1900 armour + 3400 body =
5300, `armourTake`, `armourSpill`, no Super resistance, the step's 200/90/215/
120/2800 and its triggers, the rifle's corridor and burst distribution, and the
Arc Grenade's entire gameplay contract. This pass is the delayed VISUAL FINISH.

### A. THE DAMAGE WAS A STICKER, AND `_site()` IS THE WHOLE STORY

```js
_site(i) {
  const side = this._facingSuffix().flipX ? 1 : -1;
  return i === 0 ? { x: this.x + side * 18, y: this.y - 11 } : ...;
}
```

Every persistent mark — a three-disc black scorch, two orange "hot remnant"
dots, the electrical shorts and the smoke vent — was a Graphics drawn OVER the
actor at that point. It reads `flipX` and **nothing else**, so a Captain facing
you, a Captain walking away and a Captain in profile all wore their damage at
the same screen offset. The damage did not turn when he turned. That is the
definition of a sticker and it is exactly what the handset called it.

### THE MODEL TELLS THE TRUTH FIRST

**Three authored sheets, painted per facing, selected by the authoritative
gameplay state.** `champ-captain`, `champ-captain-broken`,
`champ-captain-critical` — 57 frames each, and `smoke-captain-visual` hashes
their pixels and requires all three to differ, because "a texture is set" passes
just as happily on a tint.

| | what physically changes |
|---|---|
| **INTACT** | clean armour, bone command pauldron, lit chest core |
| **BROKEN** | the pauldron is SHEARED: inboard third survives as a torn plate, outboard half is a `cavity` (below every armour plane, so it reads as a hole), two conductor pins in the mount, one pixel of cooling metal at the tear, scorch baked onto the adjacent armour, a cracked pack seam, a lifted chest-plate lip |
| **CRITICAL** | the SAME wound, and now the mount itself is gone — pixels **CUT** out of the silhouette, an open socket with the conductor hanging down the flank, a bite out of the pack's outline, a dead section in the visor, a notched kama, and the whole plate ladder one step darker |

**ONE DAMAGE HISTORY TOLD FOUR TIMES.** The command pauldron took the hit, so
`dmgX` is that side as a sign and every piece of damage reads it: screen-left in
front view, screen-right in back view (the same shoulder — he has turned round),
nearest in profile. The painter already mirrored the intact pauldron that way;
the damage now rides the same mirror.

**`SpriteSheet.cut` IS NEW AND IT IS THE POINT.** Filling a region dark changes
what is INSIDE the outline; a missing piece of armour has to change the OUTLINE.
The acceptance matrix proved why: the first cut of CRITICAL added only one- and
two-pixel features inside the silhouette and came back as two indistinguishable
dark Captains. `clearRect`, so the deck shows through and the edge has a bite.

**AND CRITICAL LOSES A STEP OF VALUE.** Not instead of geometry — on top of it.
Scorched, unpowered hardware is darker than hardware with its power on, and at
112px on a phone a step of value is the only cue that survives a glance.

### THE ANCHORS COME FROM THE PAINTER

`CAPTAIN_DAMAGE_ANCHORS` declares `pauldron`, `pack` and `chest` per facing **in
the sheet's own pixels, beside the code that paints the hole** — the
`CONSOLE_KIT` rule applied to an actor. `_anchor(name)` converts through the
sprite's LIVE `displayWidth`, so a rescale or a recoil squash cannot strand
them, and `flipX` mirrors about the centre exactly as the renderer mirrors the
art.

Smoke rises from the torn pack (which is also the site a player sees from
behind), the shorts run **from the broken mount to the torn pack** — an arc that
knows where it starts and where it ends — and at critical a second one reaches
the exposed chest conductor. `smoke-captain-visual` asserts four facings give
four DIFFERENT anchor offsets, which is the check the old build fails.

### WHAT WAS DELETED

The scorch discs, the orange remnant dots and the persistent `_wound` Graphics
are **gone**, not demoted. The only Graphics left on the actor is the
intermittent short, and the test requires it to be ABSENT between events.

### B. THE GRENADE WAS A CIRCLE WITH A DOT IN IT

**THE DEVICE IS THE SOURCE AND THE FIELD IS ITS CONSEQUENCE**, and it was the
other way round: the field carried the whole identity and a Graphics circle sat
at its centre as a placeholder. `paintArcGrenade` is a real painted object —
13x13 at scale 4, dark Imperial casing placed against the DECK, four projector
prongs at the diagonals, one bone command band, a blue-white core, and **two
frames** (inert / powered) because "the same thing, brighter" is not a state
change. It flies as the projectile, tumbling and inert, and stays as the source.
ONE object for the whole lifecycle.

### NINE DECLARED POINTS, AND NO RANDOM ENDPOINTS

The rejected field drew **sixteen boundary arcs between random endpoints on an
invisible circle** plus three to five interior arcs with random ends, over three
stacked translucent discs. Nothing in it had an anchor — that is what "scribbled
with a pen" means — and the discs were loud enough that the floor started
competing with the Captain.

Everything is now one of nine points: the device, and **eight projector nodes at
exact 45-degree intervals ON the real radius**.

- **The perimeter is eight TRUE CIRCULAR ARCS** drawn with `Graphics.arc` at
  `this.radius` — the hit test's own number, so painted and resolved cannot
  drift by any amount. Gaps at the nodes, at 0.14 rad: at 0.085 the segments
  closed into one drawn circle with tick marks on it.
- **Every bolt runs between two declared points** — core→node or
  node→neighbour. Both endpoints are exact and the jitter bows inward, so no
  bolt can claim ground outside the radius.
- **A BIG ROUND PROP DEFAULTS TO A DIAL.** A perfect circle with eight radial
  spokes and eight tick marks is a RADAR. Four spokes, alternating, stopping at
  0.52r.
- **One interior wash** at 0.34, not three fills. The deck plating, the crates
  and a player standing on it all survive it.

### THE ACTIVATION IS A SEQUENCE

Inside the unchanged 520ms `armMs`: core powers up (the device's own frame flips
at 32%, with a landing squash) → nodes establish one at a time clockwise from
north, each placed by a visible beam → **the perimeter closes by 74%** → the
connections snap in. `contains()` does not return true until 100%, so **the
dangerous region is fully legible before the hazard is live**.

Shutdown reads off `_integrity` in the order a machine fails: connections cease
above 0.55, the perimeter opens up, the nodes retract, and the core is last —
and it drops to the inert FRAME rather than fading, because the device is still
there afterwards. The edge stays legible the whole way down: it is dangerous
for every millisecond of `warnMs`.

### Evidence

`docs/evidence/champion-reset/vf/`. **`00-MATRIX-state-x-facing.png` is the
damage acceptance frame** — three states × four facings on one canvas, because
§16 is a COMPARISON and a human cannot make it by flipping between twelve files.
It is also what caught the CRITICAL problem. `18-HIERARCHY-captain-field-
enemies.png` is the §26 frame: a broken Captain, his live field, two ordinary
enemies and the player in one shot.

### Tests

`smoke-captain-visual` — 17 checks, and it asserts nothing about whether the art
is good. Three sheets exist and are pixel-distinct; the body state follows the
real transitions; four facings give four anchor offsets; a state change keeps
the animation key's pose and index; the short is absent between events; nothing
outlives the actor; the field's boundary is dangerous inside and at the edge and
safe a fifth of a percent outside at eight bearings; the nodes sit exactly on
the radius and MOVE when the radius is changed; one device owns the lifecycle
and is destroyed with the field.

## 10an. THE SHOCK CAPTAIN, VISUAL CLOSEOUT — the step stops speaking in circles, the device gets a middle, and intent gets a register. **SUPERSEDED** — Shock Captain V1 closed on `6560c62` (§0)

A narrow, final presentation pass over three things and nothing else. **Every
gameplay value in `§10am` and before is FROZEN and untouched by this**: 1900
armour + 3400 body = 5300, `armourTake`, `armourSpill`, no Super resistance, the
rifle's corridor law and burst distribution, the step's distance, plant, travel,
catch, cooldown, triggers and fairness contract, and the Arc Grenade's throw
logic, targeting, radius, duration, drag, damage and legality. `smoke-captain-
closeout` re-checks the grenade radius and the boundary's hit test against the
authored config for exactly that reason.

### A. THE STEP WAS A SPLASH, AND THE CAUSE WAS THREE ROUND SHAPES

Handset: the foot effect reads like a **water drop**. It was one, and the
diagnosis is arithmetic rather than taste — the three step effects between them
drew:

| method | shape | motion |
| --- | --- | --- |
| `_stepPreload` | two `fillCircle`, r 4 -> 11 and 2 -> 5.5 | swelling at a point |
| `_stepThrust` | `strokeEllipse` 100 -> 150 wide | spreading from a point |
| `_stepCatchFx` | two nested `strokeEllipse`, r 26 -> 60 | spreading from a point |

**A soft round shape swelling at a point is a droplet and concentric rings
opening from a point of contact on a flat plane is a ripple**, whatever colour
they are painted in — and this move carried five of them at the boots. No
intensity, colour or duration change could have answered that: **THE FIX IS
SHAPE LANGUAGE**, which is the rule this project already carries for the hero
machine's circle and the shuttle's wing edges.

What replaced them is the game's own surface vocabulary — hard horizontals,
verticals and 45-degree cuts:

- **PLANT** — a flat bar under the sole that WIDENS as the suit loads, a hot
  inner bar, and a chevron opening along the launch bearing so the plant already
  says which way. Rising, not fading: the charge builds into the push-off.
- **PUSH-OFF** — three long tight streaks back down the travel axis (kept from
  `§10al`), **two nested stroked CHEVRONS** at the origin, and three **impulse
  fragments**: hard little bars ejected at fixed bearings, travelling rather
  than strobing.
- **CATCH** — four hard brackets driving **IN** toward the boots and a white
  deck bar that **COMPRESSES** under them, plus two flat sideways scuffs.
  Converging is the whole point: **mass arriving is the opposite motion to
  energy released**, and it is the one thing a spreading ring can never say.

**A FILLED WEDGE WAS THE FIRST ATTEMPT AT THE PUSH-OFF AND IT PHOTOGRAPHED AS A
BUBBLE.** 34 x 54 of translucent blue against his hip is a MASS beside the body;
a chevron is two hard lines meeting at a point, has no interior to be mistaken
for volume, and states a direction on its own.

**THE ECHO WAS AN ADD-BLENDED `setTint`, WHICH IS NOT A SILHOUETTE.** A multiply
tint under ADD keeps only the pixels that were already bright — his dome, his
shoulder plates, his visor — so the stamp came out as a round luminous blob
beside him with no outline at all. `setTintFill` on the NORMAL blend paints the
sprite's own alpha mask flat: the outline survives exactly and nothing glows.
It also puts a second clear stripe between this and the player dash, which is
seventeen ADD ghosts GROWING 1.2x into a continuous trail.

**`_bootY()` WAS MID-SHIN, AND THE SHEET SAYS SO.** The body is 28x30 at scale 4
with a CENTRED origin, so the bottom edge is 0.5 of `displayHeight` below `y`
and the boots are the last three of thirty rows — 0.40 to 0.50 below centre. It
was 0.30. Every effect claiming to touch the deck was drawn 12-24px above it,
which is why the catch read as something happening TO him rather than between
him and the floor. It is 0.44, derived. **The catch was also the faintest beat
of the heaviest moment** — 40px brackets under a 112px body — and is now scaled
against `def.radius` rather than picked.

### B. THE DEVICE HAD NO MIDDLE

The Arc Grenade was two frames, inert and powered, and it flipped between them
at a third of the arming time. So the field around it energised in five staged
beats while **the thing supposedly powering it changed state once, binarily,
inside a beat whose entire job is to be a build-up.**

It is three authored frames now — **INERT -> CHARGING -> ARMED**, dim blue ->
blue -> white-blue — climbed in step with the activation (frame 1 as the nodes
are placed, frame 2 as the perimeter closes) and **stepped back DOWN the same
ladder at shutdown**, because a machine shutting down and an effect ending are
different claims. It is 15x15 rather than 13x13 so the four projector prongs can
be real fittings: a stalk with shoulders and a 2x2 emitter head. **A bare
diagonal run of single pixels is a stair-step and reads as an artefact.** The
command band goes white only when he is armed, so the rank plate is part of the
state rather than decoration on it.

**THE FIELD GAINED CIRCULATION, AND IT IS THE ONLY DETERMINISTIC THING IN IT.**
Everything that moved in the live field was a SNAP — a bolt that appeared
somewhere and was gone 90ms later — and a machine that only ever flickers is a
machine with a fault. Three short bright arcs now travel the perimeter at a
constant rate, derived from ONE phase at fixed offsets so they are evenly spaced
by construction, riding `this.radius` itself so the one moving element on the
boundary cannot misreport where the boundary is. **They are ARCS, not dots**: a
dot running a circle is a loading spinner, which is the UI read this field has
already been pulled back from once.

### C. INTENT IS A SECOND REGISTER, NOT A FIFTH REACTION

`glyph-throw` — a hollow faceted casing with a charged cross core and four
emitter studs, echoing the device's own four prongs, painted in the Captain's
bone like the other four.

The state language's rule survives intact and this is on the other side of it:

> **SYMBOL = TRANSITION, BODY / FX = SUSTAINED STATE.**

The four reaction glyphs say what HAPPENED TO HIM and are punctuation on
something already resolved. This says what he is ABOUT TO DO. Three consequences
follow and none of them is cosmetic:

1. **It does not go through `_punctuate`.** The queue exists so two REACTIONS in
   one frame do not become soup, and it does that by making the second WAIT —
   `punctSpacingMs` behind an armour break would put the sign on screen after
   the grenade had already left.
2. **It is held, not timed.** Up the frame he commits, and cut — not faded — on
   the frame `_throwGrenade` makes the device a real object. A fade would keep
   the promise on screen after it had been kept.
3. **It owns its own condition.** The `_tick` asks *am I still the commitment I
   was raised for?* rather than trusting a clear-on-every-exit-path list, so a
   stagger, a wall resolve, a room change or any future caller of `_enter` takes
   it down by construction. Same shape as `CameraDirector._bossFramable`
   refusing a cancelled handle.

**IT IS NOT THE SPATIAL TELEGRAPH AND MAY NEVER BECOME ONE.** Where the grenade
is going stays owned by the thrown device, its shadow, the landing mark and the
field. The sign owns only the fact of the decision. **The "FOUR, AND NO MORE"
rule is unchanged** — it always belonged to the reaction register, and this pass
makes that explicit in `paintGrawlix` rather than raising the count to five.

### VALIDATION

`smoke-captain-closeout` — 25 checks, and it holds no opinion about whether any
of this looks good; that is the handset gate.

**The discriminating half is absence.** The three step methods are read out of
the running module and checked for `fillCircle` and `strokeEllipse`, on the same
rule that deleted the camera's `teleports` flag and the rifle's `_predict`: a
shape that is supposed to be GONE is checked for by absence, never described in
a comment. A/B against `f710abb` measured **2 filled circles and 3 expanding
ellipses** in those three methods and a dash-cyan literal in the file; the
worktree measures 0, 0 and none. The positive half asks for STROKES rather than
fills — `strokePath` and `lineBetween` present, `fillStyle` absent from all
three — because the first rebuild of the push-off used a filled wedge and had
to be replaced.

**ONE ADJACENT SUITE IS RED AND IT IS NOT THIS PASS.** `smoke-readability` fails
`forcepull 0px/s drift 44px` against a 40px bound. Velocity is ZERO — he is
planted, which is what the check is named for — and the drift is FORCE PULL
doing what it exists to do while physics separates two bodies. A/B on the
stashed tree measured the same failure, WORSE, at 55px. It is pre-existing,
Vader is frozen, and **raising the threshold to make it green would be freezing
a mistake into a passing check**, which is the `smoke-champion` error this
project already carries one of. Left red and recorded.

**THE PROSE HAD TO BE STRIPPED BEFORE THE CODE COULD BE GREPPED.** This file
documents the shapes it removed and the negative reference it must not copy, BY
NAME — so a check reading the raw text finds the very literals it is asserting
are gone and fails on a correct build. Comments out, then grep.

The rest: five glyphs, five distinct pixel sets; the sign raised on a real
AI-driven commitment, present in no other state, gone the moment `_nade` exists,
never in `_punctQueue`, holding its offset when the body is displaced 70px, and
cleared by both an interrupted wind-up and a death; three device frames, all
three used during arming; and the field's boundary re-measured against the
authored radius at eight bearings.

**THE SHUTDOWN LADDER IS DRIVEN, NOT OBSERVED.** `warnMs` is 520ms and this
container has dropped under 6fps inside a full suite run, at which the whole
beat is two frames and a correct build reports as a fading one — it failed
exactly that way once. `_integrity` is a pure function of `age`, so the beat is
addressable: put the object at the instant and step it once. Deterministic at
any frame rate.

### EVIDENCE — `docs/evidence/champion-reset/vc/`

`shot-captain-step-fx.mjs` (deleted in `§10ar` — see there) walked the four beats, **one fresh step per station**
(the travel is 215ms against a ~12fps harness, so a rig that pauses and resumes
through one step walks over the beat it was aiming at), each at 1x and as a
crop: `20-plant`, `21-pushoff`, `22-travel`, `23-catch`, `24-READ-step-at-1x`.
`shot-arcfield.mjs` walks the device's whole lifecycle plus `14b-field-
circulation` and `19-intent-sign-windup`, which is **the only frame in the game
where the promise and the man making it are on screen together**.

**TWO RIG BUGS, BOTH THE SAME FAMILY.** `_reactFx` is ticked at the TOP of
`preUpdate` and the state machine runs below it, so an effect spawned on the
frame a beat BEGINS is not drawn until the next one — it exists, empty, for
exactly one frame, and the first run photographed the push-off with no impulse
behind him at all. And the impulse is drawn where he PUSHED OFF while he travels
away from it, so a camera on the moving body walks the subject out of shot:
frame the origin. Neither was a build fault.

**AND ONE FALSE ALARM WORTH RECORDING.** A large soft cyan disc beside him in
the push-off frames looked like the bubble this pass exists to remove. Hiding
every one of the Captain's `_reactFx` and re-shooting the same paused frame left
it exactly where it was: **it is the objective terminal's own marker**, and
nothing to do with the step. Do not redesign an effect against a screenshot
until the thing in it has been attributed.

### NOT BUILT

- **No gameplay value moved.** No hp, armour, Super resistance, rifle, movement,
  range, step geometry or Arc Grenade gameplay change of any kind.
- **No new abilities, no variants, no colourways, no Nemesis replacement**, and
  normal Endless still spawns no Champion.
- **No second intent sign.** The register exists and has exactly one member; a
  vocabulary is built when a second move earns one, not in advance.
- **No camera response on the step.** A punch or a flash on an enemy's
  repositioning is gameplay-adjacent noise and nothing asked for it.
- **Nothing is marked human-approved.** `§10al`-`§10an` are candidates.

## 10ao. THE SHOCK CAPTAIN, FINAL VISUAL CLOSEOUT — a step with no slam in it, a device that speaks, and a colour for character punctuation. **SUPERSEDED** — Shock Captain V1 closed on `6560c62` (§0)

Handset play approved the direction and named exactly three remaining visual
issues. This pass fixes those three and nothing else; after it, the handset
gate decides whether Shock Captain V1 freezes as the REFERENCE CHAMPION.

**NOTHING GAMEPLAY MOVED, AND IT IS ASSERTED AS LITERALS.** `smoke-captain-
closeout` now pins 3400 + 1900 = 5300, `armourTake` 0.85, `armourSpill` 0.55,
the step's 200 / 90 / 215 / 120 / 2800, and the Arc Grenade's radius 132,
flight 620, arm 520, field 1900, warn 520, damage 46, tick 420, drag 0.62,
cooldown 9000. No AI, trigger, targeting, rifle or lifecycle code was edited.

### A. TACTICAL STEP v3 — the catch was a ground slam

Handset: the step is mechanically excellent, the player's dash still reads
crisper, and **the landing squiggles are rejected** as reused Vader / melee
ground-crush language. They were: v2's catch drew four diagonal brackets
converging on the boots, two stacked deck bars, two sideways scuffs and a
five-spark `burstDir` fan straight up — eight marks arranged symmetrically
round a point under a body, which is the silhouette of a slam. The v2 streaks
were `_bolt` polylines, which are jittered: the scribble register.

**Removed:** the four converging brackets, the doubled deck bar, the sideways
scuffs, both `burstDir` fans (catch and push-off), every `_bolt` in the step
(v2's three streaks and the plant's two pack bars), the three impulse
fragments, the second echo, and `def.color` from every step method.

**The final chain**, all in `ShockCaptain.STEP_FX` — cobalt `0x2f5fe8`, blue
`0x5f9bff`, white-blue peak `0xe6f0ff`, grey deck spark `0x9aa6b8`:

1. **PLANT (90ms)** — one hard two-segment crack across the pack, a flat bar
   under the sole WIDENING as it loads, a chevron opening along the launch
   bearing. Rising, not fading.
2. **PUSH-OFF** — at the origin, three STRAIGHT streaks back down the travel
   axis (white-blue centre, cobalt flanks) and one stroked chevron. It stays
   where he left it.
3. **TRAVEL (215ms)** — ONE broken echo at the launch point: his own frame cut
   into two horizontal bands with the waist missing and the legs lagging 7px,
   `setTintFill` cobalt on the normal blend. And `_stepStreak`: two rigid DASHED
   bars at shoulder and knee, drawn every frame from his LIVE position back
   toward the origin, capped at 118px and never longer than the ground covered.
   **This is the piece v2 did not have** — launch, travel and catch were three
   effects in three places, and the streak is what joins them to the body.
4. **CATCH (120ms)** — ONE deck bar across the travel at the LEADING boot,
   foreshortened like every deck mark and shortening as the weight settles;
   three straight sparks thrown FORWARD, which a slam can never do; a small
   rectangular boot flash for the first third. Three draw calls, and the `land`
   frame does the rest.
5. **SETTLE** — the streak is gone ~70ms after the travel; nothing lingers.

**How it differs from the player dash, on purpose:** the dash is pale CYAN
(`0x60ecff`/`0x80f0ff`), ADD-blended, a filled tapered triangle plus seventeen
ghosts that GROW 1.2x into a continuous luminous trail, with a camera flash
and punch. The step is COBALT, one segmented flat-tint echo that does not grow,
two dashed rigid bars attached to the body, straight lines only, and no camera
response. Luminous and flowing against hard and segmented.

**One mistake on the way.** The first v3 catch normalised the deck's 0.5 squash
away to get a unit direction and then used that unit vector for the LENGTH, so
a sideways step laid a full-height vertical line straight down over his legs —
it photographed as a strap. It sits at the leading boot's front edge now, with
its length foreshortened.

### B. ARC GRENADE — LAND, BLIP, SILENCE, BLIP, ARMED

Handset: the field is good and the device looks DEAD after landing. The cause
was the shape of the activation rather than its brightness — the three-frame
ladder climbed once and held, which is a machine that did one thing and
stopped. Electronics coming online are discrete: they check, wait, confirm.

Inside the unchanged 520ms `armMs`:

| u | beat | device frame | overlay |
| --- | --- | --- | --- |
| 0.00-0.08 | LAND | inert | squash + three straight contact sparks outside the casing |
| 0.08-0.17 | BLIP 1 | charging | a hard blue (`0x3f8cff`) core cross reaching 26px, white core square |
| 0.17-0.30 | pause | **inert again** | nothing — the silence is the point |
| 0.30-0.40 | BLIP 2 | armed | a white-blue (`0xdcefff`) cross reaching 36px, and all four prongs fire outward |
| 0.40-1.00 | armed | armed | nodes establish clockwise from 0.40 to 0.66, perimeter 0.46 -> **0.74 (unchanged)**, connections past 0.78 |

The nodes now start AFTER the second blip, so they are placed by an armed
device: the projector comes online, then projects. The blip decays from a hard
edge — **it is never a smooth pulse**, which is a beacon or a pickup.
`contains()` reads `phase` alone, so none of this moves danger by a
millisecond, and the suite checks the centre is safe at every beat.

**LIVE, THE SOURCE IS DRIVEN BY THE CIRCULATION.** `_sourceLife` reads the
same `_pktT` the travelling packets ride: a prong fires (a short straight
transfer toward its node and a lit tip) as a packet crosses the diagonal node
that prong faces, and the core ticks (a hard cross and a white square) as one
crosses due north — three ticks a lap, about every 870ms, and dark 90% of the
time. It is scaled by `integ`, so it goes quiet with the field and the shutdown
ladder is untouched.

**THE BLIPS WERE INVISIBLE ON THE FIRST RUN.** They were drawn into `edgeGfx`,
at hazard depth, under the device sprite at 2002 — a 15px flash centred on a
60px opaque object, hidden completely by the thing emitting it. The strip
photographed a frame change and nothing else. `coreGfx` at 2003 carries
everything the source says, and the blip crosses now reach past the ±20px
casing. The field's geometry, radius, eight nodes, packets, wash, player
interaction and shutdown are unchanged.

### C. VIOLET ABOVE THE HEAD — THE CHARACTER-PUNCTUATION REGISTER

Handset: the glyphs work, and they get LOST among damage counters and CRIT
text. Bone was chosen as his rank plate, which answered what a glyph must not
be confused with in the world and never asked what it lands NEXT TO: every
frame that raises a reaction prints `#ffffff` damage, `#ff8020` Super damage,
`#ffe040` CRIT! and `#7fd4ff` armour hits in the same column over the same
head.

`PUNCT_PALETTE`, in `pixelArt.js`:

| role | colour |
| --- | --- |
| outline / shadow | `#230a3a` dark purple |
| body | `#9a5cff` saturated electric violet |
| highlight (top edge) | `#dcc8ff` pale lavender |

All five glyphs use it and nothing else — `glyph-break`, `glyph-rage`,
`glyph-impact`, `glyph-alert` and `glyph-throw` — and every one keeps its own
shape. **Colour is the register, shape is the meaning.** No timing, threshold,
queue, sequencing or intent-lifetime code was touched: only the three colour
constants inside `paintGrawlix` changed.

**Violet belongs above the head and nowhere else on him.** The step, the field,
the grenade core, the armour response, the rifle and the damage sparks all stay
cobalt / blue-white. The suite walks the three body sheets, the rifle and the
grenade device for any violet-family pixel (none), and greps his FX sources for
the palette literals (none). Vader's FORCE effects are violet on the floor
around HIM; position and shape separate the two and they never share an
encounter.

**RECORDED, NOT GENERALISED.** *Head punctuation = character intent /
reaction* is a candidate CRIX doctrine with exactly one proven user. No icons
were added to Vader, ordinary enemies or telegraphs, and no framework was
built.

### VALIDATION

`smoke-captain-closeout` — **39 checks**. A/B against `fc62989`: **9 fail on
the old build** and pass on this one — the step method set, no `burstDir`, no
`_bolt`, the converging brackets gone, the catch at three draw calls, the step
off `def.color`, every glyph pixel in the palette, the violet detector firing
on the glyphs, and the blip ladder (old: `0 / 0 / 1 / 1 / 2`; new:
`0 / 1 / 0 / 2 / 2`). The frozen-literal checks pass on BOTH builds, which is
what they are for.

**The blip ladder is addressed, not caught.** Each blip is ~47-52ms against a
~12fps harness, so the suite and the evidence rig put the grenade at the
instant (`age`) and step it once: the real drawing path, only the moment
chosen.

### EVIDENCE — `docs/evidence/champion-reset/vx/`

- **A/B pairs** (old `fc62989` left, new right): `00-AB-first-catch`,
  `00-AB-punct-break`, `00-AB-punct-intent`, `00-AB-punct-lowhealth`.
- **Step, 1x and crop:** `30-before`, `31-plant`, `32-preload`, `33-pushoff`,
  `34-early-travel`, `35-late-travel`, **`36-FIRST-CATCH`**, `37-settle`.
- **Grenade:** `00-STRIP-blip-sequence` (land, BLIP 1, pause, BLIP 2,
  establishing), `00-STRIP-live-source` (active, core tick, prong fire,
  shutdown), `40-release`, `10`-`18` for the full lifecycle, and
  `19-intent-sign-windup` for the device in hand with the sign up.
- **Punctuation among REAL combat text:** `50-intent`, `51-break`,
  `52-lowhealth` — every number in them is produced through `damage()`, and the
  CRIT is a real >= 400 hit on a grunt at his shoulder (a 400 on him would
  exceed `staggerMinDamage` and correctly take the wind-up, and the sign, away).

**`spawnEnemyAt(type, x, y)` — TYPE FIRST.** `shot-arcfield`'s §26 hierarchy
frame called it `(x, y, type)` and had no crowd in it for a whole pass. Fixed
in both rigs.

### NOT BUILT

- No gameplay, AI, balance or lifecycle change of any kind.
- No redesign of the model, damaged states, smoke/electrical anchors, armour
  response, rifle, recoil, field geometry or hierarchy.
- No punctuation for any other actor, and no icon framework.
- No real-time combat CLIP: this harness produces stills, not video. The
  in-combat step is exercised by `smoke-captain-step`; the clip is the
  handset's.
- Nothing is marked human-approved. **The handset gate decides A, B, C, and
  whether Shock Captain V1 freezes as the reference Champion.**

## 10ap. THE SHOCK CAPTAIN, PHASE VY — a step made of shapes, a source that stays alive, and ice above the head. **SUPERSEDED** — Shock Captain V1 closed on `6560c62` (§0)

Three visual jobs from handset play, and nothing else. No gameplay, AI, balance
or state logic moved; `smoke-captain-closeout` still pins every frozen number
as a literal (5300 = 3400 + 1900, `armourTake` 0.85, `armourSpill` 0.55, the
step's 200 / 90 / 215 / 120 / 2800, the grenade's radius, timings, damage 46,
tick 420, drag 0.62, cooldown 9000).

### A. TACTICAL STEP v4 — no lines at all

**What made v3 read weak and scribbly.** Every mark in it was a LINE: a 2px zig
crack across the pack, a 2px chevron, dashed 2-3px bars at shoulder and knee,
and a thin tick plus three thin sparks at the catch. A dozen hairlines round a
112px body is scribble at 1x, and the catch tick still read as a strap.

**v4 has no line primitive in it.** Three kinds of thing:

1. **THE SUIT FLARES** — `_suitFlash` is his own live frame, `setTintFill` ice
   on the normal blend, tracking him. It rises through the plant, hits hard at
   the push-off (0.7, then 120ms down) and flares again at the catch (0.55,
   170ms). The armour itself charges and absorbs; a silhouette the player
   already knows cannot read as a floor decal or a spell.
2. **JETS** — `_jet` draws a solid narrow kite (cobalt with a white-blue core)
   out of each boot. At the push-off they fire BACK down the travel and are
   left at the origin (190ms). At the catch they fire FORWARD, along the
   travel: **counter-thrust**. The suit stops itself the way it started itself,
   and nothing touches the floor, so no ground slam can be read into it. The
   catch is held at full strength for its first 40%, because the first build
   decayed from its first frame and was mostly gone by the next.
3. **TWO SEGMENTED STAMPS** — his frame cut into three bands (helmet and
   shoulders, torso, legs), each lagging further back along the travel, flat
   cobalt, never growing: one at the first frame of travel, one at its middle.

Plant also builds two small solid charge plates at the boots. The dashed body
streaks are deleted, not unused.

**Against the player dash:** the dash is pale cyan, ADD-blended, a tapered
streak plus seventeen growing ghosts. The step is cobalt and ice, solid kites
and cut stamps, and the suit's own outline — compact and engineered against
fluid and luminous.

### B. ARC GRENADE — the source stays alive, powers down, and answers its hits

**What made it read dead.** Between the packet-synced ticks the live device
drew nothing at all, and its armed frame was a white core in a white-blue ring.
A tick every ~870ms is dark about 90% of the time.

- **ALIVE, EVERY FRAME.** `_coreAlive` holds a BLUE core (three nested hard
  squares, blue to white pip) under a STEPWISE level re-rolled every 60-110ms
  from a table of discrete values, plus one or two short internal arcs from the
  core to a prong tip, re-rolled on the same kind of clock and kept inside the
  device's footprint. The armed frame's own core is `#4fa8ff` with a `#bfe4ff`
  centre now. The synced ticks and prong fire stay on top.
- **INSTABILITY** is the warn window: the level table darkens and gains
  dropouts while the field is failing — and still dangerous, which the strobing
  edge already says.
- **POWER-DOWN, AFTER THE DANGER.** A new phase, `'spent'`, for `spentMs` (460)
  after `fieldMs`. `live` is false there, so `contains()`, the tick and the
  drag are already off and the ring is not drawn. Blip, dark, a weaker blip,
  the core contracting to nothing, a dark shell fading — then `destroy`. It
  keeps `_nade.dead` false 460ms longer, which the 9000ms cooldown makes
  irrelevant to `_canThrow`.
- **HIT-REACT.** The damage tick's own line records `_hitT` and the bearing;
  for 170ms the core surges, the prong facing the player fires, and one routed
  arc runs from that prong to them, on the hazard layer UNDER the actors so it
  ends beneath the body it hit. Presentation reads the gameplay decision and
  never makes one.

Field geometry, radius, nodes, packets, wash, player interaction and arming
timing are unchanged.

### C. ICE ABOVE THE HEAD

`PUNCT_PALETTE`: edge `#18264a` (deep navy), body `#8faeff` (icy periwinkle),
highlight `#e8f4ff`. All five glyphs — break, low health, major hit, reacquire
and the grenade intent sign — use exactly these three values and keep their
shapes. The body's hue (~224deg) sits clear of the armour number's cyan
(`#7fd4ff`, ~197deg), and the navy outline is what no number wears. Because his
hardware is blue too, **containment is checked by exact value**: none of the
three appears on his sheets, his rifle or the device, and his FX sources never
name them. No timing, threshold or queue code changed.

### VALIDATION

`smoke-captain-closeout` — **46 checks**. A/B against `5d3ebb4`: **13 fail on
the old build** and pass on this one — the step method set, no lines, streaks
deleted, polygon fills only in `_jet`, forward counter-thrust at the catch,
back thrust at the push-off, two segmented stamps, every glyph pixel in the ice
palette, the core drawing between ticks, the hit-react, the spent phase, the
ring gone during it, and the timed removal.

**One instrument bug of mine.** The first "alive between ticks" probe put the
packets at phase 0.5/8 and passed on the dead build too: three packets a third
of a lap apart always leave one inside the old tick window. At 2/8 one sits on
an even non-north node, where the old law draws nothing. And the live-throw
check could no longer see the inert frame during arming (land and pause are
sub-frame windows at this frame rate); it now asks only for inert in flight and
armed on landing, and the addressed blip ladder proves the rest.

### EVIDENCE — `docs/evidence/champion-reset/vy/`

- **A/B:** `00-AB-step-catch`, `00-AB-step-travel` (v3 left, v4 right);
  `00-AB-punct-break`, `00-AB-punct-intent` (violet left, ice right, among
  real numbers and a real CRIT).
- **Step:** `00-STRIP-step`, and `30`-`37` at 1x and cropped, with
  `36-FIRST-CATCH` the frame to judge.
- **Grenade:** `00-STRIP-live-core-and-hit` (live core twice, instability,
  HIT-REACT), `00-STRIP-power-down` (blip, weaker blip, core contracting, dark
  shell), `40`-`45` for arming, `10`-`19` for the lifecycle.
- **Punctuation:** `50`-`52` among real combat text.

### NOT BUILT

- No gameplay, AI, balance, lifecycle-timing or state-logic change.
- No punctuation for any other actor; no icon framework.
- No video. The in-motion read is the handset's.
- Nothing is marked human-approved.

## 10aq. THE SHOCK CAPTAIN, TACTICAL STEP v5 — he throws his own field, and catches it. **REJECTED ON HANDSET ❌ — see `§10ar`**

Tactical Step visual polish only. The Arc Grenade and the glyphs are closed for
this pass and their code is untouched (`Hazard.js` and `pixelArt.js` carry no
diff); the only source file changed is `ShockCaptain.js`, and only its step
FX. Step gameplay — 200px, 90 / 215 / 120ms, 2800ms cooldown, triggers,
priority, collision, no i-frames, no Super reading — is pinned as literals by
`smoke-captain-closeout` and did not move.

### THE ONE SENTENCE

**The Captain shears his own suit field off his body to throw himself
sideways, and on the catch the field snaps back around him.**

### WHY v4 WAS NOT FINISHED

v4 was a suit flare, a jet pair, two segmented stamps and a counter-thrust,
each beat roughly as bright as the next: four good effects attached to a
moving Captain rather than one move he performs. Adding a fifth could not fix
that. v5 hands the move to something he already wears: the electric-blue
ground ring.

### THE RING, AUDITED FIRST

`Enemy.threatRing`: a Graphics halo, stroke at radius+12 (40px), fill at
radius+20 (48px), placed and gently pulsed every frame by `Enemy.preUpdate`.
**Nothing reads it** — it is not the 28px body, not a range, not a state. It
is an identity marker, so it may take part. It still has one author: while the
step runs the overlay re-asserts alpha 0 after `Enemy.preUpdate`'s write and
draws a deformed copy; destroyed, it hands the stock ring back untouched.

### THE CHAIN

| beat | what the player sees |
| --- | --- |
| PLANT (90ms) | the ring compresses along the travel axis and sags toward the loaded side |
| PUSH-OFF | its front half is spent; the back half shears into a crescent behind him; short cobalt jets leave the boots at the origin (170ms) |
| TRAVEL (215ms) | the crescent rides behind the body, attached to it; one partial echo marks the spot he left |
| CATCH (120ms) | the crescent COLLAPSES inward (45ms), then **reforms at its true radius in white-blue** with the move's only suit flash; short counter-thrust fires forward |
| SETTLE | the reformed ring cools back to the stock halo (~230ms) and is handed back |

**THE HERO FRAME is the reform at the catch.** It is the heaviest stroke in
the move (5px, white-blue) and carries the one suit flash; the push-off
crescent was deliberately quietened after the first build out-read it.

### REMOVED OR REDUCED FROM v4

- the plant suit flash and the two boot charge plates (the compressing ring
  says "loading")
- the push-off suit flash (the push is setup, not the peak)
- the second echo, and the torso band of the remaining one — ONE partial echo,
  helmet-and-shoulders plus legs, 0.32 / 0.24 alpha, 130ms
- jet length and brightness: push 78 -> 58px, catch 54 -> 38px, inner core
  blue rather than white

### ONE FIX THAT MATTERED

**A ground ring around a standing figure has a near side.** The first v5 drew
the whole ring under him and his 112px body hid it — the hero reform was
almost entirely occluded, and the late-travel crescent vanished behind his
back. Each ring segment now goes to the layer its own screen position says:
behind him on the far side, in front of his legs on the near side. Fills stay
under him only. The crescent now reaches far enough back to clear his body.

### AGAINST THE PLAYER DASH

The dash is pale cyan, ADD-blended, a filled tapered streak plus seventeen
growing full-body ghosts and a camera flash and punch: fluid and luminous. The
step is cobalt, one incomplete echo that never grows, the Captain's own ring
deforming and reforming, short jets, no camera response, and a single white-
blue peak at the catch: compact and powered. No dash code is used
(`stampGhost`, `tryDash` are asserted absent).

### VALIDATION

`smoke-captain-closeout` — **53 checks**; **7 fail on `3383f90`** and pass
here (the method set, ring-only strokes, fills only in `_jet` / `_stepRing`,
exactly one suit flash owned by the catch, one partial echo, and on a real
step: the ring driven through its beats, and the stock ring hidden only while
the overlay stands in). Also asserted on a real step: the overlay is gone after
the settle, the stock ring is back at full, no step FX is left in `_reactFx`,
and the stock ring's geometry, his body and his speed are unchanged.

### EVIDENCE — `docs/evidence/champion-reset/vz/`

- **`00-MATCHED-dash-vs-step`** — player dash, Captain push-off, Captain hero
  catch, same room.
- **`00-STRIP-step`** — plant, push-off, late travel, HERO FRAME, settle.
- `00-AB-catch-v4-v5`, `00-AB-pushoff-v4-v5`.
- `30`-`37` at 1x and cropped; `36b-HERO-FRAME` is the frame to judge;
  `41-DASH-late`. (The early-dash station misses its window at this harness's
  frame rate; the late one carries the comparison.)

### NOT BUILT

- No gameplay, AI, balance, grenade or glyph change.
- No video — the full-speed read is the handset's.
- Nothing is marked human-approved.

## 10ar. THE SHOCK CAPTAIN, TACTICAL STEP v6 — the body owns the movement, the suit explains the speed. **HUMAN-APPROVED AND FROZEN 🔒** — final as v6c on `6560c62`

Step presentation only. `Hazard.js` and `pixelArt.js` carry no diff; the one
source file changed is `ShockCaptain.js`, and only its step FX plus one sweep
on the step's end frame. Every gameplay literal (200px, 90 / 215 / 120ms,
2800ms, triggers, priority, collision, no i-frames, no Super reading, the
grenade, durability) is pinned by `smoke-captain-closeout` and did not move.

### THE VERDICT THAT OPENED IT

**v5 IS REJECTED — a regression.** The ring → compress → shear → crescent →
collapse → reform sequence read as generic, abstract, somewhat scribbled and
less physical than v4. The post-mortem is one line: **for a ~400ms lateral
locomotion event, the information hierarchy is the body — displacement,
velocity, direction, commitment, powered assistance, recovery — and v5 moved
it to the geometry of a circle around him.** "The ring has no gameplay
semantics" was true and was not a reason for it to be the motion language.
The concept is killed, not tuned.

### WHAT v6 IS

Plant → powered release → armoured body crosses space → body catches the mass
→ ready. Unity comes from CAUSALITY, not from one graphic owning every beat:

| beat | what draws |
|---|---|
| PLANT (90ms) | his TRAILING contour — a tint-fill copy of his live frame 4px behind him, under his body, so only the armour edge on the push side shows — rising cobalt → blue |
| RELEASE | that charge is CUT on the push-off frame; two short solid boot jets (50px, white-blue core for the first few frames) fire back down the travel, left at the origin; ONE hard exposure of his body is taken where he stood |
| TRAVEL (215ms) | the live body. The exposure steps DOWN in three hard stops (1 / 0.55 / 0.25 over 250ms) — a shutter record, not a fade, and it never moves or grows |
| CATCH (120ms) | the `land` pose; his LEADING contour flares white-blue (60ms) then ice, and two compact counter-thrust jets fire forward. Nothing on the floor |
| READY | the contour is removed on the step's end frame; the stock ring was never touched |

**REMOVED from v5:** `_stepRing` (the near/far split ring overlay, its
crescent, collapse and reform), the threat-ring hiding, `_stepRingFx`, and the
single whole-body `_suitFlash`. **REMOVED from v4:** the whole-body ice washes
at plant, push-off and catch (they turned his armour pale at exactly the
beats his body had to read), the boot charge plates, the second stamp and the
banded echo (`_stepEcho`). **KEPT from v4's vocabulary:** the silhouette taking
part (now as a contour, not a wash), solid boot thrust back and forward, a
discrete temporal body record, the `land` frame carrying the stop, cobalt
rather than dash cyan, no screen flash, nothing on the floor.

### CANDIDATE A vs B

Two density levels of the same concept, compared at matched 60fps frames:
**A** = one exposure at the origin, **B** = the same plus a second exposure at
mid-travel. B read as a row of blue Captains behind him during late travel and
at the catch — the clone read the brief warned about. **A was selected**; B's
code is gone. `00-AB-candidate-A-vs-B.png`.

### THREE THINGS THIS PASS MEASURED

- **THE OLD STEP RIG PHOTOGRAPHED THE WRONG STEP.** `shot-captain-step-fx`
  started the step in one `page.evaluate` and armed its pause hook in the next
  — 200-400ms later, against a 425ms step — so its "plant" and "travel"
  stations were whatever step his AI took afterwards, elsewhere in the room.
  It is deleted. `shot-captain-step-seq.mjs` takes the loop off the RAF
  (`game.loop.sleep()`) and advances it by hand with `game.step(t, 1000/60)`:
  every beat as a phone at 60fps draws it, stations chosen from the actor's
  state on each frame, and the same script run against `3383f90` and
  `f9f138a` for matched A/Bs. The closeout suite's step block uses the same
  stepping.
- **A SILHOUETTE COPY TICKED IN `_reactFx` SHOWS LAST FRAME'S POSE.** FX tick
  at the top of `preUpdate`, before the animation advances. Inside the catch
  the `land` frame is held and it costs nothing; on the frame the next state
  picks a new pose the copy outlined the old one — a pale halo all round him.
  The catch contour therefore ends with the step and is swept on the step's
  end frame by the state machine. It also re-reads `scaleX/Y` every tick, or
  the `land` squash leaves a halo of its own.
- **THE STOCK RING LAGS THE BODY BY ONE FRAME** (`Enemy.preUpdate` places it
  before physics moves him). At ~930px/s that is ~15px at 60fps for the length
  of the travel. It is pre-existing, identical in v4, and on the ring's own
  path, which this pass was told to leave alone; noted, not fixed.

### EVIDENCE — `docs/evidence/champion-reset/v6/`

`01-v4-*`, `02-v5-*` baselines at 1x (same rig, same room); `31`-`37` v6
stations at 1x; `10-STRIP-60fps-every-3rd-frame` (f00-f27, 50ms apart);
`11-MATCHED-dash-vs-step`; `12-AB-v4-vs-v6`; `13-AB-v5-vs-v6`;
`00-AB-candidate-A-vs-B`; `41-player-DASH-1x`.

**The next authority is the handset.** Nothing here is approved.

## 10as. TACTICAL STEP v6 — THE TRACE MICRO-PASS. **HUMAN-APPROVED AND FROZEN 🔒** — final as v6c on `6560c62`

**The verdict:** v6's body-led direction WORKED and is kept whole. The one
remaining issue was the temporal trace — too sparse (origin ghost ————— live
body) and too much like a dim rendered Captain, because a multiply tint keeps
every armour value boundary in the sprite. Only `_stepExposure` and where it
is called changed.

| | v6 | trace pass |
|---|---|---|
| count | 1 | **3** + the live body |
| sampled | push-off frame, origin | travel branch, at 0, ⅓, ⅔ of the MOTION window (from the first frame the body moves) |
| spacing at 60fps | — | 0 / 62 / 124px, live at 186 — even, because he moves at constant speed |
| render | multiply-tinted sprite at 0.5 | flat cobalt tint-fill silhouette (mass) + a multiply copy at 0.28 of it (a hint of plates) |
| peak alpha | 0.5 | 0.30 / 0.40 / 0.52, oldest faintest |
| life | 250ms, 3 stops | 200 / 165 / 130ms, 3 stops each — AND out at 0 / 40 / 70ms into the catch |

**Two timing facts that each cost a round.** (1) The travel clock includes the
plant's last-frame overshoot, so sampling thirds of `travelMs` from it put the
samples at 0 / 47 / 109 against a live body at 186 — a ladder that lied about
constant speed. The window is measured from the first frame of motion
(`_stepTravel0`). (2) A lifetime that "ends near the catch" is a coin-flip on
frame alignment — the oldest trace's 200ms landed on the catch frame to within
float error — and `_reactFx` ticks before the state machine, so even a
catch-clock rule is one frame late. The catch-start line re-ticks the traces,
so the oldest is gone ON the first catch frame; the suite asserts it.

**The earlier A-vs-B was confounded** (`§10ar`): "two exposures read as a row
of Captains" was a verdict on the multiply-tinted RENDER, not on the count.
This pass compared frame-matched v6 one-trace against the new three
(`00-AB-v6-one-trace-vs-three.png`, f16 late travel and f18 first catch).

`smoke-captain-closeout` (60): exactly three traces, never more at once, none
moving or growing, every one on a position the body really occupied, ordered
along the travel oldest-faintest, oldest gone on the first catch frame, ≤1 at
60ms into the catch, none after the step, and a Captain killed mid-travel with
three up leaves no Captain-textured image. Six fail on `4ec5931`.

### TRACE COLOUR CLOSEOUT (after §10as)

Handset: the three-trace step works; the traces were slightly too dark in real
combat against the dark arenas. Pigment only: the flat mass moved from cobalt
`0x2f5fe8` to `STEP_FX.trace` = `0x4a86ff`; the faint multiply hint stays
`0x5f9bff`; alphas 0.30 / 0.40 / 0.52, sampling, spacing, lifetimes and the
catch cleanup untouched. A saturated blue barely brightens until GREEN comes
up (blue carries ~7% of luminance), so the first A/B (`0x3f7cff` /
`0x5590ff`) was indistinguishable from the old colour; the real A/B was
`0x4a86ff` against `0x6a9cff`. B drifted to periwinkle and, being lighter, let
the multiply plate hint read as armour — more Captain, not more residue. A is
the least bright that survives the combat frame. Evidence `.../v6c/`.

**HANDSET VERDICT: APPROVED.** The v6c step on `6560c62` is the final Tactical
Step and closes Shock Captain V1 — §0 carries the frozen contract.

---

## 10at. THE ROSTER, PHASE B — CHAMPION INTEGRATION. **HUMAN-APPROVED / FROZEN 🔒** (`5a97fd4`; Phase B final `a3563a4`)

**Handset verdict, recorded after the pass below:** A (VANGUARD + Captain) —
fun, he plays very well inside VANGUARD and belongs in the formation; keep the
placement. C (CROSSFIRE + Captain) — more chaotic and dangerous, and the chaos
stayed fun; keep it unchanged. B (no Captain) exposed the Shielded cleanup
tail that `§10au` addresses. The placements, the budget rule and the score
below are validated and do not move; Phase B as a whole is not frozen until
`§10au` passes its own handset gate. The body of this section is the record as
written before the verdict.

**What this is:** the first time a Champion appears in the real Endless game.
The Shock Captain is unchanged — V1, `6560c62`, HUMAN-APPROVED / FROZEN /
REFERENCE CHAMPION, and `smoke-champion-placement` proves it from git. **Only
his production PLACEMENT is the candidate.** The question for the handset is no
longer "does the Captain work?" but "does the finished Captain work as the
ANCHOR of a real authored encounter?"

### The real Endless schedule (derived from source, not memory)

`ENDLESS.bossEvery = 5`. `_arenaCycle` starts at 1 and advances only on a
non-boss transition (`_transitionToNext`), so the rotation is hangar → junction
→ detention with Vader cut in every fifth sector. Hangar and the junction run
three waves, detention four (the fourth is the nemesis duel). `encounterFor`
indexes the band's list by wave index.

| sector | band | arena | wave 1 / 2 / 3 (/ 4) |
|---|---|---|---|
| 1 | early | hangar | mixed / swarmTide / bomberRun |
| 2 | early | junction | crossfire / mixed / vanguard |
| 3 | early | detention | sniperNest / mixed / crossfire / duel |
| 4 | early | hangar | mixed / swarmTide / bomberRun |
| 5 | — | Vader | (no plan) |
| 6 | mid | junction | crossfire / vanguard / swarmTide |
| 7 | mid | detention | sniperNest / crossfire / vanguard / duel |
| **8** | mid | **hangar** | bomberRun / **VANGUARD + CAPTAIN** / swarmTide |
| 9 | mid | junction | crossfire / vanguard / swarmTide |
| 10 | — | Vader | |
| 11 | mid | detention | sniperNest / crossfire / vanguard / duel |
| **12** | mid | **hangar** | bomberRun / **VANGUARD + CAPTAIN** / swarmTide |
| 13 | late | junction | vanguard / crossfire / sniperNest |
| 14 | late | detention | crossfire / sniperNest / bomberRun / duel |
| 15 | — | Vader | |
| **16** | late | **hangar** | vanguard / bomberRun / **CROSSFIRE + CAPTAIN** |
| 17, 18 | late | junction, detention | |
| **19, 23, 27, 31…** | late | **hangar** | vanguard / bomberRun / **CROSSFIRE + CAPTAIN** |

**The band is the progression gate.** `mid` begins at sector 5 and sector 5 is
always Vader, so a mid or late row cannot fire before the first Vader. There is
no second condition to keep in step with it; the test sweeps sectors 1-4 across
every arena, wave and archetype (forced ones included) and requires nothing.

### The placement table — `CHAMPION_PLACEMENTS`, `src/data/encounters.js`

| row | band | arena | wave | archetype | Captain enters | budget |
|---|---|---|---|---|---|---|
| 1 | mid | hangar | 2 (idx 1) | VANGUARD | lead slot 2 — behind the first two shields, at the formation's single gate | 9 events → **8** (7 ordinary + Captain) |
| 2 | late | hangar | 3 (idx 2) | CROSSFIRE | lead slot 2 — bearing A, after one shooter per bearing | 12 events → **11** (10 ordinary + Captain) |

Two rows, three authored cases: row 1 fires at sectors **8** and **12** (the
first placement, and the restrained repeat — the rotation reaches the mid-band
hangar exactly twice), row 2 at **16, 19, 23, 27…**. **At most one Captain per
room, and only in one room in three.** Late hangar wave 1 is still a VANGUARD
with no Captain, so not every VANGUARD carries him.

Why the hangar, both times: it is the open deployment deck — the floor his
300-520 band and 200px step need — and it is not detention, whose capstone is
already the nemesis duel, so the two set pieces never share a room. VANGUARD
there is the first case to tune from; CROSSFIRE there is the hangar's capstone
wave and the high-pressure validation case.

**Deliberately excluded:** SWARM TIDE (the pack is the subject), SNIPER NEST
(the crossing is the thesis), BOMBER RUN (repeated floor denial plus the Arc
Grenade is telegraph overload), MIXED, the Vader chamber, the nemesis duel, the
early band, campaign mode, the Reactor Junction and Detention.

### Budget semantics — he consumes the encounter, he is not added to it

`buildSpawnQueue` builds the wave exactly as it always did, then
`applyChampionPlacement`:

- **`slot`** — the queue position he takes. The entry there is REPLACED, so he
  arrives in the formation's own order at the formation's own gate. In both
  rows that is the first rifleman: his rifle does that job.
- **`cost`** — spawn events he is worth in total (2): his slot plus one event
  off the TAIL of the queue. The tail is fill, never lead, so the archetype's
  guaranteed opening still opens the fight.

`_waveCount` drops by one; `maxAlive` and `spawnRate` are untouched; every
other event is the same event in the same order as the matched baseline (the
test compares the two queues entry by entry). The placement runs AFTER the queue
and the gates are built, so every wave that is not a placement draws exactly
the random numbers it always drew.

**`cost: 2` is a dial, not a measurement.** A durability-matched cost (~6
ordinary bodies at sector 8) would leave VANGUARD without a formation, which is
the thesis the pairing exists to keep. Whether 2 is right is a handset call.

He is spawned with **no elite roll and no sector hp/speed ramp** — both would
change frozen values — so at sector 8 he is 3400 + 1900 against ~870-hp
shields and ~700-hp shooters, and the gap narrows as the sector ramp lifts the
rank and file. Also a handset observation, not a tuning target.

### The production spawn path

`_startWave` → `_resolveEncounter` (endless only; row must match arena, band,
wave AND the archetype actually running) writes a `'captain'` token into the
queue → the ordinary drip → `spawnAtGate(token, gate)` → 600ms gate telegraph
→ `_spawnPlacedChampion` (refuses if a Champion is already alive) →
`spawnChampion(x, y, 'captain')` — the same constructor, group, wall collider
and `RoomManager` registration the debug harness uses. He counts as a living
enemy, so wave clear waits for him; he dies through `Enemy.die` like everything
else; `_clearRoomEntities` destroys him with the room. `_maybeInjectChampion`
(`?champdbg`) stands down on a placement wave, so the two paths never stack.
No boss bar, no nemesis ledger (only `_nemesis` actors are recorded), no duel.

### Score

`SCORE.champion: 1500`, flat — no chain multiplier, no elite multiplier, no
drop or loot layer. It sits between the tiers it separates: above the richest
elite (sniper 300 × 3 = 900 before the chain) and below a nemesis
(`miniBoss` 2500, raised further by scars). Flat for the same reason `miniBoss`
is: he is an anchor, not a body in a chain, and a ×5 chain on 1500 would let
one kill out-pay a nemesis. Previously a debug Captain fell through to the
grunt fallback (100 × chain).

### Handset cases — direct URLs

Each is one bookmark. `&wave=` (new, 1-based) starts the FIRST room on that
wave; `&nochamp=1` (new) suppresses the placement for the matched baseline.
Both are read only with `?encdbg`, and inert without it. The encounter label
top-left prints `CHAMP … · PLACED` or `placement OFF` so the cases can be told
apart without reading the URL.

- **A — VANGUARD + CAPTAIN** (sector 8, hangar, wave 2):
  `https://xletof.github.io/crix/?encdbg=1&room=hangar&sector=8&wave=2`
- **B — the matched VANGUARD, no Captain** (same room, sector, wave, pressure):
  `https://xletof.github.io/crix/?encdbg=1&room=hangar&sector=8&wave=2&nochamp=1`
- **C — late CROSSFIRE + CAPTAIN** (sector 16, hangar, wave 3):
  `https://xletof.github.io/crix/?encdbg=1&room=hangar&sector=16&wave=3`

Starting at sector 8 or 16 skips the upgrades a real run would have earned by
then, so these fights are harder on the player than the same wave reached
naturally. An unmodified run reaches case A at sector 8.

### What the human is asked to judge

- **A:** does it still read as VANGUARD? Does the Captain look like he is
  leading the formation — the anchor — or like a bonus enemy? Can you still
  read the front, and is breaking or flanking it still the decision? Does the
  Arc Grenade enrich the flank or erase it? Does the rifle support the line
  without overwhelming it?
- **B:** what changes without him? Is his contribution worth Champion rarity?
- **C:** is the screen still readable at 1x? Can you read his rifle against two
  shooter bearings, and his grenade under opposing fire? Are you making
  priority decisions, or is it generic chaos?

### Tests

`smoke-champion-placement` (new) — structure only, and it asserts nothing about
fun, balance, readability or TTK. It covers: no placement before the first Vader;
only authored rows fire; every row matches its own plan cell; exactly one
Captain token and exactly one live Captain; the budget shrinks by `cost - 1`
against a matched `&nochamp=1` baseline, with cap, cadence and every other
event identical; SWARM TIDE / SNIPER NEST / BOMBER RUN / MIXED never carry one,
natural or forced; the boss room, the duel wave, early sectors, the other
hangar waves, the late hangar VANGUARD and the junction VANGUARD carry none;
seeds reproduce it and a different seed places him identically; he arrives at
the frozen 3400 + 1900 with no elite or sector ramp and scores 1500; wave clear
waits for him and his death clears the wave; room teardown destroys him; the
debug injector stands down on a placement wave; and `ShockCaptain.js`,
`Enemy.js`, `Hazard.js`, `champions.js`, `pixelArt.js` and the CHAMPION config
block are byte-identical to `6560c62`.

### Evidence

`docs/evidence/champion-integration/` — `tests/shot-champion-placement.mjs`,
1x, the same three URLs, an invulnerable player standing in front of the gate,
the room modifier nulled so the three frames differ only in the encounter.
DIAGNOSTIC STILLS, NOT A VERDICT.

### Conflicts found

None with the Captain himself. Nothing in this pass needed him to change, and
no approved behaviour was touched to make a composition fit. Things the pass
turned up, none of them fixed here:

- **He is not sector-scaled, and the rank and file are.** At sector 8 the
  ordinary enemies carry ×1.56 hp and the Captain carries exactly the approved
  5300. By sector 16 it is ×2.2. The gap between him and his formation
  therefore NARROWS as the run deepens. That is a consequence of freezing him,
  not a decision, and it is for the handset to say whether it matters.
- **`RoomManager.aliveEnemies` drifts (pre-existing).** A room's authored
  `spec.enemies` register BEFORE `loadRoom` calls `roomManager.setRoom`, which
  zeroes the counter, so it clamps at 0 before the room is really empty. The
  wave machine reads `_livingEnemyCount()` and never this counter, so nothing
  in play depends on it. The first draft of the new test read it and failed;
  the test now counts `onEnemyDied` calls instead. Noted, not fixed.
- **A gate telegraph still in flight when the last visible enemy dies can
  materialise after the wave has cleared (pre-existing, every enemy type).**
  The Captain is protected by construction: his slot is in the LEAD, so he is
  never the wave's last spawn event.
- **Score changed for the debug harness too.** `scoreForEnemy` pays 1500 for
  ANY `isChampion` actor, so a `?champdbg` Captain now scores the tier value
  instead of falling through to the grunt fallback (100 × chain).
- **The handset URLs start mid-run with no upgrades.** Sector 8 and 16 reached
  from a bookmark are harder on the player than the same wave reached
  naturally. Judge composition and readability from them, not difficulty.

---

## 10au. THE VANGUARD SCREEN — shields that close. **HUMAN-APPROVED / FROZEN 🔒** (`1b7c84d`; Phase B final `a3563a4`)

**Verdict:** the 140px screen solved the problem it was built for — the human no
longer met shields standing off at ~290px and being tedious to flank. Keep
hold 140 / resume 165. Repeated play then exposed a different problem (the
backline arriving before the front), which is `§10av`, not a failure of this.

**The evidence.** Case B of `§10at` (the matched VANGUARD without the Captain)
stalled late: the human was left against two Shielded troopers and spent a long
time trying to get behind them. The shield contract is coherent and is NOT the
fault — a frontal non-piercing shot is blocked, deals nothing, gives no hit
credit, no Super charge and no melee charge — but when only shields remain and
no Super is banked, there is nothing exposed to build the Super from, and the
only other answer, the flank, was too hard at the distance they held.

**The arithmetic.** `EnemyShielded._tickSwarm` advances only while
`dist > desiredRange + 30`, so the stock trooper holds at ~290px (measured 279
in the harness, where a 140px/s body overshoots by a coarse frame). At 290px a
380px/s player sweeps ~1.3 rad/s of bearing round him against a 2.6 rad/s
shield turn: walking cannot out-turn it. At 140px the same footwork is ~2.7
rad/s — close movement starts to beat the turn, the dash stays the stronger
answer, the Super stays the direct one.

**The change — geometry, not economy.** A VANGUARD Shielded closes to ~140px
and holds there. That is all.

- `VANGUARD_SCREEN = { holdPx: 140, resumePx: 165 }` in `encounters.js`: hold
  once at or inside 140, advance again only past 165 (hysteresis, so a player
  shuffling on the line does not make him chatter).
- `spawnAtGate` stamps `vanguardScreen` into the spawn spec when the token is a
  `shielded` drawn while VANGUARD is the running encounter — decided when the
  token is drawn, not when the 600ms telegraph lands. Surges inside a VANGUARD
  draw from its own pool and get it too; nothing outside a VANGUARD does.
- `EnemyShielded` reads it in one branch of `_tickSwarm`. `_screen` null runs
  the old branch verbatim.
- `?encdbg&noscreen=1` takes the role away for the side-by-side; inert without
  `encdbg`, and it can only remove the role, never grant it.

**Measured** (`smoke-vanguard-screen`, one trooper against a planted player):
stock hold **279px**, screen hold **129px** (settled 129-129, zero velocity,
zero threshold flips), and after the player steps 260px away (386px) he resumes
and re-settles at **128px**. The ~11px undershoot of 140 is the harness frame
rate; at 60fps expect ~138.

**Untouched, and pinned:** `ENEMY.shielded` (compared byte-for-byte with
`5a97fd4`) — hp 560, speed 140, `desiredRange` 260, arc 1.35, turn 2.6, fire
1500ms, bolt 700 / 120 / 520. The frontal block, the Super-piercing rule and
the resource rule (a blocked shot: zero damage, zero Super, zero melee — with a
positive control from behind proving the probe can see a charge). VANGUARD's
composition. CROSSFIRE (which carries no Shielded at all). The Champion
placement rows, slot, cost and score. The Captain (`smoke-champion-placement`
still diffs him against `6560c62`; its `Enemy.js` guard is narrowed to the
`Enemy` base class he inherits, because `EnemyShielded` lives in the same file).

**Deliberately NOT built:** bodyguard AI, a Captain tether, formation logic,
shield walls, interception rules. The hypothesis is that the VANGUARD's one
gate, its shields-first lead and a close hold are enough to put the shields in
the player's firing lane by themselves. If the handset says they are not, that
is the next question — not a tuning pass on this one.

**Evidence:** `docs/evidence/vanguard-screen/` (`tests/shot-vanguard-screen.mjs`)
— OLD (`&noscreen=1`) and NEW, with and without the Captain: entry, advancing,
settled, close lateral footwork, a dash, and the tail (two Shieldeds left,
everything else gone, Super EMPTY — zeroed, never precharged). Stills are
diagnostic only.

**Handset questions:** does VANGUARD now read as an advancing front? Do the
shields occupy the space between you and the guns / Captain? Can you finish one
or two Shieldeds without a Super? Does close footwork create real flank
openings, with the dash still the stronger counter and the Super still the
clean one? Is the close pressure interesting or just annoying? Does VANGUARD
still read with the Captain in it? And C is the regression control — it should
play exactly as before.

---

## 10av. THE VANGUARD FRONT — the opening sentence. **HUMAN-APPROVED / FROZEN 🔒** (`d3766eb`; Phase B final `a3563a4`)

**Verdict:** the new opening works and the shields are effective; the fight is
fun. What it exposed next — the shield identity fading once the opening pair
breaks — is `§10aw`, not a failure of this.

**The evidence (`1b7c84d`, repeated handset A runs):** QUEUE ORDER IS NOT
BATTLEFIELD ORDER. At sector 8 the drip schedules an event every ~616ms of game
time and every event then spends 600ms on a gate telegraph, so the third event
(the Captain, in A) was scheduled ~0.6s after the second shield — and the
shield is the slowest body in the formation (140px/s against a shooter's 190
and the Captain's 250). Exposed bodies were in reach first, the player built a
Super on them, and the Super deleted the front before the front had been the
question. **Not an economy problem** — the resource rule is unchanged.

**What changed — WHEN event three may be scheduled, nothing else.**
`VANGUARD_FRONT = { openers: 2, establishPx: 200, timeoutMs: 3000, stallMs:
7000, lanePx: 60 }` in `encounters.js`. `_resolveEncounter` arms a small
`_vanguardFront` state only when the RUNNING archetype is VANGUARD and its
first two queue tokens are shields. The drip passes those two events slot 0 and
slot 1; `spawnAtGate` carries the slot through its 600ms telegraph and
`_frontRegister` records the ACTOR the event became. `_frontHolds(delta)` then
blocks the drip until the first of:

| release | condition |
|---|---|
| `established` | both opening shields within 200px of the player |
| `breach` | either opening shield dead — at any point, even before the second exists |
| `timeout` | 3000ms of GAME time since the SECOND shield MATERIALISED |
| `stall` | 7000ms of game time since the hold began — a last backstop |

Both clocks accumulate the drip's own `delta`, the time the shields walk in, so
a slow frame cannot spend the timeout on distance nobody covered. It resolves
once and never re-arms; surges and later shields are never pair members.
`&nofront=1` (requires `encdbg`) turns it off with the 140px screen still on.

**The lanes.** The opening pair carry `vanguardLane: { sign: -1 | +1, px: 60 }`:
while approaching, each aims at a point 60px beside the player ACROSS its own
line of approach (recomputed every frame, so the front still chases a moving
player), and drops the lane the first time it reaches its close hold — an
ordinary screen from there. Measured at the hold: **89-128px apart laned
against 2-7px unlaned** (the same pair, stacked on one line).

**The timeline.** On a 60fps phone at sector 8: shield 1 materialises ~1.2s
into the wave, shield 2 ~1.8s, and the backline's first event is scheduled at
release — ~4.8s on a pure timeout, sooner if the player engages the front —
and materialises 600ms later. Before this pass the Captain materialised at
~2.4s. The staging buys the front up to ~3s. In the harness (a player planted
640px from the gate) the release was `established` and the Captain arrived
with both shields at 127-132px, holding; with `&nofront=1` he arrived with the
shields still 256-433px out and two rifles already on the floor.

**The harness confound this pass found and fixed.** `?encdbg&wave=2` skipped
wave 1 but kept the room's authored opening enemies — in the hangar, four
grunts and a shooter. A real wave 2 never has them (wave 1 cannot clear while
they live), so every A/B run of VANGUARD until now carried five exposed bodies
from second zero, which is precisely the "exposed targets too early" read.
`loadRoom` now omits them when `&wave=` starts the room past wave 1; production
never sets that flag. `smoke-vanguard-front` checks it as a pair.

**Untouched:** the VANGUARD queue (content and order, compared token by token
with and without the staging), the Captain's slot, cost and score, hold 140 /
resume 165, `ENEMY.shielded`, the block and resource rules, CROSSFIRE (never
arms it), the Captain (`6560c62` guard).

**Tests:** `smoke-vanguard-front` (30 checks — slots, lanes, actor-based
clocks, the third event held until release, each release path driven
deterministically, no deadlock, surge isolation, no re-arm, queue identity,
wave clear, CROSSFIRE and SWARM TIDE never arm it, the `&wave=` statics pair).
**Evidence:** `docs/evidence/vanguard-front/` (`tests/shot-vanguard-front.mjs`)
— `A-old` (`&nofront=1`) and `A-new` frame by frame, paused ON the frame each
beat first occurs; `A-new-08-trails` draws both opening shields' real paths at
1x; `breach` and `kite` show the other two release paths.

**Handset questions:** shields first, then the backline? A brief real period
where the two shields are the whole problem? Do you have to flank, dash or
spend an already-banked Super before exposed bodies become meter? Does it avoid
feeling artificially paused, and does the backline arrive at the right moment?
Do the two shields read as a front rather than one blob, and does the lane feel
natural? Once the Captain arrives, does the fight open up — and is Captain +
VANGUARD still fun? Does close footwork still work? Does killing a shield early
feel rewarded? Can you kite without freezing the wave? And C should be exactly
as good as before.

---

## 10aw. THE VANGUARD REINFORCEMENT, and a surge that could steal the queue. **HUMAN-APPROVED / FROZEN 🔒** (`a3563a4`)

**The evidence (`d3766eb`, handset A):** the opening front works, the fight is
fun, and it felt somewhat light on shields — not too SHORT, but the VANGUARD
identity faded as soon as the opening pair broke. The production
Captain-VANGUARD guaranteed exactly three shields (slots 0, 1 and 3); every
other shield was fill RNG.

**The change — one data field on one row.** The mid Captain-VANGUARD placement
row gains `shieldSlot: 5`. `applyChampionPlacement` writes `'shielded'` into
that slot AFTER the Captain's placement, so:

| | queue (8 events, unchanged) | guaranteed shields |
|---|---|---|
| before | shield · shield · CAPTAIN · shield · shooter · fill · fill · fill | 0, 1, 3 |
| after | shield · shield · CAPTAIN · shield · shooter · **SHIELD** · fill · fill | 0, 1, 3, **5** |

One existing FILL event converted, nothing added: the event count, the
Captain's slot and cost, the opening pair and every other slot's random draw
are identical (checked across 200 seeds). The front reinforces once
mid-fight; the last two slots stay fill so it is not a shield wall. The
reinforcement is a VANGUARD screen (140/165) and never an opening-pair member
(no slot, no lane). The unplaced VANGUARD (B, and every VANGUARD elsewhere) and
CROSSFIRE + Captain are untouched. Seed 1 on the old build rolled a grunt at
slot 5; with the opening pair killed, the new build kept 3 shields on the floor
against the old build's 1-2.

**The surge fix.** `triggerSurge()` drew its bodies with `_nextEncounterType()`,
which SHIFTS `_spawnQueue` — so a terminal hacked during the front hold took the
authored queue's next tokens past the staging. A/B'd on the old line: the surge
spawned the Captain himself during the hold, and the wave then dripped a
reordered queue. `_rollEncounterFillType()` now draws a surge body from the
running encounter's FILL pool (or the room's ordinary roll without one) and
never touches the queue; the drip alone consumes it. After a surge the wave owes
exactly the token it owed before. Surge shields are still VANGUARD screens and
never opening members, and a surge neither releases nor resets the front.
(The surge still advances the gate plan as it always did; that is unchanged.)

**Untouched:** `VANGUARD_FRONT` 2 / 200 / 3000 / 7000 / 60, `VANGUARD_SCREEN`
140 / 165, `ENEMY.shielded`, the block and resource rules, the Captain
(`6560c62` guard), the CROSSFIRE row and archetype.

**Tests:** `smoke-vanguard-reinforce` (26 checks — the queue before/after on
200 seeds, guaranteed shields 3 → 4, same budget, every other slot identical;
live: the surge during the hold leaves the queue identical, does not spawn the
Captain, draws from fill, keeps the front holding; the drip then resumes with
the owed Captain and drips the rest of the authored queue in order; the later
shields are screens with no lane; wave clear; B and C untouched). Its surge
checks FAIL on the old surge line (five of them), which is what makes them
evidence. **Evidence:** `docs/evidence/vanguard-reinforce/`
(`tests/shot-vanguard-reinforce.mjs`, OLD served from a `d3766eb` worktree).

**Handset questions:** does the opening still work exactly as before? After
the first two shields break, does it still feel like VANGUARD — an officer
fighting with shield troops? Is one more guaranteed shield enough, without
dragging or reading as shield spam? Is the wave still fun, and does it feel
fuller because it has more structure rather than more hp? And C should be
exactly as good as before.

---

## 12. CAMERA PHASE 1 — a camera that frames the game

**HUMAN-APPROVED AND FROZEN 🔒 as part of the player-intent camera — `§16` is
the authoritative state and carries the final tuning. This section is how
Phase 1 got there: the reasoning behind its numbers and the traps it left
behind. It is HISTORY, and none of it is an invitation to tune.**

### THE DIAGNOSIS, MEASURED

The camera was one line:

```js
this.cameras.main.startFollow(this.player, true, 0.22, 0.22);
```

plus a `setFollowOffset` aim/velocity lookahead and a speed-tied zoom breathe.
No deadzone, and camera bounds set to the room's own collision bounds on every
`loadRoom`. `tests/diag-camera-baseline.mjs` drove the real move stick to every
wall and corner of all four frozen arenas and read the live camera. What it
found:

| station | player SCREEN y | clamp |
|---|---|---|
| south wall, all four rooms | **1253 – 1258** | camera south-clamped ~200px early |
| north wall | 104 – 106 | jammed under the HUD bar |
| west / east wall | screen x 15–22 / 692–698 | pinned to the frame edge |

The topmost touch control's edge is at screen y **926** and the move sticks'
tops are at **1064**. So at the southern wall of every room in the game the
player was roughly 190px below their own thumb. That is the blocker, and it is
not a smoothing problem: the camera physically cannot go further south, so no
amount of lerp tuning reaches it. The zoom also drifted 0.97–1.00 continuously
and the follow offset reached ±80px — both live, both stacking on top.

### THE SHAPE OF THE FIX

`src/systems/CameraDirector.js`, driven from `POST_UPDATE` — the first moment in
the frame where `player.x/y` are the positions physics just produced rather than
last frame's. `startFollow` is gone; the director owns the scroll.

Two solvers, and the split is the deliverable as much as the feel is:

- **COMPOSITION** (`_solveTarget`) — where the camera WANTS to be. Phase 1:
  `_solveFocus` returns the player, an above-centre resting anchor converts that
  to an ideal scroll, a soft deadzone clamps the TARGET against it, and the
  room's framing rect clamps that. Later phases enrich `_solveFocus` and touch
  nothing else in the file.
- **MOTION** (`_solveMotion`) — how it travels. A critically damped spring with
  a hard lag ceiling, which knows nothing about what it is chasing.

Three things carry it:

**CAMERA BOUNDS ARE NOT COLLISION BOUNDS.** `physics.world.setBounds` is still
exactly the room; `CameraDirector.setRoom` widens the CAMERA's rect. No room
art, topology, wall or nav data moved — the four arenas are untouched.

**THE DEADZONE IS WHERE THE STABILITY COMES FROM, NOT THE DAMPING.** Inside it
the target does not move at all, so the world genuinely holds still while the
player crosses the frame. A different constant lerp is the same glued follow
with slower glue, which is the thing the brief asked to remove; the smoke test
asserts ZERO scroll movement for an in-deadzone displacement, and asserts the
opposite for a 400px one so it cannot pass on a camera that has stopped working.

**THE SPRING IS INTEGRATED IMPLICITLY.** `v += (-2wv - w^2 x)dt` is
conditionally stable and rings at large dt — and this harness runs at ~20fps, so
an explicit integrator would oscillate on the machine that reviews the build and
not on the phone. The implicit form cannot overshoot at any step size.

### SOUTH PADDING IS DERIVED, AND THE ROOM HEIGHT CANCELS OUT OF IT

This is the part worth keeping even if every number changes. Standing at the
south wall the player is at world `h - PLAYER.radius`, and an unpadded camera
can only scroll to `h - viewH`; so the player's viewport y there is
`viewH - PLAYER.radius` **whatever the room is** — 1174 in a 1196-tall viewport,
under everything. Wanting them at `safeBottom - southClearance` instead costs
exactly the difference, and that difference contains no `h`. One global number,
not per-room tuning:

```
padSouth = viewH - PLAYER.radius - (safeBottom - southClearance)
         = 1196 - 22 - (842 - 40) = 372
```

`safeBottom` is read from the **live control layout**, not from `HUDCFG`,
because the player can move and resize every widget at Pause → CONTROLS — a
layout with the buttons dragged upward is a layout that needs more framing
freedom, and `CameraDirector.safeBottom()` is the one place that can know it.
Clamped to `[padSouthMin, padSouthMax]` so a widget parked near the HUD bar
cannot demand half a screen of overscan.

A room may override any padding as DATA (`spec.camera`), per the brief. None of
the four does, and `smoke-camera` fails loudly if one starts to rather than
silently stopping asserting.

### THE EXACT TUNING (all of it in `CAMERA`, `src/config.js`)

| key | value | what it is |
|---|---|---|
| `anchorX` / `anchorY` | 0.50 / **0.44** | resting focus position as a fraction of the 720x1196 viewport → screen y ~610, with ~316px of useful world still below the player |
| `dzX` | 120 | horizontal deadzone half-width |
| `dzUp` / `dzDown` | 100 / **80** | vertical deadzone, asymmetric: DOWN is the dangerous direction |
| `stiffness` | 13.5 rad/s | critically damped natural frequency; ~95% settle in 0.35s |
| `maxLag` | 190px | hard ceiling on \|scroll − target\| |
| `padNorth` | 100 | |
| `padSide` | 120 | east and west |
| `southClearance` | 40 | px the player keeps above the topmost control at the south wall |
| `padSouthMin/Max` | 140 / 400 | clamp on the derived south padding |
| `lookahead` | **0** | Phase 2 input, present and off |
| `zoomBreathe` | **0** | Phase 1 is fixed zoom |

### MEASURED AFTER

Same rig, same stations (`diag-camera-baseline`):

| station | before | after |
|---|---|---|
| south wall (all four rooms) | screen y 1253–1258 | **886 – 889** (control edge 926) |
| north wall | 104–106 | **206** |
| west / east wall | x 15–22 / 692–698 | **142 / 580** |
| resting zoom | 0.97–1.00, drifting | **1.000** |
| follow offset | up to ±80 | **0** |

`diag-camera-motion` drove ten motion cases with the real stick, sampled on
`postupdate`:

- **in-deadzone hold: 0.0px of scroll movement over 38 frames.** The world does
  not move because the player moved five pixels.
- no oscillation on any straight leg (0 direction flips while the player has not
  turned); the rapid L-R reversal shows 1–3, all of them the spring's momentum
  carrying through the player's own turn, which is the mass this pass is FOR.
- peak \|scroll − target\|: 60px walking, 22.7px through three dashes — far under
  the 190 ceiling. At 60fps the analytic steady-state lag is `v(2/w + h)`: ~60px
  at a walk, ~157px at a 950px/s dash, which is why the ceiling is 190.
- every room load arrives composed, spring velocity exactly 0, no NaN, and the
  same room loaded twice composes to the same scroll to the pixel.

### THE ONE HONEST COST: WHAT THE OVERSCAN SHOWS

Nothing is painted beyond the backdrop, so the framing padding shows the scene's
own background (`#0a0c14`), immediately outside a perimeter wall band 80–116px
thick. `tests/shot-camera.mjs` photographs it in all four rooms.

South is nearly free: the padding puts the void at screen y ~910 and below,
which is the control band, so the wall terminates the room right where the
thumbs begin. **The sides are the visible cost** — a 120px black strip down one
edge whenever the player is against a side wall, and nothing covers it. It reads
as the room ending, which it does, but it is the one number a handset might want
smaller. It is `CAMERA.padSide` and nothing else depends on it.

### WHAT WAS DELIBERATELY TURNED OFF, AND HOW TO PUT IT BACK

Two behaviours that already shipped are off in Phase 1. Both are one config
number, and both are off for the same reason: the brief's question is *does the
camera frame well following ONLY the player*, and a handset verdict cannot
separate a lookahead — or a zoom that changes the world size of the deadzone —
from a framing failure when they land in the same build.

- **`CAMERA.lookahead: 0`** — the aim + velocity lead is not deleted. It moved
  out of `GameScene.update`'s `setFollowOffset` write and into
  `CameraDirector._solveFocus` as a weighted input. Phase 2 raises the weight.
- **`CAMERA.zoomBreathe: 0`** — the continuous 1.00 → 0.96 speed-tied zoom.
  `_cameraPunch` is UNTOUCHED: it is impact feedback, transient, and returns to
  exactly 1.

If the handset says the camera feels dead without the lead, that is a Phase 2
finding, not a Phase 1 regression — say so and raise the number.

### THE TUNING OVERLAY

`?camdbg=1`, or DEBUG → **CAM DBG: ON** (it sits in the free half of the REFILL
DASH row; the card is 1168 tall and CLOSE already sits within a few px of its
border, so there was no room for a new one). It draws the gameplay-safe
rectangle, the deadzone around the anchor, the anchor cross, the camera centre
and the desired target — the gap between the last two IS the lag.

### TESTS

- `tests/smoke-camera.mjs` (in `run-all`) — framing-vs-collision bounds and the
  exact padding in all four rooms, the south safe area at every southern station
  in all four rooms, the deadzone as a matched pair, fixed zoom, scroll validity
  inside the framing rect at all eight edge/corner stations, no follow target,
  and camera state reset across repeated room loads.
- `tests/diag-camera-baseline.mjs` — the station audit. Run it on any camera
  change; it is the before/after table above.
- `tests/diag-camera-motion.mjs` — jitter, oscillation, lag, settle and the
  transitions.
- `tests/shot-camera.mjs` — what the overscan shows, plus the debug overlay.

### TRAPS THIS PASS LEFT BEHIND

- **A DYNAMIC `import('/src/config.js')` INSIDE `page.evaluate` IS NOT THE
  MODULE THE GAME IS HOLDING.** Writing `CAMERA.debug = true` there mutates a
  second copy and the overlay never appears, with no error anywhere. Anything
  that MUTATES config from a rig has to go through the game's own entry point
  (`?camdbg=1`). READING is safe — both copies carry the same authored values.
- **THE DEADZONE'S VERTICAL SIGN INVERTS.** Screen y of the focus is
  `(focus - scroll) * zoom`, so a HIGHER scroll draws the focus HIGHER. The focus
  drifting DOWN is the target falling BELOW ideal, so `dzDown` is the allowance
  on the LOW side. Written out in `_solveTarget` for exactly this reason.
- **A DEADZONE CHECK THAT DISPLACES BY A FRACTION OF THE CONFIGURED EXTENTS
  PASSES ON A ZERO DEADZONE**, because it then displaces by zero. `smoke-camera`
  carries a 40px floor on the extents alongside it; A/B'd, and the drift check
  alone passed on the bug.
- **A MEASURING RIG THAT RUNS TEN STATIONS IN ONE PAGE DEGRADES.** By the ninth
  station `diag-camera-motion` was recording 6 frames in 3 seconds against ~50
  earlier, and reported a 241px/s "dash". Stations that need a real frame rate go
  EARLY, and the dash probe prints how many frames it actually caught.
- **`git checkout src/config.js` TO UNDO AN A/B THROWS AWAY UNCOMMITTED WORK.**
  It cost the whole `CAMERA` block once here. Commit before A/B'ing a config
  value, then revert with `git checkout`.

### PERFORMANCE

One `POST_UPDATE` callback: ~30 arithmetic operations, two `Phaser.Math.Clamp`
calls per axis, one `setScroll`. **Zero allocations per frame** — the focus, the
ideal scroll and both spring results are written into scratch fields on the
director rather than returned as object literals, because four small objects a
frame is not a frame-budget problem, it is a GC pause on a phone in a fight. No
render textures, no shaders, no new display objects (the debug graphics exists
only while `CAMERA.debug` is on). It replaced Phaser's own follow maths, which
was doing comparable work, so the net is approximately zero.

### WHAT WAS OPEN AT THE TIME — ALL OF IT IS NOW CLOSED BY THE FREEZE (`§16`)

- **The handset verdict on all of it.** Every number in the table is a proposal.
- `CAMERA.padSide` (120) is the one value with a visible cost — see the overscan
  section.
- **Phase 2 is NOT started** and must not be: movement lookahead, stronger aim
  lookahead, reversal tuning. Phase 3 is Vader interest weighting; Phase 4 is
  impact impulses and any discrete zoom. Vader, his moves, his AI, his
  telegraphs and all combat logic are untouched by this pass.

---

## 13. CAMERA PHASE 2A — movement lookahead, and the eager X axis

**HUMAN-APPROVED AND FROZEN 🔒 as part of the player-intent camera — `§16` is
the authoritative state and carries the final tuning. This section is how
Phase 2A got there: the reasoning behind its numbers and the traps it left
behind. It is HISTORY, and none of it is an invitation to tune.**

### THE VERDICT THIS ANSWERS

Handset play of `f7f88bd` approved Phase 1 and named one thing:

> "It lags behind too much for lateral movement west/east. I can't see where I
> will be going or the enemies there. I want it a bit more snappy because that
> also gives motion and velocity feeling."

Everything else in Phase 1 was approved and is closed for this pass: the
gameplay-safe viewport, the south-edge fix, the overscan architecture, the
south corners, the above-centre anchor, all vertical framing, fixed zoom, the
solver split, the spring, and room compatibility. **§12 is still the record for
all of it.**

### THE COMPLAINT HAD A NUMBER BEHIND IT

`tests/diag-camera-lateral.mjs` drove the real move stick and measured the one
thing the complaint is about: how much of the 720px viewport lies AHEAD of the
player during settled travel. Neutral, standing still, is 360.

| station | Phase 1 | Phase 2A |
|---|---|---|
| sustained east | **236** | **425** |
| sustained west | **195** | **414** |
| diagonal NE | 220 | 401 |
| diagonal SE | 188 | 416 |
| diagonal NW | 184 | 415 |
| east along the south wall | **179** | **457** |
| worst during three committed dashes | 317 | 529 |

Phase 1 put a travelling player at screen x 484-541 — pushed toward the edge
they were travelling *toward*, with under a third of the frame in front of
them. That is the complaint, exactly.

### THREE CHANGES, ALL ON X

| key | Phase 1 | Phase 2A | why |
|---|---|---|---|
| `dzX` | 120 | **60** | 120px is a third of the portrait width; a player crossing a room spent a long time inside a frame that had not begun to participate. Now tighter than either vertical half — portrait width is the scarce axis. |
| `stiffnessX` | (shared 13.5) | **19.5** | Responsive X, composed Y. |
| `stiffnessY` | 13.5 | **13.5** | The approved vertical feel. Untouched, and `smoke-camera` fails if it moves. |
| `leadX` | — | **220** | Movement lookahead. |
| `leadY` | — | **0** | Structural — see below. |
| `leadAttackMs` | — | **130** | While input is being given. |
| `leadReleaseMs` | — | **260** | When it stops. |
| `leadDashMult` | — | **1.35** | A dash is committed travel. |
| `leadAim` | — | **0** | PHASE 2B. |

Everything else in `CAMERA` is Phase 1's, unchanged.

### `leadX: 220` IS NOT WHAT LANDS ON SCREEN, AND THE FIRST BUILD GOT THAT WRONG

This is the part worth keeping. The first Phase 2A build used `leadX: 130` and
measured a player in sustained eastward travel at screen x 379 with 341px
ahead — *no better than standing still*. During sustained travel the lead has to
pay for two things before one pixel of it is visible:

- **the deadzone.** Dragged from one side, the target rides its trailing edge,
  so `dzX` is permanently spent in the direction of travel.
- **the spring lag,** `v*(2/w + h)` — about 45px at a 380px/s walk on a 60fps
  handset — which pushes the player the OTHER way.

The visible shift is `leadX - dzX - lag`. 220 buys about 115px of it. And it
costs nothing at rest: the lead is driven by movement intent, so a standing
player has none and returns to Phase 1's neutral composition.

### `leadY: 0` IS STRUCTURAL, NOT LAZY

A NORTHWARD lead pushes the player DOWN the screen. At the southern wall the
framing clamp is the only thing holding them clear of the touch controls, and
45px of north lead there would put them at screen y 931 against a control edge
at 926 — the exact Phase 1 win the brief forbade trading. Zero means the south
guarantee is untouched BY CONSTRUCTION rather than defended by a margin, and
`smoke-camera` re-runs the south acceptance case in all four arenas with the
lead pinned hard east and hard west.

### THE LEAD IS INTENT, NOT VELOCITY

`Player.preUpdate` eases `body.velocity` toward `_moveTarget*` over an
acceleration ramp, so velocity is a LAGGED copy of what the player asked for —
leading off it would add the ramp's delay to the very lag this pass removes.
`_moveTarget*` is the stick's own request and is current on the frame the thumb
moves. Its magnitude carries the stick force, so a light touch gets a
proportionally smaller lead for free.

While dashing, the DASH's heading wins: a dash can be vault-locked up to 35
degrees off the stick, and a dash that outlives its input keeps its lead open
until it ends, which is what stops the camera snapping back on the frame the
dash finishes.

**One filter, two time constants, no reversal special case.** A hard reversal is
simply a large error against the attack constant, so the lead crosses neutral
and catches the new side on its own; only a stop switches to the slower release
constant. Measured: a reversal crosses neutral in 250ms and reaches 80% of the
new side in 350ms, symmetric in both directions.

### THE KNOWN COST, AND IT IS FOR THE HANDSET TO RULE ON

**Repeated short strafes move the camera 2.24x as far as the player moves.**
Composition stays correct (the player sits at screen x 360, dead neutral, with
360px ahead) and nothing oscillates — but during a strafe dance the world
travels further than the body does, and that is the direct price of a tighter
deadzone plus a lead. Sustained travel is 1.4-1.7x, which is what a lead
opening once over a long leg looks like and is not the same phenomenon.
`leadAttackMs` is the dial: raising it damps strafe slosh and costs reversal
snappiness.

### TRAPS THIS PASS LEFT BEHIND

- **A LATERAL RIG THAT WALKS INTO A WALL MEASURES THE CLAMP.** A 3s eastward leg
  from mid-room crosses 1140px and ends pressed against the wall, where the
  camera has stopped and composition is decided by the framing clamp. Arcade
  physics blocks the POSITION and leaves the VELOCITY, so those frames still
  read as "moving" and were being averaged in — they reported sustained west at
  screen x 366 (no lead at all) while the diagonals, which never reach a wall,
  reported 304 on the same build. Exclude frames within half a viewport of the
  bounds, and stage legs that fit.
- **A PARTIALLY RESTORED SLOW-MOTION THROTTLES THE WHOLE GAME.** `juice.js`
  writes `time.timeScale` and `physics.world.timeScale` (the arcade one DIVIDES)
  and tweens them back to 1. A rig sampling while one is mid-restore measures a
  throttled game. Kill the tweens, then set both to 1.
- **THE ARENA WAVE SPAWNER IS WHY A LONG RIG DEGRADES.** With waves running the
  page was down to ~12fps by the fourth station. `gs.arenaActive = false` in the
  quiet helper, not just an enemy purge. This is the real fix for the "stations
  late in a rig report nonsense" problem §12 worked around by reordering.
- **A DASH IN A ROOM WITH COVER IS A VAULT DASH.** `tryDash` retargets onto a
  cover spot within 300px and 35 degrees and shortens the dash to the travel
  time, clamped to a 100ms FLOOR — which at the harness's ~100ms frames falls
  cleanly between two samples. Three real dashes, zero frames caught, and a row
  that read as "the dash never fired", for two builds. Park
  `coverRegistry.spots` for a committed-dash measurement, and **print whether
  each cast took**: a refused call reads exactly like a failed one.
- **A DEADZONE MEANS THE PLAYER DOES NOT RETURN TO CENTRE.** When the lead
  closes, the ideal scroll moves back by the full lead but the target only has
  to be within `dzX` of it, so the player ends up to `dzX` off centre and the
  camera does not spend a pull to fix it — measured at exactly 60px. A check
  asserting a return to centre is asserting a camera that re-centres on its
  own, which is the opposite of what was approved.

### TESTS

`smoke-camera` gained the Phase 2A claims: `stiffnessX > stiffnessY`,
`stiffnessY` pinned at Phase 1's value, `dzX < dzDown`, `leadY === 0`,
`leadAim === 0`, bounds on `leadX` and both time constants, a matched pair
(the lead opens east AND west by a real amount, symmetrically, without shoving
the player toward the far edge; and it decays back inside the deadzone when
input stops), a bounded reversal time, and the south acceptance case re-run in
all four arenas under maximum lateral lead. A/B'd against Phase 1's X values:
every one of them fails on that build.

`tests/diag-camera-lateral.mjs` is the instrument and prints the table above;
it is written to be run on both builds by setting `leadX: 0`, `dzX: 120`,
`stiffnessX: 13.5`.

### WHAT WAS OPEN AT THE TIME — ALL OF IT IS NOW CLOSED BY THE FREEZE (`§16`)

- **The handset verdict on all of it.** Every number is a proposal.
- **`leadX` (220) is the value most likely to need adjustment**, with
  `leadAttackMs` (130) second if strafe slosh reads badly in the hand.
- **Phase 2B is NOT started**: aim-direction influence, and the case where the
  player's feet go one way while they fight another. Phase 3 is Vader interest
  weighting; Phase 4 is impact impulses and any discrete zoom. Vader, his moves,
  his AI, his telegraphs and all combat logic are untouched by this pass, as is
  every one of the four frozen arenas.

---

## 14. CAMERA PHASE 2B — ability intent, and who owns the frame

**HUMAN-APPROVED AND FROZEN 🔒 as part of the player-intent camera — `§16` is
the authoritative state and carries the final tuning. This section is how
Phase 2B got there: the reasoning behind its numbers and the traps it left
behind. It is HISTORY, and none of it is an invitation to tune.**

Phase 2A came back approved — *"lateral camera feels dynamic and bounded;
strafing right/left feels good; no jitter; when movement stops, the delayed
forward settle feels good and gives weight."* Every 2A number is frozen and this
pass changed none of them.

### THE AUTHORITATIVE VECTORS (the §1 audit)

| what | source of truth | who else reads it |
|---|---|---|
| Super preview | `player.superAiming` + `player.superAim` | `GameScene._drawAimCone` |
| Super commit | the `player-fire-super` event's angle | `firePlayerSuper` |
| Melee preview | `player.meleeAiming` + `player.meleeAim` | `GameScene._drawMeleeTelegraph` |
| Melee commit | the `player-melee-cast` event's `dir` | `performMeleeCast`, the lunge |
| Melee still executing | `player._meleeAnimT` | the pose chain |

**THE CAMERA READS EXACTLY THESE.** If the preview says the skill goes there,
the camera frames there. Deriving a bearing independently would let the two
disagree, and the one the player is looking at would be the one that was right.

**BOTH RELEASE PATHS CLEAR THEIR OWN PREVIEW FLAG BEFORE THE CAST** —
`releaseSuperAim` drops `superAiming` before `tryFireSuper`, `releaseMeleeAim`
drops `meleeAiming` before `tryMeleeCombo`. So the telegraph the camera was
framing is gone on the exact frame the body starts travelling along it. That is
the whole reason `commitAbility` exists.

### HOW IT PLUGS IN

`CameraDirector._solveAbility(delta, p)` produces a filtered authority `_abW`
(0..1) and a unit direction, and `_solveFocus` CROSSFADES:

```
focus = player
      + movementLead * (1 - w * (1 - abilityMoveKeep))
      + abilityDir   * abilityLead * w
```

Priority, not averaging: at full weight explicit commitment owns the frame
outright. Nothing in the motion solver changed — the focus/motion split has now
survived two passes adding entirely new interests.

A PREVIEW OUTRANKS A COMMIT (if a telegraph is armed you are aiming the next
cast). Super outranks melee only because they cannot both be armed — the two
abilities deliberately keep their aim on separate fields.

### THE TUNING

| key | value | why |
|---|---|---|
| `abilityLeadX` | 260 | above the movement lead's 220 — explicit intent is better information than locomotion |
| `abilityLeadY` | 150 | allowed here and not in the movement lead; restrained |
| `abilityAttackMs` | 90 | faster than locomotion's 130, still filtered |
| `abilityReleaseMs` | 220 | lets go more gently than it acquires |
| `abilitySuperHoldMs` | 320 | the committed hold past the cast |
| `abilityMeleeHoldMs` | 420 | melee puts the body in the space |
| `abilityMeleeTailMs` | 260 | the re-arm top-up while a swing is playing |
| `abilityMeleeMaxMs` | 1200 | ceiling on the re-arm — see the trap below |
| `abilityMoveKeep` | 0 | movement keeps none of the frame at full ability weight |

### THE SAFE-AREA RULE MOVED, AND THAT IS THE STRUCTURAL RESULT

Phase 2A kept the player clear of the touch controls by refusing a vertical
movement lead at all (`leadY: 0`). Correct, but it defends the rule ONE INPUT AT
A TIME, and ability intent genuinely needs vertical authority. `_clampSafeArea`
now guards the FINAL target: whatever the composition asked for, the player may
not be composed below the safe area.

- Only a FLOOR on the target, never a lift — a lift would be re-centring the
  player, which is precisely what the deadzone exists to avoid.
- `_clampTarget` (the framing rect) still runs after it and still wins, because
  framing is what bounds how far past the room the camera may look. At a
  southern wall the two agree by construction: `padSouth` is derived from this
  very number.
- `leadY` stays 0 regardless. It is not needed and Phase 2A is frozen.

### MEASURED (`tests/diag-camera-ability.mjs`)

`aheadIn(dir)` is viewport pixels between the player and the frame edge along a
bearing. Neutral standing: 360 east/west.

| case | before | with ability intent |
|---|---|---|
| Super aimed east / west | 360 | **560** (+200) |
| Super aimed north | 526 | 576 |
| Super aimed south | 670 | 740 |
| **moving west, aiming east** | **200** | **560** |
| **moving east, aiming west** | **200** | **560** |

Continuity, melee east: preview 560 → **at the cast still 560, weight 1.00, with
the preview flag already false** → 560 at +160ms → decaying by +1.1s → settled
at 420, which is the Phase 2A composition (the 60px deadzone residual). A
cancelled preview retains zero committed hold and decays to the same place.

**South safety, all four arenas, every bearing including north: screen y 886
against a control edge at 926 — identical to Phase 2A.**

### TRAPS THIS PASS LEFT BEHIND

- **A HOLD THAT RE-ARMS FROM SOMEONE ELSE'S CLOCK NEEDS A CEILING.** The melee
  lead tops itself up while `_meleeAnimT > 0` so a three-cast chain reads as one
  commitment. That clock is decremented in `Player.preUpdate`; anything that
  stops it running leaves it frozen above zero and the ability lead holds the
  frame for ever. The rig measured exactly that — full weight three seconds
  after the cast — because it stepped the director without the player.
  `abilityMeleeMaxMs` bounds one cast; each new cast resets it.
- **A RIG THAT STEPS ONE SYSTEM MEASURES A STATE THAT CANNOT OCCUR.** The same
  bug, from the other side: freezing `_meleeAnimT` and `_comboWindowMs` also
  leaked combo state into the next case, which then reported a REFUSED cast as
  though it were a measurement. Tick the player's clocks, reset the combo
  between cases, and print the gate that refused.
- **BACKTICKS IN A COMMENT INSIDE A TEMPLATE LITERAL CLOSE THE STRING.** These
  rigs build their page scripts as template literals; a comment mentioning
  `` `tryMeleeCombo` `` is a syntax error at module load. Cost one run.
- **A GUARD TESTED WHERE SOMETHING ELSE ALREADY DECIDES IS DECORATION.** The
  first safe-area check stood at a southern WALL — where the framing clamp pins
  the player anyway — and passed with `_clampSafeArea` deleted. It had to move
  to open floor in the room's southern half, far enough from the northern
  framing edge that nothing else catches an extreme north lead first: with the
  guard removed the player reaches screen y 1234, with it 886.
- **`CameraDirector.cfg` EXISTS BECAUSE A RIG CANNOT REACH THE LIVE CONFIG.** An
  `import('/src/config.js')` inside `page.evaluate` returns a SECOND module
  instance whose values the running camera never reads (§12's trap). Mutating
  tuning at runtime goes through `director.cfg`.

### VALIDATION

`smoke-camera` gained the Phase 2B claims: config relationships (ability lead
outweighs movement, vertical restrained, attack faster than locomotion but not
instant, release slower than attack, `moveKeep` genuinely secondary, melee
ceiling above the hold); ability intent inert with nothing armed; a preview
beating an opposing movement lead; execution retaining the committed direction
with the preview flag already false and no jump at the cast; a cancel retaining
nothing; both endings settling back into the Phase 2A composition; the
safe-area guard in open floor at the shipped lead and at an absurd one; and the
south stations now also armed with an ability aiming north.

Each was A/B'd against the build without the feature — disabling the ability
lead, removing the commit snapshot, and removing the safe-area guard each fail a
specific check with the exact number the bug produces.

### WHAT WAS OPEN AT THE TIME — ALL OF IT IS NOW CLOSED BY THE FREEZE (`§16`)

- **The handset verdict.** Every number is a proposal.
- **`abilityLeadX` (260) and `abilityMeleeHoldMs` (420)** are the two most
  likely to want adjustment — the first is how much the frame swings on a
  preview, the second is how long it stays committed after the swing.
- **`abilityMoveKeep` is 0**, so a Super aimed east while sprinting west shows
  no trace of the sprint. That is the unambiguous version of the priority rule
  and the one a handset can judge; if it reads as losing the sense of travel,
  the dial is there.
- **Phase 2C (ordinary weapon aim) is NOT started** and is a different problem:
  normal aim is active almost constantly and needs its own tuning against camera
  wander during micro-adjustments. **Phase 3 (Vader interest weighting) is NOT
  started.** Vader, his moves, his AI, his telegraphs and all combat logic are
  untouched by this pass, as is every one of the four frozen arenas.

---

## 15. CAMERA PHASE 2C — where the fight is, not where the nearest enemy is

**HUMAN-APPROVED AND FROZEN 🔒 as part of the player-intent camera — `§16` is
the authoritative state and carries the final tuning. This section is how
Phase 2C got there: the reasoning behind its numbers and the traps it left
behind. It is HISTORY, and none of it is an invitation to tune.**

Phases 2A and 2B came back approved — *"walking, rushing, strafing, Super aiming
and melee preview/execution all feel very good."* Nothing in them was retuned.

### THE PROBLEM, AND THE TRAP INSIDE IT

CRIX's ordinary loop is not "hold an aim stick on one target". The player taps
fire and the shot auto-aims at whatever is closest, so during a real fight the
body is dodging WEST while the shooting happens EAST — and the camera understood
the feet and not the fight.

The obvious fix is the wrong one. **Auto-aim can switch targets between
consecutive shots**, so following the resolved bearing would swing the frame
east -> northwest -> southeast on target selection the player never sees and
never asked for. That is a lock-on camera in disguise.

### THE SIGNAL (the §1 audit)

| what | source of truth |
|---|---|
| ordinary shot committed | `player-fire` (pistol) and `player-fire-rifle` (each burst bolt) |
| resolved direction | the `dir` those events carry, from `tryFire` |
| auto-aim resolution | `Player._autoAimAngle()` -> `scene.findNearestEnemy` |
| mobile vs Spacebar | both reach `tryFire(resolvedDir)`; **the device is gone by then** |
| manual ordinary aim | yes — `releaseAim(vec)` above 0.05 force uses the stick, and resolves into the same `dir` |

**NOTHING in `_solveAim` consults an enemy, a position, a distance or a target
id.** The cluster is deliberately excluded: a lobbed munition is one throw, not
sustained ranged fire, and weighting it like a stream of bolts would let a single
grenade compose the room.

### THE ACCUMULATOR

Three scratch numbers, no history array, nothing allocated per shot:

```
per frame:  fv *= exp(-dt / aimMemoryMs)            // fvX, fvY, fvW
per shot:   fvX += cos(dir); fvY += sin(dir); fvW += 1

activity    = min(1, fvW / aimShotsForFull)
contribution = (fvX, fvY) / fvW * activity          // length IS confidence
```

**THE CONTRIBUTION IS THE VECTOR, NEVER A NORMALISED DIRECTION.** Under
alternating fire the sum passes through zero, and a bearing there is arbitrary
and spins — the exact ping-pong this is built to prevent. Dividing by the weight
total gives a vector whose direction is meaningless precisely when its length is
zero, which needs no special case.

### THE TUNING, AND WHY THE FIRST BUILD WAS WRONG

| key | value | why |
|---|---|---|
| `aimMemoryMs` | 700 | the pistol is a 120ms cooldown, 3 rounds, a 520ms reload — sustained fire is a shot every ~180ms |
| `aimShotsForFull` | 3 | see below |
| `aimLeadX` | 200 | below `abilityLeadX` (260): ordinary fire is continuous, a preview is a one-off statement |
| `aimLeadY` | 120 | restrained; `_clampSafeArea` remains the authority |
| `aimMoveKeep` | 0.25 | movement SURVIVES ordinary fire — the deliberate difference from `abilityMoveKeep` 0 |
| `leadCombinedMax` | 260 | implicit signals never out-frame an explicit one |

**TUNE THE MEMORY AGAINST THE CADENCE, NEVER IN THEORY.** At the real fire rate
the accumulator SETTLES near 3.4 rather than climbing, so a divisor of 4 capped
live confidence at 0.68 — and at that operating point the movement residue still
cancelled the combat lead outright: measured, a player retreating west while
firing east came out with a net lead of **-13px**, the 50/50 neutral the brief
specifically forbids. Divisor 3 fixes it while keeping an isolated shot at a
third of the lead, which is inside the deadzone and moves nothing.

### MEASURED (`tests/diag-camera-aim.mjs`)

Viewport pixels east of the player. Neutral standing is 360.

| case | result |
|---|---|
| A one isolated shot | **365** — five pixels, inside the deadzone |
| B six taps east | confidence 0.26 → 0.91, **500** |
| **C retreating west while firing east** | **201 → 445** |
| D running east while firing east | 519 → **555** (reinforcement adds 36, not a stack) |
| E alternating east/west ×8 | confidence 0.13, player moves **1px** total |
| F east ×5 then west ×6 | crosses neutral by the 2nd west shot, reaches -0.66 by the 6th |
| G surrounded, 8 bearings | confidence 0.06, frame stays centred |
| H stop firing | 0.91 → 0.45 → 0.22 → 0.11 → 0.05 at +0.5/1.0/1.5/2.0s |
| I ability aimed west against east fire | 220 → 523; on release, no step above 29px |
| J south wall, sustained fire south | screen y 886 in all four arenas |

C is the pass. **At zero confidence the arithmetic is identical to Phase 2A**, so
the approved movement feel returns exactly — not approximately.

### THE PRIORITY STACK IS NOW COMPLETE

```
explicit ability  (Super cone / melee telegraph)   crossfades over everything
ordinary combat   (recent resolved shot directions) blends with, and beats, movement
movement          (Phase 2A intent lead)            the baseline
                  -> combined ceiling -> deadzone -> safe area -> framing rect -> spring
```

### TRAPS THIS PASS LEFT BEHIND

- **AN ACCUMULATOR SETTLES; IT DOES NOT CLIMB.** Any "N events for full
  confidence" divisor has to be read against the steady state the real event
  rate produces, not against the count you imagine. Here that was 3.4, and
  picking 4 quietly made the whole feature cancel out.
- **A NORMALISED DIRECTION IS A SINGULARITY WHERE THE EVIDENCE CANCELS.** The
  one place the design most needs to be calm — alternating targets — is exactly
  where normalising divides by nearly zero.
- **A CANCELLATION CHECK PASSES ON A CAMERA THAT NEVER MOVES.** "Alternating
  fire must not swing the frame" is satisfied by a broken feature that does
  nothing at all. It is only meaningful next to "six consistent shots must open
  the view", and both are asserted together.

### VALIDATION

`smoke-camera` gained the Phase 2C claims: the config relationships (weaker than
an ability, vertical restrained, movement genuinely surviving, combined ceiling
at or under the ability lead, memory in a sane band); inert with no shots fired;
one shot weak and moving the frame under 24px; six consistent shots more than
doubling it and opening real view, but not as hard as an explicit preview;
alternating fire cancelling AND not swinging the frame; expiry after two
seconds; an ability still winning with no snap on release; and the safe area
under sustained north fire at the shipped lead and at an absurd one.

A/B'd three ways — the lead disabled, the accumulator replaced by "follow the
latest shot" (which reproduces the lock-on bug: a **218px** swing across eight
alternating shots), and the memory made permanent. Each fails specific checks
with the exact number the bug produces.

### WHAT WAS OPEN AT THE TIME — ALL OF IT IS NOW CLOSED BY THE FREEZE (`§16`)

- **The handset verdict.** Every number is a proposal.
- **`aimMoveKeep` (0.25) is the value most likely to need adjustment** — it is
  the one that decides whether a dodge still has weight while you shoot the
  other way. `aimMemoryMs` behaved well against the real cadence and
  `aimLeadX` is bounded on both sides by checks.
- **PHASE 3 (Vader / combat-interest framing) IS NOT STARTED** and should begin
  in a fresh session. Vader, his moves, his AI, his telegraphs and all combat
  logic are untouched by this pass, as is every one of the four frozen arenas.

---

## 16. THE PLAYER-INTENT CAMERA — CLOSED AND FROZEN 🔒

**Human-approved on `631dddc` after a full handset gameplay test.** Phases 1,
2A, 2B and 2C are one frozen system. `§12`-`§15` are how each got there; THIS
section is the authoritative state, and it is the only one a fresh session needs
to read before Phase 3.

### THE VERDICT

Traversal smooth and dynamic; the lateral movement lead excellent; strafing
bounded to the player rather than floaty; the weighted delayed settle on
stopping approved; no meaningful jitter; rush/dash good; Super aim framing good;
melee preview and execution framing good; ordinary auto-fire combat intent
natural; **repeated auto-aim target switching not perceptibly steering the
camera**; **dodging one direction while shooting the other works especially
well**; visibility of the fight improved without the camera becoming another
control stick; mobile south-safe framing comfortable; and movement, ordinary
fire, Super, melee and rest reading as ONE continuous camera rather than
separate modes.

### THE INTENT HIERARCHY, WHICH IS THE THING TO UNDERSTAND FIRST

```
  EXPLICIT ABILITY      Super cone / melee telegraph, and the committed
  (highest)             direction held through the action.
                        CROSSFADES over everything below it.
        v
  ORDINARY COMBAT       Where recent resolved shots say the fight is.
                        BEATS movement, but keeps a movement residue.
        v
  MOVEMENT              Phase 2A intent lead. The baseline.
        v
  -------------------------------------------------------------
  combined lead ceiling  ->  deadzone  ->  safe-area clamp
                         ->  framing rect  ->  spring
```

**THE MOTION SOLVER IS NOT ONE OF THESE INTENTS.** Composition decides where the
camera WANTS to be; the spring decides how it travels there and knows nothing
about what it is chasing. Three passes added entirely new interests and
`_spring` never changed a line — that separation is the reason Phase 3 is
tractable at all.

In code the order inside `CameraDirector._solveFocus` is: movement lead and
combat intent blend first (`aimMoveKeep`), that pair is clamped by
`leadCombinedMax`, and the ability lead crossfades over the result
(`abilityMoveKeep`). Then `_solveTarget` applies the deadzone,
`_clampSafeArea` refuses anything that would put the player below the mobile
safe area, `_clampTarget` applies the framing rect, and `_solveMotion` runs the
spring.

### THE FROZEN TUNING — every value in `CAMERA`, `src/config.js`

| key | value | phase |
|---|---|---|
| `anchorX` / `anchorY` | 0.50 / **0.44** | 1 |
| `dzX` | **60** | 2A |
| `dzUp` / `dzDown` | 100 / 80 | 1 |
| `stiffnessX` / `stiffnessY` | **19.5 / 13.5** | 2A / 1 |
| `maxLag` | 190 | 1 |
| `padNorth` / `padSide` | 100 / 120 | 1 |
| `southClearance` | 40 | 1 |
| `padSouthMin` / `padSouthMax` | 140 / 400 (derives 372) | 1 |
| `leadX` / `leadY` | **220 / 0** | 2A |
| `leadAttackMs` / `leadReleaseMs` | 130 / 260 | 2A |
| `leadDashMult` | 1.35 | 2A |
| `abilityLeadX` / `abilityLeadY` | **260 / 150** | 2B |
| `abilityAttackMs` / `abilityReleaseMs` | **90 / 220** | 2B |
| `abilitySuperHoldMs` | **320** | 2B |
| `abilityMeleeHoldMs` / `abilityMeleeTailMs` | **420 / 260** | 2B |
| `abilityMeleeMaxMs` | **1200** | 2B |
| `abilityMoveKeep` | **0** | 2B |
| `aimMemoryMs` | **700** | 2C |
| `aimShotsForFull` | **3** | 2C |
| `aimLeadX` / `aimLeadY` | **200 / 120** | 2C |
| `aimMoveKeep` | **0.25** | 2C |
| `leadCombinedMax` | **260** | 2C |
| `zoomBreathe` | **0** — fixed zoom | 1 |
| `debug` | false (`?camdbg=1` / DEBUG -> CAM DBG) | 1 |

**`abilityMoveKeep: 0` against `aimMoveKeep: 0.25` is the load-bearing
asymmetry**: explicit commitment may own the frame outright, ordinary shooting
may not, because the player is usually dodging while they do it.

### WHAT THE FREEZE COVERS

Phase 1 — the mobile-safe viewport, framing overscan decoupled from collision
bounds, the derived south padding, the above-centre anchor, the deadzone
architecture, the two-solver split, fixed zoom, and the removal of the
continuous zoom breathe.
Phase 2A — the lateral movement-intent lead, the X/Y asymmetry, the weighted
stop and settle, and `leadY: 0`.
Phase 2B — ability intent from the telegraphs' own vectors, preview framing,
committed-direction continuity through the cast for both Super and melee, and
the safe-area clamp moving onto the final target.
Phase 2C — ordinary combat intent from recent RESOLVED SHOT DIRECTIONS, the
directional accumulator that filters auto-aim target switching, and the blend
that keeps movement present underneath it.

### WHERE THE INSTRUMENTS ARE

| file | what it answers |
|---|---|
| `tests/smoke-camera.mjs` (in `run-all`) | every structural claim, all four phases |
| `tests/diag-camera-baseline.mjs` | the station audit — walls and corners, all four arenas |
| `tests/diag-camera-motion.mjs` | jitter, oscillation, lag, settle, room transitions |
| `tests/diag-camera-lateral.mjs` | world visible ahead during travel |
| `tests/diag-camera-ability.mjs` | Super/melee preview, cast continuity, cancel, priority |
| `tests/diag-camera-aim.mjs` | the combat-intent signal across ten real combat cases |
| `tests/diag-camera-boss.mjs` | Phase 3A — thirteen boss stations, each A/B'd against the frozen camera |
| `docs/evidence/camera-phase1/`, `-phase2a/`, `-phase2b/`, `-phase2c/` | overlay frames |

---

## 17. PHASE 3 — THE ORIGINAL BRIEF. **SUPERSEDED BY §18.**

*Kept for the reasoning behind the boundary. What was actually built, and what
it measured, is `§18`.*

### THE BOUNDARY

Phase 3 is **not another general camera pass.** The camera already knows where
the player is, where they are moving, where ordinary combat is happening, where
they are aiming a Super, and where a melee is about to carry their body. The one
missing question is:

> How much should the camera care about a uniquely important EXTERNAL threat —
> Vader — without fighting the approved player-intent composition?

So it adds an external-interest layer, **conservatively**, on top of a frozen
system. **THE FROZEN PLAYER CAMERA MAY NOT BE RETUNED TO MAKE VADER INTEGRATION
EASIER.** Phase 3 adapts to the camera, not the other way round.

### THE ONE PRINCIPLE TO CARRY

> **Vader is an external interest SIGNAL, not the new owner of the camera.**

### OPEN DESIGN QUESTIONS — these are questions, not decisions

- Vader must not become a hard camera target.
- Do NOT simply midpoint the player and Vader.
- Do NOT create lock-on behaviour the game does not otherwise have. (Phase 2C
  refused exactly this for ordinary enemies; the same instinct applies here, and
  its accumulator is a worked example of how to avoid it.)
- Offscreen Vader awareness may be useful.
- Boss interest should probably be bounded.
- Explicit player ability intent should probably outrank Vader, at least
  temporarily.
- Ordinary combat aimed at Vader may already align with Vader interest on its
  own — check before adding anything.
- **Movement AWAY from Vader while fighting him is an intentional conflict** and
  is the case Phase 3 has to resolve.
- Vader's attack state may eventually justify contextual weighting, but only if
  evidence supports it.
- FORCE PULL may deserve relationship-aware framing.
- SABER THROW may deserve lane awareness.
- Afterimages must not individually drag the camera.
- Large numbers of minions must not masquerade as boss interest.
- No continuous dynamic zoom unless handset evidence later justifies it.
- The mobile safe-area guarantee is preserved regardless — `_clampSafeArea`
  already guards the FINAL target, so a new interest inherits that protection
  without restating it.

---

## 18. CAMERA PHASE 3A — VADER AWARENESS. **SUPERSEDED — rejected as too weak, see §19.**

Built on `claude/vader-threat-awareness-jv6kns` against the frozen §16 camera.
**NOT ONE FROZEN VALUE MOVED.** The `CAMERA` block gained ten new keys and lost
none; `_solveLead`, `_solveAim`, `_solveAbility`, `_solveTarget`,
`_clampSafeArea`, `_clampTarget`, `_spring` and `_solveMotion` are byte-for-byte
what the handset approved. **This build was REJECTED as too weak — `§19` is
what replaced it.** Kept for the diagnosis, not as the state.

### THE ONE IDEA

**It solves COMPOSITION NEED, not the relationship.** There is no midpoint, no
direction-to-Vader lead and no distance term driving strength — every one of
those is a lock-on camera with a bound on it, and Phase 2C already refused that
shape for ordinary enemies. `CameraDirector._solveBoss` asks exactly one
question:

> Given the frame the APPROVED PLAYER CAMERA is about to compose, where does
> Vader land in it?

Inside a comfort inset he contributes **exactly zero** — however close, however
dangerous, whatever he is winding up. Only the OVERFLOW past that inset is
bought back, and only along the axis that overflowed. That is what makes it a
guardrail rather than a tether: *if he is already visible, the camera is left
alone.*

### THE STACK NOW

```
  EXPLICIT ABILITY  ─┐
  ORDINARY COMBAT    ├─ the frozen player hierarchy, untouched
  MOVEMENT          ─┘
        v
  + BOUNDED BOSS INTEREST   solved AGAINST that composition, added ON TOP of
                            it, with its own cap. Never inside the player
                            hierarchy: an external signal that could displace
                            an approved player lead would be retuning the
                            frozen camera by proxy.
        v
  deadzone -> safe-area clamp -> framing rect -> spring   (all unchanged)
```

### THE ANTI-OSCILLATION GUARANTEE, AND IT IS STRUCTURAL

The need is measured against the PLAYER-INTENT FOCUS, not the achieved frame.
That focus is a pure function of the player's own state, so **the boss term is
never an input to its own strength**: pulling the frame east cannot reduce the
need that asked for it, and there is no loop to hunt. A version measuring Vader
against `cam.scrollX` would breathe at the spring's own frequency for the whole
fight. Do not "improve" it that way.

### WHAT IT REFUSES TO KNOW

`scene.boss` and nothing else. No enemy list, no distance search, no move ids,
no hp, not the thrown saber, the caught super or the returned orb. Afterimages
are ordinary `Enemy` clones and minions are enemies, so **"a clone must not tug
the camera" holds by construction**, not by an exclusion list that could drift.

The one thing it asks a move is whether the actor's position still means
anything — see the VANISH correction below.

### THE VANISH CORRECTION — three intervals, not one

The first build gated on a whole-move `teleports: true` flag and suppressed boss
interest for the ENTIRE 620ms wind-up. Measured, that is wrong for ~520ms of it:

| interval | what he is | framable |
|---|---|---|
| 0 → `departMs` (260ms) | winding up **visibly, on his real spot** | **YES** — ordinary bounded interest, measured holding 120px at full need |
| `departMs` → ACT (620ms) | departed; the sprite is a place he is not | **no** — need exactly 0 |
| …including the last ~300ms | `Boss.preUpdate` has restored alpha to **1.0** on the old spot | **no** — the alpha is not an authority |
| ACT onward | committed to the new position | **YES** from the first frame |

**THE MOVE OWNS THE BOUNDARY, NOT THE CAMERA.** `handle.bodyAuthoritative` is
published by the beat that knows — false when the departure timer fires, true
on the frame he commits — on the move's OWN cancellable clock, so an interrupted
VANISH takes the claim down with it. `_bossFramable` reads that and nothing
else; **absent means authoritative**, so no other move has to know the field
exists, and there is no VANISH millisecond anywhere in `CameraDirector`. The
one number, `departMs: 260`, drives the departure fade as well, so the visual
and the semantic cannot drift apart. `teleports: true` is GONE — an unread flag
the notes describe as the gate is worse than no flag.

Two things this deliberately does not do: it does not read sprite alpha (which
lies for ~300ms), and it does not touch Vader's alpha behaviour, which is
approved and outside this pass. And a handle that is `cancelled` or `done` is
ignored, because `MoveScript.cancel()` does not clear `_activeMove` and a stale
`false` would leave the boss unframable for the rest of the room.

Measured after the correction, lead path across the whole cast:
`120 120 … 120 113 96 74 53 35 28 19 12 8 5` — flat through the visible wind-up,
then a smooth monotonic release. No step at any of the three transitions.

### THE TUNING

| key | value | what it decides |
|---|---|---|
| `bossMarginX` / `bossMarginY` | 90 / 90 | the comfort inset; inside it he asks for nothing. Vertically measured against the GAMEPLAY-SAFE band, not the viewport — a Vader behind the joysticks is not visible |
| `bossNeedRamp` | 240 | how far past the inset until the interest saturates. A ramp, never a visible/offscreen boolean |
| `bossLeadX` / `bossLeadY` | 120 / 90 | the per-axis contribution at full need |
| **`bossLeadMax`** | **130** | **the hard cap on the filtered vector. THE HANDSET DIAL.** Below `leadX` 220, `aimLeadX` 200 and `abilityLeadX` 260 — the smallest voice in the composition |
| `bossFarStart` / `bossFarEnd` | 1100 / 1700 | distance fade; 130px of pan cannot recover a Vader most of a room away |
| `bossAttackMs` / `bossReleaseMs` | 320 / 520 | the calmest filter in the file — slower than locomotion (130) and far slower than an explicit preview (90), because nobody asked for this signal |
| `bossAbilityKeep` | 0 | an armed Super or melee suppresses him outright |

### WHAT WAS MEASURED — `tests/diag-camera-boss.mjs`

Thirteen stations, each run twice through the game's own live tuning object
(`bossLeadMax = 0` reproduces the frozen camera exactly), in detention.

| case | result |
|---|---|
| A Vader comfortably visible, 220px east | need **0**, contribution **0px**, frame identical |
| B east edge, moving west | +120px east, player moved 95px; the 220px movement lead intact |
| C west edge, moving east | −120px, 95px — symmetric |
| D retreat west while firing east at him | need only **0.35**: combat intent already framed him, boss added 43px |
| E firing west at a minion, Vader east | 120px, bounded; the westward combat sector still owns the frame |
| F Super aimed west, Vader east | **1px**. Explicit commitment wins outright |
| G melee committed west | 26px under the live commit against 80px after it released |
| H offscreen east, 760px out | 120px — under the 130 cap |
| I he walks back into frame | largest single-step scroll move **0.4px**. No snap |
| J VANISH | three intervals: visible wind-up framable 11/11 holding 120px at full need; departed 0/4 with need 0; restored-alpha-while-absent 0/4; committed 6/6, first frame true |
| K six afterimages, real Vader dead | contribution **0**, scroll unchanged to the pixel |
| L open floor south, Vader 620px NORTH | player rests at screen y **610** (the vertical term sits inside `dzUp` and recomposes nothing); at an absurd 689px lead the safe-area guard pins them at **886** against a control edge at 926 |
| M live fight, nothing silenced | scroll reversals 9 → **7** with the layer on. No new oscillation |

### THE FOUR QUESTIONS

**A. Does awareness improve without ownership?** On the instruments, yes. He is
recovered by up to 120px exactly when the player camera was losing him and by
literally zero when it was not — the strongest evidence being D, where combat
intent had already framed him and the layer barely engaged.

**B. When player intent conflicts, who wins?** Explicit commitment, completely
(F: 1px, G: 26px against 80px) — the player chose to look away and the camera
may not overrule it. Ordinary combat and movement BLEND with him rather than
losing, because the boss term is additive and small: in B a 220px westward
movement lead survives a full-strength boss request intact.

**C. Is generic enough, or is 3B justified?** No evidence for 3B yet. FORCE
PULL, SABER THROW, CHARGE and SLAM all keep him at a range where generic need
already engages, and every attack-specific weight would be a second author for
`want`. Revisit only if handset play names a specific move that reads badly.

**D. The likely handset dial.** **`bossLeadMax`.** 130px is a deliberate
minority share of a 220px movement lead; if the human says "I still lose him",
raise it before touching `bossMarginX`, and never answer it by touching a frozen
value.

### GUARDS ADDED

`smoke-camera` carries the config hierarchy (the external signal is the smallest
lead and the slowest filter) plus eight behavioural claims, each a MATCHED PAIR:
inert with no boss; silent on a comfortably visible one **next to** engaging on
an edge-bound one; bounded at an absurd separation; suppressed by an armed Super
**and** returning after it; zero from six afterimages **next to** a live lead
before they spawned; and the south guarantee at the configured lead **and**
under an absurd one.

The VANISH check proves five things separately (A: the visible wind-up still
produces bounded interest; B: the departed interval produces zero; C: the
restored-alpha old-position interval does not reacquire — and that the interval
was actually observed, or C is vacuous; D: the committed position is
authoritative from its first frame; E: no transition moves the boss lead further
than its own filter permits). Three instrument lessons came out of building it,
and `tests/README.md` carries them: a SAMPLE COUNT is a frame-rate reading here
(the same wind-up measured 3.8s cold and four frames warm); a px-per-frame "no
pop" threshold is a frame-rate meter, so the bound is
`bossLeadMax * (1 - exp(-dt/bossAttackMs))`; and the boss walks at the player
during any acquisition window, which quietly turns the station into one where
composition does not need him.

**The A/B that proves it discriminates**: with the pre-correction sources and
this test, `smoke-camera` fails with *"Vader was unframable in 4/4 frames of the
VISIBLE VANISH wind-up — a whole-move gate is suppressing awareness of an attack
that has not teleported yet."*

---

## 19. CAMERA PHASE 3A.1 — the Vader relationship guardrail. **HUMAN-APPROVED / FROZEN 🔒**

**Handset verdict on 3A: smooth, harmless to the player camera, and TOO WEAK.**
Ordinary left/right movement could shed Vader almost for free; the layer read as
an occasional edge correction rather than a second weight. 3A.1 answers exactly
that and changes nothing else. **APPROVED on handset and FROZEN** — see `§21`.

### THE DIAGNOSIS, IN THE REAL GEOMETRY

3A's law was `clamp(overflow / 240, ±1) × 120`. On a 720px frame with the
player anchored at 360:

| station | Vader's screen x | deficit | 3A correction | result |
|---|---|---|---|---|
| 300px east, standing | 660 | 30 | **15px** | on screen, but imperceptible |
| 300px east, running west | 880 | 250 | 120 (capped) | **offscreen by 40px** |
| 350px east, running west | 930 | 300 | 120 (capped) | **offscreen by 90px** |

It **saturated at 240px of overflow**, so a 250px deficit and a 1000px deficit
got the identical 120px reply — against a movement lead of 220. **Raising
`bossLeadMax` alone could never have fixed it: the old law stopped responding
long before a bigger cap would have been reached.**

### THE CORRECTION — a deficit-answering law with two boundaries

`CameraDirector._band` answers a bounded fraction of the ACTUAL deficit, pushed
through a `tanh`, from two boundaries per axis:

- **comfort** (`bossMarginX` 150 / `bossMarginY` 130) — a gentle weight that
  starts EARLY, so he matters before he is nearly lost;
- **guard** (`bossGuardMargin` 20) — near the frame edge, where he is genuinely
  going, carrying the larger share of the budget.

Same function, same measurement, one continuous curve, no threshold pop. The
anti-oscillation guarantee is untouched: the deficit is still measured against
the PLAYER-INTENT focus, so the correction is never an input to its own
strength.

**`bossPreserve` (0.5) is what keeps it elastic.** `tanh` bounds the correction
by `bossPreserve × deficit`, so the layer can never close more than half the
gap however large the budget — it leans against losing him, it cannot pin him
to a screen coordinate. That is the structural difference from a soft lock-on.

### THE TUNING

| key | 3A | 3A.1 | why |
|---|---|---|---|
| `bossMarginX` / `bossMarginY` | 90 / 90 | **150 / 130** | weight begins earlier |
| `bossGuardMargin` | — | **20** | new: where preservation gets serious |
| `bossNeedRamp` | 240 | **removed** | the saturating ramp was the bug |
| `bossPreserve` | — | **0.5** | new: elasticity, and the hard bound on the whole layer |
| `bossSoftShare` | — | **0.45** | new: budget split between the two terms |
| `bossLeadX` / `bossLeadY` | 120 / 90 | **220 / 140** | **the handset dial** |
| `bossLeadMax` | 130 | **240** | ≤ `abilityLeadX` (260) still holds |
| `bossAttackMs` / `bossReleaseMs` | 320 / 520 | **240 / 460** | still the slowest in the composition |
| `bossFarStart` / `bossFarEnd` | 1100 / 1700 | unchanged | no compass tether |
| `bossAbilityKeep` | 0 | unchanged | explicit commitment still wins outright |

### WHAT WAS MEASURED — A/B against the deployed 3A build

| case | Phase 3A | Phase 3A.1 |
|---|---|---|
| **strafe reversal, Vader 300px east** (the handset failure) | offscreen in **71 of 359 frames**, lead 26-95px | **0 of 359**, worst screen x 692, lead 37-144px |
| slightly offscreen (420px east), standing | recovered 75px, 45px still off | recovered **116px**, 4px still off |
| deficit response, 520px vs 700px separation | **120 → 120** (saturated) | 167 → 207 |
| running west, Vader 300px east | Vader at screen x **743 (off frame)** | on screen, and the player still moves 95px on screen against resting |
| comfortably visible (160px) | 0px | **0px** — unchanged |
| Super aimed away | 1px | **1px** — unchanged |
| melee under commit | 26px | 37px, against 129px after release |
| VANISH three intervals | correct | **correct, unchanged** |
| afterimages, real Vader dead | 0px | **0px** |
| south safe area, absurd lead | pinned at 886 vs control edge 926 | **pinned at 886** |
| static inputs, does it ring? | — | **0 reversals, 0.00-0.01px spread** |

### THE FOUR QUESTIONS

**A. Is the handset complaint solved?** On the instruments, yes, and in the case
the human named: a strafing player with Vader on one side lost him 20% of the
time under 3A and never loses him under 3A.1.

**B. Gravity without ownership?** He is silent inside 210px of separation, never
exceeds 240px of correction, cannot close more than half of any deficit, and is
suppressed outright by an armed ability. Movement keeps real weight — running
west still moves the player 95px across the screen.

**C. Did it need relationship preservation rather than a bigger cap?** **Yes,
and this is the load-bearing finding.** The old law stopped responding past
240px of overflow; a larger `bossLeadMax` would never have been reached. The
A/B prints it as `120 → 120` where 3A.1 gives `167 → 207`.

**D. The likely handset dial.** **`bossLeadX`** (220). If he still feels light,
raise it before touching a boundary; if the camera feels like it resists the
stick, lower it. `bossPreserve` is the second dial and changes the character
rather than the amount.

### GUARDS

`smoke-camera` gained three behavioural claims that all fail on the deployed 3A
build: the law must keep responding past the old saturation point; running away
from Vader must not put him off the frame; and — the necessary other half —
holding a direction must still move the player across the screen, or the camera
is resisting the stick. `diag-camera-boss` gained the strafe-reversal station,
a slightly-offscreen station and station N, which is the oscillation question
asked where it can be answered.

---

## 20. CAMERA PHASE 3A.2 — the passive Vader gaze. **HUMAN-APPROVED / FROZEN 🔒**

**Closed on handset play**: *"when walking plainly, the camera now subtly
acknowledges Vader like a soft enemy/boss lock, without becoming Vader's
camera."* All six intended transitions passed. `§21` is the final state.

**Phase 3A.1 is HUMAN-APPROVED and FROZEN 🔒** — *"Vader feels anchored in the
fight now, but my movement camera still feels like mine."* Strafing dynamic,
Vader not cheaply lost at edges, shooting elsewhere does not erase the
relationship, Super/melee authoritative, VANISH clean, no lock-on, no jitter.
Nothing in `§19` reopens.

The remaining finding was narrower: **during quiet moments — plain walking, no
firing, no ability — the frame still read as free traversal.** The guardrail
correctly said *do not lose Vader*; it did not yet say *Vader is the subject of
this encounter*.

### WHY IT WAS INVISIBLE, WHICH IS NOT WHAT I EXPECTED

Standing at a 300px separation the approved guardrail asks for **42px** — and
`dzX` is **60**. The deadzone swallowed it whole: measured on 3A.1, the resting
player sits at screen x **360.0**, dead centre, with a live 42px correction
behind it. The quiet correction was real and landed as *nothing at all*. Same
family as the movement lead's `leadX - dzX - lag`, and it means **any boss term
below `dzX` is invisible by construction.**

### THE ADDITION — a second, separate term

`_bgX/_bgY`: a small bounded bias along the player→Vader direction. **It is the
one place a direction-to-Vader lead is allowed**, and only because four gates
can each switch it off:

| gate | effect |
|---|---|
| SEPARATION (`bossGazeNear` 120 → `bossGazeFull` 380) | a Vader already composed with the player gets none |
| QUIET (`bossGazeAimKeep` 0.25, and `1 - _abW`) | ordinary fire reduces it to a residue; an armed ability removes it |
| YIELD (`1 - _bsW`) | as the approved guardrail engages this stands down — they can never stack |
| DISTANCE (the existing far fade) | it can never become a compass |

Its own filter (520/700 — the calmest in the file) and its own cap, added
alongside the guardrail and never folded into its budget, so the approved
emergency preservation is untouched.

### THE TUNING

| key | value | purpose |
|---|---|---|
| **`bossGazeX` / `bossGazeY`** | **70 / 45** | the cap. **The handset dial for this half** |
| `bossGazeNear` / `bossGazeFull` | 120 / 380 | separation ramp — not a deficit; gaze does not wait for an edge |
| `bossGazeAimKeep` | 0.25 | what survives sustained ordinary fire |
| `bossGazeAttackMs` / `bossGazeReleaseMs` | 520 / 700 | slower than the guardrail (240/460) |

### MEASURED — A/B against approved 3A.1

**Idle, what the frame carries toward Vader** (gaze + guardrail):

| separation | 3A.1 | 3A.2 |
|---|---|---|
| 100px | 0 | **0** (close: nothing) |
| 200px | 0 | 22 (still inside `dzX`) |
| 300px | 42 (**all inside `dzX` — invisible**) | **82** (22px lands on screen) |
| 420px | 116 | **152** |

**Walking with Vader 300px east, nothing else happening:**

| | 3A.1 | 3A.2 |
|---|---|---|
| resting player screen x | 360 (dead centre) | **338** (biased toward him) |
| walking west | 406 | 398 |
| walking east | 200 | 152 |
| **movement's own travel** | 46px west / 160px east | **60px west / 186px east** |

**Movement response did not shrink — it grew.** The resting frame moved toward
Vader and the stick still moves it further in both directions.

**Suppression and non-interference:** sustained fire away from him cuts the gaze
to under 60% of idle; an armed Super leaves under 6px and it returns afterwards
within its own filter's per-frame bound; at a real deficit the split is 167px
guardrail to 15px gaze, so `§19`'s approved emergency behaviour is what acts.

### THE ANSWERS

1. **~40px of gaze idle at a fighting separation**, 22px of which clears the
   deadzone and lands. 2. **Movement grew** (46→60px west, 160→186px east).
3. Fire cuts it to a residue and the combat-sector camera owns its own frame.
4. An armed ability leaves under 6px. 5. **Unchanged** — the gaze yields.
6. VANISH untouched — the gaze sits inside `_bossFramable`. 7. No oscillation:
static inputs still settle to 0 reversals and 0.00px spread. 8. **`bossGazeX`.**

**A.** Quiet locomotion is now boss-aware where it previously showed literally
zero. **B.** Yes — the movement travel measured larger, not smaller. **C.** The
split is clean and structural: gaze = presence (separation-driven, quiet-gated,
yields), guardrail = preservation (deficit-driven, survives everything).

---

## 21. THE CAMERA — COMPLETE, HUMAN-APPROVED AND FROZEN 🔒

**Six passes, all closed on handset play. Camera development is CLOSED.** This
section is the authoritative state; `§12`-`§20` are how each pass got there and
are history. Nothing here reopens without NEW human gameplay evidence.

### THE FINAL VERDICT

> *"Vader feels anchored in the fight, but my movement camera still feels like
> mine."*
>
> *"When walking plainly, the camera now subtly acknowledges Vader like a soft
> enemy/boss lock, without becoming Vader's camera."*

All six intended 3A.2 behaviours passed on the handset: the frame looks toward
Vader while standing still; walking still feels like the player's; repeated
left/right walking has no elastic-leash feel; opening fire hands over naturally
to the approved combat camera; stopping fire returns the gaze with no visible
mode switch; and Super/melee aimed away stays authoritative.

### THE SEMANTIC MODEL

```
  movement            where my body is going
  ordinary combat     where the active fight is happening
  explicit ability    where I am deliberately committing next
  passive boss gaze   WHO the important encounter subject is, when it is quiet
  boss guardrail      PRESERVE the player-Vader relationship when the
                      composition would otherwise lose him
        v
  safe-area / framing legality  ->  the spring
```

**GAZE IS PRESENCE. GUARDRAIL IS PRESERVATION.** Separate terms, separate
filters, separate caps, separate gates. The gaze is separation-driven,
quiet-gated and yields to the guardrail; the guardrail is deficit-driven and
survives everything except an explicit ability. **Merging these two concepts —
in code or in prose — is the single change that would undo this system.**

The player still owns the frame. The motion solver is not one of these intents
and never learns what it is chasing; three passes added entirely new interests
and `_spring` never changed a line.

### THE COMPLETE FROZEN TUNING — `CAMERA`, `src/config.js`

| key | value | phase |
|---|---|---|
| `anchorX` / `anchorY` | 0.50 / 0.44 | 1 |
| `dzX` / `dzUp` / `dzDown` | 60 / 100 / 80 | 2A / 1 |
| `stiffnessX` / `stiffnessY` | 19.5 / 13.5 | 2A / 1 |
| `maxLag` | 190 | 1 |
| `padNorth` / `padSide` / `southClearance` | 100 / 120 / 40 | 1 |
| `padSouthMin` / `padSouthMax` | 140 / 400 (derives 372) | 1 |
| `leadX` / `leadY` | 220 / **0** | 2A |
| `leadAttackMs` / `leadReleaseMs` / `leadDashMult` | 130 / 260 / 1.35 | 2A |
| `abilityLeadX` / `abilityLeadY` | 260 / 150 | 2B |
| `abilityAttackMs` / `abilityReleaseMs` | 90 / 220 | 2B |
| `abilitySuperHoldMs` | 320 | 2B |
| `abilityMeleeHoldMs` / `abilityMeleeTailMs` / `abilityMeleeMaxMs` | 420 / 260 / 1200 | 2B |
| `abilityMoveKeep` | **0** | 2B |
| `aimMemoryMs` / `aimShotsForFull` | 700 / 3 | 2C |
| `aimLeadX` / `aimLeadY` / `aimMoveKeep` | 200 / 120 / 0.25 | 2C |
| `leadCombinedMax` | 260 | 2C |
| `bossMarginX` / `bossMarginY` / `bossGuardMargin` | 150 / 130 / 20 | 3A.1 |
| `bossPreserve` / `bossSoftShare` | **0.5** / 0.45 | 3A.1 |
| `bossLeadX` / `bossLeadY` / `bossLeadMax` | 220 / 140 / 240 | 3A.1 |
| `bossFarStart` / `bossFarEnd` | 1100 / 1700 | 3A.1 |
| `bossAttackMs` / `bossReleaseMs` / `bossAbilityKeep` | 240 / 460 / **0** | 3A.1 |
| `bossGazeX` / `bossGazeY` | 70 / 45 | 3A.2 |
| `bossGazeNear` / `bossGazeFull` | 120 / 380 | 3A.2 |
| `bossGazeAimKeep` | 0.25 | 3A.2 |
| `bossGazeAttackMs` / `bossGazeReleaseMs` | 520 / 700 | 3A.2 |
| `zoomBreathe` | **0** — fixed zoom, through all six passes | 1 |
| `debug` | false (`?camdbg=1` / DEBUG -> CAM DBG) | 1 |

### WHAT THE FREEZE COVERS

Phase 1 — the mobile-safe viewport, framing overscan decoupled from collision
bounds, the derived south padding, the above-centre anchor, the deadzone
architecture, the two-solver split, and fixed zoom.
Phase 2A — the lateral movement lead, the X/Y asymmetry, the weighted settle,
`leadY: 0`.
Phase 2B — ability intent from the telegraphs' own vectors, preview framing,
committed-direction continuity, and the safe-area clamp on the final target.
Phase 2C — combat intent from resolved shot directions, the accumulator that
filters auto-aim switching, and the movement residue beneath it.
Phase 3A.1 — the deficit-answering relationship guardrail, its two boundaries,
`bossPreserve`'s elasticity, the far fade, and the VANISH authority semantics
(`bodyAuthoritative` belongs to the MOVE; alpha is never positional authority).
Phase 3A.2 — the separation-driven passive gaze and all four of its gates.
Throughout — afterimages and minions never contribute to either boss term;
`scene.boss` is the only Vader; the safe area is the final authority; fixed zoom.

### PHASE 3B IS NOT STARTED AND IS NOT JUSTIFIED

The long approved Vader fight demonstrated **no** framing failure for FORCE
PULL, SABER THROW, CHARGE, SLAM, DEFLECTION or attack-aware zoom. Attack-specific
camera work is not currently warranted and must not be started speculatively. It
reopens only from new human gameplay evidence of an actual framing failure.

### WHERE THE INSTRUMENTS ARE

| file | what it answers |
|---|---|
| `tests/smoke-camera.mjs` (in `run-all`) | every structural claim, all six passes |
| `tests/diag-camera-baseline.mjs` | the station audit — walls and corners, four arenas |
| `tests/diag-camera-motion.mjs` | jitter, oscillation, lag, settle, room transitions |
| `tests/diag-camera-lateral.mjs` | world visible ahead during travel |
| `tests/diag-camera-ability.mjs` | Super/melee preview, cast continuity, cancel, priority |
| `tests/diag-camera-aim.mjs` | combat intent across ten real combat cases |
| `tests/diag-camera-boss.mjs` | both boss terms — guardrail stations, gaze stations, VANISH, oscillation |
| `docs/evidence/camera-phase1/`, `-phase2a/`, `-phase2b/`, `-phase2c/` | overlay frames |

---

## 22. ONE SABER, ONE OWNER — the throw/DEFLECTION ownership bug. **HUMAN-APPROVED / FROZEN 🔒**

The bug reported in `§0`: during the approved Phase 3A.1 fight, DEFLECTION
opened while SABER THROW still had the blade in the air, repeatedly.

### THE HANDSET VERDICT — APPROVED, AND THE INVARIANT IS NOW FROZEN

> No overlap observed. DEFLECTION waits through SABER THROW's committed wind-up
> and physical flight, then resumes naturally after the saber returns.

Confirmed in play: no overlap outbound, none at turnaround, none on the return;
DEFLECTION resumes under its own existing cadence once the blade is physically
back; SABER COMBO and the other saber-dependent states never invent a second
usable blade; FORCE PULL behaviour remains good; no stuck saber and no delayed
return.

**THE APPROVED INVARIANT IS: ONE PHYSICAL SABER → ONE EXCLUSIVE CLAIMANT AT A
TIME.** The two fields answer different questions and are deliberately NOT the
same thing:

| field | question it answers |
|---|---|
| `_saberAway` | where is the physical saber — is it away from Vader? |
| `_saberOwner` | which system holds the exclusive gameplay claim to it? |

During SABER THROW's ANTICIPATE beat Vader can still visibly hold the blade, the
throw has already committed to using it, `_saberOwner` is already
`'saberthrow'`, and no other saber-dependent action may begin. **Do not
"simplify" the transfer back to ACT. That is the original bug.** The rules below
are how the system works and how it breaks; none of them is an invitation to
tune it, and nothing here moves without NEW human play evidence.

### THE ROOT CAUSE, IN ONE LINE

**A move can be committed to taking the saber long before it physically takes
it, and the possession flag could not see that.** `_saberAway` — which
`hasSaber()`, `canOpenGuard()` and the weapon block all read — is set in SABER
THROW's **ACT** beat, 700ms after the cast. For the whole ANTICIPATE beat the
blade is genuinely in his hand while the move that is going to throw it is
already running and is not going to be talked out of it.

DEFLECTION's tell is 500ms. So a reflect clock coming due inside the first
~200ms of that wind-up passed `canOpenGuard()` (true: the blade was in his
hand), reserved the blade, resolved its tell **before** ACT fired, opened the
guard — and then ACT threw the saber out of the open guard's hand. The window
is 2400ms and the flight is 1.5-3s, so he spent effectively all of it parrying
bolts with a weapon several hundred pixels away. **The scheduler's DUE-vs-ACTIVE
rebuild was not slipped past; it asked the right question at the right moment
and got a true answer that stopped being true 200ms later.**

Measured, pre-fix, on `tests/diag-saber-ownership.mjs`: **24 sampled frames of
an open DEFLECTION with the blade up to 648px away**, and — the deterministic
half — **67 frames across an 11-trial sweep in which a committed throw's blade
was still claimable** by a saber-dependent state.

### THE FIX IS AN OWNERSHIP INVARIANT, NOT A PAIRWISE EXCLUSION

`Boss._saberOwner` is the one authoritative answer to *whose is the blade*:
`'vader'`, or the id of whatever holds it. `_saberAway` keeps its old job and
says only where the **sprite** is — the two are different instants, which is
the entire bug, so they are now different fields.

| transition | when | mechanism |
|---|---|---|
| VADER → THROW | the throw **commits** (its ANTICIPATE beat) | `b.claimSaber('saberthrow')` |
| THROW → VADER | the blade **physically arrives** | `b.releaseSaber('saberthrow')` at the catch |
| THROW → VADER | flight cancelled, or the flight's own safety cutoff | the same call, idempotent |

`releaseSaber` restores ownership and possession **together** (`_saberOwner` and
`_saberAway`), because a release that left one of them set is exactly the drift
the second field would otherwise reintroduce. A release from a claimant that no
longer owns the blade is a no-op rather than a theft.

`hasSaber()` gained one term: `_saberOwner === 'vader'`. Every consumer of the
contract — `canOpenGuard()`, and therefore DEFLECTION's tell, its claim and its
re-check after the windup — is correct for free.

### THE SECOND CONSUMER, AND WHY IT IS DECLARED RATHER THAN LISTED

The throw's flight can outlive its own move (`actMs * 3` cutoff against a
2900ms script), so once the handle reached `done` a SABER COMBO or a VANISH
SLASH could start on a blade that was still in the air. Moves now declare
`needsSaber: true` in the registry — `saberthrow`, `sabercombo`, `vanishslash`
— and `GameScene._castBossMove` refuses one whose blade is not Vader's.
**FORCE PULL and FORCE PUSH declare nothing, and that is the whole reason
FORCE PULL + DEFLECTION stays legal**: an exclusion rule between two moves
would have had to carve them out by name.

A refusal **rolls the rotation back** and `_tickNemesisMoves` retries in 400ms,
so a deferred saber move is the next one out. Same doctrine as DEFLECTION's own
clock: a deferral costs no cadence.

The approved consumer set is therefore **SABER THROW, SABER COMBO, VANISH SLASH**
(declared) **and DEFLECTION** (through `canOpenGuard() → hasSaber()`). A future
saber-dependent action consumes the same invariant — it does not get a rule of
its own, and **this must never be rewritten as pairwise exclusions**.

**FORCE PULL + DEFLECTION REMAINS APPROVED AND DESIRABLE 🔒.** FORCE PULL does
not compete for the blade, so it is untouched by the invariant by construction.
Never add a generic "DEFLECTION cannot overlap another move" rule, a
scheduler-wide exclusion, or a FORCE PULL / DEFLECTION ban. The invariant applies
only to systems that genuinely compete for the same physical blade.

### WHAT THE WATCHDOG IS FOR

A claim is made at COMMIT and released at PHYSICAL RETURN — two clocks. If a
claimant were ever torn down between them, nobody would release the blade and
every saber-dependent state Vader has would retire silently with no test
failing. `Boss.preUpdate` heals it: blade physically in his hand, no move
running to want it → release. It names no move.

Adjacent, found in the same audit and fixed with it: the flight's 16ms loop
returned early when `weaponSprite` went inactive **without removing itself**, so
a Vader who died mid-throw left a timer ticking for the rest of the run (the
deadline cutoff that would have removed it sits *after* that early return).

### THE CLEANUP CONTRACT, AND THE FOUR THINGS THAT MUST NEVER BE TRUE

`claimSaber(by)` and `releaseSaber(by)` are both idempotent, and a release from
a non-owner is a no-op rather than a theft — so a cancelled claimant cannot take
the blade back off its successor. Cancellation restores the claim with the
blade; the flight's safety cutoff restores it if the catch never happens; the
death / inactive-weapon path removes the flight timer; and the watchdog heals an
orphaned claim **without ever disturbing a live one**.

There must never be:

- `_saberOwner === 'vader'` while a live thrown blade still owns the action;
- `_saberOwner === 'saberthrow'` after the authoritative return;
- two simultaneous authoritative saber users;
- a permanently unowned blade after a cancellation or a death.

### VALIDATION

`tests/diag-saber-ownership.mjs` — an 11-point sweep walking the reflect clock
across the throw's whole wind-up, plus the regression cases (cancellation,
second consumers, FORCE PULL, the return, the watchdog) and a **60s free run
with nothing silenced**. A/B'd both ways: pre-fix it exits 1 naming the
semantic failure (67 claimable frames), post-fix everything is 0 and DEFLECTION
still opens in every trial — deferred to the return, not lost. `smoke-deflect`
(73), `smoke-boss-moves` (18), `smoke-vader` (116), `smoke-readability` (19) and
`smoke-moves` (34) all pass, and the build is clean.

**Closed on handset play, not on the suite** — the suite is what stops it
regressing. `tests/diag-saber-ownership.mjs` is the instrument to re-run if
anything ever touches the blade's lifecycle again.

## 11. State as of this handover

Everything is committed, pushed and deployed. **`§0` carries the current branch
and refs** — this line used to name a dev branch and went stale twice, and a
summary that can go stale is worse than a pointer. `origin/main` is unrelated
and unused; Pages builds from `FRIX` only.

The list below is HISTORY, newest first, and stops well short of the camera
work — `§0` is the state of play.

**Recently completed** (most recent first):

- **Vader's visual language** — every attack now communicates its own identity,
  direction, anticipation and consequence. No combat value changed. §10f has the
  vocabulary, the per-move reasoning and the traps; `shot-vader-language.mjs`
  produces the labelled and `--nonames` unlabelled review sheets.

- **Ordinary boss damage was printed twice** (`2ac65df`). `Boss.damage` emits
  `boss-hit` and then calls `super.damage`, which emits `enemy-hit` — so every
  hit on Vader drew its figure twice, gold on the crit tier and orange on the
  ordinary one, plus the CRIT label. Three labels for one hit. The fix is a
  deletion: `boss-hit` no longer draws a number and the already-tiered enemy path
  is the sole producer. §10e.
- **Combat-information hierarchy** (`b312aa6`) — tiers, a bounded pool, CRIT
  coalescing, telegraph avoidance, combo tiering and HUD lane arbitration. §10e
  has the numbers and the traps.
- **Round-three nemesis pass** (`17d77f2`) — hp bars anchored to the drawn
  sprite rather than the collider; BLINK STRIKE fixed (it drew the full arena
  diagonal, teleported to the farthest corner, could no-op its own ACT beat, and
  parked an uncancellable timer); enemy bolts 360→620 against a 380 walk speed,
  with tracers; nemeses made much sturdier with the super meter charging at
  0.34x off a mini-boss; and four ranged moves — PLANT & SNIPE, SWEEPING
  BARRAGE, SEEKER ORB, SUPPRESSING WALL. §10d.
- **Vader's hp set from PLAY, not from the harness** — 60,000. See the long note
  above `BOSS.hp` in `config.js`; the short version is in the next section
  because it is the most expensive lesson in this handover.
- **Player damage no longer compounds without bound.** `pickThree` falls back to
  the FULL pool once fewer than three cards are untaken, so past ~sector 13 every
  offer can repeat a card already held — and `apply()` had no idea it was running
  a second time. Measured through the game's own pick path, a run reaching Vader
  #6 had taken GLASS CANNON five times and MOMENTUM three, for **dmgMult 1240x**.
  Effects are now magnitudes scaled by an `s` argument, decayed 0.3x per copy
  held and resting on a floor — the floor matters, because a pure geometric decay
  converges and trading an explosion for a cliff is not a fix. Result: 1.7 / 2.6
  / 4.7 / 9.3 / 13.4 / 14.5 across encounters 1-6, still climbing to 25x by
  sector 59. The card reads "(HELD x2 — REDUCED)" on a repeat.
- **The narrative pass** — the nemeses and Vader speak. See §10c.
- **Phase 3 was escalating nothing.** `Math.max(900, 1100 - 400*(p-1))` gives 900
  at phase 2 AND at phase 3 — the clamp ate the whole term, so his attack rate
  was identical in both and phase 3's only gain was move speed. Explicit
  per-phase cooldowns now (1100 / 950 / 820).
- The Vader fight, rebuilt over four rounds — see §10b and
  `docs/POST-MORTEM-vader-moves.md`
- Nemesis system: memory, grudges, scars and succession within a run
- Seeded RNG with independent named streams (`src/systems/rng.js`)
- Endless as the single run structure; Vader every 5th sector, wounded not killed
- Music round 2, dynamic tiers, full 8-bar march (§7)
- Touch-control layout editor at Pause → CONTROLS

### The hp episode, and the rule it cost

The harness was taught to model a real run's upgrades, sample each rung three
times and report spread. It then measured every Vader encounter at **4-12s**
against a 60-90s target, and the arithmetic said the pool needed to be ~7x
bigger. 300,000 shipped. The verdict from the phone came back the same day:
*"literally cannot be killed, cant even dent it."*

The numbers were not wrong. **The instrument was answering a different
question.** The bot never dies — `lives = 9999`, and `step()` revives it in-frame
so a death cannot end a measurement early — and it never misses, never
repositions badly and fires on every frame the cooldown allows. Its dps is an
UNINTERRUPTED CEILING, so `hp / dps` answers "how long to chew through this pool
while taking no consequences", which is not "how long is this fight". A real
player spends time dead, disengaged, out of ammo and backing off.

`tests/diag-encounter.mjs` says at the top, in its own words, that every ABSOLUTE
judgement stays a phone playtest. A table of six numbers overrode it anyway.

**What the harness was still right about**, because it is relative and relative is
what it is for:

- **Output does not track `dmgMult`.** Spam saturates at ~15,000-16,000 dmg/sec
  from encounter 2 on while `dmgMult` climbs 2.6 -> 14.5: cadence, ammo and
  reload bind long before damage does. So hp never had to chase the upgrade curve.
- **The hp CURVE was about right.** Player dps grows 1.9x (patient) to 2.2x
  (spam) across the six rungs against a curve growing 1.75x, so `bossHpStep`
  stays at 0.15. Only the base was ever wrong.

**`vanishHpFrac` is a fraction of `hpMax` and moves whenever the pool does.** At
300,000 its trigger became 30,000 damage in a 2s window, which no playstyle
reaches — VANISH would have retired itself and nothing would have failed. Check
it on any hp change.

### Three seeding lessons, all the same lesson

A measurement must vary ONE thing, and the ladder harness got it wrong twice
before it was right:

- seeded per REPEAT — three runs of one rung read 4.6s / 21.1s / 4.6s, a "348%
  spread" that was mostly three different players;
- seeded per ENCOUNTER — rung 3 drew 14 cards worth 3.4x damage while rung 2
  drew 9 worth 4.07x, so rung-to-rung comparison mixed hp scaling with build luck;
- seeded ONCE for the ladder — rung n's build is a true prefix of rung n+1's,
  which is what a run actually does.

It now asserts across repeats that the build did not vary, and prints
`** BUILD VARIED ACROSS RUNS **` if it ever does.

**Open, not started** — the user's call, not an oversight:

- **Trait multiplier tuning.** The sweep measured `armored+colossal` at 3.9x hp
  and 5.5x time-to-kill against the median loadout. The numbers exist; the tuning
  pass does not. Note the lesson above before sizing anything off the bot.
- **Per-move FX for the nemeses.** Scope was deliberately "Vader + shared
  foundations": they inherited the ownership fix and the new telegraphs but not
  their own effects. Now that Vader has bespoke ones, they are the generic half.
- **Campaign-mode Vader gets no scaling and no move kit at all** — the whole
  block in `spawnBoss` is inside `if (mode === 'endless' || opts.encounter)`.
  Real, and a separate decision.

**Watch:**

- **The dialogue card pauses Game and HUD**, so any harness that spawns a boss or
  a nemesis must load with `?nodlg=1` or it will hang for its whole cap. Eleven
  test files do. `smoke-dialogue` is the one that must NOT.
- **Three checks are load-sensitive**, all passing standalone and all capable of
  failing when the machine is busy: `smoke-readability`'s boomerang return (read
  207px against a 60px threshold immediately after a `npm run build`),
  `smoke-boss-moves`'s afterimage damage, and `smoke-flight`'s `avgArrivalFrac`.
  The thresholds are not the problem.
  **The signature is a DIFFERENT check failing each run.** Cleanest example yet,
  2026-08-14: `smoke-boss-moves` failed twice in one session on two unrelated
  checks — FORCE PUSH's dash-charge cost, then VANISH's relocation — and then
  passed 3/3 standalone on the branch *and* 3/3 standalone on baseline
  `17d77f2`. One code regression does not move between assertions like that. Note
  the baseline-standalone run alone proves nothing, because every one of these
  passes standalone; it is the *different check each time* that discriminates.
- **Fight length itself is noisy.** Encounter 1 measured 11.3 / 23.4 / 13.0s on
  an identical build — 93% spread with nothing varying but the fight. Read that
  ladder as a shape, never as six numbers.
- **Checking a deploy: use `curl`, not the MCP `actions_list` tool.** This entry
  used to say `api.github.com` is blocked by the proxy (403) and to use the MCP
  tools. It is the other way round now, measured 2026-08-14:
  `curl -s https://api.github.com/repos/Xletof/crix/commits/<sha>/check-runs`
  answers fine, while `mcp__github__actions_list` returns ~377,000 characters in
  one line and blows the token limit before you can read a conclusion.
- **Suite runtime** — ~15 minutes, long enough to be a problem in itself, and
  long enough that wrapping it in a shell `timeout` is tempting. **Do not
  under-size that timeout.** A 900s cap cut `run-all.mjs` off at 22 of 29 tests
  and the command still exited 0; the truncated log was briefly reported as a
  full pass. Give it 1500s+, and trust the final `N/N passed` line rather than
  the exit code.
- **Close-range spacing in the Vader fight** — standoff distance, the combo's
  step-in clamp and the slam knockback all interact, and it is the part most
  likely to need tuning by feel rather than by measurement.
- The cluster's total damage output (§5) against a full arena, and the music tier
  thresholds in `MUSIC.heat` — measured-correct, not yet tuned by ear.
