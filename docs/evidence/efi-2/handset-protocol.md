# EFI-2 handset protocol: iPhone 12 and Galaxy A08

**Prospective.** These links work once `FRIX` carries the EFI-2 build. Moving `FRIX` waits for HUMAN review (brief:
"Moving FRIX or deploying the integrated candidate before HUMAN review" is not authorized). The live `FRIX` today
is EFI's 7239efb: it has neither the `efi2` package nor recorder v2.

## What is being compared

The candidate must look, sound and play exactly like the B2-R10 reference; that is the lab's finding, on three
judges (state, GL stream, pixels). The handset question is whether it runs better on a phone, and whether anything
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

Per phone: R1 · B2-R10 · candidate · candidate · B2-R10 · B2-R10 · candidate · candidate · B2-R10 · R1
(10 sessions, about 45 minutes). With less time: B2-R10 · candidate · candidate · B2-R10.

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
