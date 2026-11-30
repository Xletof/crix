# B2-R7 evidence tools (as used)

The paths inside them are this session's scratch directories. They are kept so the numbers in `../README.md`
can be reproduced, not as maintained tests. The maintained checks are in `tests/smoke-b2r7.mjs`.

## Workstream A (audio)

- **Renders and identity:**
  - `pin.mjs`: hashes of every R6 buffer and stem, the pins in smoke-b2r7 §1.
  - `r7render.mjs`: the identity report and float WAVs.
  - `stems7.mjs`: the renders and stems exported to `../audio/stems/`.
- **Tuning the layer:** `zvar.mjs` and `zmet.py` render variants of `ZAP` and measure the extra limiting,
  loudness and band deltas on a kit-path emulation (117 ms wind-up, 16 ms hand-over, `R6_TRIM`).
- **Browser-path captures:**
  - `cap.sh` drives the B2-R4/R5 film rig against a worktree build. The game's AudioContext is an
    OfflineAudioContext on the stepped game clock.
  - `ev7.py` (adapted from `../../b2-r6/tools/ev6.py`) gives levels, matched, phone-band and mono FLACs, and
    spectrograms.
- **Kit path:**
  - `p-null7.mjs`: the browser kit path against the Node render (null).
  - `p-comp2.mjs`: the game's master compressor on the Super alone (game level vs 40 dB lower).
  - `rush7.mjs`: the rush and the electrical part across the hand-over.
- **Spectral views:** `specz.py` (the close-up spectrograms) and `centroid.py` (the layer's centroid over time).

## Workstream B (projectiles)

- `pboot.mjs`: the seeded, stepped harness with pellet helpers.
- `pmatrix.mjs`: the reproduction matrix, scenarios 1–13 and 16.
  - It includes the in-page library: lanes, the HUD Super button, casts, the per-cast report.
- `pmatrix2.mjs`: scenarios 14, 15 and 17, and the two real fights.
- `pfilm.mjs`: consecutive rendered frames at 60 fps around a Super, with or without `&b2pd=2`.
- `sheet.py`: contact sheets.
- `ovdiv.mjs`: the bisection that found the overlay's Phaser Text drawing gameplay randomness.
