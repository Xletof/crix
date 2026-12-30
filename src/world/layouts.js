// THE SECOND CANDIDATE'S FLOOR PLANS (`&world=w2`). Room pixels, the same units as data/rooms.js. The shell of each room stays:
// size, gates, way in, way out, so waves arrive as they always have. What changes is what stands, and what is missing.
//
// `pits` are holes in the deck: nobody walks over one, everybody can shoot over one, and a dash clears one (228 px).
// Rects [x, y, w, h]. Painters read the same numbers, so the picture and the body cannot disagree.
// Cover stands on the middles of the 80 px cells enemies navigate by (40, 120, 200 …): off them, they stall against its corners.
const c = (x, y, tex = 'ch-crate-a') => ({ x, y, tex }), box = (x, y, bodyW, bodyH) => ({ x, y, tex: 'prop-crane', solid: true, bodyW, bodyH });
export const LAYOUTS = {
  // THE LAUNCH TRENCH: a slot down the deck with fighters racked in it. One wide bridge, one long way round, or jump.
  hangar: {
    pits: [[1000, 200, 120, 360], [1000, 840, 120, 560]],
    cover: [c(760, 280), c(680, 520), c(840, 920), c(680, 1080), c(840, 1240), c(1240, 600), c(1240, 840), c(600, 600)],
    props: [box(420, 470, 150, 190), box(420, 1140, 300, 70), box(1320, 470, 160, 60), box(1320, 1030, 160, 60), box(1240, 225, 60, 50)],
  },
  // THE RING: the core stands in the middle of the room in its own open shaft. You fight around it, and across it.
  corridor: {
    pits: [[508, 621, 384, 158], [621, 508, 158, 384], [565, 565, 270, 270]],
    cover: [c(920, 360), c(1080, 920), c(280, 920), c(440, 1160), c(440, 280), c(920, 1160)],
    props: [box(700, 790, 200, 120), box(1160, 1190, 190, 60), box(1230, 480, 190, 60)],
    terminals: [{ x: 280, y: 420 }],
  },
  // THE BLOCKS: two cell houses stand in the hall and make it three streets with four corners.
  detention: {
    cover: [c(360, 280), c(1240, 280), c(360, 1080), c(1240, 1080), c(600, 680), c(1160, 680)],
    props: [box(260, 1240, 200, 110), box(800, 470, 400, 170), box(800, 1100, 400, 170), box(1240, 550, 120, 60), box(360, 950, 120, 60)],
  },
  // THE ABYSS: the floor is gone on both sides of the nave, and black monoliths stand where the desks were.
  vader: {
    pits: [[1300, 300, 120, 400], [180, 900, 120, 460]],
    cover: [c(440, 440), c(1160, 440), c(440, 1160), c(1160, 1160)],
    props: [box(340, 740, 220, 120)],
  },
};
/** Where a painted object stands, in texels: the middle of its front edge. */
export const coverAt = (plan, i) => [plan.cover[i].x / 4, plan.cover[i].y / 4 + 10];
export const propAt = (plan, i) => [Math.round(plan.props[i].x / 4), Math.round(plan.props[i].y / 4)];
