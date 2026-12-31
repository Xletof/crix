# How the overhaul was made

Written 2026-12-31 on the HUMAN's word: "Let's save everything save how we did it because all of this development was gold material." It covers the
phases M1, W1, S1, F1, Z1 and C1 (2026-12-29 to 12-31). The rules of each part are in its own page (`motion`, `world`, `models`, `shots`, `zones`, `carry`); this one is
what they have in common: how to get from a sentence said on a phone to something the HUMAN calls perfect. Status is in `HANDOVER.md` §0, not here.

## From his sentence to the change

1. **Keep his words.** Quote them in the handover and at the top of the page. "Running right and shooting right, the bullets seem to be closer apart" is a better
   specification than any paraphrase; it names the case to measure.
2. **Reproduce it as a number and as a picture before touching code.** 62, 100 and 138 px. A strip in which the helmet rises two cells and the gun does not move at all.
   If neither shows what he saw, the complaint has not been understood yet.
3. **When a word can mean two things, look at what he points at.** "Dash" was built as a flight, then as a slide; he meant the step dash the Shock Captain already
   had. Two rounds were lost to not asking which example in the game he had in mind.
4. **Try the ideas on paper first** when it is physics. The obvious fix (give a round his speed as it leaves) was simulated first and showed new
   rounds overtaking old ones the moment he turns. It never reached the game.
5. **Fix the cause, then its look, and say what it costs.** Evenly spaced rounds are slower when he backs away; he was told so with the hit counts, and decided.
6. **Ask few things, answerable with a thumb on the screen.** "Too much, too little, or right?" gets an answer. A list of flags does not.

## What made it look good

- **One language, no exceptions on screen.** Upright 4 px cells, five shades a colour, nothing turned, scaled, blurred or faded. Most of the gain came from
  removing the last smooth things (rings, warnings, flashes, bolts), because one smooth circle makes everything beside it look unfinished.
- **Shape before detail.** Fill it with one colour: is it still him, and which way does he face? Then masses by value, then one light from the upper left.
- **Weight is delay.** The body lands, the gun follows a frame later and goes further, the muzzle last. The same rule makes cloth, corpses and recoil work.
- **Movement comes from one table.** The gun and the painted hands read the same eight numbers, so they cannot come apart.
- **He aims one way and runs another.** Every pose, effect and check has to hold for all 64 pairs. A pose judged only running forward is judged in the rare case.
- **Things join.** A round leaves the barrel as drawn, a strike stands where the round ended, a shadow lies where the light says.

## How it goes on top of a frozen game

- **A flag, a module of its own, installed from `PreloadScene`.** Without the flag nothing is installed: that is proven by a seeded fight, tick for tick.
- **Draw-time swap.** Put the new picture on at the game's `prerender`, take it off at `postrender`. Game code never sees it, so a frozen file's picture
  changes without the file.
- **The shipped effect still runs, unseen.** It draws from the fight's random stream; removing it changes the fight.
- **Wrap the instance, unwind in reverse.** Last on, first off, and a test that restarts the game several times and counts what is left.
- **When the rule itself changes** (C1), have one author for the value and keep everything else (damage, reach, hit circle) demonstrably equal.

## How it was checked

- **Look at every picture.** Tests never found an ugly pose. Strips from all directions found the stock over the visor, the smeared swarmling, feet pointing apart.
- **Every new check is run against a planted mistake** (`--fault=<name>` in the suites). The aim-lead check passed with a wrong lead at first: B2 caps its lead, so hits could not
  show it. It was replaced by one that measures the aim.
- **An odd number is followed to its cause.** 42 hits of 60 was a second wave the rig had not noticed, not the game.
- **A failure under load is rerun alone, then on the previous build,** before it is called anything.
- **After a deploy the live page is played,** not only loaded.

## The tools (`tests/rigs/`)

| file | use |
|---|---|
| `strip.mjs` | the hero in rows of pictures, any travel x aim x fire x dash. Used after every change of a pose |
| `film.mjs` | the same thumbs on two builds, before over now |
| `prev.sh` | another commit on :5174 |
| `pool.mjs` | suites several at a time |
| `live.mjs` | the deployed pages, really run and shot in |
| `look.mjs` | the full look as one string, for all of them |

## Still good to know

- Colours carry meaning: red is danger, green is enemy fire. When the Super went orange he missed the red and white: an approved colour is part of the design.
- Things he praised are the reference for the next ones. When a new part is judged, put it beside those.
- A gap in a stream seen from the deck and seen from him are two different things; so is the end of a round's flight (`carry.md`, "Where a round ends").
