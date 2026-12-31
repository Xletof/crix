// THE GAMEPLAY TAKES: the game's own waves from the first second, a scripted player on the phone's own controls, nothing staged. He can
// be hurt; if he falls the take is no good. The same take is filmed twice, with the interface and without, and the two are the same
// fight tick for tick.
import { makeBot } from '../page/bot.js';
export const takes = {};
const run = (o) => ({ ticks: o.ticks, pre: o.pre || 0, seed: o.seed, through: true, set(c) { c.god(false); c.mem.bot = makeBot(c, { seed: o.seed * 7 + 1, dodge: 0.6, ...o.bot }); }, lead(c, k) { c.mem.bot.tick(k + (o.pre || 0)); }, beat(c, k) { c.mem.bot.tick(k + (o.pre || 0)); (c.mem.moments ||= []); const h = c.P.hp; if (k % 60 === 0) c.mem.moments.push([k, Math.round(h), c.foes().length, c.gs._waveIdx, c.P.alive === false ? 'DEAD' : '', c.gs.runKills ?? c.gs.kills ?? 0]); },
  cam: { tall: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1.6], [(q) => q.mem.bot.target?.active ? q.mem.bot.target : q.P, 1]), { px: o.px || 6, lag: 0.55, box: o.box }), wide: (c) => c.cam.follow(c.cam.between([c.cam.hero, 1.6], [(q) => q.mem.bot.target?.active ? q.mem.bot.target : q.P, 1]), { px: o.px || 6, lag: 0.55, box: o.wide }) } });
export { run };
for (const s of [3, 7, 11, 19, 23, 31, 42, 58]) takes[`s${s}`] = run({ seed: s, ticks: 3600 });
takes.ring = run({ seed: 11, pre: 35 * 60, ticks: 25 * 60, box: [280, 490, 1120, 1000], wide: [560, 208, 840, 1200] });
takes.bay = run({ seed: 11, pre: 14 * 60, ticks: 25 * 60, box: [300, 490, 1300, 1100], wide: [580, 208, 1040, 1138] });
