// Looking around: used while scouting a room or a build, not for delivery.
export const takes = {
  hero: { ticks: 40, cam: (c) => c.cam.follow(c.cam.hero, { px: 6 }) },
  room: { ticks: 2, cam: (c) => { const b = c.gs.roomSpec?.bounds || { w: 1600, h: 1400 }; return c.cam.still(b.w / 2, b.h / 2, 2); } },
};
// one pose a tick: a contact sheet of framings. `?` poses are set by hand while scouting
export const poses = (list) => ({ ticks: list.length, cam: () => (k) => ({ x: list[k][0], y: list[k][1], px: list[k][2] }) });
takes.cornersW1 = poses([[240, 700, 5], [800, 700, 5], [1300, 700, 5], [240, 1200, 6], [800, 1200, 6], [1300, 1200, 6], [420, 380, 8], [1100, 100, 8]]);
// an old build as it was played: his keys, his gun, whatever the build sends at him
takes.play = { ticks: 420, beat(c, k) { const e = c.near(); c.move(k % 200 < 100 ? 'D' : k % 200 < 150 ? 'WD' : 'SD'); if (e && k > 30) { const a = c.to(e); if (k % 8 === 0) c.fire(a); } if (k === 300 && e) c.super(c.to(e)); }, cam: (c) => c.cam.follow(c.cam.hero, { px: 6 }) };
takes.short = { ...takes.play, ticks: 150 };
takes.hands = { ticks: 300, set(c) { c.hush(); c.put(700, 700); for (const [t, x, y] of [['grunt', 1050, 560], ['shooter', 1050, 820], ['shielded', 1200, 700]]) c.spawn(t, x, y); },
  beat(c, k) { const T = c.thumbs, e = c.near(); T.move(k < 60 ? 0 : k < 130 ? Math.PI : k < 200 ? -1.6 : null); T.aim(e && k > 20 && k < 180 ? c.to(e) : null); if (k === 90) T.dash(); if (k > 200 && k < 250) { c.P.superCharge = 99999; T.super(e ? c.to(e) : 0); } if (k === 250) T.fire(); }, cam: (c) => c.cam.follow(c.cam.hero, { px: 6 }) };
