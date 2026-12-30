# M1 — motion and impact: the audit and the overhaul (2026-12-29)

**Status: a candidate, opt-in, awaiting the HUMAN's handset verdict on its third round (M1.2).** No default changed.
Flag: `&motion=m1`, live only over the approved P1 look (`visualPilot=v2c&polish=p1`).

**What the HUMAN said on the phone, round by round:**

1. *"Almost everything is perfect its very good"*, but the FLYING DASH is REJECTED ("a sliding dash that is swift and clean
   and crisp"). Also: audit the rest again (section 1b).
2. The SLIDE is REJECTED: *"I was trying to mean that I wanted a STEP DASH like we have on that enemy … The animations you
   did are very good but my problem is going diagonally there should be animations too."* On the walk: *"look at the feet
   facing outward each other it looks bad"*. On the dash: *"like how XLR8 from Ben 10 starts run and stops run. It should'Nt
   be that fast but take the motion and animation aspect"*, *"IT shouldn't be tooo stretched of a figure"*, and *"MOST
   IMPORTANT … IT SHOULD LOOK PROPER DASHING WHILE FIRING IN ANY OTHER DIRECTION"*. And the game *"started slow motion at
   first second and then … the whole game was faster"*. Section 1c.

HUMAN brief: *"I want to audit and overhaul the visual effects and animations. More animations for enemies and player
(dashing is simple tween now could be dash animation and better visuals) … I want a good audit and set our quality
level much much higher."*

**Play it** (the approved flagship plus M1):
`https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1&motion=m1`

**Compare:** the same link without `&motion=m1`.

In every `.gif` the shipped flagship is on the left and M1 on the right; in every `.png` it is the rows above the yellow
bar. Same seed, same tick, same crop (`tests/shot-motion-m1.mjs`).

## 1. The audit

Method: every action filmed tick by tick on the approved flagship, then the code behind each effect read. Severity is
what it costs the player: **A** hides the fight or shows something broken, **B** an action with no animation, **C** style.

| # | finding in the shipped flagship | sev. | film | M1 |
|---|---|---|---|---|
| 1 | **The dead are never seen.** The corpse slide and fade run at depth `y - 2000`, below the floor (-10). Every enemy blinks out into a ring and red dots. | A, defect | `die-*` | bodies fall, bounce, lie, thin out |
| 2 | **Full-screen flashes as everyday feedback**: every dash (cyan), every hit taken (red), the melee finisher (blue), WAVE CLEAR! (green, on the wave's last kill), room clear, heal. The screen goes blind when it matters most. | A | `dashE` `hurt` `melee` `wave` | none on the screen; light at its edge |
| 3 | **Hit enemies flip to face the camera for one tick**, 140 ms after a hit, whatever way they face (the hit handler plays the front idle; the gait corrects it a tick later). | A, defect | `hit-grunt` | the tick shows the frame before it |
| 4 | **The dash is one standing frame, wobbled ±15°**, with a solid cyan smear of copies and a vector cone. | B | `dashE` `dashStop` `dashSE` `dashFire` `dashChain` `dashN` `dashS` | a step dash, eight ways under any aim (section 1c; it flew in round 1 and slid in round 2: both rejected) |
| 5 | **The hero has no death.** Red screen, his gun vanishes, he stays standing. | B | `death` | thrown, bounced, down; the pack shorts out |
| 6 | The hero has no hit reaction: a white silhouette, no pose, no direction. | B | `hurt` | thrown-back pose away from the shot, two beats |
| 7 | Melee turns the whole sprite (±26°, the finisher a 360° spin), so every pixel shimmers. | B | `melee` | weight-shift poses; a painted somersault and landing |
| 8 | Every role dies the same way, whatever killed it. | B | `cut` `super` `bomb` | shot: topples. Blade: cut in two. Super: burns to embers. Blast: in pieces |
| 9 | Enemies have no hit reaction: four ticks of solid white per hit, so a target under fire is a white blob. | B | `hit-grunt` | two ticks, then the head and shoulders snap away |
| 10 | Everyone stands frozen on one frame. | B | `idle` | hero and roster breathe |
| 10a | **The run is a standing man swapping his feet**, in profile with the far boot pointing backward. The diagonals borrow the side view. | B | `walk` `runSE` `runNE` | a painted run in five views and eight ways; both boots point where he runs |
| 10b | **While he shoots he is one frame**, legs included: he slides over the deck. Nothing shows that he aims one way and travels another. | A | `runS-fireN` `runE-fireW` | the legs keep running, backward when he backs away |
| 11 | Enemies shoot and bite without moving (their guns' approved kick aside). | B | `fire` `bite` | shoulders ride the shot; biters lunge |
| 12 | Enemies pop in fully lit on one tick. | C | `spawn` | the first 230 ms come out of the dark |
| 13 | Explosions are a 3-frame starburst scaled up: 3 to 10 px pixels in a 4 px world, no smoke, no debris. | C | `cluster` `bomb` | three painted sizes, 12 frames: flash, fire, smoke, holes |
| 14 | Mixed languages: smooth vector rings, cones and discs over pixel art; drones bleed. | C | all | one 4 px grid; drones leak oil |

**Kept, because it is already good:** the V2C hero and roster art, gait v2, the P1 weapons, the P2-A3 muzzle and
tracers, the whole B2 Super and its pops, the Bulwark field, the camera, the arenas. M1 sits under all of them.

## 1b. The second audit: M1 against itself

Its slide is gone. What it found in the rest still stands:

**The rest**, found by filming every action tick by tick and by three independent reviews of the code and the films:

| found in the first round | now |
|---|---|
| On the flagship M1 moved the wrong gun (P1's hidden one), so his real gun hung in the air while he was hit | the gun he is holding goes with the body |
| Backing away upward, his gun slipped behind him for a tick at a time | drawn in this tick's order, not the last one's |
| The blade and the lunge ran on two clocks: it passed the target before or after the hit | the blade crosses the target on the tick the hit lands, in his fists |
| Vader and the Captain bled M1's blood when hit | they keep their own look entirely |
| A body blown up by another body's blast lost its fall | each death keeps its own |
| Men shot from below or above still fell sideways; some fell from a front view they were never in | falls up and down the screen, from the frame he was last drawn in |
| Pieces of a man facing left were cut from the wrong side; burning men were drawn under the floor's marks | fixed |
| Severed and blown-up bodies kept their lamps lit | lamps go out on every kind of death |
| Bodies and dropped guns could lie on top of a warning ring, or slide into a wall | under every warning, inside the room |
| Past the limit, the oldest bodies vanished together | at most 12 dead; the oldest thins out, one at a time |
| Smoke ended in one pop; blood came out in a ball | smoke is eaten from its rim; blood strings out along the shot |
| The camera's punch cropped the red rim of a hit | the rim is fixed to the glass |
| Sparks and dust were counted per frame, so a 120 Hz phone drew twice as many | counted per second |

## 1c. The third round: two directions, one man

This is a twin-stick game: most of the time he aims one way and moves another, and no frame ever showed it. Now the helmet,
trunk and gun face the **aim**; the legs, the lean and the cape belong to the **travel**. Within a quarter turn of the aim his legs
point along the travel; behind him, he backs away and the stride runs backward. Eight aims by eight travels, for the run,
the run while shooting, and the dash.

**The step dash** keeps the game's speed, distance and 240 ms. Its shape is XLR8's start and stop, held to a compact figure (he
leans 3 to 4 cells, his feet stay under him):

| ms | what he does | what the floor and the air do |
|---|---|---|
| 0 to 34 | drops and is leaning before he has gone anywhere | two jets and flat grit at the spot he leaves; a white contour behind him |
| 34 to 190 | the legs run under him in 40 ms beats, the cape streams back along the travel | three exposures of him on the way, the newest the strongest |
| the last 48 | both heels go out ahead, he sits back against his own weight | the jets fire the other way; the contour jumps to his front |
| the tick he stops | he folds down over his boots | grit and sparks go on ahead without him; the thump |
| +60, +62 | rises, stands; running on cuts it to 38 ms | |

The grammar (jets at the origin, exposures on the way, a contour on the side the force is on) is the Shock Captain's, in the
hero's own cyan. **Sound:** a short burst as he leaves and a low thump as he lands, under the shipped whoosh (`&m1snd=0`: off).

**The slow start, found on this link and fixed for the whole game** (engine fix `clock`, `src/systems/frameClock.js`). Phaser caps every frame at 16.67 ms for 120 frames after
boot and after every return to the page. A phone that is slower than 60 fps in those seconds plays in slow motion, then
jumps to full speed. Measured on a throttled browser: 0.19 to 0.48 of real speed for 5.5 seconds, then 1.0. With M1: 1.0 from the
first half second. A frame that takes too long is dropped instead of played back fast. Made the default on
2026-12-30 (HUMAN: "Fix the normal game"; register #38; numbers and checks in `clock.md`).

**Also found while filming:**

| found | now |
|---|---|
| Moving the gun left B2's reactor skin behind: two guns a few pixels apart | everything drawn on the gun moves and sorts with it |
| Running up a diagonal the gun lay across his back | he holds it beyond himself |
| The red sight line trailed him by a frame: 16 px off the barrel in a dash (shipped) | it leaves from where he is |
| The jets of a skid up the screen burned over his chest | under him, always |

## 2. What was made

- **Hero:** 81 frames painted at load (breathing, shots, hurt, melee strokes, somersault, landing, death) and 120 sets of
  eight, one for each aim, travel and action (run, shoot, dash), each painted the first time it is wanted (about 1 ms) or in a
  quiet moment before that. All of them together take 5.4 MB on the GPU.
- **Enemies:** a fall sheet for each of the roster's bodies, the drone and the three nemesis bodies: 8 views × 6 frames,
  derived in code from the approved art, so a role always falls in its own armour. Dropped guns tumble and lie there.
- **Effects:** a small pixel engine (`m1Fx.js`): sparks, dust, smoke, blood, chips, embers, jet flame, rings, blade arcs,
  glows, blasts, scorch marks and puddles, all on the 4 px grid, all pooled, at most 460 particles.
- **The screen:** a hit lights the edge it came from; a reward lights the rim in its own colour.

## 3. What was proved

`node tests/smoke-motion-m1.mjs` (12 sections, each written to fail on the shipped build where a defect is claimed):

- **The fight is the same.** Seeded replays with dashes, melee chains, Supers, cluster, real damage and a player death:
  player, camera, enemies, bullets and every `Math.random` draw identical on every tick, 9 setups up to 1200 ticks
  (headless, rendered, LOW quality, legacy baseline, `eng=off`).
- **Nothing drawn leaks into the simulation.** What the update reads off each sprite is A's on every tick.
- **Without the flag nothing changed:** same fight, same frames as the previous live build `d20fd12`, itself checked the
  same way against `e94794a`; this round against `2af1b01` (section 10, `--old=`).
- **The step:** its beats in order in eight directions, one landing on the tick he stops, standing again within 150 ms.
- **All 64 pairs of aim and dash, while firing:** the body faces the aim, the legs take the dash, the gun is where the shipped game
  has it on every tick.
- **The run:** eight ways; the legs move while he shoots; the stride runs backward when he backs away.
- **One game speed** at 60, 40, 30 and 20 fps from the first frame; the same check fails with `?eng=off` (now `tests/smoke-clock.mjs`).
- **The self-test** injects a random draw and an unrestored pose; both are caught.
- Vader and the Shock Captain are drawn frame for frame as before.
- **A GPU loss is survived** with `?eng=on,keep`: `tests/lab/gpu-loss-check.mjs --x=motion=m1`, 16/16 in WebGL and 13/13
  in the Canvas renderer, every M1 texture back to the same bytes.

**The regression run (default link, on `a3d061b`, three suites at a time): 50 of 55 suites, not green.** Each failure was
rerun next to the build that was live (`2af1b01`), both at once:

| suite | fails | this build | `2af1b01` |
|---|---|---|---|
| vader | "the power CUTS": 1 of 116 checks, a sampling check (the first changed frame it sees is at 0.36 to 0.57, it wants 0.6) | 6 of 6 fail | 2 of 2 |
| flight | the sink over the cap | 4 of 4 | 3 of 3 |
| pathing | the sampler reads an efficiency over 1.0 | 4 of 4 | 3 of 3 |
| fx-p2a3, section 7 | a SWARM TIDE replay leaves its twin at tick 1280 (register #37; solved 2026-12-30, a test-rig trap: `clock.md`) | not rerun; the same three checks, the same tick as in round 2 | failed in round 2 |
| b2r10 | `b2Flagship.js` is not `803155a`'s (the authorized `b2td` fix) | same file | same file |

None is new. boss-moves, deflect and captain-closeout, which failed in round 2's run, passed in this one: they come and go on both
builds. The M1 suite itself: 89 of 89 checks (85 since its clock section moved to `tests/smoke-clock.mjs`).
The scope contracts hold; `Enemy.js` is untouched; the self-test catches both injected faults; the production build is clean.

Cost, container figures (software renderer: compare A with B only, not with a phone):

| | shipped | M1 |
|---|---|---|
| frame, median | 3.6 ms | 3.8 ms (no difference beyond noise) |
| frame, 95th percentile | 43.6 ms | 36.8 ms (the same) |
| draw calls per frame | 11.8 | 11.3 |
| the hero's textures, all painted, on the GPU | | 5.4 MB |
| the slowest frame the first time a new way is run or dashed, shield up | | 4.6 ms, once |

**Not measured: a phone.** The A08 is the one to watch, in a crowded wave.

## 4. Not in M1, and what I would do next

These need the HUMAN's word because they touch approved systems:

1. **Vader and the Shock Captain** still use the old language: whole-body flashes, vector rings. They are the biggest
   remaining gap, and frozen.
2. **Enemy wind-ups.** Guns warm up at the muzzle; no body braces before it shoots. Better tells would change how a fight
   reads, so it is a design decision, not polish.
3. **The Super's red screen** on cast is part of the approved B2R package. It is now the only everyday full-screen flash.
4. **Damage numbers, CRIT! and banners** are smooth type over pixels and cover the kill they announce.
5. **The two defects (rows 1 and 3) are in the default game too.** M1 fixes them only behind its flag.
6. **The low-health warning** (`HUD._drawVignette`, frozen) is three smooth solid red bands per side. Next to M1's dithered
   hit edge it looks like a second style, and below 30% health the two lie on top of each other.

## 5. What to look at on the phone

1. Run and dash along the diagonals. Then dash one way while shooting another, straight backward too. Is he one man?
2. Dash and stop dead. Is the start quick, is the stop strong, is he compact enough?
3. The side run: do the feet read right now?
4. Load the link cold. Does the game start at its normal speed?
5. With sound: do the burst and the thump add to the dash, or get in the way?
6. The A08: any stutter the first time you run or dash a new way?
