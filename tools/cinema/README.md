# The Cinematic Capture Rig

Films CRIX from inside the game, on any commit, with a camera of its own. Nothing under `src/` knows it exists: the rig is served next to
the game by its own dev server and is never part of a build. Plan, shot list and results: `docs/evidence/cinema/`.

## Film something

```sh
npm ci
export CINEMA_OUT=/tmp/masters CINEMA_WT=/tmp/crix-worktrees     # masters; checkouts of old commits

node tools/cinema/shoot.mjs --only=C03 --sheet=12 --format=tall    # a strip of 12 stills, in seconds: judge the take first
node tools/cinema/shoot.mjs --only=C03,W1*                          # the lossless masters
node tools/cinema/shoot.mjs --missing                               # the whole reel, whatever is not filmed yet
node tools/cinema/export.mjs --to=/tmp/cut                          # MP4s, silent copies, sound, variants, manifest, contact sheet
```

`--ref=<commit>` and `--look=<name or flags>` film any clip on another build or with other candidates, everything else unchanged. Run two or
three `shoot.mjs` side by side on four cores (about 0.2 s a frame each at 1080x1920; `ss: 2` costs double). `--reel=film/shots.mjs` films another shot list, `--4k` draws
3840x2160 (about 0.6 s a frame each), `--range=from-to` keeps only those ticks of a take, `--log` prints what the take noted. Do not edit `page/` or `shots/` while filming: the
files are served live.

## Where things are

| File | What it does |
| --- | --- |
| `reel.mjs` | Every clip as data: build, look, room, take, formats. Add a line to add a clip. |
| `shots/*.js` | The takes: who stands where, what the hands do, where the camera goes. |
| `builds.mjs` | Flag sets by name; each `w1-*` adds one candidate, so a matched pair differs by one thing. |
| `notes.mjs` | What an editor is told about each clip. |
| `page/rig.js` | Boots a build, steps it, films it. `page/camera.js`: still, keys, follow, between, blend. |
| `page/actors.js`, `page/thumbs.js`, `page/bot.js` | Place enemies and bosses; press the phone's own controls; play by itself. |
| `page/clock.js` | One clock, one line of random numbers, sound rendered offline. |
| `film/` | ROUNDS, the film: its shot list, `timeline.json` (the edit), `cut.py` (picture), `sound.py` + `instruments.py` (score, rooms, foley, mix). |
| `serve.mjs`, `crew.mjs` | A dev server per commit (old ones from detached worktrees), the browser, the encoder. |

## A take

```js
takes.super = {
  ticks: 300,                                              // 60 a second
  pre: 20,                                                 // played before the clip starts
  set(c) { c.hush(); c.put(700, 1000, -Math.PI / 2); c.spawn('shielded', 700, 560); c.P.superCharge = 4; },
  beat(c, k) { if (k >= 45 && k < 118) c.thumbs.super(-Math.PI / 2); if (k === 118) c.thumbs.fire(); },
  cam: { tall: (c) => c.cam.still(700, 790, 9), wide: (c) => c.cam.still(700, 800, 8) },
};
```

`cam.still(x, y, px)`, `cam.keys([[tick, x, y, px], ...])`, `cam.follow(target, { px, lag, lead, box })`, `cam.between([[a, weight], ...])`, `cam.blend(a, b, from, to)`.
`px` is output pixels per art texel at full size: 6 is the game's own scale on a 1080-wide picture, 12 is a close-up. Whole numbers stay
perfectly sharp; a move that changes `px` needs `ss: 2` in the reel.

Three views: `tall` 1080x1920 and `wide` 1920x1080 hide the interface, health bars and damage numbers; `game` is the phone's whole screen.

## What is true about the footage

- **Offline, not real time.** One tick of 1/60 s, one drawn picture. The 60 fps are real pictures, and say nothing about performance.
- **Repeatable.** The same clip films to the same pictures every time, and the interface and clean views of a take are the same fight tick
  for tick. Both were checked, and both broke during the work: real time leaking into the scene start moved one tween by a frame, and hiding the game's
  camera between frames stopped its shake drawing random numbers.
- **The game's own.** Art, physics, damage, effects and sound are untouched. Placement, inputs and camera are ours, and every clip says so in
  the manifest (`sceneType`). Only the `gameplay` takes leave the hero mortal.
- The far pictures (planet, stars) keep the distance the player sees from the same spot.
- Old builds run as they were. A build that lacks something (a dash, a room) simply does not do it.

## Traps

- A room ends: above its walls there is nothing painted. Keep the frame inside or it shows black (portrait at 6 px: centre y of 488 or more).
- The far pictures are only as big as the phone can ever see. The W1 Hangar's is 1216 px wide: no landscape version of `W01`. Vader's ends at the top, the right and
  the foot of his windows if the camera goes where the game's cannot: look for hard black edges in the sky.
- `?nodlg=1` is always on; without it a boss waits for a conversation.
- Masters are lossless RGB H.264 in Matroska, about 0.1 MB a frame. Some players refuse them; `export.mjs` makes what people open.
