# M1 — motion and impact: the audit and the overhaul (2026-12-29)

**Status: a candidate, opt-in, awaiting the HUMAN's handset verdict on its second round (M1.1).** No default changed.
Flag: `&motion=m1`, live only over the approved P1 look (`visualPilot=v2c&polish=p1`).

**First round, HUMAN on the phone:** *"Almost everything is perfect its very good. My feedback is on the dash. Flying dash
is cool nice animation but relative to the speed of the dash and animation I think a sliding dash that is swift and clean
and crisp and strong landing but smooth would be better. We need to capture the best sliding animation and the FEEL it
gives while playing. Audit the rest of all new candidates again and try to look for edge improvements because it is almost
perfect."* So: the FLYING DASH is REJECTED. It is replaced by a slide, and the rest was audited again (section 1b).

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
| 4 | **The dash is one standing frame, wobbled ±15°**, with a solid cyan smear of copies and a vector cone. | B | `dashE` `dashStop` `dashSE` `dashFire` `dashChain` `dashN` `dashS` | a slide: drop, down on the deck, two ground beats, the boot bites, up; 5 views (it flew in the first round: rejected) |
| 5 | **The hero has no death.** Red screen, his gun vanishes, he stays standing. | B | `death` | thrown, bounced, down; the pack shorts out |
| 6 | The hero has no hit reaction: a white silhouette, no pose, no direction. | B | `hurt` | thrown-back pose away from the shot, two beats |
| 7 | Melee turns the whole sprite (±26°, the finisher a 360° spin), so every pixel shimmers. | B | `melee` | weight-shift poses; a painted somersault and landing |
| 8 | Every role dies the same way, whatever killed it. | B | `cut` `super` `bomb` | shot: topples. Blade: cut in two. Super: burns to embers. Blast: in pieces |
| 9 | Enemies have no hit reaction: four ticks of solid white per hit, so a target under fire is a white blob. | B | `hit-grunt` | two ticks, then the head and shoulders snap away |
| 10 | Everyone stands frozen on one frame. | B | `idle` | hero and roster breathe |
| 11 | Enemies shoot and bite without moving (their guns' approved kick aside). | B | `fire` `bite` | shoulders ride the shot; biters lunge |
| 12 | Enemies pop in fully lit on one tick. | C | `spawn` | the first 230 ms come out of the dark |
| 13 | Explosions are a 3-frame starburst scaled up: 3 to 10 px pixels in a 4 px world, no smoke, no debris. | C | `cluster` `bomb` | three painted sizes, 12 frames: flash, fire, smoke, holes |
| 14 | Mixed languages: smooth vector rings, cones and discs over pixel art; drones bleed. | C | all | one 4 px grid; drones leak oil |

**Kept, because it is already good:** the V2C hero and roster art, gait v2, the P1 weapons, the P2-A3 muzzle and
tracers, the whole B2 Super and its pops, the Bulwark field, the camera, the arenas. M1 sits under all of them.

## 1b. The second audit: M1 against itself

**The slide** (`slide-was-*`: the rejected flight above or left, the slide below or right). The dash's speed, distance and timing are the game's
and did not change; what changed is what 240 ms of it look and sound like:

| ms | what happens | what it is for |
|---|---|---|
| 0 to 30 | he drops, the pack kicks once, dust goes flat behind him | the input is answered on the next frame |
| 30 to 62 | the lead leg shoots out, hip to the deck | the weight goes down, not up |
| 62 to the end | low and long, cape streaming; two bright lines and sparks off heel and knee; two echoes tied to him | speed is drawn on the floor, so it reads at full pace |
| the tick he stops | the boot bites: a hot contact point, a wedge of grit thrown on ahead, the echoes fold into him | the strong part: all his momentum arrives in one tick |
| +58, +62, +66 | crouch, rise, settle; walking on cuts it short | the smooth part: no pop back to standing |

It has five painted views (sideways, both diagonals, toward and away), works out of a sword stroke, chains, and turns
round on the spot. A gun that is firing stays on its true line, so aiming through a slide is what it was. **Sound:** the
shipped whoosh still plays; under it a thin scrape lasts exactly as long as the slide, and the bite has a low thump a phone
can move. `&m1snd=0` turns those two off.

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

## 2. What was made

- **Hero:** 78 frames painted from his own V2C sheet: slide 31, breathing 9, hurt 8, melee strokes 9, somersault 8 and its
  landing 6 (3 views), death 7.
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
  same way against `e94794a` (section 10, `--old=`).
- **The slide:** its beats in order in each view, one landing, on the tick he stops; standing again within 250 ms; the
  sound draws nothing from the fight's random stream.
- **The self-test** injects a random draw and an unrestored pose; both are caught.
- Vader and the Shock Captain are drawn frame for frame as before.
- **A GPU loss is survived** with `?eng=on,keep`: `tests/lab/gpu-loss-check.mjs --x=motion=m1`, 16/16 in WebGL and 13/13
  in the Canvas renderer, every M1 texture back to the same bytes.

**The regression run (default link, on `1d2bbfd`, three suites at a time): 48 of 55 suites, not green.** (The 52 of the
first round plus P1, P2-A3 and B2-R10.) Each failure was rerun, alternating with the build that was live (`d20fd12`):

| suite | fails | reruns, this build | reruns, `d20fd12` |
|---|---|---|---|
| boss-moves | a different check each time (FORCE PUSH, the painted zone, standing among them) | 4 of 4 fail | 4 of 4 |
| flight | peak speed or sink over the cap | 3 of 4 | 3 of 4 |
| pathing | the sampler reads an efficiency over 1.0 | 4 of 4 | 4 of 4 |
| deflect | the blade is fastest as it arrives | 1 of 3 | 2 of 3 |
| captain-closeout | the punctuation queue, the edge of the danger ring | 2 of 3 | 2 of 3 |
| fx-p2a3, section 7 | a SWARM TIDE replay leaves its twin at tick 1280 | 5 of 5 | 3 of 4 |
| b2r10 | `b2Flagship.js` is not `803155a`'s (the authorized `b2td` fix) | same file | same file |

None is new. The P2-A3 one deserves a look of its own: the seeded SWARM TIDE fight stops repeating itself at tick 1280 with
M1 off, on both builds. This suite's own parity runs stop at 1200.
The scope contracts hold; `Enemy.js` is untouched; the self-test catches both injected faults; the production build is clean.

Cost, container figures (software renderer: compare A with B only, not with a phone):

| | shipped | M1 |
|---|---|---|
| frame, median | 4.3 ms | 4.0 ms (no difference beyond noise) |
| draw calls per frame | 11.8 | 11.3 |
| the same, mean, phone-sized page (measured in the first round) | about 124 | about 128 |
| textures, at the size the GPU holds them | | +54, 7.4 MB |
| painting at load | | about 105 ms (the first round: 50 ms on the same day) |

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

1. Dash in all directions, and stop dead after one. Is it swift, is the landing strong, and is it still smooth when you run
   on? With sound: do the scrape and the thump add to it, or get in the way?
2. Three strokes of the sword on one man: does the blade hit when the hit lands?
3. Kill with the blaster, the blade, the Super and the cluster. Is each death different and satisfying, or too much?
4. A crowded wave. Can you still read bullets and threats at every moment?
5. Take hits and die once. Do you know where it came from without the red screen?
6. The A08: any new stutter, above all on explosions and at the end of a wave?
