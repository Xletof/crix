# EFI-2 handset results

**Provenance.** The figures below were first sent by the HUMAN on 2026-12-22, already summarised. Later that day the
HUMAN gave this session the four iPhone 12 JSON files, and every figure in the iPhone table was confirmed against
them (section 1a). The files are not in the repository. The Samsung files have not been seen. This is a record of
measurements, not a verdict: the candidate is not approved, not frozen and not a default.

**Round closed (HUMAN, 2026-12-28).** The HUMAN asked to close the Samsung test and this whole round, and will send no
more phone files. Closing it is neither an approval nor a rejection of the candidate.

## 1. iPhone 12, short ABBA protocol: usable

- Safari 27.2. The user agent says "iPhone OS 18_7", but recent Safari versions freeze that field, so it does not
  give the iOS version. Battery 70 %, Low Power off. The battery is not original and the screen has some glitches.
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

### 1a. Check of the four JSON files

- Same key structure, definitions text, build stamp and link flags as the exports taken from the live `dbcaeda` site
  at deployment (`raw/deploy/live-dbcaeda/`), and the right `meta.eng` for each arm.
- Each session id encodes its own start time. The sessions run 07:16:44, 07:18:55, 07:21:14, 07:23:05 UTC without
  overlap: B2-R10, candidate, candidate, B2-R10.
- The figures agree with each other: frame counts, rates, slow-frame counts and maxima, tags, the per-second series
  and the recorder's own cost. No inconsistency found. The files carry no signature, so this shows they are
  consistent with genuine exports; it is not cryptographic proof.
- `mxydhn4r`: the page was hidden for 10.1 s at the start, so its Title start was excluded and not measured. The
  Title figures above come from the other three sessions.
- Frames over 33.4 ms per minute of play: B2-R10 9.4 and 8.2, candidate 10.5 and 12.4. The candidate's are not
  fewer. The counts are small and the fights differ, so this shows neither a gain nor a loss.
- Clearing a sector's last wave costs one frame of 67 to 75 ms in both arms (129 ms once, on B2-R10), with about
  4.7 MB of texture uploads. EFI-2 does not change it.

## 2. Samsung (Samsung Internet): no comparison with the candidate

### 2a. First run: not usable

Battery at about 10 %. The same B2-R10 arm fell from 84 to 55 fps between sessions 1 and 4, so the phone changed more
than any difference between the arms could be read against.

### 2b. Final run, 2026-12-25: B2-R10 only

These figures were relayed from another of the HUMAN's Claude sessions. The file was not seen here, so they are not
checked the way the iPhone files were.

- 10:51 UTC, build `dbcaeda`, Samsung Internet 31, the B2-R10 link, `meta.eng` empty. There is no candidate run, so
  the Samsung says nothing about what EFI-2 gains.
- Play: 68.2 s, 83.7 fps, frame interval p50 11.25 ms and p95 22.25 ms, steady. Update mean 2.8 ms, render CPU mean
  4.62 ms. 33 of 5,704 frames over 33.4 ms.
- First run start: one frame of 1,203 ms (update 1,176 ms). Two restarts: 601 and 624 ms (update 597 and 618 ms).
- Draws and uploads read 0 throughout. The recorder counts them on the WebGL context, so this suggests Phaser fell
  back to its Canvas renderer (`src/main.js` asks for `Phaser.AUTO`). Inferred, not confirmed. If it is right, `gfx`
  does nothing on this phone, because the cache installs only on WebGL (`src/systems/gfxCache.js`).

## Not established when the round closed

- Any candidate figure on the Samsung.
- Which renderer the Samsung uses.
- Restarts on the candidate, on any phone: `lc31` and `b2td` have lab evidence only.
- A HUMAN verdict on EFI-2: none was given.
