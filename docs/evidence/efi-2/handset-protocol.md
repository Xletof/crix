# EFI-2 handset protocol: iPhone 12 and Galaxy A08

**Round closed (HUMAN, 2026-12-28).** No further runs are awaited; results in `handset-results.md`. Kept for reuse.

**Deployed for physical evaluation** (HUMAN, EFI-2 deployment brief, 2026-12-12). `FRIX` carries the EFI-2 build;
the deployed commit and the Pages run are recorded in `HANDOVER.md` §0. The build stamp at the Title's bottom right,
and `meta.build` in every export, name the commit. Nothing is a default: R1 is what a link without flags plays.

## What is being compared

The candidate must look, sound and play exactly like the B2-R10 reference. The lab's finding: `gfx` alone matches
the reference on all three judges, the measured GL stream included. The combined candidate matches it on state and
on sampled pixels; its GL stream differs on purpose, because `hudtext` removes redundant texture uploads (the hp
readout re-uploaded identical pixels every frame). The handset question is whether it runs better on a phone, and whether anything
differs that the lab cannot see. A visible, audible or felt difference is a defect in the candidate: report it.
Approval is the HUMAN's verdict, never a figure in the files.

| Arm | Link | Use |
|---|---|---|
| R1 reference | `https://xletof.github.io/crix/?perf=2` | Context: the production default. |
| B2-R10 reference | `https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1&perf=2` | The approved package as frozen. |
| Candidate | the B2-R10 link + `&eng=efi2,b2td` | The integrated EFI-2 candidate: gfx + hudtext + lc31 (`efi2`), plus the separate B2 teardown exception (`b2td`). |

Isolation links are needed only if the candidate and the reference differ in a way the protocol below finds. Then
replace `efi2,b2td` with one token at a time: `&eng=gfx`, `&eng=hudtext`, `&eng=lc31`, `&eng=b2td`.

`perf=2` records without the on-screen overlay. Every measured session uses `perf=2` on every arm: the overlay is a
DOM layer over the canvas, and a phone's compositor can treat it differently. `perf=1` shows the live figures, for
a look only, never for a comparison.

## Before a block

- Battery above 50 %, not charging, Low Power / power saving OFF. The phone is not warm: wait 10 minutes after
  charging, a game or a call.
- Close other apps. Same brightness and volume for every session. Portrait, as always.
- Wi-Fi on. The game makes no network request after loading; the recorder sends nothing.
- Open each link in a fresh tab. A reload starts a fresh page; a session is one page.

## One session (about 4 minutes)

1. Open the arm's link. From the Title, start a run.
2. Play normally for 3 minutes: move, fire, use the Super whenever it is ready, Broken Wings when charged.
3. Then exercise restarts: open the Pause menu and press Restart, five times, playing about 10 seconds after each.
4. Open the Pause menu and press **PERF DATA**, then **Share JSON**. On Android the share sheet receives the same
   JSON as a `.json.txt` file (Android does not share `.json` files); if sharing fails, **Download JSON**.
5. Write one line: the arm, the phone, anything that looked, sounded or felt different, and any stutter you noticed
   (when, and what was happening).

The session is also kept on the phone (newest 4). PERF DATA on the Title or in the Pause menu lists them.

## Order (ABBA, so warm-up and heat fall on both arms alike)

**Short protocol (about 20 minutes per phone):** B2-R10 · candidate · candidate · B2-R10. Four sessions, each as
above. This is the minimum that gives a comparison: the two arms share the phone's warm-up and heat equally.

**Complete protocol (about 45 minutes per phone):** R1 · B2-R10 · candidate · candidate · B2-R10 · B2-R10 ·
candidate · candidate · B2-R10 · R1. Ten sessions; R1 at both ends gives the production default as context.

Run either on each phone. Name nothing in the game: the export already carries the arm (`meta.flags`, `meta.eng`),
the build, the phone (`meta.ua`, `screen`, `dpr`) and the session id.

## Exporting the JSON

1. Outside play: open the Pause menu (the button at the top right) or return to the Title. A **PERF DATA** button
   appears at the top left. It is hidden during play.
2. Press it. The panel shows the session's summary and, on top, **Share JSON**, **Download JSON**, Copy JSON and
   Close. The four most recent sessions are kept on the phone and can be picked there.
3. **Share JSON** opens the phone's share sheet. iPhone: a `.json` file. Android: the same JSON as a `.json.txt`
   (Android's share sheet refuses `.json`). If sharing fails, **Download JSON** saves the file.
4. Send the files back with the one-line notes, e.g. attached to the message that gives the verdict.

Verified on the live deployed build (`dbcaeda`, `raw/deploy/live-dbcaeda`) in desktop Chromium, for all three arms: PERF DATA hidden in play and shown in the
Pause menu, the session stored when Pause opens, and Download JSON gives a `crix-perf/2` file carrying the build
stamp, `meta.eng` and `gfxCache`. Share JSON needs a phone's share sheet: it was verified by the recorder lab's
fallbacks (`tests/lab/perf-recorder-check.mjs`), not on a handset.

## What the files contain and do not contain

- Frame intervals per category (play, transition, paused, menu, boot); hidden-page time excluded and counted.
- Update and render times are main-thread CPU, not GPU. Safari's timer steps about 1 ms (`meta.timerResolutionMs`),
  so single frames are quantized there; distributions over minutes are not.
- Slow frames (> 33.4 ms), each with the work in its interval (update, render, input, uploads, audio nodes) and
  the game context (room, sector, wave index, enemies, tags). Co-occurrence, never a cause.
- Heap: Chrome on Android only, coarse. Safari exposes none.
- `recorder`: the recorder's own time per frame.
- `meta.eng`: the `?eng` tokens the session ran with (`requested`, `active`, `ignored`). Check it before comparing:
  a candidate file must list `b2td, gfx, hudtext, lc31` as active and nothing as ignored, and a reference file must
  list nothing. `gfxCache` gives the cache's counters for the session; on a reference it reads `installed: false`.
- Opening Pause stores the session on the phone. That is one short write while the game is paused: it is not a
  gameplay stutter.

No handset budget is assumed anywhere in EFI-2. The comparison is candidate vs B2-R10 reference on the same phone,
in interleaved sessions; it is the HUMAN who decides whether a difference matters.
