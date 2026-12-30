// THE SECOND CANDIDATE'S FLOOR PLANS (`&world=w2`). Room pixels, the same units as data/rooms.js. The shell of each room stays:
// size, gates, way in, way out, so waves arrive as they always have. What changes is what stands, and what is missing.
//
// `pits` are holes in the deck: nobody walks over one, everybody can shoot over one, and a dash clears one (228 px).
// Rects [x, y, w, h]. Painters read the same numbers, so the picture and the body cannot disagree.
const c = (x, y, tex = 'ch-crate-a') => ({ x, y, tex }), box = (x, y, bodyW, bodyH) => ({ x, y, tex: 'prop-crane', solid: true, bodyW, bodyH });
export const LAYOUTS = {
  // THE LAUNCH TRENCH: a slot down the deck with fighters racked in it. One wide bridge, one long way round, or jump.
  hangar: {
    pits: [[1000, 200, 120, 360], [1000, 840, 120, 560]],
    cover: [c(760, 300), c(720, 520), c(880, 920), c(680, 1080), c(880, 1200), c(1240, 600), c(1240, 860), c(600, 640)],
    props: [box(420, 470, 150, 190), box(420, 1140, 300, 70), box(1330, 440, 160, 60), box(1330, 1040, 160, 60), box(1250, 240, 60, 50)],
  },
  // THE RING: the core stands in the middle of the room in its own open shaft. You fight around it, and across it.
  corridor: {
    pits: [[508, 621, 384, 158], [621, 508, 158, 384], [565, 565, 270, 270]],
    cover: [c(960, 320), c(1100, 960), c(280, 960), c(440, 1160), c(480, 280), c(960, 1160)],
    props: [box(700, 790, 200, 120), box(1150, 1230, 190, 60), box(1230, 480, 190, 60)],
    terminals: [{ x: 280, y: 420 }],
  },
  // THE BLOCKS: two cell houses stand in the hall and make it three streets with four corners.
  detention: {
    cover: [c(360, 280), c(1240, 280), c(360, 1080), c(1240, 1080), c(560, 700), c(1160, 700)],
    props: [box(260, 1240, 200, 110), box(800, 470, 400, 170), box(800, 1100, 400, 170), box(1240, 545, 120, 60), box(360, 940, 120, 60)],
  },
  // THE ABYSS: the floor is gone on both sides of the nave, and black monoliths stand where the desks were.
  vader: {
    pits: [[1300, 300, 120, 400], [180, 900, 120, 460]],
    cover: [c(440, 440), c(1160, 440), c(440, 1160), c(1160, 1160)],
    props: [box(340, 740, 220, 120)],
  },
};
