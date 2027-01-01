# The interface audit and the research, 2026-12-31

What was wrong with the interface as it shipped (build `0cbf600`, pictures in `../ui-baseline/screens.jpg`), what other games and the platform rules say, and what CRIX took from it.
The result and its rules: `docs/engineering/ui.md`. After pictures: `after.jpg` here. Findings are an agent's. **HUMAN verdict, 2027-01-01, after playing it on the phone: "Okay all is approved". The interface is APPROVED / FROZEN.**

## What was audited

Every file that draws interface: the ten scenes, `HUD.js` (2048 lines), the five control widgets, the slicing lock, the banner module, the combat text, the labels that stand in the world, the loading line,
the lost-picture card. Read in full and photographed at 720x1280.

## Findings

**No language.** At least seven separate button implementations; rounded vector boxes with neon borders; two web fonts (Orbitron, Rajdhani) next to a pixel world; about 26 type sizes and over 100 colours;
some 85 separate text objects. Cover the logo and any of these screens could belong to any science-fiction game.

**Colour did not mean anything.** In CRIX red is danger, green is their fire, blue is him. The interface used red for lives, for ammunition, for the room's name and for ordinary banners; green for medals; yellow for
incoming shots; magenta for Vader off the screen.

**Too small to read.** Labels of 13 to 17 px on the 720 px picture are 6.5 to 8.5 CSS px on a phone (one CSS px is about 1.85 to 2 of ours).

| screen | what was wrong |
|---|---|
| title | old blocky portrait next to the new logo; a tip that named controls the game no longer has; records in a box over the logo |
| briefing | twelve lines of lore in SYSTEM voice before the first shot |
| pause | seven buttons of equal weight; RESTART and QUIT ended a run on one stray tap; DEBUG offered as loudly as RESUME; slider labels on their tracks |
| controls, debug | their own look again; labels wider than their buttons |
| upgrade draft | three cards of text without a picture, coloured at random; the price as loud as the gain |
| dialogue | portraits from the old sprites, not the repainted fighters |
| results | everything the same size; the lower third empty; RETRY ENDLESS wider than its button |
| HUD, top bar | eight readouts at 15 to 20 px in seven colours; lives drawn as red blades cut off by the screen's edge |
| HUD, hit and low health | smooth red arcs that looked like danger zones on the floor; a red wash over the fighters exactly when he must see them |
| HUD, banners | long lines over the upper play area in SYSTEM voice; the duel bar ran under the pause button (#25) |
| HUD, contextual button | TAKEDOWN / HACK lay over the blade's button, and half of it lay in the aim stick's half: a tap there could also fire a shot |
| controls | translucent discs that belong to no place |
| super button | the pulse on each hit reset the button's size to 100%, whatever size the player had chosen |
| between places | seven different fades |

**Cost.** Canvas text is redrawn and uploaded to the GPU on every change (score, wave, health, damage numbers, points); arcs, chevrons, vignette, tint, duel bar and gauges were rebuilt as vector shapes every frame.

## Research

**Read from search results only: this session's network blocked the pages themselves**, so these are the summaries a search returned, not quotations checked at the source.

| source | what the search result said | what CRIX does with it |
|---|---|---|
| Dead Space (Game Developer and others) | three or four readouts at a time, placed in the fiction; not right for every game | the interface is made of the deck: lids, painted numbers, lamps, doors |
| [Persona 5's menus](https://www.pcgamer.com/games/rpg/persona-series-director-says-atluss-flashy-menus-are-actually-really-annoying-to-design) | the style is the game's identity, and the early menus were hard to read and needed much tuning | style never at the price of reading: large type, one idea a screen |
| [Into the Breach](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-) | "sacrifice cool ideas for the sake of clarity every time" | what is not needed in the next second is not on the HUD |
| [Beastieball](https://gamedeveloper.com/art/deep-dive-developing-a-clear-and-consistent-visual-language-in-the-ui-of-beastieball) | restrictions made the interface clear | one alphabet, few sizes, three lids, a palette with a job for each colour |
| [Fortnite on phones](https://dev.epicgames.com/documentation/fortnite/designing-for-mobile-in-fortnite?lang=en-US) | show only what matters now; at most five or six active controls | the knife and the slice exist only while they can be used |
| Leap of Fate ([dual-stick controls](https://gamedeveloper.com/design/everything-i-learned-about-dual-stick-shooter-controls)) | a scheme that never requires looking at the HUD | ready is a shape (the lid stands up, its lamps blink) before it is a colour |
| Brawl Stars (a general guide, not its designers) | strong contrast, oversized icons, simple layouts | one icon a control, an ink line round everything |
| Pixel-art interface guides ([one of them](https://indieklem.substack.com/p/19-the-diegetic-dilemma-benefits) on the diegetic side) | one pixel size, whole multiples, no smoothing, limited colour under text | one cell, 4 px of the picture; letters at whole multiples of its half, 2 px a dot at the least |
| Xbox accessibility guidelines [101](https://devdocs.xbox.com/gaming/accessibility/xbox-accessibility-guidelines/101), [102](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/102) | text 18 px high at 100 DPI on a phone; contrast 4.5:1, 3:1 for large text | see the note below |
| Touch targets: Android 48 dp, Apple 44 pt, [WCAG 2.2](https://www.w3.org/WAI/WCAG22/understanding/target-size-minimum.html) 24 px at least | | a lid's touch area is at least 88 px of the picture, about 44 to 48 CSS px |
| Menu feel (blogs, a rule of thumb) | the press answers at once; 150 to 200 ms for a change of screen | a lid goes down in the same frame; a door takes 150 ms to shut and 200 to open |

**Note on text size.** The smallest letters are 20 px capitals in a 26 px line, 13 to 14 CSS px on a phone: larger than the 13 to 17 px type they replace, but still under the guideline's 18. What he reads in a fight is above
it: the score, the banners, the medals (39 px and up). The 26 px line is left for labels.

## What is unique to CRIX

The films gave the answer, not the other games. The interface is **on the deck**: a button is a lid you push down, a score is painted on the floor and worn, a change of place is a blast door with the next sector's number on
it, and the dark closes on him when he falls. It says one flat, true sentence at a time.
