# The interface as it ships, 2026-12-31 (before the renovation)

![every screen](screens.jpg)

Build `04c85ec`, 720x1280, left to right, top row then bottom: title with a record, records, mission briefing, HUD without flags (hurt man, red wash), HUD with the look candidates (V2C, P1, P2-A3, M1, W2, S1, F1, Z1, C1; without the B2 Super flags), pause;
controls editor, upgrade draft, dialogue card, result of a lost endless run, result of a won campaign, debug. Same pictures again: `node tests/shot-ui.mjs <outdir> a|b|c` (dev server up).
The cards are opened directly with sample data (the dialogue without its bust, so a plain red disc shows). A computer at phone size, not a phone.

## The brief (HUMAN, 2026-12-31, verbatim)

> "We will now handle all the UI and MENU we need big audits research and renovation. Everything clicks until now we have to catch the VIBE and represent that on the menu and UI as well. Our design
> language and how good games and gaming UIs look and we will make better the best one because it's ours, own unique and not generic. Still intuitive and smart in design like the videos."

Answers the same day, after the handover's questions (verbatim):

> "NEW UI goes live everyone. HUD and everything goes in the audit everything is subject. W2 was perfect perfect lock it in and approve. ITs so good gave a language much better than before. They are so good
> perfect I love it actually the latest works and the videos are CRIX's EXACT soul."

## Seen while photographing (observations, not an audit; nothing was changed)

- Only the name on the title and the arena with the full look speak the pixel-art language. Every panel is a rounded vector box with a thin neon border and Orbitron / Rajdhani text.
- "RETRY ENDLESS" is wider than its button on the endless result screen. "CHAMP: LOW HEALTH" too, in debug.
- Pause: the slider labels sit on their tracks. DEBUG is offered to every player, in the same style as RESUME.
- Both result screens leave the lower third of the phone empty, and TARGET NEUTRALIZED nearly touches the frame.
- The hero on the title and the briefing is the old blocky portrait, next to the new logo.
- The records window lies over the title's logo and buttons, dimmed.
- At low health the red wash covers the whole arena, fighters included.
- Known before: the shipped banner clips at the canvas edge (register #23, fixed under `&polish=p1`), the duel bar runs under the pause button (#25).
