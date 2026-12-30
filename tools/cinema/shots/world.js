// THE WORLD: the four arenas before anyone fires. Every move has a reason: something is found, or something passes.
// A take: ticks (60 a second), set(ctx) puts the cast in place, beat(ctx, tick) directs, cam(ctx) returns tick => { x, y, px }.
export const takes = {};
const calm = (x, y, f = 0, life = 0) => (c) => { c.hush(); c.bare(); c.put(x, y, f); if (life) c.lifeTo(life); };
const pre = 90;

// The planet and the destroyer below the lip of the bay, then up over the edge to the hero beside the shuttle.
takes.orbit = { ticks: 660, pre, set: calm(700, 720, -1.9), cam: { tall: (c) => c.cam.keys([[110, 820, 1490, 6], [570, 640, 640, 6]]), wide: (c) => c.cam.keys([[110, 960, 1600, 6], [570, 800, 640, 6]]) } };
// A loader droid on its round, the lane lights running past it.
takes.droid = { ticks: 540, set(c) { c.hush(); c.bare(); c.put(300, 300); c.lifeTo(1200); const l = c.movers(90).sort((a, b) => a.y - b.y); c.mem.d = l[0]; }, cam: (c) => c.cam.follow(() => c.mem.d && { x: c.mem.d.x + 24, y: c.mem.d.y + 20 }, { px: 12, lag: 0.8, lead: 0.1 }) };
// Watched from the gallery.
takes.gallery = { ticks: 480, pre, set: calm(1010, 262, -1.2), cam: { tall: (c) => c.cam.keys([[30, 1130, 262, 10], [450, 1130, 234, 10]]), wide: (c) => c.cam.keys([[30, 1060, 100, 10], [450, 1130, 76, 10]]) } };
// The launch trench: the racked fighter fires up, drops and runs out under the deck, over the planet.
takes.trench = { ticks: 600, set: calm(840, 880, 0, 10200), cam: { tall: (c) => c.cam.still(1010, 740, 6), wide: (c) => c.cam.still(1010, 620, 6) } };
takes.trenchClose = { ticks: 480, set: calm(1000, 720, -1.57, 10900), cam: (c) => c.cam.still(1000, 480, 10) };
// Reactor
takes.ring = { ticks: 540, pre, set: calm(700, 1040, -1.57), cam: { tall: (c) => c.cam.keys([[60, 700, 960, 5], [500, 640, 640, 5]]), wide: (c) => c.cam.keys([[60, 700, 860, 5], [500, 640, 420, 5]]) } };
takes.core = { ticks: 540, pre, set: calm(420, 520, -2), cam: { tall: (c) => c.cam.keys([[60, 420, 520, 6], [480, 290, 300, 12]]), wide: (c) => c.cam.keys([[60, 640, 480, 6], [480, 400, 280, 9]]) } };
takes.shaft = { ticks: 600, pre, set: calm(700, 960, 0), beat(c, k) { const tall = c.view.h > c.view.w; c.thumbs.move(k > 90 && k < (tall ? 150 : 200) ? 0 : k >= (tall ? 150 : 200) && k < (tall ? 205 : 330) ? (tall ? -1.1 : -0.8) : null, 0.7); }, cam: { tall: (c) => c.cam.keys([[60, 620, 760, 6], [400, 800, 700, 6]]), wide: (c) => c.cam.keys([[60, 600, 700, 6], [540, 790, 680, 6]]) } };
takes.heart = { ticks: 600, pre, set: calm(700, 1012, -1.57), cam: { tall: (c) => c.cam.keys([[70, 700, 820, 6], [530, 700, 596, 12]]), wide: (c) => c.cam.keys([[70, 700, 800, 5], [530, 700, 640, 10]]) } };
// Detention
takes.block = { ticks: 600, pre, set: calm(700, 700, 0), cam: { tall: (c) => c.cam.keys([[60, 560, 800, 6], [540, 820, 496, 6]]), wide: (c) => c.cam.keys([[60, 700, 900, 5], [540, 820, 380, 5]]) } };
takes.cells = { ticks: 660, pre, set: calm(560, 130, 0), beat(c, k) { c.thumbs.move(k > 60 && k < 560 ? 0 : null, 0.42); }, cam: { tall: (c) => c.cam.follow(c.cam.hero, { px: 10, lag: 0.5, lead: 0.15, box: [0, 236, 1384, 236] }), wide: (c) => c.cam.follow(c.cam.hero, { px: 8, lag: 0.5, lead: 0.15, box: [0, 118, 1120, 118] }) } };
takes.fans = { ticks: 480, pre, set: calm(1250, 640, -1.2), beat(c, k) { c.thumbs.move(k > 150 && k < 205 ? -0.9 : null, 0.42); }, cam: { tall: (c) => c.cam.still(1290, 560, 9), wide: (c) => c.cam.still(1200, 560, 8) } };
// Vader's chamber
takes.mirror = { ticks: 660, pre, set: calm(800, 1160, -1.57), cam: { tall: (c) => c.cam.keys([[80, 470, 214, 9], [570, 800, 1120, 9]]), wide: (c) => c.cam.keys([[80, 660, 142, 7], [570, 800, 1100, 7]]) } };
takes.sphere = { ticks: 540, pre, set: calm(1000, 900, 3), cam: { tall: (c) => c.cam.keys([[60, 520, 760, 6], [480, 350, 690, 12]]), wide: (c) => c.cam.keys([[60, 640, 700, 6], [480, 430, 660, 9]]) } };
takes.windows = { ticks: 600, pre, set: calm(560, 260, -1.2), cam: { tall: (c) => c.cam.keys([[30, 330, 214, 9], [560, 1170, 214, 9]]), wide: (c) => c.cam.keys([[30, 520, 138, 8], [560, 960, 138, 8]]) } };
