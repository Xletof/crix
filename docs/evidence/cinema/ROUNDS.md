# ROUNDS: a CRIX film

1:49, 3840x2160, 60 frames a second, stereo. A small droid does its rounds through the station; a man goes through it with his own kind of rounds; the score is a round,
one tune in three phrases that fit over each other. The droid's wheels keep its beat (150 a minute, 24 frames) and the rifle fires its sixteenths (6 frames, the game's
own cadence). The only word on screen is painted on the floor.

## Sources

Every picture is the game's own, drawn at 3840x2160 by the capture rig (`tools/cinema/`), one simulation tick a frame. No stock, no generated images, no colour grade.
**D** directed: positions, inputs and camera are ours, he cannot die, the interface is hidden. **G** gameplay. **E** an older or plainer build, gun held on a mark.

| At | Length | Take | Place | | What |
| --- | --- | --- | --- | --- | --- |
| 0:00.80 | 18.4 s | R01 | Hangar | D | The planet, the lip of the bay, a droid at work, a pair of boots. One take. |
| 0:19.20 | 2.4 s | R03 | Hangar | D | The far gate opens on five of them. |
| 0:21.60 | 2.8 s | R04 | Hangar | D | They fire first. He answers. |
| 0:24.40 | 2.4 s | R15 | Hangar | D | Down the launch lane. |
| 0:26.80 | 3.2 s | R05 | Hangar | D | A nemesis (armored, swift) slides in and brings the hammer down. |
| 0:30.00 | 0.8 s | R08 | Hangar | D | A chain of Demolishers. |
| 0:30.80 | 6.4 s | R09 | Reactor | D | Out of the fire, up to the whole ring. |
| 0:37.20 | 11.2 s | R10 | Reactor | **G** | **Real gameplay, 11.2 s, no cut**: real waves, normal health and damage, bars and numbers on, played by the test bot (seed 4253). |
| 0:48.40 | 4.0 s | R11 | Reactor | D | The Super along the ring, and the one it missed. |
| 0:52.40 | 7.2 s | R12 | Detention | D | Past the cells and into the light. |
| 0:59.60 | 3.6 s | R13 | Detention | D | The droid stops at the sill and turns back. |
| 1:03.20 | 11.2 s | R14 | Vader's chamber | D | From the door to the dais. The lights dip. |
| 1:14.40 | 1.2 s | R16 | Vader's chamber | D | The shove. |
| 1:15.60 | 2.0 s | R17 | Vader's chamber | D | The thrown blade. |
| 1:17.60 | 1.6 s | R22 | Vader's chamber | D | Blade to blade. |
| 1:19.20 | 3.2 s | R18 | Vader's chamber | D | Lights out. |
| 1:22.80 | 0.5 s | E1 | arena | E | `e74def1`, 2026-05-26: the first day. |
| 1:23.30 | 0.4 s | E2 | arena | E | `017cf36`, 2026-05-27: the Western. |
| 1:23.70 | 0.4 s | E3 | arena | E | `8a106bb`, 2026-05-27: the first Star Wars build (it makes no sound of its own here). |
| 1:24.10 | 0.3 s | E4 | arena | E | `3990ad5`, 2026-07-11: the hordes. |
| 1:24.40 | 0.3 s | E5 | arena | E | `848224d`, 2026-08-09. |
| 1:24.70 | 0.2 s | E6 | Vader's chamber | E | `0b8a32e` with no flags: what the game ships today. |
| 1:24.90 | 0.2 s | E7 | Vader's chamber | E | `0b8a32e` with the approved look (V2C, P1, P2-A3). |
| 1:25.10 | 1.8 s | R19 | Vader's chamber | D | The same gesture, now: the Super in the dark. |
| 1:28.46 | 4.0 s | R20 | Vader's chamber | D | Lights on. He is gone. |
| 1:32.46 | 15.0 s | R21 | Hangar | D | The droid goes on with its rounds, over the title. |

**Build.** All R takes: `0b8a32e` with the newest candidates on. **None of these is the game's default, and these six are experiments still waiting for a phone verdict:** the living
arenas `world=w2`, motion `motion=m1`, the repainted fighters `model=s1`, the pixel fire `shots=f1`, the pixel rings `zones=z1`, the even rounds `carry=c1`. The film approves
none of them. Under them: V2C, P1, P2-A3 and the B2 Super, approved and opt-in.

## What exists only in the film

- The word CRIX on the lane's floor (painted in memory in `takes.title`; the lane's "327" is the game's).
- The droid's routes, where it stops, and the droid in Detention doing what it does. The droid itself is the game's.
- In the duel: no troopers called in, and Vader held to his marks between moves. The moves are his own, with their own timing and damage.
- The R20 room without him: placed, not the game's victory sequence.

## Sound

- **From the game:** every shot, hit, explosion, blade, hammer and Super, from each take's own soundtrack, in place. Levels are ours.
- **Made for the film, all computed in `instruments.py` and `sound.py`:** the rooms, the droid (motor, wheels, voice), boots, doors, relays, the ship's engines, the low booms, the
  score. No samples, no library, no licensed music.

## What the film does not say

It was drawn offline, frame by frame: it says nothing about how the game runs on a phone. Except for the 11.2 seconds marked G it is not a playthrough.

## Make it again

```sh
export CINEMA_OUT=/tmp/film CINEMA_WT=/tmp/crix-worktrees PYTHONDONTWRITEBYTECODE=1
node tools/cinema/shoot.mjs --reel=film/shots.mjs --format=wide   # masters, 1080p (the sound is made from these); --4k [--range=from-to] for the picture
cd tools/cinema/film
python3 sound.py /tmp/film /tmp/rounds.wav                   # needs numpy and scipy
python3 cut.py /tmp/film-4k /tmp/picture.mp4 --size=3840x2160
ffmpeg -i /tmp/picture.mp4 -i /tmp/rounds.wav -c:v copy -c:a aac -b:a 320k -movflags +faststart ROUNDS.mp4
```

The edit is `timeline.json`: takes, in and out points, in frames.

## The upright cut

0:26, 1080x1920. Ten of the same takes, tick for tick, with a second camera framed for a phone held upright (`upright(...)` in `shots/rounds.js`), cut by `vertical.json` and laid on the
film's own mix by `vertical_sound.py`. All of it is directed; there is no gameplay stretch in it. In the title shot the man who fires stands further down the room, out of the taller frame.

```sh
node tools/cinema/shoot.mjs --reel=film/shots.mjs --format=tall
python3 cut.py /tmp/film /tmp/upright.mp4 --timeline=vertical.json && python3 vertical_sound.py /tmp/rounds.wav /tmp/upright.wav
```
