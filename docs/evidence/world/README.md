# The living arenas: audit, two playable candidates, and the plan (2026-12-30)

**Round 1 was played: "Very very good", but too flat, and some fighters lose their shape. Both are answered in [`depth.md`](depth.md);
the pictures and the film on this page show the rooms before that pass.**

**HUMAN verdict, 2026-12-31: "W2 was perfect perfect lock it in and approve." W2 is APPROVED / FROZEN; W1 was not chosen.** As written on 2026-12-30: two opt-in candidates awaiting the handset verdict. The default game did not change. The four arenas stay
frozen until the HUMAN says otherwise.

HUMAN brief: *"I want to dramatically audit the next visual overhaul the levels and textures. WE can do outstanding jobs more
alive environments and better levels. Create the most ambitious plan aiming biggest jump in quality. I want you to make
candidates and show me."*

| | what it is | link: the flagship plus |
|---|---|---|
| **W1, the living arenas** | the same four floor plans, repainted and relit from nothing, with life in them. The fight is identical, tick for tick | `&world=w1` |
| **W2, the new levels** | W1's look on four new floor plans: a launch trench, a ring round an open core, cell-block streets, an abyss | `&world=w2` |

Full links:

- W1: `https://xletof.github.io/crix/?visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1&motion=m1&world=w1`
- W2: the same with `&world=w2`. Compare: the same without `&world`.
- One room at once: add `&room=corridor` (the Reactor), `detention` or `vader`; without it a run starts in the Hangar. The
  shipped rooms need `&encdbg=1&room=…`, which also shows a debug overlay.

`film.mp4`: shipped, W1 and W2 side by side, one scripted run through each room. `hangar.jpg`, `reactor.jpg`, `detention.jpg`,
`chamber.jpg`: the whole room, shipped, W1, W2.

## 1. The audit

Method: every room photographed at the phone's framing and as a whole map, then the code behind each picture read.

| # | finding in the shipped rooms | cost | in the candidates |
|---|---|---|---|
| 1 | **Four rooms, one picture.** All four are the same dark grey deck with other furniture. Without the props you cannot tell where you are | the run has no places in it | four palettes, four light sources, four outsides: blue steel over a planet; molten core over a shaft; violet steel lit from under the floor; black mirror and starlight |
| 2 | **Nothing is lit.** Lamps are glowing stickers. No lamp shapes a floor, a wall or a crate; nothing casts a shadow | flat, no depth, no time of day | every texel carries its direction, height and gloss, and is lit by the room's real lamps: falloff, cast shadows, contact shade, reflections |
| 3 | **Nothing moves** but particles | the station is empty | section 2 |
| 4 | **Black void beyond the walls**, up to 40% of the phone's screen near an edge | the arena is a rug in the dark | hulls, a planet with a Star Destroyer, the shaft, the station's skin, in parallax |
| 5 | **A red film over the whole screen** (`_applySectorTint`: 5% to 20% red, growing with the sector) turns every palette to brown mud | kills any colour in the art | off in the candidates |
| 6 | **Pixels of four sizes**: fighters in 4 px pixels, floor lines of 1 px, smooth round blobs, translucent rectangles | does not read as pixel art | one pixel size, 4 px, for everything in the world |
| 7 | **You can walk on the walls**: the wall art covers the first 116 px of floor that everybody can walk on | looks broken at every edge | walls stand outside the walkable floor |
| 8 | **The cover is decoration.** Boxes on a grid in an open square: in the Hangar an enemy has a line to you 83% of the time | every room plays the same | W2, section 3 |

## 2. What lives in them (W1 and W2)

- **Hangar:** officers pacing behind lit gallery glass; loader droids on their rounds that bolt from gunfire; welding arcs under
  the gantry; landing lights running down the lane; fighters crossing the planet, one passing overhead as a shadow.
- **Reactor:** the core breathes and the whole room breathes with it; packets of fire run down the troughs; the shaft falls away
  under the gratings you stand on; steam; a lamp that is failing.
- **Detention:** prisoners moving behind the slots of their doors; two ceiling fans turning their shadows across the floor; light
  up through the slots of the walk.
- **Vader's chamber:** a polished floor that reflects everyone in the room; window light laid across it with the shadows of the
  bars; the meditation sphere glowing.
- **Everywhere:** gates slide open when they send someone; the exit unseals green; LIGHTS OUT is a second full painting of each
  room on emergency power; fighters stand on their shadows; shots and explosions light the deck; whoever stands
  behind a tall object shows through it.

## 3. The new levels (W2)

Size, gates, way in and way out are the shipped ones, so waves come as they always have. One new idea: **a hole in the floor.
Nobody walks over it, everybody can shoot over it, and your dash clears it.** Enemies must go round.

| room | plan | the decision it gives you |
|---|---|---|
| Hangar | **The launch trench.** A slot down the deck with fighters racked in it, which launch. One bridge, one long way round | hold the bridge, or jump |
| Reactor | **The ring.** The core stands in the middle in its own open shaft | which way round, and who you can see past it |
| Detention | **The blocks.** Two cell houses make three streets and four corners | break the line, choose the street |
| Vader | **The abyss.** The floor is gone on both sides; monoliths stand where the desks were | an escape he has to walk around |

Measured with the same waves and the same spots (24 s per run): enemy time without a line to you, shipped to W2: Hangar 17% to 31%,
Reactor 11% to 23%, Detention 26% to 34%, Vader 14% to 10% (his room stays an open duel floor on purpose). Enemy time spent
stalled for more than 1.5 s without a line to you: Hangar 2.4% to 0%, Reactor 0% to 0%, Detention 3.8% to 2.8%, Vader 0% to 0%.
In both versions of Detention the stall is one enemy at the south gate. Vader and the champions walk round a hole too.

## 4. The plan from here

Each step is its own candidate on the phone. Nothing starts without the HUMAN's word.

| step | what | why it is the next biggest jump | needs |
|---|---|---|---|
| **1. Choose** | W1, W2 or a mix, room by room | everything below is built on it | the phone verdict |
| **2. Fighters in the light** | hero and enemies take the light of the spot they stand on: orange beside the fire, ice blue under the windows, dark in the corners | the rooms are now lit and the people in them are not | the word on roster visuals (frozen) |
| **3. Rooms that break** | crates splinter, screens die, lamps can be shot out and their light goes with them; burns and wreckage stay until the room is cleared | the fight leaves a mark, and cover becomes a clock | the word on cover (gameplay) |
| **4. One event per room** | Hangar: a fighter launches and its wash clears the bridge. Reactor: the core overloads and a wave of heat sweeps the ring. Detention: a cell break, prisoners fight beside you. Vader: a pane cracks and the room starts to vent | each room gets a moment you tell someone about | design approval of each |
| **5. The way between** | no more cut to the next room: doors, a lift down the shaft, a walk along the hull | the run becomes one station instead of four arenas | the word on room changes |
| **6. A station that falls** | sector by sector the same rooms go from calm to battle stations to burning: new lamps, smoke, breaches, through the painters that exist | endless gets a story and stops repeating | step 1 |
| **7. New places** | the hull outside, the throne approach, a compactor whose walls close, a foundry of moving belts | variety: four rooms are not enough for endless | steps 1 and 4 |

Recommended order after the verdict: 2, 3, 6, then 4, 5, 7. Steps 2 and 6 give the most picture for the least risk, because rooms
are now programs: a new lighting of a room is a list of lamps, not a new painting.

## 5. What it costs

- **Fight:** W1 is the same fight as the shipped game over 900 ticks in each of the four rooms (positions, health and the count of
  random numbers). W2 changes the fight on purpose.
- **Memory:** 2.9 to 3.5 MB of texture per room, against about 9 MB for the shipped Hangar floor.
- **Loading:** rooms are painted beside the game, not in it, 0.6 to 0.9 s each on this machine. A room that is not ready is
  entered at once on a bare floor and dressed when its picture arrives.
- **Drawing:** in software rendering W1 takes 49 to 59 ms a frame against the shipped 52 to 61: from 8% faster to 8% slower, by
  room. W2 is at worst 15% slower (the Reactor).
  This is a comparison in a container. **Neither phone has been measured.**

## 6. Tests

- `smoke-world`: 116 checks, all pass (paint rules 66, same fight 6, rooms 32, holes and links 12).
- Full suite at `351f0a6`: **50 of 54, not green.** boss-moves, pathing and music-tiers also fail on the previous live build
  `ab5eb3e`, run beside it. vanguard-front failed one check in the loaded run and passed 30 of 30 on its own. Two changes came
  after that run, the show-through and the room links, both in `src/world/install.js`, which does not run without the flag;
  `smoke-world` ran again.
- `smoke-motion-m1`: 82 of 82. `smoke-b2r10`: its one known failure, the authorized `b2td` diff.

## 7. What to judge on the phone

1. Is this the jump you meant? Which of the four rooms is best, and which is weakest?
2. Can you still read everything in a big fight: white armour, dark marksmen, green shots?
3. W2: does jumping the trench feel good? Do you ever get stuck at an edge, or fall short?
4. The mirror floor and the turning fans: alive, or distracting?
5. Is it as smooth as before on the A08?
