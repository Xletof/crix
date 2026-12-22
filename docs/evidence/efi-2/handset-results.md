# EFI-2 handset results

**Provenance.** The figures below were sent by the HUMAN on 2026-12-22, already summarised. The exported JSON files
stay with the HUMAN and are not in the repository, so nothing here was recomputed from them. This is a record of
measurements, not a verdict: the candidate is not approved, not frozen and not a default.

## 1. iPhone 12, short ABBA protocol: usable

- iOS 18.7, Safari. Battery 70 %, Low Power off. The battery is not original and the screen has some glitches.
- Build `dbcaeda` and the expected `meta.eng` on all four sessions. A fresh page for each.
- Each session was played to the end of Sector 2, with **no Restart cycles** (`starts` = 1).

Play category:

| | B2-R10 | candidate | candidate | B2-R10 |
|---|---|---|---|---|
| Session | `mxydeugp` | `mxydhn4r` | `mxydkmal` | `mxydn0hy` |
| fps | 59.1 | 59.1 | 59.1 | 59.1 |
| p95 frame interval, ms | 21.25 | 21.25 | 21.25 | 21.25 |
| Frames over 33.4 ms | 17 | 16 | 19 | 14 |
| Frames over 50 ms | 7 | 3 | 3 | 6 |
| Update, mean ms | 2.95 | 1.41 | 1.43 | 2.91 |
| Render (CPU), mean ms | 1.66 | 0.97 | 1.02 | 1.77 |
| Texture uploads per frame | 1.37 | 0.39 | 0.39 | 1.32 |

Session `mxydhn4r` (candidate) had one 254 ms frame, from a 240 ms touch handler, and 10 s of hidden time excluded.

**What it shows**

- The two references agree closely, so drift between the first and last session does not explain the difference.
- Main-thread work per frame is lower on the candidate, comparing the mean of its two sessions with the
  reference's: update 2.93 → 1.42 ms (−52 %), render CPU 1.72 → 1.00 ms (−42 %), uploads 1.35 → 0.39 (−71 %).
- **Frame rate and p95 are the same.** Both arms sit at the 60 Hz cap, so on this phone the saving is headroom, not
  a higher frame rate.
- Slow frames are too few to separate the arms. Frames over 50 ms are fewer on the candidate (3 and 3, against 7
  and 6), but over 33.4 ms they are not (16 and 19, against 17 and 14).
- The largest stalls are the same in both arms, and EFI-2 does not remove them: Title start, 1.0 to 1.3 s (about
  379 uploads, 115 MB); a run start or room change, 130 to 340 ms.
- The HUMAN's impression: "it was good both version". No difference between the arms was reported.

**What it does not show**

- Restarts. `lc31` and `b2td` act when a run is torn down, so with no Restart cycle neither one's effect was
  exercised. The update, render and upload savings come from play.
- GPU time, heat or battery drain: the recorder does not measure them.

## 2. Samsung (Samsung Internet): not usable

Battery at about 10 %. The same B2-R10 arm fell from 84 to 55 fps between sessions 1 and 4, so the phone changed more
than any difference between the arms could be read against. The HUMAN plans to rerun it charged.

## Open

- The Samsung rerun, charged.
- The Restart cycles (protocol step 3), on either phone.
- The HUMAN verdict.
