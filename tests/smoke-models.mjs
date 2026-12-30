// THE FIGHTERS REPAINTED FOR THEIR SIZE (`&model=s1`, src/models/).
//   node tests/smoke-models.mjs [--part=pure|same|game] [--base=http://localhost:5173/]
// pure   no browser: every sheet has its frames, and every frame keeps its shape (docs/engineering/models.md, the numbers there).
//        --shipped=<frames.json> measures a dump of the old sheets by the same rules: they must fail
// same   without the flag nothing of it runs; with it a seeded fight is the same fight, tick for tick
// game   same keys, frames and sizes as the shipped sheets; the swarmling's texel is 4 px; guns stand on the grid while drawn
//        and are the game's own again after; every way to die has its pictures; nothing leaks over runs
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { bootPage } from './diag-stuck-audit.mjs';
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `=${d}`).split('=').slice(1).join('='), part = arg('part', 'all'), base = arg('base', 'http://localhost:5173/');
let pass = 0, fail = 0; const ok = (c, name, more = "") => { if (c) pass++; else fail++; console.log(`${c ? "  ok  " : " FAIL "} ${name}${more !== "" ? ` — ${more}` : ""}`); return !!c; };
const on = (p) => part === 'all' || part === p;
const LOOK = 'visualPilot=v2c&polish=p1&fxPilot=p2a3&motion=m1';

if (on('pure')) {
  const mods = await Promise.all(['troopers', 'heavies', 'swarm', 'nemesis', 'vader'].map((m) => import(`../src/models/${m}.js`))), sheets = Object.assign({}, ...mods.map((m) => m.sheets));
  if (arg('shipped', '')) { const D = JSON.parse((await import('fs')).readFileSync(arg('shipped', ''))); for (const k of Object.keys(sheets)) if (D[k]) sheets[k] = () => D[k]; }
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), Ls = (c) => { const [r, g, b] = rgb(c), Y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); return Y <= 0.008856 ? 903.3 * Y : 116 * Math.cbrt(Y) - 16; };
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], N8 = [...N4, [1, 1], [-1, 1], [1, -1], [-1, -1]], DECKS = ['#1c212b', '#333a48', '#5a6478'].map(Ls);
  // a texel may stand alone if it is a light: a lamp, an eye, a glint on metal (rule 2)
  const light = (c) => Ls(c) > 88 || Math.max(...rgb(c)) - Math.min(...rgb(c)) > 150;
  const measure = ({ w, h, c }) => {
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? null : c[y * w + x]), near = (a, b) => rgb(a).reduce((s, v, i) => s + Math.abs(v - rgb(b)[i]), 0) < 54, seen = new Set(); let lone = 0, pieces = 0, foot = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = at(x, y); if (!q) continue; foot = y;
      if (!seen.has(y * w + x)) { pieces++; const st = [[x, y]]; seen.add(y * w + x); while (st.length) { const [a, b] = st.pop(); for (const [i, j] of N8) { const k = (b + j) * w + a + i; if (at(a + i, b + j) && !seen.has(k)) { seen.add(k); st.push([a + i, b + j]); } } } }
      if (Ls(q) > 5 && !light(q) && !N8.some(([i, j]) => at(x + i, y + j) && near(q, at(x + i, y + j)))) lone++; }
    // nothing that shows the deck through a body: empty texels with no way out
    const out = new Set(), st = []; for (let x = 0; x < w; x++) for (const y of [0, h - 1]) if (!at(x, y)) st.push([x, y]); for (let y = 0; y < h; y++) for (const x of [0, w - 1]) if (!at(x, y)) st.push([x, y]); while (st.length) { const [x, y] = st.pop(), k = y * w + x; if (x < 0 || y < 0 || x >= w || y >= h || c[k] || out.has(k)) continue; out.add(k); for (const [i, j] of N8) st.push([x + i, y + j]); }
    // the largest one: raised fists leave an opening each side of the head, a broken body leaves a hole in it
    let holes = 0; for (let k = 0; k < w * h; k++) if (!c[k] && !out.has(k)) { let n = 0; const q = [k]; out.add(k); while (q.length) { const m = q.pop(); n++; for (const [i, j] of N4) { const v = m + j * w + i; if (!c[v] && !out.has(v)) { out.add(v); q.push(v); } } } holes = Math.max(holes, n); }
    const edge = DECKS.map((D) => { let n = 0, good = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)) for (const [i, j] of N4) if (!at(x + i, y + j)) { n++; if ([0, 1, 2].some((m) => at(x - i * m, y - j * m) && Math.abs(Ls(at(x - i * m, y - j * m)) - D) >= 20)) good++; } return good / n * 100; });
    return { lone, pieces, foot, holes, edge };
  };
  const side = (F) => { let i = 0, u = 0; F[0].c.forEach((q, k) => { const r = F[16].c[k]; if (q && r) i++; if (q || r) u++; }); return i / u * 100; };
  const WANT = { ...Object.fromEntries(['rif', 'gun', 'mrk', 'blw', 'dem'].flatMap((k) => ['R', 'E'].map((t) => [`ro-${k}-${t}`, [51, 24, 26]]))), 'nem-brute': [33, 32, 32], 'nem-demo': [33, 32, 32], 'nem-marks': [33, 32, 32], boss: [36, 40, 40], 'vp-swarm': [33, 16, 15] };
  for (const [key, [n, w, h]] of Object.entries(WANT)) {
    const F = sheets[key]?.(); if (!ok(F?.length === n && F.every((f) => f.w === w && f.h === h && f.c.length === w * h), `${key}: ${n} frames of ${w}x${h}`) && !F) continue;
    ok(F.every((f) => f.c.every((c) => c === null || /^#[0-9a-f]{6}$/i.test(c))), `${key}: every texel is a colour or nothing`);
    const M = F.map(measure), av = (f) => M.reduce((s, m) => s + f(m), 0) / M.length;
    ok(av((m) => m.lone) <= 3, `${key}: no scattered single texels`, `${av((m) => m.lone).toFixed(1)} a frame`);
    ok(M.every((m) => m.pieces === 1), `${key}: a body is one piece`, M.map((m, i) => (m.pieces > 1 ? `${i}:${m.pieces}` : '')).filter(Boolean).join(' '));
    ok(M.every((m, i) => m.holes <= 5), `${key}: no deck shows through it`, `worst ${Math.max(...M.map((m) => m.holes))}`);
    ok(av((m) => m.edge[0]) >= 60 && av((m) => m.edge[1]) >= 95 && av((m) => m.edge[2]) >= 95, `${key}: its outline is seen on a dark, a middle and a lit deck`, M[0].edge.map((_, i) => av((m) => m.edge[i]).toFixed(0)).join(' / ') + '%');
    ok(side(F) <= 80, `${key}: from the side it is another figure than from the front`, `${side(F).toFixed(0)}% shared`);
    ok(new Set(F.slice(1, 7).map((f) => f.c.join())).size >= 4 && new Set(F.slice(17, 23).map((f) => f.c.join())).size >= 4, `${key}: it walks`);
  }
  // the trait marks and the guns: one solid shape each, with an edge
  const { sheets: marks } = await import('../src/models/marks.js'), { sheets: guns } = await import('../src/models/guns.js'); sheets['s1-crest'] = marks['s1-crest']; sheets['s1-piece'] = marks['s1-piece'];
  for (const k of ['s1-crest', 's1-piece']) { const M = marks[k]().map(measure); ok(M.length === 6 && M.every((m, i) => m.pieces <= (k === 's1-crest' ? 3 : 1) && m.edge.every((e, j) => e >= (j ? 95 : 60))) && new Set(marks[k]().map((f) => f.c.join())).size === 6, `${k}: six marks, each its own shape, seen on every deck`, M.map((m) => `${m.pieces}:${m.edge.map((e) => e.toFixed(0)).join('/')}`).join(' ')); }
  for (const [k, f] of Object.entries(guns)) { const g = f()[0], m = measure(g); let thin = 0; for (let x = 0; x < g.w; x++) { let n = 0; for (let y = 0; y < g.h; y++) { const q = g.c[y * g.w + x]; if (q && Ls(q) > 5) n++; } if (n === 1) thin++; } ok(m.pieces === 1 && thin <= 2, `${k}: one gun, no barrel a single texel thick`, `${thin} thin columns`); }
  // the hero: M1's own frames, cleared up. Same outline to the texel, no more scattered texels
  const { M1_HERO_FRAMES, heroCell, heroGroup } = await import('../src/systems/m1HeroPaint.js'), { tidy, clearLegs } = await import('../src/models/hero.js');
  const names = [...M1_HERO_FRAMES, ...['run-side-0', 'run-down-1', 'run-front-2', 'gun-side-4', 'dash-down-6', 'dash-side-0', 'run-back-6'].flatMap(heroGroup)], copy = (g) => ({ w: g.w, h: g.h, c: [...g.c] }), before = names.map((f) => copy(heroCell(f))); clearLegs(); const now = names.map((f) => tidy(copy(heroCell(f))));
  const mean = (F) => F.map(measure).reduce((t, m) => t + m.lone, 0) / F.length; ok(mean(now) <= 5 && mean(now) < mean(before) / 2, 'hero: his scattered texels are gone', `${mean(before).toFixed(1)} -> ${mean(now).toFixed(1)} a frame, ${names.length} frames`);
  const moved = names.filter((_, i) => before[i].c.some((q, k) => !q !== !now[i].c[k])); ok(!moved.length, 'hero: the same outline in every frame', moved.slice(0, 5).map((f) => f.name).join(' '));
  // the Captain keeps his approved drawing: only dark texels of his own edge get lighter, and nothing is added or taken away
  { const { relight } = await import('../src/models/captain.js'), f = { w: 7, h: 7, c: new Array(49).fill(null) }, set = (x, y, q) => { f.c[y * 7 + x] = q; }; for (let y = 1; y < 6; y++) for (let x = 1; x < 6; x++) set(x, y, x === 1 || y === 1 || x === 5 || y === 5 ? '#07080c' : '#34373f'); set(3, 3, '#54c0ff');
    const o = relight(f); ok(o.c.every((q, k) => !q === !f.c[k]) && o.c[2 * 7 + 3] !== '#34373f' && Ls(o.c[2 * 7 + 3]) > Ls(o.c[3 * 7 + 2]) && Ls(o.c[3 * 7 + 2]) > Ls('#34373f') && o.c[3 * 7 + 3] === '#54c0ff' && o.c[8] === '#07080c', 'captain: lit along the top, dimmer down the sides, lamps and outline as they were'); }
  // deterministic: the same sheet every time
  ok(Object.values(sheets).every((f) => JSON.stringify(f()) === JSON.stringify(f())), 'every sheet is painted the same every time');
}

const browser = part === 'pure' ? null : await chromium.launch();
const open = async (flags, q = 'room=hangar') => { const p = await bootPage(browser, { base, flags, baseline: null, q, viewport: { width: 360, height: 640 } }); await p.evaluate(() => { window.__headless = true; }); return p; };

if (on('same')) {
  const run = async (flags) => { const p = await open(flags); const r = await p.evaluate(async () => { const gs = window.__gs, { ROOMS } = await import('/src/data/rooms.js'); window.__seed(4242); gs._roomModifier = null; gs.loadRoom(ROOMS[0]); window.__adv(3); const P = gs.player, log = [], fired = {}; P.takeDamage = () => {};
    for (const t of ['shooter', 'grunt', 'sniper', 'shielded', 'bomber', 'swarmling']) gs.events.on(`${t}-fire`, () => { fired[t] = (fired[t] || 0) + 1; });
    for (let i = 0; i < 100; i++) { if (i % 20 === 0) { P.body.reset(500 + i * 6, 640); ['grunt', 'shooter', 'sniper', 'shielded', 'bomber', 'swarmling', 'swarmling'].forEach((t, j) => gs.spawnAtGate(t, gs.roomSpec.gates[j % gs.roomSpec.gates.length])); } if (i % 5 === 0) gs.fireAt?.(i); window.__adv(10); let h = window.__draws; for (const e of gs.enemies.getChildren()) h = (h * 31 + Math.round(e.x * 64) + Math.round(e.y * 64) * 7 + Math.round((e.hp || 0) * 4) + Math.round(e.body.halfWidth * 64)) % 1e9; log.push(h); }
    return { log, n: gs.enemies.getLength(), kinds: new Set(gs.enemies.getChildren().map((e) => e.enemyType)).size, on: !!window.__crixModels, arms: Object.keys(gs.textures.list).filter((k) => k.startsWith('s1-')).length }; }); await p.close(); return r; };
  for (const [name, f] of [['with the full look', `${LOOK}&`], ['on the shipped game', '']]) { const [a, b] = await Promise.all([run(f), run(`${f}model=s1`)]), at = a.log.findIndex((v, i) => v !== b.log[i]); ok(at < 0 && a.n > 0, `${name}: the seeded fight is the same fight`, at < 0 ? `1000 ticks, ${a.n} enemies left of ${a.kinds} kinds` : `differs at tick ${at * 10}`); ok(!a.on && !a.arms, `${name}: without the flag nothing of it runs`); ok(b.on, `${name}: with it, it does`); }
}

if (on('game')) {
  const [p, q] = await Promise.all([open(`${LOOK}&model=s1`), open(LOOK)]), KEYS = ['rif', 'gun', 'mrk', 'blw', 'dem'].flatMap((k) => [`ro-${k}-R`, `ro-${k}-E`]).concat('ro-dem-R-heat', 'ro-dem-E-heat', 'nem-brute', 'nem-demo', 'nem-marks', 'boss', 'vp-swarm', 'champ-captain', 'champ-captain-broken', 'champ-captain-critical', 'wpn-captain');
  const look = (pg) => pg.evaluate((KEYS) => { const gs = window.__gs, out = {}; for (const k of KEYS) { const t = gs.textures.get(k), f = t.get(0); out[k] = [t.frameTotal, f.realWidth, f.realHeight]; }
    const cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true }), pic = {}; for (const k of KEYS) { const t = gs.textures.get(k), im = t.getSourceImage(); cv.width = im.width; cv.height = im.height; c.drawImage(im, 0, 0); const d = c.getImageData(0, 0, im.width, im.height).data; let h = 0; for (let i = 0; i < d.length; i += 16) h = (h * 33 + d[i] + d[i + 1] * 3 + d[i + 3] * 7) >>> 0; pic[k] = h; } return { out, pic, st: window.__crixModels?.stats, anims: ['ro-rif-R-walk-side', 'vp-swarm-walk-side', 'vp-swarm-thrust-back', 'nemmarks-idle-front', 'vader-walk-front'].map((k) => gs.anims.get(k)?.frames.every((f) => f.frame.texture.get(f.frame.name) === f.frame && f.frame.source?.texture) ?? null) }; }, KEYS);
  const [a, b] = await Promise.all([look(p), look(q)]); const odd = KEYS.filter((k) => JSON.stringify(a.out[k]) !== JSON.stringify(b.out[k]));
  ok(!odd.length, 'same keys, frame counts and frame sizes as the shipped sheets', odd.map((k) => `${k} ${a.out[k]} / ${b.out[k]}`).join(' ')); ok(!a.st.skipped.length, 'every sheet was repainted', `${a.st.sheets.length} sheets in ${a.st.ms.toFixed(0)} ms${a.st.skipped.length ? `, skipped ${a.st.skipped}` : ''}`);
  ok(KEYS.every((k) => a.pic[k] !== b.pic[k]), 'every sheet has new pixels', KEYS.filter((k) => a.pic[k] === b.pic[k]).join(' ')); ok(a.anims.every(Boolean), 'animations play frames of the live sheets', JSON.stringify(a.anims));
  const cap = await Promise.all([p, q].map((pg) => pg.evaluate(async () => { const { readFrame } = await import('/src/systems/m1Paint.js'), gs = window.__gs, N = gs.textures.get('champ-captain').getFrameNames(); return N.map((n) => readFrame(gs, 'champ-captain', n, 4).c.map((v) => (v ? (v & 255) + ((v >> 8) & 255) + ((v >> 16) & 255) : -1))); })));
  ok(cap[0].length === cap[1].length && cap[0].every((f, i) => f.every((v, k) => (v < 0) === (cap[1][i][k] < 0))) && cap[0].flat().filter((v, k) => v !== cap[1].flat()[k]).length > 500, 'the Captain: the same outline in every frame, his edges lit');
  // drawn: guns on the grid between prerender and postrender, the game's own sprite before and after
  const g = await p.evaluate(async () => { const gs = window.__gs, ev = gs.game.events; gs.player.takeDamage = () => {}; for (const [i, t] of ['grunt', 'shooter', 'sniper', 'shielded', 'swarmling'].entries()) gs.spawnEnemyAt(t, gs.player.x - 260 + i * 130, gs.player.y - 260, { alerted: true }); window.__adv(20);
    const es = gs.enemies.getChildren().filter((e) => e.alive), snap = () => es.map((e) => { const w = e.weaponSprite; return w ? [w.x, w.y, w.rotation, w.texture.key, String(w.frame.name), w.flipX, w.flipY, w._displayOriginX, w._displayOriginY].join() : ''; }), before = snap();
    ev.emit('prerender'); const drawn = es.map((e) => { const w = e.weaponSprite; return w?.visible && w.alpha ? [w.texture.key.startsWith('s1-arm-'), w.rotation === 0, Math.abs((w.x - e.x) / 4 - Math.round((w.x - e.x) / 4)) < 1e-6] : null; }).filter(Boolean); ev.emit('postrender'); const after = snap();
    const s = es.find((e) => e.enemyType === 'swarmling'), f = s.frame, texel = (f.cutWidth * s._baseScale) / (f.data.cut.w / 6); return { drawn, same: JSON.stringify(before) === JSON.stringify(after), n: es.length, texel, body: s.body.halfWidth, arms: window.__crixModels.arms }; });
  ok(g.drawn.length >= 4 && g.drawn.every((d) => d.every(Boolean)), 'every gun is drawn upright, on its body’s own grid', JSON.stringify(g.drawn)); ok(g.same, 'after the frame every gun is the game’s own again'); ok(Math.abs(g.texel - 4) < 1e-6, 'a swarmling texel is 4 px on screen', String(g.texel)); ok(g.arms.sheets > 0 && g.arms.ms < 400, 'the turned guns are painted once', `${g.arms.sheets} guns, ${g.arms.ms.toFixed(0)} ms`);
  // a mini-boss: its marks are the new ones on the body's own grid, its dye goes halfway to white, and both come off again
  const n = await p.evaluate(async () => { const gs = window.__gs, ev = gs.game.events, { rollNemesis } = await import('/src/data/nemesis.js'), out = []; for (const base of ['grunt', 'bomber', 'sniper']) { gs._spawnMiniBoss(rollNemesis(9, { base, traits: ['volatile', 'summoner'] })); const e = gs.enemies.getChildren().filter((q) => q._nemesis).pop(); window.__adv(12);
    const snap = () => JSON.stringify([e.tintTopLeft, ...e.regaliaSprites.map((m) => [m.x, m.y, m.scaleX, m.texture.key, String(m.frame.name), m.flipX, m.tintTopLeft, m._displayOriginY])]), before = snap(), t = e.tintTopLeft; ev.emit('prerender');
    out.push({ base, keys: e.regaliaSprites.map((m) => `${m.texture.key}:${m.frame.name}`).join(), scale: e.regaliaSprites.every((m) => m._scaleX === e.scaleX), lighter: t === 0xffffff || e.tintFill || e.tintTopLeft > t, back: false }); ev.emit('postrender'); out[out.length - 1].back = snap() === before; gs._destroyEnemyFully(e); } return out; });
  ok(n.every((q) => q.keys === 's1-crest:5,s1-piece:4' && q.scale && q.lighter), 'a mini-boss wears its traits on its own grid, and its colours show through the dye', JSON.stringify(n.map((q) => q.keys))); ok(n.every((q) => q.back), 'after the frame they are the game’s own again');
  // every way to die, for every body
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); const f = await p.evaluate(() => { const gs = window.__gs, bad = []; for (const type of ['grunt', 'shooter', 'sniper', 'shielded', 'bomber', 'swarmling']) for (const src of ['primary', 'super', 'secondary', 'melee']) { const e = gs.spawnEnemyAt(type, gs.player.x + 120, gs.player.y - 60, { alerted: true }); if (!e) { bad.push(`${type}?`); continue; } window.__adv(3); gs._dmgSrc = src; e.takeDamage?.(1e6, e.x - 40, e.y); gs._dmgSrc = null; window.__adv(6); for (const o of gs.children.list) if (o.name?.startsWith?.('m1-body') && o.visible && o.texture.key === '__MISSING') bad.push(`${type}/${src}`); window.__adv(40); } return bad; });
  ok(!f.length && !errs.length, 'every way to die has its pictures', [...f, ...errs].join(' ')); await Promise.all([p.close(), q.close()]);
}
await browser?.close();
console.log(`\nsmoke-models (${part}): ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
