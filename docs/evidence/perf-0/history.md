# PERF-0 §5 — historical comparison (commit-pinned production bundles)

**Question:** has the per-frame cost of the same configuration grown across builds?
**Method:**
- Five production bundles, each built from its own isolated `git worktree` (Phaser 3.90.0 in every lockfile):

  | build | date | what it is |
  |---|---|---|
  | `ab834f0` | 2026-10-13 | Bulwark stuck 3B |
  | `7bd6e6f` | 2026-11-03 | R1 rollout |
  | `dc7d9ea` | 2026-11-09 | P2-A3 approved |
  | `d3925da` | 2026-12-01 | B2-R9 deploy record |
  | HEAD | `7f117c3` | game code `feaca08` |

- Each was served by `vite preview` on its own port and measured by the same rig with the same cells. The order
  was interleaved build by build, in **two rounds**, so drift in machine load shows up as round-to-round spread.
- Raw: `raw/history/*.json`, `raw/history.log`. Table: `tables.md`.

**Scope:**
- Configuration A (R1 default) exists in every build: in `ab834f0` the no-flag game was the pre-R1 one. B (V2C +
  P1 + P2-A3) exists from `dc7d9ea`.
- The B2 package did not exist historically, so it has no historical twin. Its own ladder is README §3.
- **The flags resolve to each build's own code.** A historical flag is not historically identical shared code,
  and the reverse also holds. That is the point of measuring source rather than flags.

## Results (CPU p50 ms per frame, update + render submission; round 1 / round 2)

| build | A idle | A fire | B fire | A fire: alloc KB/f | A fire: draw / blend per frame | largest single-frame texture upload, A fire |
|---|---|---|---|---|---|---|
| `ab834f0` (10-13) | 3.7 / 3.9 | 4.3 / 4.8 | – | 1,735 / 1,723 | 10.3 / 14.6 | 8,789 KB @ tick 164 |
| `7bd6e6f` (11-03) | 3.6 / 4.1 | 4.6 / 4.9 | – | 1,747 / 1,764 | 10.2 / 14.2 | 8,760 KB @ tick 34 |
| `dc7d9ea` (11-09) | 3.9 / 3.3 | 4.8 / 4.6 | 5.0 / 4.8 | 1,742 / 1,778 | 10.2 / 14.2 | 8,760 KB @ tick 34 |
| `d3925da` (12-01) | 3.4 / 3.5 | 5.2 / 4.2 | 4.7 / 5.1 | 1,766 / 1,963 | 9.9 / 13.9 | 8,760 KB @ tick 34 |
| HEAD (12-04) | 3.6 / 3.8 | 4.5 / 4.3 | 5.1 / 4.7 | 1,788 / 1,758 | 10.2 / 14.3 | 8,760 KB @ tick 34 |

Step mean including the software-raster stalls (the rough fill proxy) was 28.6–41.4 ms across all cells, with no
trend by date. Round-to-round spread on one build reached ±4 ms.

## What this supports

- **No measurable per-frame regression in the R1 default from 2026-10-13 to HEAD, or in the approved presentation
  (B) from 2026-11-09 to HEAD, on this machine.**
  - Every build's CPU p50 sits inside the same-build spread (±0.5 ms here).
  - Allocation, draw calls, blend changes, objects and particles are the same within noise.
  - The oldest build shows *more* update hitches (ab834f0: 1–3 per cell, the newer builds 0–1).
- **The per-frame floor of §4.1 is old.** About 1.7 MB of garbage per frame and ~10 draw calls per frame were
  already there on 10-13.
- **A cold first-fire upload is old too.** About 8.7 MB of texture is uploaded in one frame when the gun first
  fires (tick 34) in every build. That is a one-off hitch candidate that predates every recent phase (README §4.3).

## What this does NOT support

- **It does not show that phones are unaffected.** This harness is CPU-light and raster-bound on software GL. A
  regression in GPU fill or overdraw, in the audio thread, or in Safari-specific paths would not appear here.
- **It does not identify the build the HUMAN remembers as smooth,** and it does not compare the configurations the
  HUMAN actually played over time. Recent playtest links carry the B2 flags: E, plus `b0`. Earlier links were A or
  B. A move from A or B links to E links is a configuration change, not a code regression.
  - In this harness E costs no more CPU per frame than A or B (README §3).
  - E does create 3–10 audio nodes per frame against 0.5–1 (README §4.4), and audio-thread cost on a phone is
    invisible here.
  - The handset protocol separates A, B and E on the phones themselves.
- **It does not name a regression commit or a root cause.** None is claimed.
