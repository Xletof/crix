# Candidate `efi2,b2td,tex,nofx,floor` on real devices (2026-12-29)

Exports from the HUMAN, in `raw/pc/`, `raw/iphone12/` and `raw/a08/`. The HUMAN's words on the PC and iPhone sessions:
"it was good". That is not recorded as an approval of the candidate. All sessions stay in Sector 1's first room.

## PC (Windows, Chrome 159, 100 Hz screen, build `d70a5ee`): a pair, one session per arm

| | Reference | Candidate |
|---|---|---|
| Play | 104.8 s, 100 fps | 131 s, 99.9 fps |
| Longest play frame, ms | 20 | 30 |
| First run start, two longest frames, ms | 160 and 80 | 120 and 50 |
| Restarts: longest frame of each, ms | 70, 80, 70, 90, 70, 70 | 9 restarts, none over 21 |
| Render (CPU) in play, mean ms | 2.10 | 0.92 |
| Render (CPU) while paused, mean ms | 5.30 | 2.34 |
| Texture uploads in play, MB per minute | 118 | 26 |
| Peak JavaScript heap, MB | 165 | 113 |

Play frame rate is at the screen's limit in both. The candidate's Title frame is not in its export, so Title is not compared.

## iPhone 12 (Safari 27.2, 60 Hz, build `5b45e5a`): candidate only

- 93.7 s of play at 59.1 fps, p95 21.25 ms. 12 frames over 33.4 ms, 8 of them in the first 10 seconds of the session's
  play; after 11 s no play frame is over 40 ms.
- Five restarts: two frames each, 38 to 43 ms and 61 to 84 ms.
- One WebGL load and no GPU loss in `gpuLog`. Prepared floors: 6 used, 0 missed.
- Stalls the game's own code does not account for: 190 ms at the tap on the Title and 154 ms about a second into the first
  run. Neither comes back on restarts. Cause not known.

Against the B2-R10 reference of 2026-12-22 (same phone, older build `dbcaeda`, longer sessions, no restarts; so not a pair):
Title frame 1.0 to 1.3 s then, 444 ms now; update 2.93 then, 0.94 ms now; render 1.72 then, 1.08 ms now; play fps the same
(59.1). There is no reference figure for restarts on this phone.

## What this says about the Galaxy A08

- **The ~470 ms freeze after a restart does not appear** on the PC (9 restarts) or the iPhone (5), both with `eng=floor`
  running. So `floor` does not cause it by itself; on the A08 it stays a suspect until a run without it.
- The iPhone went through five restarts without a GPU loss. The PC build had no `gpuLog` yet; its sessions show WebGL and
  normal play to the end.
- This makes the A08 the odd one out. It does not show that the phone is faulty: a small GPU or little free memory
  would look the same. The game's missing recovery after a GPU loss (register #33) is a defect on any device.
