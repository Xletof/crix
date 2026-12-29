# M1 — motion and impact: the audit and the overhaul (2026-12-29)

**Status: a candidate, opt-in, awaiting the HUMAN's handset verdict.** Nothing here is approved and no default changed.
Flag: `&motion=m1`, live only over the approved P1 look (`visualPilot=v2c&polish=p1`).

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
| 4 | **The dash is one standing frame, wobbled ±15°**, with a solid cyan smear of copies and a vector cone. | B | `dashE` `dashN` `dashS` | launch, two flight beats, brake; 3 views |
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

## 2. What was made

- **Hero:** 58 new frames painted from his own V2C sheet: dash 15 (3 views × 5), breathing 9, hurt 8, melee strokes 9,
  somersault 8 and its landing 2, death 7.
- **Enemies:** a fall sheet for each of the roster's bodies, the drone and the three nemesis bodies: 4 views × 6 frames,
  derived in code from the approved art, so a role always falls in its own armour. Dropped guns tumble and lie there.
- **Effects:** a small pixel engine (`m1Fx.js`): sparks, dust, smoke, blood, chips, embers, jet flame, rings, blade arcs,
  glows, blasts, scorch marks and puddles, all on the 4 px grid, all pooled, at most 460 particles.
- **The screen:** a hit lights the edge it came from; a reward lights the rim in its own colour.

## 3. What was proved

`node tests/smoke-motion-m1.mjs` (10 sections, each written to fail on the shipped build where a defect is claimed):

- **The fight is the same.** Seeded replays with dashes, melee chains, Supers, cluster, real damage and a player death:
  player, camera, enemies, bullets and every `Math.random` draw identical on every tick, 9 setups up to 1200 ticks
  (headless, rendered, LOW quality, legacy baseline, `eng=off`).
- **Nothing drawn leaks into the simulation.** What the update reads off each sprite is A's on every tick.
- **Without the flag nothing changed:** same fight, same frames as `e94794a` (section 10, `--old=`).
- **The self-test** injects a random draw and an unrestored pose; both are caught.
- Vader and the Shock Captain are drawn frame for frame as before.
- **A GPU loss is survived** with `?eng=on,keep`: `tests/lab/gpu-loss-check.mjs --x=motion=m1`, 16/16 in WebGL and 13/13
  in the Canvas renderer, every M1 texture back to the same bytes.

**The regression run (default link, on `853b77d`, three suites at a time): 47 of 52, not green.** Each failure was rerun on
its own and against `e94794a`:

| suite | fails | on `e94794a` |
|---|---|---|
| boss-moves | FORCE PUSH: the shove or its dash charge (unseeded fight, known); 3 of 4 reruns | 3 of 4 |
| vader | the power CUTS (a sampling check, known); 1 of 4 reruns | 0 of 3 today; it failed in that code's own full run (`perf-tex/keep.md`) |
| pathing | the sampler reads an efficiency over 1.0, 4 of 4 | 3 of 3 |
| readability | thrown saber's return, 45 px; 2 of 4 | 5 of 6 with three running at once, 0 of 3 alone |
| captain-step | a step after a Super; 2 of 4 | 1 of 3 |

Also run: P1 74/74. P2-A3 84/85: one replay diverged under load, and its section passed 12/12 alone. B2-R10 56/57: its
audio check compares `b2Flagship.js` with `803155a`, and the authorized `b2td` fix changed that file before this phase.
The 20 scope contracts hold; `Enemy.js` is untouched.

Cost, container figures (software renderer: compare A with B only, not with a phone):

| | shipped | M1 |
|---|---|---|
| frame, median | 6.0 ms | 6.1 ms |
| draw calls per frame | 11.8 | 11.4 |
| M1's own work per frame | | 0.18 ms mean, 0.9 ms p99 |
| textures | | +40, 3.3 MB |
| painting at load | | about 105 ms |
| passes into the floor texture, 25 s of heavy fighting | | 101, for 267 marks (they are queued and drawn together) |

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

1. Dash in all directions. Does he fly, and does it still feel instant?
2. Kill with the blaster, the blade, the Super and the cluster. Is each death different and satisfying, or too much?
3. A crowded wave. Can you still read bullets and threats at every moment?
4. Take hits and die once. Do you know where it came from without the red screen?
5. The A08: any new stutter, above all on explosions and at the end of a wave?
