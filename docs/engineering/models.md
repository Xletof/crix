# The models (`&model=s1`) — opt-in candidate, not approved

Every fighter repainted so that its shape survives at the size a phone shows it. Same sheets, same frame sizes, same frame
order as the shipped art, so hitboxes, AI, gait and animation code never notice.

## The shape language

One texel is 4 px on screen. A fighter is 16 to 22 texels tall. At that size a drawing is read in this order: outline against the
floor, the big masses (helmet, chest, legs), the one thing only this role has, and last of all detail.

1. **Silhouette first.** Filled with one colour, each model still says who it is and which way it faces. Front, back and side
   are three different silhouettes: in the side view the chest is narrower, the near arm lies over it, the kit sticks out behind.
2. **Three masses, three values.** Helmet, torso, legs each have their own brightness step. Two neighbours never share one.
3. **Nothing that matters is one texel wide.** Legs and arms are 3 texels or more plus outline (2 for the marksman's and the
   swarmling's). A lone texel is an eye, a lamp or a glint on metal. No knee dots, no one-texel straps, no checkerboards.
4. **Overlap is drawn.** A nearer part cuts a dark seam into the farther one (`part(z)` + `finish({ seam })`), so an arm over a chest of
   the same colour is still an arm.
5. **Light from above.** Each mass: lit top edge, mid body, dark underside. A dark model (gunner, marksman, Vader, the nemeses)
   carries a bright cool RIM along helmet, shoulders and the upper edge of arms and boots: on a dark deck the rim is the model.
6. **A part keeps its shape.** The helmet is the same helmet in every frame of a facing. Walking moves parts by whole texels.
7. **Feet are boots.** Each boot is a solid block with a lit toe or instep. In every walk frame you can count two legs: the far one
   darker, the lifted one clearly off the ground row, a gap or a seam between them.
8. **Same person.** Colours, helmet type and role gear of the approved concept stay. This is the same roster drawn better.
9. Red and bright green are signals. Use only the accents the shipped model already has.
