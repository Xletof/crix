# B2-R7: Final Discharge and Projectile Integrity (opt-in; NOT approved)

Two independent, reversible workstreams over B2-R4 (`&b2r=4&b2iso=1&b2c=1`), with the HUMAN-approved R5 shield
(`&b2aura=1`). **Nothing here is approved, frozen or a default.** The HUMAN decides on a handset.

- **A. Electrical refinement** (`&b2a=B2RZ`): R6 Reactor Thunder plus one electrical-discharge layer at the blast.
- **B. Super projectile integrity:**
  - a lifecycle diagnostic (`&b2pd=1` records, `&b2pd=2` adds its overlay, debug only);
  - the one presentation correction it confirmed (`&b2pf=1`).

**The author cannot listen.** The audio work is designed from principles and checked by measurement.

## Baseline and the verdict carried in

- **Baseline:** `FRIX` `398de56`, Pages #317. The final R6 mix was introduced at `b844cd0`, Pages #316.
- **HUMAN verdict on R6** (recorded verbatim in HANDOVER §0):
  - "Impact is very good, no problem detected at all." R6's physical impact is approved: dry transient, bass,
    pressure, size, room and identity.
  - Requested: the electrical release "all at same time with current nice sound it has, just need more
    WHHHZZYYU".
  - Super shells seemed to "disappear after hitting enemy", to "point somewhere else", to leave a "half
    complete semi arc" after a Super into a crowd, and one "ricocheted".

## Playtest links

Every link starts with
`https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&`
and ends with:

| Condition | Audio | Projectiles | Ending |
|---|---|---|---|
| Control | approved R6 | as shipped | `b2a=B2RT&b2aura=1&b0=R7CTL` |
| A | R7 electrical | as shipped | `b2a=B2RZ&b2aura=1&b0=R7A` |
| B | approved R6 | depth correction | `b2a=B2RT&b2aura=1&b2pf=1&b0=R7B` |
| C | R7 electrical | depth correction | `b2a=B2RZ&b2aura=1&b2pf=1&b0=R7C` |
| Diagnostic | R7 | as shipped, with the overlay | `b2a=B2RZ&b2aura=1&b2pd=2&b0=R7DIAG` |

To see the overlay together with the correction, add `&b2pf=1` to the diagnostic link.

The overlay draws:
- each pellet's id, as `cast.pellet`, with `*` marking a pellet re-aimed at a lock;
- its launch bearing (cyan for a fan slot, violet for a directed pellet) and its path;
- an orange cross at each enemy contact;
- a square at its end, with a letter: `R` range, `W` wall, `V` Vader's catch, `C` room clear, `?` unexplained.

A line at the top summarises the last cast. The overlay never appears without `&b2pd=2`.

## A. The electrical discharge (`&b2a=B2RZ`)

### What it is

- **One added layer**, `ZAP` in `src/systems/b2Thunder.js`, on the blast's own clock (sample 0 = the blast).
- **WHHH:** an air burst (noise in a 3.8 kHz band) that swells with the crack and is gone by about 60 ms.
- **ZZ:** an arc buzz at the reactor bed's own 160 Hz (the R6 rush is pulsed at it too), made of:
  - a band-limited saw, plus noise gated at the buzz rate;
  - per-cycle jitter and a 41 Hz FM for roughness.
  - **Its pitch never glides**; the falling pip was rejected in R5.
- **YYU:** only the timbre moves:
  - three formant bands hold bright for 18 ms, then darken from about 2.6 to 0.9 kHz (F2) and 850 to 380 Hz
    (F1);
  - a short comb with feedback sweeps 0.3 to 2.4 ms with them.
- **Gain and level:**
  - high-passed at 300 Hz, so the low end stays R6's;
  - a tanh drive;
  - level 2.5, the only gain the layer adds.

### How it stays out of R6's way

- **R6 is rendered exactly as approved** and limited by its own limiter, then left alone. The layer is rendered
  separately, through a second instance of R6's room code with R6's parameters, which the room hears through
  its send.
- **The layer is added under its own gain.** Per sample, the gain is the largest that keeps the sum under a
  ceiling of 1.0. It is spread over ±1 ms, smoothed, and released over 30 ms.
- **R6 is never limited harder.** Only the layer yields. In the first 20 ms it averages 0.6 to 0.75: it is
  partly masked by the crack and the body, which leave no headroom there.
- **No blanket compression, EQ or global gain.** `R6_TRIM` (0.70) and `THUNDER.mix.out` are unchanged.
- **Headroom at the master compressor:**
  - R6 peaks at 0.8, which reaches the compressor at −15.5 dBFS;
  - R7 peaks at 1.0, which reaches it at −13.5 dBFS;
  - the threshold is −10 dB.
  - Measured with the game's compressor settings, the Super alone is compressed 0.00 dB in every 5 ms window,
    for both R6 and R7 (`tools/p-comp2.mjs`).
- **The worker and caches are keyed by variant** (`b2Audio.js`). An R7 kit can never play R6's cached render,
  nor R6 R7's. The test A/Bs this on an injected bug.

### Proof that R6 is untouched (`tests/smoke-b2r7.mjs` §1)

- **R6 as approved:** every R6 buffer (wind-up rush, event L/R, three impacts) and stem (energy, dry, body,
  room) hashes identical, at 44.1 and 48 kHz, to the pins taken before B2-R7 touched the file.
- **R6 inside R7:** R7's wind-up rush and impacts are R6's; R6's four post-limiter stems are identical, sample
  for sample, inside R7; the six stems sum to the R7 event (residual 8.6e-8).
- **Hand-over continuity:** the rush across the hand-over is R6's exactly, so the R6 hand-over defect is not
  back. The electrical part then bursts at the blast and falls back:

  | Window after the blast | 0–10 | 10–20 | 20–30 | 40–50 | 60–70 | 100–110 | 150–160 ms |
  |---|---|---|---|---|---|---|---|
  | Rush, R6 = R7 (dB re the wind-up rush) | −0.8 | +0.9 | +0.6 | +0.1 | −1.1 | −4.7 | −7.9 |
  | R7 electrical total (rush + layer) | +7.8 | +5.1 | +4.9 | +5.5 | +2.4 | −0.7 | −2.7 |

  (`audio/rush-handover.json`)
- **No second event, no glide:**
  - The R7 event has no onset R6 lacks, and the layer has none after its own start.
  - Neither the event nor the layer has a falling glide (the R6 detector).
  - On the browser path: the same onset set as R6; no falling glide in either.
- **Where the layer sits:** 82% of its energy is in the first 150 ms and 1.8% under 120 Hz. Its spectral
  centroid is 2.1 kHz at 10 ms and 0.7 kHz at 80 ms (log-spaced).
- **The kit path plays exactly the render.** Browser path against the Node render: a null residual of −57 dB
  (R6: −56 dB), which is B2's idle bed floor (`tools/p-null7.mjs`).
- **Gameplay and visuals unchanged:**
  - B2RZ (with or without the correction) equals B2-B tick for tick (§3).
  - The R7 and R6 fight films are 900 of 900 frames identical.

### Measured on the browser path (full game audio, offline capture on the game clock)

| | R7 | R6 | R7 − R6 |
|---|---|---|---|
| Isolated Super, max momentary loudness (44.1 kHz capture) | −23.3 LUFS | −24.7 LUFS | **+1.4 LU** (48 kHz: +1.1, see below) |
| Isolated, Super-window integrated | −26.6 | −28.3 | +1.7 |
| Isolated, phone band (300 Hz–8 kHz) max M | −25.4 | −27.2 | +1.8 |
| Isolated, mono max M | −26.7 | −28.0 | +1.3 |
| Isolated, true peak (with impacts) | −9.6 dBTP | −12.6 dBTP | +3.0 |
| In the fight, max momentary | −22.1 | −23.1 | +1.0 |
| Punch (first 5 ms RMS peak minus max M), isolated | +3.8 dB | +2.9 dB | the onset is not weaker |

(`audio/levels.md`)

- Offline, from the kit-path renders against R6, the layer adds about +3 dB in 2–4 kHz over 0–60 ms.
- It adds +1 to +2 dB in 1–2 kHz as the formants fall (60–250 ms), and nothing in 60–250 Hz.
- **Sample rate matters.** The capture rig runs at 44.1 kHz. At 48 kHz, which most phones use, the headroom
  gain holds the layer back harder: its minimum is −5.0 dB against −2.6. Kit-path emulation gives +1.39 LU at
  44.1 kHz (matching the capture) and **+1.13 LU at 48 kHz**.
- **Native level: R7 is about 1.1–1.4 LU louder alone.** That comes from the added electrical content, not from
  any change to R6. The matched FLACs remove the level difference.
- **The knob:** `ZAP.level` in `b2Thunder.js` (2.5). For example, 1.5 gives about +0.7 LU.

### Files

- `audio/super-isolated-*` and `audio/super-in-fight-*`: native level, loudness-matched, matched phone-band
  and matched mono FLACs, R7 against R6, from the browser captures.
- `audio/stems/`: the Node renders at 48 kHz, as FLAC:
  - the R6 event and the R7 event;
  - the wind-up rush (shared);
  - the R6 stems (energy, dry, body, room), which are identical inside R7;
  - the R7 layer, direct and through its room.
- `img/isolated-R7-R6.png`, `img/in-fight-R7-R6.png`: waveform and spectrogram from the browser captures.
- `img/closeup-first-350ms-R6-R7-layer.png`: the first 350 ms. The bottom panel is the layer alone, with its
  falling formants (the "YYU").

### What may fall short (critique)

- **Pre-blast window:** the "−20 ms" part of the suggested window is not possible. The blast's moment is known
  only when it happens: the 70 ms wind-up runs under the cast's slow-motion, so 117 ms at 60 fps, and longer at
  lower frame rates. The layer therefore starts at the blast itself (up in 3 ms), on top of the unchanged R6
  rush.
- **First 20 ms:** the layer is partly held back by the headroom gain there. The crack and the body leave no
  room without limiting R6 harder, which the brief forbids.
- **Loudness:** "more WHHHZZYYU" necessarily adds energy, about +1.4 LU alone and +1.0 LU in the fight. If it
  reads as "just louder", lower `ZAP.level`.
- **Synthesis only:** no recorded or licensed material. The network reaches only package registries. Nothing
  copied from any game.
- **R6's "jet comb" never ran.** In R6 the jet comb described in `b2Thunder.js` (a short swept delay in the
  rush) has been inert since R6 shipped: its line was swallowed by a comment. The approved R6 sound is the sound
  without it. It was left inert, and is documented as such, so R6 stays the approved render.

## B. Super projectile integrity

### The contract, verified against the source (not the comments)

- **The fan:** five piercing pellets in a 30° fan, from the muzzle at `PLAYER.radius + 14` = **36 px** from the
  hero's centre (measured in game). Speed 1080, range 620, damage 600 × dmgMult.
- **Velocity and rotation:** each is written only by `Bullet.fire` at spawn. `_steer` runs only with `homing`,
  which is null for the Super.
- **No collider:** no Arcade collider pairs bullets with enemies, so no physical bounce is possible.
- **Exactly four termination paths:**
  - range (`Bullet.preUpdate`);
  - a wall or cover (`handleBulletWallHits`);
  - Vader's DEFLECTION catch (`absorbSuper`);
  - a room change (`_clearRoomEntities`).

  An ordinary enemy cannot consume a pellet, since every consuming branch requires `!b.piercing`. The Bulwark
  field blocks only `!b.piercing` rounds.
- **The hold:** B2-C hold targeting re-aims, at launch, the fan slot nearest each lock along the bearing from
  the hero's **centre** to the lock.
- **Rendering:** under `b2r=4` the pellet is the shipped `bullet-super` sprite, drawn at the shared bullet depth
  **26**. Enemies, the hero and the props are y-sorted (depth = y, in the hundreds).

### The diagnostic (`src/systems/b2Pellets.js`)

- **Installation:** installed from the flagship after the targeting candidate, so its `_superBlast` wrapper is
  the outermost.
- **What it records:**
  - per cast: id, tick, requested and spawned counts, tap or hold, the hold's locks, the fan centre, the
    hero's centre and the real muzzle, the time scale;
  - per pellet:
    - launch: pool slot and generation, fan slot and angle, launch angle, the lock aimed at (with the
      perpendicular miss of that line from the lock's centre against the contact threshold), speed, damage,
      range, pierce, owner, texture, scale, body;
    - every tick: position, velocity, rotation, visible, alpha, body enabled, and whether an enemy sprite is
      drawn over it;
    - every contact: enemy, hp before and after, died, damage, the Bulwark's frontal side, its state before and
      after the sweep;
    - its end: one reason.
- **How unexplained ends are caught:** by a per-instance kill hook with context (wall sweep, enemy sweep,
  Vader's catch event, room clear), and independently by a per-tick state diff.
- **Proven:**
  - Recording (`b2pd=1`) and the overlay (`b2pd=2`) are tick-for-tick identical to flag-off.
  - Injected faults are flagged: a stray kill (`unexplained`, with its stack), a silent deactivation
    (`unexplained-diff`), a 90° mid-flight turn (an anomaly).
- **Found while building it:** a Phaser Text creates its canvas texture under a UUID key, and Phaser's UUID
  draws `Math.random` 31 times. The overlay's 41 labels drew 1,271 values from the gameplay stream and moved a
  seeded fight. They are now built under a private stream, on the first cast.

### The reproduction matrix

- **Setup:** the shipped link plus `&b2pd=1`, seeded and stepped at 60 fps.
- **Touch holds go through the HUD Super button's own handlers.** On a phone any press of 160 ms or more is a
  hold.
- **Taps go through the F key events.**
- **Data:** `matrix/`.
- **Films:** `films/` (60 fps, and 5× slowed), with contact sheets in `frames/`.
  - Each overlay film (`-ov`) was re-rendered after the overlay fix and checked against a headless run of the
    same scenario: the same cast, angles, contacts and ends (`films/*.report.json`).
  - The plain films never used the overlay.

| # | Scenario | Spawned | Ends | Errors in flight | What it shows |
|---|---|---|---|---|---|
| 1 | Empty lane: tap, touch tap, hold | 5/5 | range ×5 | 0 | — |
| 2 | One grunt at 110 px | 5/5 | range | 0 | 5 contacts, all pellets continue |
| 3 | Line of five: tap | 5/5 | range | 0 | 19 contacts |
| 3 | Line of five: 20-tick hold | 5/5 | range | 0 | **5 locks, 4 directed onto one bearing: the fan collapses into one stream (every pair merged)** |
| 4 | Crowd of 24 (immortal dummies): tap | 5/5 | range | 0 | 49 contacts |
| 4 | Crowd of 24: hold | 5/5 | range | 0 | 4 directed, 2 merged pairs (3 visible streams) |
| 5 | Five at near-identical bearings, hold | 5/5 | range | 0 | the fan collapses into one stream |
| 6 | Wide group, a sweeping hold | 5/5 | range | 0 | 5 directed, **up to 89° from the fan's centre** |
| 7 | Moving enemies: tap and hold | 5/5 | range | 0 | locks hit 5/5 |
| 8 | Pivot: a lock on the left, then a drag ahead / the move stick ahead | 5/5 | range (one wall) | 0 | **directed pellets 90° / 153° from the fan's centre: the Super splits into opposite streams; pellets leave the muzzle and cross behind the hero** |
| 9 | Close (70 px) off-axis (50°) lock | 5/5 | range, wall | 0 | perpendicular miss 27.5 px vs threshold 47: hit |
| 10 | Bulwark field facing the hero | 5/5 | range | 0 | 3 frontal pierces, pellets continue |
| 11 | An enemy just in front of cover | 5/5 | range 3, **wall 2** | 0 | two shells end on the cover right after the hit |
| 12 | Into a wall | 5/5 | wall 4, range 1 | 0 | reverse ricochet sparks plus an explosion |
| 13 | Range | 5/5 | range ×5 at 630 px | 0 | they simply stop: no end visual |
| 14 | A real wave's last enemy killed by the Super | 5/5 | range ×5 | 0 | no purge of pellets in flight on a wave clear |
| 15 | Vader, saber down / DEFLECTION | 5/5 | range ×5 / **vader-absorb ×5** | 0 | the designed catch |
| 16 | Six casts 14 ticks apart (pool reuse) | 30/30 | range | 0 | 20 on reused objects, every (object, generation) unique |
| 17 | Cancelled hold, suppressed press, death in the wind-up, restart in flight | — | — | — | no cast / denied / no pellets / no stale pellets |
| — | Real fights, MIXED s6 and SWARM TIDE s3, 10 Supers each (taps and holds) | 50/50, 50/50 | wall 15 / range 35; wall 7 / range 43 | 0 | 0 unexplained; no pellet expired near an enemy |

- **The matrix crowds above use immortal dummies** (1e6 hp), which never die. Real crowds die under the
  Super, so the crowd scenarios were repeated with enemies at their real hp and the sector's multiplier:
  sector 1, where every pellet kills; sector 12, where a grunt survives a pellet; a mixed crowd with Bulwarks at
  sector 6; a line at sector 12; and the real SWARM TIDE wave at peak density. Each ran at 60 fps and at 30 fps,
  as a tap and as a touch hold, with the control and with `b2pf=1`.
  - In every run: 5/5 spawned, 22–34 kills, every end range or wall, zero heading error, nothing
    unexplained.
  - Data: `matrix/killable-crowds-60fps.json` and `matrix/killable-crowds-30fps.json`.
- **"Errors in flight"** is the worst heading, speed and rotation error against the launch, over every live
  tick. It was 0° / ≤2e-16 / 0° in every scenario: **no pellet ever changed direction or speed.** None was ever
  hidden or body-less while alive.
- **Row 17, pauses:** the harness's first attempt released the button after a pause-cancel, and a fresh tap
  fired. The real flow cannot do that: every pause (menu, upgrade draft, dialogue) also pauses the HUD, so a
  release cannot reach the button, and resume resets it without a callback.
- **Row 17, focus loss: a CONFIRMED lead, outside the reported symptoms, NOT fixed.**
  - A touch hold cancelled by window blur (focus loss) leaves the HUD Super button holding its finger,
    because blur does not pause the HUD.
  - Lifting that finger then calls `releaseSuperAim`, which begins and commits a fresh tap: the Super fires
    and the meter is spent (`tools/pblur.mjs`).
  - That breaks B2-C's own cancel contract ("focus loss ... no cast").
  - **Narrowest fix** (in `b2Super.js`, the targeting the brief preserves, so for the HUMAN to authorise):
    after a cancel, ignore the release of the same touch press.

### Root cause per reported symptom

1. **"Super projectiles can disappear after hitting enemy."**
   - **Primary cause, a presentation defect, CONFIRMED on crowds that die:**
     - Pellets are drawn at depth 26. Above them sit every y-sorted enemy sprite, and also the death explosions,
       hit flashes, spark sprays and damage numbers.
     - **Measured by pixels:** each frame the Game scene is rendered with and without the pellets, and the
       difference counted, normalised by pellets in an open lane (0.91–0.96 seen there). Share of each pellet
       actually seen while it crosses a crowd:

       | Crowd | Control | With `b2pf=1` |
       |---|---|---|
       | Real hp, sector 1, tap | **0.45** | 0.96 |
       | Real hp, sector 1, touch hold | 0.38 | 0.79 |
       | Real hp, sector 12, tap | 0.41 | 0.91 |
       | Mixed crowd with Bulwarks, tap | 0.42 | 0.95 |
       | Immortal dummies | 0.28 | 0.51 |

       At 30 fps: 0.37–0.47 in the control, 0.80–1.01 with the flag. Under 25% seen: 6–14 frames of about 47
       in the control, against 0–1 with the flag (`matrix/pellet-visibility-pixels-*.json`).
     - **The pellets are physically alive and flying throughout.** They are simply not drawn where the eye
       looks.
     - **Rendered frames:**
       - **`frames/crowdReal-control-vs-b2pf.jpg`**, the clearest view: the same tap into a dying crowd, with
         the control on top and `b2pf=1` below;
       - `frames/crowdReal-plain.jpg`: the five slugs vanish into the dying crowd;
       - `frames/crowdReal-pf.jpg`: the same with `b2pf=1`;
       - `frames/crowdTap-control-vs-b2pf.jpg`: the immortal crowd.
     - **A tighter metric (enemy bodies within their radius) misses it:** a killed enemy has stopped drawing
       before a pellet reaches its centre. What covers the pellet is the bodies ahead of it and the death and hit
       effects.
   - **Legitimate ends that look like disappearing:**
     - **Cover behind the enemy (row 11):** 15 of 50 pellets in the MIXED fight ended on cover.
     - **Vader's catch (row 15).**
     - **Range expiry at 620 px with no end visual (row 13):** targeting reaches enemies out to 642 px, so a
       pellet can stop exactly at a far target.
   - No pellet was ever consumed by an ordinary enemy (0 of hundreds of contacts).
2. **"A half complete semi arc."**
   - **Designed hold-targeting behaviour (B2-C), reproduced:** on a phone, a press of 160 ms or more is a hold.
     - The nearest enemy locks at once; others lock after 110 ms in the cone.
     - Every lock takes its nearest fan slot and is re-aimed at its target.
     - Locks at similar bearings collapse the fan: lined-up or same-bearing locks put four or five pellets on
       one line, and crowd holds merge pairs.
     - Locks on one side make an asymmetric fan.
   - **With the occlusion above,** half an arc can be invisible inside a crowd.
   - All five pellets always spawned.
3. **"Point somewhere else."**
   - **Designed behaviour, reproduced:** locks persist, and slot takeover has no angle limit. Directed pellets
     left up to 89° (a sweep) and 153° (a pivot) from the fan's centre.
   - **The muzzle offset (Hypothesis D)** adds a parallel offset of up to 36 px between a directed pellet's path
     and its lock's centre.
     - It cannot miss a stationary enemy of any roster radius. The smallest, the swarmling at r 13, has a
       threshold of 27 + 13 − 2 = 38 px, which is over 36.
     - Every lock in the matrix was hit.
     - **No gameplay defect,** so no correction is proposed for it.
4. **"Ricocheted."**
   - No pellet changed direction in flight: 0° heading error across the whole matrix and both fights.
   - **Best explanation:** a directed pellet launched far from the fan's centre (row 8) leaves the muzzle
     fireball and crosses behind the hero, opposite the rest of the Super. It reads as a bounce
     (`frames/pivotMove-ov.jpg`).
   - **Other look-alikes:**
     - the wall-hit reverse spark burst plus explosion (row 12);
     - the forward red spray at each enemy hit;
     - in Vader fights, his single returned orb.

### The correction (`&b2pf=1`, `src/systems/b2PelletDepth.js`)

- **What it does:** each frame, after the simulation and before the render, a live Super pellet takes the depth
  rule of B2's HUMAN-approved rifle streaks (`depth = y + 3`, `b2Feel.js`). It is then drawn over what stands
  north of it and behind what stands south of it, like everything else in the room.
- **What it leaves alone:** texture, scale, rotation, position, body, motion, lifetime and the R4 fireball
  (depth 8010, still above it).
- **Effect:** the share of each pellet seen in a dying crowd rises from 0.38–0.45 to 0.79–0.96 (table above;
  60 and 30 fps).
  - The pellets are then drawn above the death explosions and the hit flashes, which are fixed low-depth
    effects, as well as above enemies north of them.
  - That is a change in draw order, not in any effect's art.
  - What remains hidden is normal three-quarter-view occlusion by bodies in front of the pellet, and the launch
    frames inside the R4 fireball.
- **Balance:** none. It is presentation only, and every flagged fight is tick-for-tick identical to flag-off,
  so hits, kills and damage are unchanged by construction.

### Not changed, for the HUMAN to decide (options)

The hold-targeting fan behaviour is B2-C working as written, and the brief preserves the targeting controls.
Options, each a gameplay change:
- **(a)** Limit how far a lock may pull a pellet from the fan's centre (for example ±30°).
- **(b)** Launch a directed pellet from the barrel position on its own bearing, rather than from the fan's
  muzzle (removes the cross-behind-the-hero look and the up-to-36 px offset).
- **(c)** Spread pellets whose locks share a bearing.
- **(d)** A short range-end fade for the Super, like the rifle's approved range dissipation. This is new art.

## Recommendation for B2 closure

- **Audio:** play A (`B2RZ`) against the control. If the electrical release now reads as part of one blast,
  B2's sound is done. If it reads as "just louder", lower `ZAP.level`; if not electrical enough, raise it.
  R6's impact underneath is untouched either way.
- **What `b2pf=1` fixes, and what it does not:**
  - It fixes **only "disappear after hitting enemy"**: the shells stay visible as they cross a crowd.
  - **It does not change "half arc", "point somewhere else" or "ricochet".** Those are hold targeting working
    as written, and they are unchanged in every link.
  - If C still shows them, the fix has not failed; they are the targeting decision below.
- **How to tell them apart on a handset:**
  - A **quick tap** of the Super button (under 160 ms) is always the plain 30° fan at the nearest enemy.
  - A **press of 160 ms or more** is a hold: it locks and re-aims shells, which makes the collapsed or split
    fans.
  - The diagnostic link shows which shells were re-aimed (`*`) and why each one ended.
- **What would close B2:**
  - your verdict on A against the control, and on C (or B) for the shells' visibility;
  - a decision on options (a)–(d) above for the hold-targeting fan, or keeping it as it is;
  - whether to authorise the focus-loss release fix.
- **Not built and not needed:** a correction for the muzzle offset (it cannot cause a miss) or for the
  pellets' physics (no defect found).

## Verification

- **`tests/smoke-b2r7.mjs`: 58/58** (`suites/smoke-b2r7.txt`).
- **Covering suites against `398de56`** (B2-R6 final, on :5174 for the `--old` comparisons), all passing:
  smoke-b2r6 55/55, smoke-b2r5 63/63, smoke-b2r4 97/97, smoke-b2r3 81/81, smoke-b2r2 62/62, smoke-b2r 38/38,
  smoke-b2t 37/37, smoke-b2c 46/46, smoke-b2 88/88, smoke-b1 71/71, smoke-b0 46/46; P2-A3 scope 4/4;
  controls and restart pass (`suites/`).
- **Production bundle** (`npm run build`, served by `vite preview`): the five links and the default load with
  no page errors, and the worker chunk is emitted.
- **run-all: 47/52, NOT green, none new** (`run-all.txt`, `run-all-reruns/README.md`):
  - champion-placement and captain-closeout fail on `398de56` too, on the same checks;
  - captain-rifle and deflect pass standalone;
  - readability is intermittent on both builds.

## Deploy

`FRIX` was fast-forwarded to `47a286c`, and Pages run #318 succeeded. This record followed as a docs-only
deploy.

## Scope

- **Changed in `src` since `398de56`:**
  - `b2Thunder.js`, `b2ThunderWorker.js`, `b2Audio.js` (A);
  - `b2Pellets.js`, `b2PelletDepth.js` (B, new);
  - the flag lines in `debug.js` and `b2Flagship.js`.
- **Byte-identical to `398de56`:** `b2Reactor.js` (the approved shield and Super art), `b2Feel.js`, `b2Super.js`
  (targeting), `Bullet.js`, `GameScene.js`, `FX.js`, `config.js`.
