// MOVEMENT, close enough to read every drawing. The same script runs on every build that has these controls, so three dashes can be
// laid side by side: same floor, same direction, same framing, same tick.
export const takes = {};
const PI = Math.PI, stage = (x, y, f = 0) => (c) => { c.hush(); c.bare(); c.put(x, y, f); };
const free = (c) => { c.P.dashCharges = 2; };
const near = (o = {}) => (c) => c.cam.follow(c.cam.hero, { px: 12, lag: 0.3, dy: -24, ...o });

// Out of a run to the right, from a stand to the left, up, and back down.
takes.dash = { ticks: 400, pre: 30, set: stage(560, 700), beat(c, k) { const T = c.thumbs; free(c);
  T.move(k > 20 && k < 90 ? 0 : k > 128 && k < 176 ? PI : k > 214 && k < 262 ? -PI / 4 : k > 300 && k < 348 ? 3 * PI / 4 : null); if (k === 52 || k === 134 || k === 220 || k === 306) T.dash(); }, cam: { tall: near({ lag: 0.13 }), wide: near({ px: 10, lag: 0.2 }) } };
takes.diagonals = { ticks: 420, pre: 30, set: stage(620, 640), beat(c, k) { const w = [PI / 4, 3 * PI / 4, -3 * PI / 4, -PI / 4][Math.floor((k - 20) / 44) % 4]; c.thumbs.move(k > 20 && k < 372 ? w : null); }, cam: { tall: near({ lag: 0.4 }), wide: near({ px: 10, lag: 0.4 }) } };
// He gives ground and never stops firing.
takes.backing = { ticks: 420, pre: 20, set(c) { stage(760, 700, 0)(c); c.mem.e = c.spawn('shielded', 1060, 700); }, beat(c, k) { const T = c.thumbs, e = c.near(); T.aim(k > 24 && k < 372 ? (e ? c.to(e) : 0) : null); T.move(k > 60 && k < 330 ? (k % 120 < 60 ? PI - 0.35 : PI + 0.35) : null, 0.8); if (k === 180) c.spawn('grunt', 1000, 640); }, cam: { tall: near({ px: 10, dx: 110, lag: 0.1 }), wide: near({ px: 10, dx: 110 }) } };
// The legs go one way, the gun another.
takes.split = { ticks: 420, pre: 30, set: stage(500, 640, 0), beat(c, k) { const T = c.thumbs; free(c); const s = [[20, 0, -PI / 2], [110, PI / 2, 0], [200, PI, -PI / 4], [290, -PI / 2, PI]].filter((q) => k >= q[0]).pop(); if (!s || k > 372) { T.aim(null); T.move(null); return; } const q = k - s[0]; T.aim(s[2]); T.move(q > 10 && q < 62 ? s[1] : null); if (q === 30) T.dash(); }, cam: { tall: near({ lag: 0.14 }), wide: near({ px: 9, lag: 0.12 }) } };
// The gun rides the stride, then the feet plant.
takes.stride = { ticks: 420, pre: 60, set: stage(420, 700, 0), beat(c, k) { c.thumbs.move(k > 40 && k < 150 ? 0 : k > 230 && k < 330 ? PI : null); }, cam: { tall: near({ px: 15, lag: 0.22, dy: -20 }), wide: near({ px: 12, lag: 0.22, dy: -20 }) } };
// Hit from the right, the left, above and below.
takes.hurt = { ticks: 330, pre: 60, set: stage(700, 700, 0), beat(c, k) { const i = [40, 105, 170, 235].indexOf(k); if (i >= 0) { c.P.invulnUntil = 0; c.hurt(60, [PI, 0, PI / 2, -PI / 2][i]); } }, cam: { tall: near({ px: 15, dy: -20 }), wide: near({ px: 12, dy: -20 }) } };
// One after another they go down under the rifle, each in their own way.
takes.falls = { ticks: 600, pre: 10, set(c) { stage(520, 700, 0)(c); c.mem.q = ['grunt', 'shooter', 'swarmling', 'sniper', 'shielded', 'grunt']; },
  beat(c, k) { if (k % 88 === 4 && c.mem.q.length) c.mem.e = c.spawn(c.mem.q.shift(), 900, 700 + (k % 176 === 4 ? -30 : 40)); const e = c.near(); c.thumbs.aim(e && Math.hypot(e.x - c.P.x, e.y - c.P.y) < 420 && k > 30 ? c.to(e) : null); },
  cam: { tall: (c) => c.cam.still(700, 690, 10), wide: (c) => c.cam.still(700, 690, 10) } };
