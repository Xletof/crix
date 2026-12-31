# What CRIX is: its look, voice and timing

> HUMAN, 2026-12-31: "the latest works and the videos are CRIX's EXACT soul." W2 "gave a language much better than before."

This page puts that soul into words for whoever designs next. **The two quotes are the HUMAN's. Everything below is an agent's reading of the approved works**, open to correction; where it and the
works disagree, the works are right. See them first: `docs/evidence/cinema/three-films.jpg` (stills in order, two rows a film: PATCH NOTES, COUNT, COLORS; the MP4s are with the HUMAN, not in Git),
`docs/evidence/world/{hangar,reactor,detention,chamber}.jpg`, `docs/evidence/shots/super.jpg`, `docs/evidence/zones/floor.jpg`, and the title screen.

## In one breath

A small armored man on a big cold deck. Everything around him is heavy, dark and quiet, so the few things that glow mean something. The game takes the fight seriously and itself not at all.

## The world

- **Heavy things, really there.** Blue-gray steel, crates with yellow corners, machines, one light from the upper left, hard shadows down to the right. Wear has a cause.
- **Quiet ground, loud events.** The deck is the darkest, calmest plane. Brightness is spent on what acts.
- **Signs belong to the place.** The best lettering in the films is painted on the deck: the numerals of COUNT are worn, stand under the crates and are walked over. Not a layer of glass in front.
- **One man, small, near the middle, with room around him.** He is recognized by helmet, cape and blue ring. The HUMAN found the closest shots "too zoomed" and wanted him "more centered".

## The drawing

Rules with their reasons: `models.md`, `shots.md`, `zones.md`, `motion.md`. What they share:

- One upright grid, 4 px a cell in the game. Whole cells only: nothing scaled, turned or softly faded. Things end by losing cells and dropping down their ramp.
- Outline first, then masses, then the one thing only this object has, detail last. It must read as a filled silhouette.
- Few shades, one job each: lit top edge, body, dark underside. White is heat: it comes at the start of a hit and is gone at its end.
- The logo is the shortest example: a slab with a lit edge and a dark front, white-hot when it lands, red when it has cooled.

## Color has a job

| color | it means | in the films' own words |
|---|---|---|
| red | danger; Vader; the name CRIX | RED MEANS MOVE. |
| orange | an explosion that has happened | ORANGE MEANS TOO LATE. |
| green | their fire | GREEN MEANS GO. (the joke: it does) |
| blue | him; the tagline | BLUE IS YOU. / AND HIM. (the Captain) |
| purple | the marksman | PURPLE IS FAR AWAY. / AND PATIENT. |
| white | troopers; heat; plain speech | TROOPERS ARE WHITE. / WERE. |
| gray, black | floor; no floor | GRAY IS FLOOR. / BLACK IS NOT. |

A color used as decoration takes a word out of this language. Lettering in the films: ink `#080a12`, pale `#eef3fa`, steel `#8e9eb8`, red `#ff2020`, sky `#90d8ff`, gold `#ffd050`; paper cards for the lessons.

## The voice

- **Short, flat, true.** A capital-letter sentence of two to six words, then a period. HE IS A CIRCLE. / HE HAS A GUN. / WE ADDED VADER.
- **The joke is in the next line**, or in the picture that disagrees. IT IS A STEALTH GAME. / IT IS NOT A STEALTH GAME. The text never laughs, explains or uses an exclamation mark, except when he must MOVE!
- **Honest about itself.** Bugs, five redesigns in two days, HIS HITBOX IS STILL A CIRCLE. Every number shown was real.
- Numbers are characters: 5 PELLETS, 3 LIVES, WE LOST COUNT., 0 LIVES.
- Not: lore paragraphs, SYSTEM / PROTOCOL / INITIALIZING talk, praise for the player, brackets round titles.

## The type

A chunky pixel alphabet of its own, 10 cells high, 53 characters: `tools/cinema/films/font.json`. Pale with an ink edge, few sizes, always at whole cells. It types or rises letter by letter, unevenly
inside a cell row, and is legible within a third of a second. One line at a time, one idea a picture.

## The timing

- **A beat.** The films are cut on 24 frames (0.4 s), and events land on it.
- **Quiet, then the hit, then a breath.** The whole impact is on one frame; what follows only cools down. The logo works because everything before it is still.
- **A transition is an object passing**: a bolt drags the next build in, a door shuts, an iris closes on him, a hatch falls. Not a fade.
- **Cuts carry the action through:** he keeps running and the world changes around him.
- Sound: short, dry, in the picture's place. Silence is used.

## Carrying it into an interface (questions, not decisions)

- What would this screen be if it were a thing on the deck: a hatch, a crate lid, a stencil, a wall panel, a lamp?
- Which single thing on it glows, and what does that color mean?
- What can go? The films hold one idea a picture.
- Where is its flat, true line? A result screen, a pause and an empty record are all places for one.
- Does it answer in the same frame as the thumb? Drama may follow an input, never delay it. What is seen every minute gets less of it than what is seen once.
- Would it still be CRIX with the logo covered? A neon box with rounded corners in a sci-fi font would not.
