// M1 films: the shipped flagship (A) and the same link with `&motion=m1` (B), same seed, same tick, same crop.
//
// For each scene: <scene>.png, a strip of stills (A's rows above B's), and <scene>.gif, A left and B right at 30 fps
// (half speed with --slow). Both halves run the same scripted beat from the same seed; the fight itself is proven
// identical by smoke-motion-m1.mjs sections 2 and 3, so any difference on screen is drawing.
//
// usage: node tests/shot-motion-m1.mjs --out=DIR [--only=dashE,die-*] [--slow] [--no-gif] [--a=motion=m1] [--b=motion=m1]
//        [--base=URL] [--basea=URL]     --basea films A on another build (an older M1 against this one)
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bootPage } from './diag-stuck-audit.mjs';

const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const has = (k) => process.argv.includes(`--${k}`);
const E = 'visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1';
const OUT = opt('out', join(tmpdir(), 'motion-m1')), only = opt('only', ''), base = opt('base', process.env.CRIX_BASE || 'http://localhost:5173/');
const K = `const K=gs.keys; const key=(s)=>{for(const k of 'WASD') K[k].isDown=s.includes(k);};`;
const at = (x, y, f = 0) => `P.x=${x};P.y=${y};P.body.reset(${x},${y});P.facing=${f};P.aim=${f};`;
const en = (t, x, y) => `T.push(gs.spawnEnemyAt('${t}',${x},${y}));`;
const kill = (i, a) => `if(T[${i}]?.alive){T[${i}].hp=1;T[${i}].damage(9999,${a});}`;
// r: world rect (its size is the crop), n: ticks, s: [from, to, step] of the strip, pre: ticks run unseen first
const SC = {
  // the step dash: he runs up, dashes, brakes, and (Stop) stands or runs on. `fire(aim)<way>`: he fires one way and dashes another
  dashE: { r: [540, 700, 1000, 900], n: 44, s: [0, 40, 2], set: at(620, 780), act: `${K} key('D');if(i===2)P.tryDash();` },
  dashStop: { r: [540, 700, 1000, 900], n: 44, s: [0, 40, 2], set: at(620, 780), act: `${K} key(i<4?'D':'');if(i===2)P.tryDash();` },
  dashS: { r: [660, 540, 860, 960], n: 40, s: [0, 36, 2], set: at(760, 620, 1.57), act: `${K} key('S');if(i===2)P.tryDash();` },
  dashN: { r: [660, 540, 860, 960], n: 40, s: [0, 36, 2], set: at(760, 890, -1.57), act: `${K} key('W');if(i===2)P.tryDash();` },
  dashSE: { r: [560, 560, 960, 920], n: 40, s: [0, 36, 2], set: at(640, 640, 0.78), act: `${K} key('SD');if(i===2)P.tryDash();` },
  ...Object.fromEntries([['NE', 'WD', 640, 900], ['NW', 'WA', 880, 900], ['SW', 'SA', 880, 640]].map(([n, k, x, y]) => [`dash${n}`, { r: [560, 580, 960, 940], n: 40, s: [0, 36, 2], set: at(x, y), act: `${K} key('${k}');if(i===2)P.tryDash();` }])),
  ...Object.fromEntries([['fireN-dashS', 'S', -1.571, 760, 640], ['fireS-dashN', 'W', 1.571, 760, 880], ['fireE-dashW', 'A', 0, 900, 780], ['fireN-dashE', 'D', -1.571, 640, 780], ['fireNE-dashSW', 'SA', -0.785, 880, 640], ['fireSE-dashNE', 'WD', 0.785, 640, 880], ['fireS-dashW', 'A', 1.571, 900, 780]].map(([n, k, a, x, y]) => [n, { r: [560, 560, 960, 940], n: 44, s: [0, 40, 2], set: at(x, y, a), act: `${K} key('${k}');if(i===4)P.tryDash();P.aiming=true;P.aim=${a};P.keyboardFire();if(i===43)P.aiming=false;` }])),
  ...Object.fromEntries([['E', 'D', 0], ['SE', 'SD', 0.785], ['NE', 'WD', -0.785], ['SW', 'SA', 2.356], ['N', 'W', -1.571], ['S', 'S', 1.571]].map(([n, k, a]) => [`run${n}`, { r: [560, 560, 960, 960], n: 40, s: [4, 40, 2], set: at(760 - Math.round(Math.cos(a) * 90), 780 - Math.round(Math.sin(a) * 90), a), act: `${K} key('${k}');` }])),
  ...Object.fromEntries([['runE-fireW', 'D', 3.1416], ['runS-fireN', 'S', -1.571], ['runE-fireN', 'D', -1.571], ['runSE-fireSE', 'SD', 0.785]].map(([n, k, a]) => [n, { r: [560, 560, 960, 960], n: 40, s: [4, 40, 2], set: at(k.includes('D') ? 660 : 760, k.includes('S') ? 680 : 780, a), act: `${K} key('${k}');P.aiming=true;P.aim=${a};P.keyboardFire();if(i===39)P.aiming=false;` }])),
  dashFire: { r: [540, 700, 1000, 900], n: 44, s: [0, 40, 2], set: at(620, 780), act: `${K} key('D');if(i===2)P.tryDash();P.aiming=true;P.aim=0;P.keyboardFire();if(i===43)P.aiming=false;` },
  dashChain: { r: [540, 680, 1100, 900], n: 80, s: [0, 72, 3], set: at(600, 780), act: `${K} key(i<40?'D':'A');if(i===2||i===24||i===46){P.dashCharges=3;P.tryDash();}` },
  walk: { r: [640, 700, 1020, 900], n: 60, s: [0, 60, 4], set: at(700, 810), act: `${K} key(i<44?'D':'');` },
  hurt: { r: [660, 720, 860, 900], n: 30, s: [0, 30, 2], set: at(760, 810), act: `if(i===2)window.__hurt(120, Math.PI);` },
  death: { r: [620, 680, 900, 940], n: 90, s: [0, 90, 6], set: at(760, 810), act: `if(i===2)window.__hurt(99999, Math.PI);` },
  melee: { r: [620, 660, 1060, 940], n: 90, s: [0, 84, 4], set: at(720, 810) + en('grunt', 960, 810) + en('shooter', 1010, 850), act: `if(i===2){P.meleeCharge=99;P.tryMeleeCombo(0);}if(i===24)P.tryMeleeCombo(0);if(i===48)P.tryMeleeCombo(0);T.forEach(e=>{if(e.alive)e.hp=Math.max(e.hp,900)});` },
  ...Object.fromEntries(['grunt', 'shooter', 'sniper', 'shielded', 'bomber', 'swarmling'].flatMap((t) => [
    [`die-${t}`, { r: [640, 690, 920, 910], n: 60, s: [0, 56, 4], pre: 20, set: at(560, 810) + en(t, 760, 800), act: `if(i===2){${kill(0, 0)}}` }],
    [`hit-${t}`, { r: [640, 690, 920, 910], n: 20, s: [0, 18, 1], pre: 20, set: at(560, 810) + en(t, 760, 800), act: `if(i===2&&T[0].alive){T[0].hp=5000;T[0].damage(60,0);}` }],
  ])),
  spawn: { r: [560, 560, 1100, 1000], n: 60, s: [0, 60, 4], set: at(760, 900), act: `if(i===2){T.push(gs.spawnEnemyAt('grunt',900,700));}if(i===14)T.push(gs.spawnEnemyAt('shooter',700,700));` },
  super: { r: [560, 600, 1100, 1000], n: 50, s: [0, 50, 3], set: at(660, 810) + en('grunt', 960, 760) + en('grunt', 980, 860) + en('shooter', 1020, 810), act: `if(i===2){P.superCharge=9999;P.tryFireSuper(0);}` },
  cluster: { r: [560, 600, 1100, 1000], n: 200, s: [80, 200, 6], set: at(660, 810) + en('grunt', 960, 760) + en('grunt', 980, 860), act: `if(i===2){P.equipSecondary('cluster');P.tryFire(0);}` },
  cut: { r: [620, 660, 1000, 920], n: 80, s: [0, 72, 4], set: at(720, 810) + en('grunt', 850, 800) + en('shielded', 900, 850), act: `if(i===2){P.meleeCharge=99;P.tryMeleeCombo(0);T.forEach(e=>{e.hp=1;});}` },
  pile: { r: [500, 560, 1060, 1000], n: 400, s: [0, 400, 25], set: at(660, 810) + en('grunt', 860, 700) + en('shooter', 900, 760) + en('sniper', 940, 830) + en('shielded', 880, 900) + en('swarmling', 820, 930) + en('grunt', 960, 900), act: `if(i%12===2){const e=T.find(e=>e.alive);if(e){e.hp=1;e.damage(9999,Math.atan2(e.y-P.y,e.x-P.x));}}` },
  wave: { r: [600, 620, 1080, 960], n: 80, s: [0, 80, 5], pre: 20, set: at(640, 810) + en('grunt', 860, 800), act: `if(i===6){T[0].hp=1;T[0].damage(9999,0);gs._onWaveCleared(0);}` },
  fire: { r: [780, 780, 980, 960], n: 62, s: [48, 62, 1], set: at(560, 810) + en('grunt', 920, 800), act: `` },
  bite: { r: [540, 700, 740, 900], n: 60, s: [16, 60, 2], set: at(600, 810) + en('swarmling', 700, 800), act: `` },
  idle: { r: [660, 720, 860, 900], n: 90, s: [0, 84, 6], pre: 40, set: at(760, 810), act: `` },
  bomb: { r: [560, 600, 1100, 1000], n: 110, s: [30, 110, 5], set: at(760, 810) + en('bomber', 1080, 810), act: `` },
  efire: { r: [560, 560, 1160, 1000], n: 150, s: [0, 150, 8], set: at(660, 810) + en('grunt', 960, 720) + en('shooter', 980, 900) + en('sniper', 1080, 640), act: `` },
};

async function shoot(flags, names, dir, base) {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const p = await bootPage(browser, { base, flags, baseline: null, q: 'room=hangar', seed: 4242 });
  await p.evaluate(async () => {
    const gs = window.__gs, dbg = await window.__mod(/systems\/debug\.js/), m1 = await window.__mod(/systems\/m1Motion\.js/).catch(() => null);
    window.__hurt = (n, a) => { dbg.setGodMode(false); gs.player.damage(n, a); dbg.setGodMode(true); };
    window.__clear = () => {
      gs.arenaActive = false; gs._spawnQueue = []; gs._roomModifier = null;
      gs.enemies.getChildren().slice().forEach((e) => gs._destroyEnemyFully(e));
      for (const g of [...gs.hostileBullets, gs.playerBullets, gs.playerRifleBullets]) for (const b of g.getChildren()) if (b.active) b.kill();
      m1?.motionState?.()?._clearBodies();
    };
    window.__clip = (x0, y0, x1, y1) => {
      const cam = gs.cameras.main, v = cam.worldView, w = x1 - x0, h = y1 - y0;
      return { x: Math.max(0, Math.min(720 - w, Math.round(((x0 + x1) / 2 - v.x) * cam.zoom + cam.x - w / 2))), y: Math.max(84, Math.min(1280 - h, Math.round(((y0 + y1) / 2 - v.y) * cam.zoom + cam.y - h / 2))), width: w, height: h };
    };
    window.__clear(); window.__headless = true; window.__adv(300); window.__clear();
  });
  for (const name of names) {
    const S = SC[name], d = join(dir, name); mkdirSync(d, { recursive: true });
    await p.evaluate(({ set, pre, seed }) => {
      const gs = window.__gs, P = gs.player; window.__clear();
      const m = /P\.x=(\d+);P\.y=(\d+)/.exec(set); P.setVelocity(0, 0); P.x = +m[1]; P.y = +m[2]; P.body.reset(P.x, P.y);
      P.superCharge = 0; P.dashCharges = 3; P.hp = P.hpMax; P.shieldHp = 0; for (const k of 'WASD') gs.keys[k].isDown = false;
      window.__headless = true; window.__adv(120); window.__clear(); window.__seed(seed); window.__T = [];
      new Function('gs', 'P', 'T', set)(gs, P, window.__T);
      if (pre) window.__adv(pre);
    }, { set: S.set, pre: S.pre || 0, seed: 9001 + Object.keys(SC).indexOf(name) * 7919 });
    const [a, z] = S.s, g = S.s[2] % 2 ? 1 : 2; let k = 0;
    for (let i = 0; i < z; i++) {
      const on = i >= a && (has('no-gif') ? (i - a) % S.s[2] === 0 : (i - a) % g === 0);
      const clip = await p.evaluate(({ i, act, r, on }) => { const gs = window.__gs; new Function('gs', 'P', 'T', 'i', act)(gs, gs.player, window.__T, i); window.__headless = !on; window.__adv(1); return window.__clip(...r); }, { i, act: S.act, r: S.r, on });
      if (on) await p.screenshot({ path: join(d, `f${String(k++).padStart(3, '0')}.png`), clip });
    }
  }
  await browser.close();
}

const pat = only && only.split(',');
const names = Object.keys(SC).filter((n) => !pat || pat.some((o) => n === o || (o.endsWith('*') && n.startsWith(o.slice(0, -1))))).sort((a, b) => (a === 'death') - (b === 'death'));      // death last: it costs a life
const tmp = join(tmpdir(), `m1-film-${process.pid}`); mkdirSync(OUT, { recursive: true });
await Promise.all([shoot(opt('a', '') ? `${E}&${opt('a')}` : E, names, join(tmp, 'a'), opt('basea', base)), shoot(`${E}&${opt('b', 'motion=m1')}`, names, join(tmp, 'b'), base)]);
for (const name of names) {
  const S = SC[name], g = S.s[2] % 2 ? 1 : 2, every = has('no-gif') ? 1 : S.s[2] / g, w = S.r[2] - S.r[0], count = Math.ceil((S.s[1] - S.s[0]) / S.s[2]);
  const cols = Math.min(count, w > 400 ? 4 : w > 300 ? 5 : 7), rows = Math.ceil(count / cols), tile = `select='not(mod(n\\,${every}))',tile=${cols}x${rows}:padding=4:color=0x303030`;
  const I = `-framerate ${g === 1 ? 60 : 30} -i ${tmp}/a/${name}/f%03d.png -framerate ${g === 1 ? 60 : 30} -i ${tmp}/b/${name}/f%03d.png`;
  execSync(`ffmpeg -y -loglevel error ${I} -filter_complex "[0]${tile}[a];[1]${tile}[b];[a]pad=iw:ih+14:0:0:0xffc030[c];[c][b]vstack" -frames:v 1 ${OUT}/${name}.png`);
  if (!has('no-gif')) execSync(`ffmpeg -y -loglevel error ${I} -filter_complex "[0]pad=iw+6:ih:0:0:0xffc030[a];[a][1]hstack,setpts=${has('slow') ? 2 : 1}*PTS,split[x][y];[x]palettegen=max_colors=96:stats_mode=diff[p];[y][p]paletteuse=dither=none:diff_mode=rectangle" -loop 0 ${OUT}/${name}.gif`);
  console.log(name);
}
rmSync(tmp, { recursive: true, force: true });
