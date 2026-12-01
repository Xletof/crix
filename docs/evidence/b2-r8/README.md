# B2-R8 — ELECTRIC ASCENSION & TARGETING CLOSURE

**Status:** HUMAN-authorized B2 closure candidate, 2026-11-30. Three independent opt-in workstreams over
B2-R4 (`&b2r=4&b2iso=1&b2c=1`), the HUMAN-approved R5 aura (`&b2aura=1`) and the R7 visibility correction
(`&b2pf=1`). **Not approved, not frozen, not a default.** Baseline: FRIX `1b64c56` (B2-R7 final, Pages #320).

## The HUMAN verdict on R7 (verbatim)

> I like the start of the sound a lot, I already like the idle bzz sounds. The thing is it plays like a violin
> sound when releasing super like a shock sound effect in a horror movie and it reminds me of Re on solfege. I
> need more electrical instead of violin and MiFAaaaa on solfege.

The HUMAN also agreed with the R7 assessment: keep the visibility correction, restore directional coherence
for held Supers, and fix the focus-loss release.

## Playtest links

Every link starts with
`https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&`

| Condition | Audio | Targeting | Ending |
|---|---|---|---|
| Control | R7 electrical (`B2RZ`) | original | `b2a=B2RZ&b0=R8CTL` |
| A | R8 Electric Ascension (`B2RE`) | original | `b2a=B2RE&b0=R8A` |
| B | R7 electrical | bounded (`b2tb=1`) | `b2a=B2RZ&b2tb=1&b0=R8B` |
| C | R8 Electric Ascension | bounded | `b2a=B2RE&b2tb=1&b0=R8C` |
| Diagnostic | R8 | bounded + the lifecycle overlay | `b2a=B2RE&b2tb=1&b2pd=2&b0=R8DIAG` |

In full:

- Control: https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RZ&b0=R8CTL
- A: https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b0=R8A
- B: https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RZ&b2tb=1&b0=R8B
- C: https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b0=R8C
- Diagnostic: https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2pd=2&b0=R8DIAG

The cancellation fix (`b2fc=1`) is in all five, so it does not confound the comparisons. Every historical link
still means what it meant: without `b2fc`, `b2tb` or `B2RE` nothing of R8 runs (the R7 links are unchanged).

## Flags

| Flag | What | Where |
|---|---|---|
| `&b2a=B2RE` | R8 audio: R6 Reactor Thunder + R7's opening + the electric ascension | `systems/b2Thunder.js` `ASCEND` |
| `&b2tb=1` (with `&b2c=1`) | bounded directional targeting | `systems/b2Super.js` |
| `&b2fc=1` (with `&b2c=1`) | a cancelled Super press stays cancelled | `systems/b2Super.js` |

`B2RT` (R6) and `B2RZ` (R7) are unchanged and selectable. `&b2pd=1|2` (the R7 diagnostic) also records what a
bounded launch served.

---

## A. ELECTRIC ASCENSION (`&b2a=B2RE`)

### What made R7 sound like a violin (measured, then confirmed by ablation)

R7's `ZAP` layer ran a **sawtooth** buzz at a fixed 160 Hz through three **narrow formants (Q 4–5)** that darken,
and through a **moving comb**: a 0.3 → 2.4 ms delay with feedback 0.55.
- **A comb makes a pitch at 1/delay.** Sweeping 0.3 → 2.4 ms makes a strongly periodic resonance that **falls from
  about 3 kHz to 417 Hz**. Autocorrelation of the layer: 774 Hz at 20 ms, 527 Hz at 60 ms, 417 Hz by 220 ms,
  periodicity 0.6–0.8. On a sawtooth (the textbook bowed-string waveform) that is a falling string glissando:
  the horror-film stinger.
- **R7's report missed it.** R7 checked that the buzz's own pitch never glides, which is true, but the comb's
  falling pitch is a separate resonance.
- **The steady "Re" is probably the buzz itself.** At 160 Hz it sits between D♯3 and E3 (E3 −34 cents).
- **Ablations** (`tools/abl.mjs`, the layer alone, 30–200 ms):

  | Variant | Periodicity | Flatness | Tonal prominence, max |
  |---|---|---|---|
  | R7 as shipped | 0.63 | 0.058 | 18.1 dB |
  | comb feedback 0 | 0.47 | 0.061 | 15.7 dB |
  | comb off | 0.34 | 0.087 | 12.5 dB |
  | formants at Q 1 (comb on) | 0.58 | 0.143 | 18.6 dB |
  | comb off and Q 1 | 0.29 | 0.198 | 11.2 dB |

  The comb is the main cause; the narrow formants add to it.

### What R8 does

`ASCEND` in `b2Thunder.js`, on the blast's clock:
1. **R7's opening, sample for sample.** For the first 12 ms the layer is R7's own `ZAP` generator with its own
   seed: the air burst and the bright buzz ("WHHHZZ"). Then an equal-power crossfade over 14 ms.
2. **The ascension ("Mi–FAAA").**
   - **The source is a Tesla-coil arc,** not a saw: noise bursts at the buzz rate.
   - **The arc rate rises one semitone** (160 → 169.5 Hz, S-shaped over 45 ms, from 14 ms) and then holds,
     unsteady per cycle and wandering slowly. It is one inflection, not two notes.
   - **Broad resonances (Q ≈ 1)** open upward with it (850 → 1500 Hz, 2000 → 3500 Hz).
3. **Sustain and dispersal ("ZZHHH").**
   - The pressure holds through the rise.
   - Then the arc turns ragged: per-cycle strength spread, skipped cycles and double strikes grow in over 65 ms.
   - Sparks crackle.
   - A hiss turns from gated "zz" to open "hhh".
   - Two decays carry it into R6's room.

No comb, no feedback and no falling resonance. Same architecture as R7: its own room instance, added after R6's
limiter under a gain limited to the headroom R6 leaves, so R6 is never limited harder.

### Proof that nothing approved moved (`tests/smoke-b2r8.mjs` §1–§3)

- **R6 (`B2RT`)** hashes as pinned before R7, at 44.1 and 48 kHz: rush, event, three impacts, four stems.
- **R7 (`B2RZ`)** hashes as pinned at `1b64c56` (event L/R, its two stems) at both rates.
- **R8 keeps R6 inside it,** sample for sample: rush, impacts and R6's four stems.
- **R8 keeps R7's opening:** the electrical layer and the whole event are sample-identical to R7 for the first
  **12.02 ms** at both rates.
- **In the browser, at the kit level:** R7's and R8's kits each ran in a fresh page on its own context, with the
  same seed and the same cues: rifle shots, impacts, the four charge stages, the ready confirmation, lock ticks,
  wind-up, release and Super hits.
  - **Before the release and through R7's opening, R8 differs from R7 no more than R7 differs from itself.**
    R7 against R7 leaves a float residue of −133 / −204 dB; R7 against R8 leaves −142 / −300 dB.
  - **12–300 ms after the blast, the new layer appears:** −7 dB.
  - The kit path is not bit-reproducible between pages even for one kit, so identity here means "within R7's
    own residue".
- **The isolated browser capture (the R5 film rig):** R7 and R8 are sample-identical until **34 ms after the
  logged release** (`F/iso-*`). That covers the idle buzz, charge, ready and lock cues.
- **The fight:** the R5 rig's 900-tick fight films are **900/900 frames identical** (2 casts each, the same peak
  of 20 voices).
  - Its audio is not sample-identical, even without music (`F/mixnm-*`).
  - **R8 captured twice on the same build also differs, from 2.6 s,** before any blast. So the game's whole audio
    is not deterministic run to run in this rig. The likely cause, not verified, is FX.js noise buffers filled
    from `Math.random` before the rig seeds it.
  - So the in-fight comparison is a level comparison only, and the identity claims rest on the two checks
    above.

### Measurements

Node renders on a kit-path emulation (`tools/lmet.py`; 117 ms wind-up, 16 ms hand-over, `R6_TRIM`):

| | 48 kHz | 44.1 kHz |
|---|---|---|
| Max momentary loudness, R8 − R7 | **−0.02 LU** | **−0.14 LU** |
| R8 vs R6 (R7 vs R6) | +1.11 (+1.13) LU | +1.25 (+1.39) LU |
| Phone band (300 Hz – 3.4 kHz), R8 vs R6 (R7) | +1.28 (+1.41) LU | +1.16 (+1.60) LU |
| Mono, R8 − R7 | −0.04 LU | −0.13 LU |
| Headroom gain (R7's) | −4.98 dB, 192 ms below unity (same) | −2.6 dB, 175 ms (same) |
| Onset strength after the blast's first 20 ms, as a share of the blast (R6 / R7 / R8) | 0.243 / 0.237 / 0.237 | 0.256 / 0.250 / 0.270 |
| Electrical part rising more than 4 dB (20 ms RMS) after its attack | none (R7 none) | none (R7 none) |

The electrical layer alone, 30–200 ms (`tools/zanal2.py`):

| | R7 48k | R8 48k | R7 44.1k | R8 44.1k |
|---|---|---|---|---|
| Periodicity (80 Hz – 4 kHz) | 0.63 | **0.19** | 0.67 | **0.18** |
| Spectral flatness | 0.058 | **0.31** | 0.038 | **0.30** |
| Tonal prominence, mean / max | 10.8 / 18.1 dB | **7.5 / 10.5 dB** | 13.3 / 20.9 dB | **7.5 / 10.0 dB** |
| Brightness 20–45 ms → 70–140 ms (`smoke-b2r8` §1) | 2700 → 1053 Hz (falls) | 2303 → 2798 Hz (opens) | | |

Browser path (the R5 film rig captures; `audio/levels.md`): R8 vs R7 max momentary **−0.2 LU** isolated and
**−0.1 LU** in the fight; phone band −0.2 LU; in-game true peak −9.6 dBTP (the same as R7).

The game's master compressor (FX.js settings) applies **0.00 dB** of compression to the R8 Super alone at its
in-game gain, as for R6 and R7 (`tools/p-comp8.mjs`). The approved physical event is not squashed.

Voices: SWARM TIDE with five Supers peaks at **28/48** for B2RE, exactly where B2RZ does; nothing dropped
(`smoke-b2r8` §8). The worker renders it in about 345 ms, off the main thread (§9).

### Listening files

All files are at or under −1 dBTP by a 4×-oversampled meter and by ffmpeg `ebur128`.
- **`audio/`:** R8 vs R7 from the browser captures. Isolated and in the fight, at native level (one gain per
  set), loudness-matched, matched phone-band and matched mono.
- **`audio/stems/`:**
  - the R6, R7 and R8 events, the wind-up rush and every stem;
  - **one common export gain of −3.74 dB**, so the raw R7 / R8 composite's +2.54 dBTP lands at −1.2 dBTP
    (4× meter), −1.0 by ffmpeg `ebur128`;
  - the stems still sum to their event to −125 dB.
  - The in-game mix is unchanged (it plays about 13 dB lower).
- **Spectrograms:**
  - `img/isolated-R8-R7.png` and `img/in-fight-R8-R7.png`: the browser captures;
  - `img/closeup-R7-vs-R8-layer.png`: the layers alone. R7's falling arc is visible; R8 has none.

**I cannot listen.** Every audio statement here is a measurement.

The semitone rise is carried by noise bursts at periodicity 0.2, so it may be faint. The upward opening of the
brightness and the absence of R7's falling arc are the clearer measured changes. Whether R8 reads as "Mi–FAAAZZHHH" and as
electrical rather than a violin is the HUMAN's judgement. If it reads too noisy or too thin, the knobs are in
`ASCEND`:
- `saw` (pitch presence) and `tilt` (darker / brighter);
- `riseSemis` (the size of the inflection);
- `hiss` and `crackle` (the "ZZHHH" and the sparks);
- `level`.

---

## B. BOUNDED DIRECTIONAL TARGETING (`&b2tb=1`)

### The contract

- **What is unchanged:**
  - tap fires the plain fan at the nearest enemy (bit for bit);
  - hold acquires, pivot adjusts, release commits;
  - five piercing pellets in the nominal 30° fan;
  - damage, speed, range, economy and the lock feedback's look;
  - the committed heading (an explicit aim, else the first lock or nearest enemy).
- **What changes:** on a held Super, a lock re-aims a pellet only while it is **actionable**, and only actionable
  locks are served. A lock is actionable when:
  - it is eligible: alive and in reach from the hero's position;
  - its bearing lies within **±22°** (`B2C_SUPER.sectorDeg`, the acquisition cone's half-angle) of the committed
    heading.
- **Remembered locks:** locks outside the sector stay remembered; their fan slots keep the fan's direction.
- **The result:** no pellet leaves more than 22° off the heading. Every measured cast was at most 20°, and 15°
  (the fan's edge) unless a lock pulled it.
- **One rule (`inSector`) drives both:**
  - **the feedback while holding:** a remembered lock is a dim diamond, with no tether, core or pip; the release
    pops only actionable locks;
  - **the launch:** it is **checked again at the launch** from the hero's live position after the wind-up.

    In the test, two locks were committed and the hero was then moved during the wind-up. Bounded mode served
    neither. The original re-aimed both, one 64° off.
- **Not built** (per the brief):
  - per-pellet muzzles, homing or spreading;
  - new art, a heading-rule change, or any change to the muzzle-origin offset.

### What it costs: the balance comparison

**The headline cost: a hold pivoted with the move stick serves only its first lock, losing 75% of its damage in
the pivot scenarios.** Most handset holds are un-aimed. The details follow.

Staged and killable (real hp, sector 6), identical setups, original vs bounded
(`targeting/balance.md`; tools `tools/tb.mjs`):

- **Unchanged:**
  - taps everywhere;
  - aligned, forward and moving crowds, held or not, aimed or not. The same damage, kills, piercing contacts
    and directed pellets, e.g. the forward crowd's 6716 damage and 10 kills on a hold.
- **The backward pellets are gone:** worst launch angle 128–180° → at most 20°, and five pellets always spawn.
- **Holds aimed by a drag:** keep the locks inside the cone. A drag to +90° or 180° serves 3 of 4 locks
  (1344 of the original 1792 damage, −25%). The first lock behind the new heading is remembered, not served.
- **Holds pivoted with the move stick (un-aimed): the real cost.**
  - On an un-aimed hold the fan's centre is the first lock (or the nearest enemy), as before. The movement only
    steers the acquisition cone.
  - So **every lock gained by pivoting the stick more than 22° away is remembered, not served.** The cases:
    90° and 180° pivots, the R7 row-8 case (the 153° pellet), a full turn in a ring.
  - In all of them, bounded serves **1 of 4 locks: 448 instead of 1792 damage (−75%).** Those pellets fly
    as the fan at the first lock.
  - The SuperButton reports no aim until a deliberate drag (`tapMax`), so **most handset holds are un-aimed.**
- **Sector width barely matters** (`targeting/tb-sectors.log`, 15° / 22° / 30° / 45°): the same results almost
  everywhere. Pivot locks sit 90–180° off, outside even 45°.

  So the loss comes from the heading rule, not the width. ±22° is kept because it makes the discharge sector the
  acquisition cone itself: on an aimed hold, what the cone shows is what fires.

### The option not built (for the HUMAN)

Let an **un-aimed** hold's fan centre follow the acquisition cone when the pivot gained locks there, instead of
the first lock. Pivoted locks would then be served again, within the same ±22°.

This is a second change to the heading rule. The brief and the advisor both say not to stack it on this one
unasked, so it is not built. It could be its own flag.

### Films

The overlay (`&b2pd=2`) at 60 fps, dpr 2, original vs bounded:
- `frames/pivots-original-vs-bounded.jpg`: the move-stick pivot, the drag pivot, the drag to 180°;
- `frames/sweep-crowd-original-vs-bounded.jpg`: the drag sweep, and a killable crowd hold, which is identical
  in both;
- `frames/pivotMove-hold-feedback.jpg`: the last hold frames. The original shows four bright locks with tethers;
  bounded shows one, plus three dim remembered diamonds.

  The frames show the final 0.55 opacity. At the first look the dim diamonds were at 0.35, where they nearly
  vanished on white armour.

In the bounded drag to 180°, three locks in a line take three pellets on almost one bearing, so they overlap
(the known merge). Spreading them was out of scope.

---

## C. A CANCELLED PRESS STAYS CANCELLED (`&b2fc=1`)

### The defect, and a second one found

- **The touch path:** the HUD Super button calls `setSuperAimInput` on touch-down (which begins targeting),
  `setSuperAimInput` again on every move, and `releaseSuperAim` on lift.
- **The idle fallbacks:** both wrappers began targeting from idle: `if (st.phase === 'idle') begin('touch')`.
- **Why they exist:** a press that did not begin can still act on its release, as the shipped button did. For
  example, a suppressed touch-down plays the deny cue, and the release retries and denies again; a direct call
  also lands there.
- **What else they do:** they let a press that a **cancel** ended begin and commit again:
  - **Focus loss (blur)** cancels but does not pause the HUD, so the button still holds the finger. Lifting it,
    **or merely moving it**, began a fresh Super and spent the meter (R7 row 17, now with moves too).
  - **A system touchcancel** (Phaser routes `TOUCH_CANCEL` through `processUpEvents`, so the button gets a
    `pointerup`) **committed the Super**. This was found in R8.
  - **Suppression** that cancels a hold and ends before the lift: the lift cast.
  - **The page going hidden** did not cancel at all.

### The fix

- **The cancelled press is remembered** by the browser's own identity for it: the Phaser pointer id and its
  touch-down time.
- **Its moves are ignored.** Its release is swallowed (or that of a stray pointer the stuck button takes for it).
- **A new press** (a new touch-down time, even at the same spot in the same Phaser pointer slot) clears it.
- **A button reset with no release** (the HUD's resume reset) clears it too.
- **A touchcancel cancels** instead of committing.
- **`visibilitychange` to hidden cancels** like blur.
- **Without the flag** the B2-C input is unchanged; the idle fallbacks stay for presses that never began.

### The real-touch matrix

`tools/fc.mjs`, `cancel/fc-final.log`: CDP `Input.dispatchTouchEvent` on a hasTouch phone context, so the
browser's own touch events reach Phaser and the HUD button. Each case ran without and with the flag.

The touches are real. Blur and hidden are dispatched synthetically: the `blur` event a browser fires on focus
loss, and `visibilitychange` with `document.hidden` overridden.

| Case | Casts without | Casts with `b2fc=1` |
|---|---|---|
| quick tap; hold and release; repeated taps (3); a second finger on the held button; a move-stick finger during the hold | 1 / 1 / 3 / 1 / 1 | the same |
| blur, then lift / then move and lift / then drag and lift | 1 / 1 / 1 | **0 / 0 / 0** |
| blur with a move-stick finger down, then both lift | 1 | **0** |
| page hidden, then visible, then lift | 1 | **0** |
| touchcancel | 1 | **0** |
| suppressed during the hold, suppression over before the lift | 1 | **0** |
| suppressed during the hold and still at the lift | 0 (deny cue) | 0 (**silent**) |
| blur, lift, then a new tap / a new hold | 1 / 1 | 1 / 1 |
| blur, the button reset with no release, then a new finger at the same spot in the same pointer slot / in another slot | 1 / 1 | 1 / 1 |
| touchcancel, then a new tap | 1 | 1 |
| pause during a hold (the finger lifts while paused), resume, then a new tap | 1 (the new tap) | 1 (the new tap) |
| the hero dies during a hold | 0 | 0 |
| restart or quit to title through the pause menu during a hold | 0 | 0 |

Every cancelled case with the flag:
- zero blasts, the meter kept and no Super sound (no wind-up, release or blast voice);
- phase idle, no locks and no `superAiming`, and the button free.

**One side effect:** a release after a suppression cancel used to play the deny cue (through the fallback's
retry). It is now silent. The cancel itself plays nothing, as before.

The pause flows were already safe, because every pause also pauses the HUD and its resume resets the button.

On the title screen, the stale finger's lift after QUIT TO TITLE lands on the title's ENDLESS button and starts a
new run. That is existing title behaviour, not a Super, and is left as is.

---

### With every R8 flag off, held Supers are unchanged

The balance rig's original-mode casts ran with every R8 flag off, on `1b64c56` and on the R8 build
(`targeting/tbx-old.json`, `tbx-new.json`). That is 21 casts: taps, holds, aimed and un-aimed pivots, sweeps
and full turns.

All 21 are **identical in every field**: locks, launch angles, directed pellets, damage, kills, contacts,
merges, the hero's movement and how each pellet ended.

The refactor of the heading rule into `holdHeading` and the gated touch wrappers change nothing without their
flags.

## Recommendation for closing B2

**C, the cancellation fix:** keep it in whatever closes B2.
- It changes no legitimate gesture in the real-touch matrix, and it removes every stale-release cast found.
- The one behaviour change to listen for: a release after a suppression cancel no longer plays the deny cue.

**A, the audio:** this is an ear test, and only the handset can settle it.
- The measured cause of the violin is gone: no comb, no falling resonance, periodicity 0.2 against R7's 0.65.
- Whether the arc reads as electrical and as "Mi–FA" on a phone speaker is not something a measurement shows.
- The rise is one semitone (Mi to Fa), deliberately faint, under a noise arc.
- If A is still not right, the next lever is the size and length of that rise, not a new architecture.

**B, the targeting:** decide by feel, knowing the trade.
- Bounded targeting ends the backward pellets.
- It also takes 75% of the damage from holds pivoted with the move stick, which are most handset holds.
- If that loss is felt, the fix is the un-aimed heading option above, as its own flag; a wider sector
  would not help.
- If it isn't felt, B can close as it is.

**What would close B2:**
- The HUMAN picks a link: C if both A and B pass, A or B if only one does.
- Making that link the B2 configuration (and any default) is then a separate HUMAN decision.
- No further candidate is needed unless a verdict asks for one.
- **Known residue, not caused by B2:**
  - the tick-741 divergence under parallel load (unexplained; it also hit R7's condition C, which carries no
    R8 flag);
  - `run-all` is not green on two inherited failures.

## The R7 visibility correction

`&b2pf=1` is unchanged: `b2PelletDepth.js` is byte-identical to `1b64c56`. It is installed in every R8 link,
and every live pellet, every frame, sits at y + 3 (`smoke-b2r8` §6).

## Verification

**`tests/smoke-b2r8.mjs`: 65/65** on final HEAD, standalone (`suites/smoke-b2r8.txt`).

The real-touch cancellation matrix on final HEAD (`cancel/fc-final.log`) gives the same outcome as the first run
on every case.

Parity: every R8 link equals the historical R7 C link tick for tick in the seeded MIXED fight with four tap
Supers and a Broken Wings chain. The diagnostic link also matches in SWARM TIDE and with god mode off. Holds
differ only as the bounded contract says (§5).

**One divergence under heavy parallel load, unexplained:** the seeded MIXED fight diverged at tick 741 twice:
- R8's link C, while three other browser jobs ran;
- `smoke-b2r7`'s condition C, which carries no R8 flag, during the covering run while captures ran beside it.

Standalone, both matched:
- link C against the R7 link, twice (`tools/cfight.mjs`);
- `smoke-b2r7` §3, **8/8** (`suites/smoke-b2r7-s3-standalone.txt`).

The cause is not known. It is not `juice.js`'s real-time hitstop timer: the trace is one synchronous evaluate,
and `nofreeze=1` mutes hitstop. It has not been shown on `1b64c56`.

### The production bundle actually plays R8 (`tools/prod8.mjs`, `suites/prod-bundle-local.txt`)

R7's production check only confirmed that the pages loaded. R8's drives the built bundle like a player:
- it serves `npm run build` with `vite preview`; the production bundle has no `window.game`, so the check uses
  `&b2range=1` and FILL SUPER, then a tapped F;
- it hooks `Worker` and `AudioBufferSourceNode.start`, and nulls every stereo event buffer actually started
  against the Node renders of both variants.

**5/5 links:**
- each link's worker rendered its own variant (RZ for Control and B; RE for A, C and the diagnostic);
- the event that played nulls against its own render at **−184 dB** (float residue) and against the other at
  only −7 dB;
- there were no page errors.

**Limits:**
- the Pages host itself is unreachable from this container (the egress proxy refuses `xletof.github.io`), so
  the check ran on a local `npm run build` of the deployed source (src identical to the deployed commit; Pages
  runs the same `npm ci && npm run build`);
- headless Chromium ran at 44.1 kHz only;
- the bundle exposes no game handle, so the `b2fc` and `b2tb` state could not be read there (they are checked
  on the dev build).

### Covering suites (sequential, standalone; `--old` = `1b64c56` on :5174; `suites/`)

| Suite | Result |
|---|---|
| smoke-b2r8 | **65/65** (final HEAD, standalone; 64/65 in the covering pass, whose failing check was then rewritten) |
| smoke-b2r7 | 57/58 in the covering pass (§3 condition C at tick 741 under parallel load); **§3 standalone 8/8** |
| smoke-b2r6 | 55/55 |
| smoke-b2r5 | 63/63 |
| smoke-b2r4 | 97/97 |
| smoke-b2r3 | 81/81 |
| smoke-b2r2 | 62/62 |
| smoke-b2r | 38/38 |
| smoke-b2t | 37/37 |
| smoke-b2c | 46/46 |
| smoke-b2 | 88/88 |
| smoke-b1 | 71/71 |
| smoke-b0 | 46/46 |
| smoke-fx-p2a3 §10 (scope) | 4/4 |
| smoke-controls | pass |
| smoke-restart | pass (16 checks) |

Run-all: **47/52, NOT green, none new** (`run-all.txt`, `run-all-reruns/README.md`):
- champion-placement (6/60) and captain-closeout (1/60) still fail standalone, and fail on `1b64c56` on the
  same checks. They are inherited; both fail in the R5, R6 and R7 records.
- captain-state, deflect and nemesis pass standalone (load artefacts; deflect and nemesis are known
  intermittents).
- None of the five suites sets `?b2=`, so no R8 code runs in them.

## Files

- `src/systems/b2Super.js`: the cancellation fix and the bounded targeting, each behind its flag.
- `src/systems/b2Thunder.js`: `ASCEND`, `ascend()`, `makeBlast` mode `'ASC'`, `thunderJob` variant `'RE'`.
- `src/systems/b2Audio.js`, `b2ThunderWorker.js`, `b2Flagship.js`, `debug.js`: the variant and the flags.
- `src/systems/b2Pellets.js`: the diagnostic records a bounded launch's actionable and remembered locks.
- `tests/smoke-b2r8.mjs`.
- `smoke-b2r6` and `smoke-b2r7`: their file-scope lists now allow `b2Super.js` (this brief's authorized
  change). R7's frozen-file check no longer lists it.
