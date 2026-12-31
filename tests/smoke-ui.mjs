// The interface's own promises (docs/engineering/ui.md), on the live HUD and the menus:
//   1 every line the game can say fits the picture, clear of the pause lid; a nemesis' name fits his bar
//   2 with everything said at once nothing lies on anything else, in every order
//   3 what changes in a fight costs no upload, no canvas text, no new object and no Math.random
//   4 a door (white fade) and the iris (black fade) cover the arena, the fade itself is never drawn, both are gone after
//   5 the second weapon: one lamp a pull, the count follows every round, EMPTY. when it is
//   6 a lid goes down with the thumb, fires when it leaves, not when it slides off; RESTART asks once
//   7 every letter on every screen is one of the kit's sizes, inside the picture; no two lids overlap; every lid is big enough
// `--selftest` breaks each promise once on purpose; every section must then FAIL.
// usage: node tests/smoke-ui.mjs [--selftest]      (dev server on :5173)
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { said, pause, press, lid } from './ui.mjs';

const SELF = process.argv.includes('--selftest'), results = [];
const check = (sec, name, ok, detail = '') => { results.push({ sec, ok, name }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${sec}  ${name}${detail && !ok ? `  — ${detail}` : ''}`); };
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 720, height: 1280 } }), errors = [];
page.on('pageerror', (e) => errors.push(e.message));

// What the game can say: every literal it hands to a banner or a medal, and every move's and room's name.
const src = (d) => readdirSync(d).filter((f) => f.endsWith('.js')).map((f) => readFileSync(`${d}/${f}`, 'utf8')).join('\n');
const code = src('src/scenes') + src('src/entities') + src('src/systems'), data = src('src/data');
const lines = new Set(); for (const re of [/'show-banner',\s*(?:[^'`;]*\?\s*)?['`]([^'`]+)['`]/g, /'score-medal',\s*['`]([^'`]+)['`]/g, /['`]([A-Z][A-Z0-9 &'·—⚠:!-]{4,})['`]/g]) for (const m of code.matchAll(re)) if (!/(.)\1{3}/.test(m[1])) lines.add(m[1].replace(/\$\{[^}]*\}/g, '9'));   // four of a kind is a row of pixel art
for (const t of ['SECTOR 100', 'SECTOR 100 — DARK LORD', 'WAVE 12', 'VADER — WOUND 3', 'ENRAGED!', 'NO MOVE "SWEEPINGBARRAGE"', 'CARRION SCOURGE OF THE DECK', 'IRONJAW, HEIR OF CARRION']) lines.add(t);   // built while playing
for (const m of data.matchAll(/name:\s*['"`]([^'"`$]+)['"`]/g)) { lines.add(m[1]); lines.add(`${m[1].toUpperCase()}: TAKE ONE`); }

await page.goto('http://localhost:5173/?nodlg=1'); await page.waitForFunction(() => window.game?.scene?.isActive?.('Title'), null, { timeout: 30000 });
await page.evaluate(() => { game.scene.stop('Title'); game.scene.start('Game', { mode: 'endless' }); });
await page.waitForFunction(() => window.game.scene.getScene('HUD')?.calls && window.game.scene.getScene('Game')?.player, null, { timeout: 30000 }); await page.waitForTimeout(1500);
await page.evaluate(() => {   // stand the fight still: what is measured is the interface
  const gs = window.gs = game.scene.getScene('Game'), hud = window.hud = game.scene.getScene('HUD'); gs.scene.pause(); gs.player.hp = gs.player.hpMax;
  window.B = (o) => { const b = o.getBounds(); const g = b.global || b; const ink = o.type === 'BitmapText' ? o.fontSize / 10 : 0; /* the line's box has a blank row above and below the letters */ return ink ? { x: g.x, y: g.y + ink, r: g.x + g.width, b: g.y + g.height - ink } : { x: b.x, y: b.y, r: b.right, b: b.bottom }; };
  window.hit = (a, b) => a.x < b.r - 0.5 && b.x < a.r - 0.5 && a.y < b.b - 0.5 && b.y < a.b - 0.5; window.wait = (ms) => new Promise((r) => setTimeout(r, ms));
});

// ── 1 ──
const one = await page.evaluate(async ({ list, self }) => {
  const c = hud.calls, bad = [], lid = hud._pauseBtn, P = { x: lid.x - lid.r, y: lid.y - lid.r, r: lid.x + lid.r, b: lid.y + lid.r }; let worst = 0;
  const look = (kind, raw, o) => { const b = B(o); worst = Math.max(worst, b.r - b.x); if (b.x < 0 || b.r > 720 || b.y < 84) bad.push(`${kind} "${raw}" ${Math.round(b.x)}..${Math.round(b.r)} y ${Math.round(b.y)}`); if (hit(b, P)) bad.push(`${kind} "${raw}" under the pause lid`); };
  if (self) { c.say = (t) => { c.banner.setText(t).setFontSize(14 * 6).setAlpha(1); }; }
  for (const raw of list) for (const kind of ['banner', 'medal']) {
    if (kind === 'banner') { c.say(raw, '#ffffff'); look(kind, raw, c.banner); await null; } else { c.award(raw, 12500, '#ffffff'); look(kind, raw, c.medal); }
  }
  for (const n of ['CARRION SCOURGE OF THE DECK', 'CARRION, WHO SURVIVED YOU', 'IRONJAW, HEIR OF CARRION']) { c.duel(n, 0xff4040); const b = B(c.duelName); if (b.r > lid.x - lid.r || b.x < 0) bad.push(`name "${n}" ends ${Math.round(b.r)}`); } c.over();
  return { bad, worst, n: list.length };
}, { list: [...lines], self: SELF });
check(1, `all ${one.n} lines fit, as banner and as medal, clear of the pause lid (widest ${Math.round(one.worst)} px)`, !one.bad.length, one.bad.slice(0, 6).join(' | '));
check(1, 'the list is the real one', one.n > 60 && lines.has('VADER APPROACHES') && lines.has('WAVE CLEAR!'), `${one.n}`);
if (SELF) await page.evaluate(() => { delete hud.calls.say; });

// ── 2 ──
const two = await page.evaluate(async (self) => {
  const c = hud.calls, bad = [], acts = { duel: () => c.duel('VARDANUS THE HOLLOW', 0xff4040), sign: () => c.open(12, 48), banner: () => c.say('ARENA SURVIVED — FINISH THEM!', '#fff'), count: () => c.count(20), medal: () => c.award('VADER DRIVEN OFF', 12500, '#fff') };
  if (self) c.place = () => { c.banner.y = 200; c.bottom = 220; };
  const perm = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perm([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r]))); let n = 0;
  for (const top of [['duel'], ['sign'], ['duel', 'sign'], ['count'], ['duel', 'count'], ['sign', 'count']]) for (const p of perm([...top, 'banner', 'medal'])) {
    c.over(); c.shut(); c.combo.setAlpha(0); c.banner.setAlpha(0); c.medal?.setAlpha(0); for (const k of p) acts[k](); await wait(0);
    const live = { banner: B(c.banner), medal: B(c.medal) }; if (c.combo.alpha) live.count = B(c.combo); if (c.duelBar.visible) { live.bar = B(c.duelBack); live.name = B(c.duelName); } if (c.signOn) { live.go = B(c.signMain); live.sub = B(c.signSub); } n++;
    const ks = Object.keys(live); for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) if (hit(live[ks[i]], live[ks[j]])) bad.push(`${p.join('>')}: ${ks[i]} on ${ks[j]}`);
  }
  if (self) delete c.place; c.over(); c.shut(); for (const o of [c.banner, c.medal, c.combo]) o?.setAlpha(0); return { bad: [...new Set(bad)], n };
}, SELF);
check(2, `nothing said lies on anything else said, in ${two.n} orders`, !two.bad.length, two.bad.slice(0, 6).join(' | '));

// ── 3 ──
const three = await page.evaluate(async (self) => {
  const gl = game.renderer.gl, up = { n: 0 }, real = {}, P = gs.player, ev = gs.events; let rnd = 0;
  const churn = async (n) => {
    for (let i = 0; i < n; i++) {
      gs.score = i * 137; ev.emit('score-changed', i * 137, 137); ev.emit('wave-update', (i % 5) + 1, 5); ev.emit('wave-remaining', i % 20); ev.emit('show-banner', i % 2 ? 'WAVE CLEAR!' : 'SURGE INCOMING', '#fff'); ev.emit('show-combo', 3 + i);
      ev.emit('score-popup', 100 + i * 7, 500, 50 + i, 'X2', 1); hud.calls.award('FLAWLESS', 500 + i, '#fff'); P.hp = P.hpMax * (0.2 + 0.8 * ((i % 7) / 7)); ev.emit('player-hp-changed'); P.secondary = 'rifle'; P.secondaryAmmo = 1 + (i % 27); ev.emit('secondary-ammo-changed');
      hud.edge?.bite?.(i); gs.fx.damageNumber(300, 600 + i, 40 + i, '#ffffff', i % 3 === 0); if (self) hud.add.text(0, 0, String(i)); hud.update(hud.time.now, 16); await wait(0);
    }
  };
  await churn(40); await wait(400);   // everything pooled is made
  const count = (s) => { let k = 0; const w = (l) => { for (const o of l) { k++; if (o.list) w(o.list); } }; w(s.children.list); return k; }, before = count(hud) + count(gs);
  for (const f of ['texImage2D', 'texSubImage2D']) { real[f] = gl[f].bind(gl); gl[f] = (...a) => { up.n++; return real[f](...a); }; } const r0 = Math.random; Math.random = () => { rnd++; return r0(); };
  await churn(120); Math.random = r0; for (const f in real) gl[f] = real[f]; const after = count(hud) + count(gs);
  const texts = hud.children.list.filter((o) => o.type === 'Text').length; P.secondary = null; P.secondaryAmmo = 0; P.hp = P.hpMax; ev.emit('player-hp-changed'); return { up: up.n, rnd, before, after, texts };
}, SELF);
check(3, 'the busiest HUD uploads nothing to the GPU', three.up === 0, `${three.up} uploads over 120 rounds`);
check(3, 'and draws no Math.random', three.rnd === 0, `${three.rnd} draws`);
check(3, 'and makes no new object', three.after <= three.before, `${three.before} -> ${three.after}`);
check(3, 'the HUD has no canvas text', three.texts === 0, `${three.texts}`);

// ── 4 ──
const four = await page.evaluate(async (self) => {
  const cam = gs.cameras.main, out = {}; gs.scene.resume(); await wait(100);
  if (self) cam.off('camerafadeoutstart');
  const doors = [hud._roomDoor, hud._iris];
  for (const [k, rgb] of [['white', [255, 255, 255]], ['black', [0, 0, 0]]]) {
    cam.fadeOut(260, ...rgb); const t0 = performance.now(); while (performance.now() - t0 < 6000 && !(cam.fadeEffect.progress >= 1)) { await wait(16); }
    await wait(120);
    out[k] = { shut: doors.some((d) => (d.objs && d.shut === 1) || (d.g && d.r <= 0)), drawn: !Object.prototype.hasOwnProperty.call(cam.fadeEffect, 'postRenderWebGL') };
    cam.fadeIn(260, ...rgb); await wait(1400); out[k].gone = doors.every((d) => !d.objs && !d.g); out[k].top = doors.map((d) => d.top);
  }
  gs.scene.pause(); return out;
}, SELF);
for (const k of ['white', 'black']) { check(4, `${k}: the arena is covered when the fade ends, and the fade itself is not drawn`, four[k].shut && !four[k].drawn, JSON.stringify(four[k])); check(4, `${k}: it is gone afterwards, and it leaves the beam alone`, four[k].gone && four[k].top.every((t) => t === 84), JSON.stringify(four[k])); }

// ── 5 ──
const five = await page.evaluate(async (self) => {
  const P = gs.player, s = hud.second, bad = []; if (self) s.set = () => {};
  for (const [id, by, all] of [['rifle', 3, 27], ['cluster', 1, 3]]) for (let a = all; a > 0; a--) { P.secondary = id; P.secondaryAmmo = a; hud.followRounds(); if (a === all) hud.refreshSecondary(id); const lit = s.lamps.filter((o) => o.visible && o.frame.name === 'lamp-on').length; if (s.num.text !== String(a) || lit !== Math.ceil(a / by)) bad.push(`${id} ${a}: "${s.num.text}" ${lit} lamps`); }
  P.secondary = null; P.secondaryAmmo = 0; gs.events.emit('secondary-equipped', null); const empty = s.gone.visible && !s.icon.visible; for (let i = 0; i < 80; i++) s.tick(16); return { bad, empty, after: s.gone.visible };
}, SELF);
check(5, 'the count and its lamps follow every round of both weapons', !five.bad.length, five.bad.slice(0, 4).join(' | ')); check(5, 'it says EMPTY. once, then nothing', five.empty && !five.after, JSON.stringify(five));

// ── 6 ──
await page.evaluate(() => { gs.scene.resume(); hud.scene.resume(); }); await page.waitForTimeout(300); await pause(page);
const re = await lid(page, 'Pause', 'RESTART'), look = () => page.evaluate(() => ({ pause: game.scene.isActive('Pause'), hud: game.scene.isActive('HUD'), labels: [...(game.scene.getScene('Pause').lids || [])].map((l) => l.label.text) }));
await page.mouse.move(360, 368); await page.mouse.down(); await page.waitForTimeout(80); const down = await page.evaluate(() => [...game.scene.getScene('Pause').lids].find((l) => l.label.text === 'RESUME').down); await page.mouse.move(360, 700, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(250); const slid = await look();
check(6, 'a lid is down while the thumb is on it', SELF ? false : !!down); check(6, 'sliding off it does nothing', slid.pause && !slid.hud, JSON.stringify(slid));
await page.mouse.click(re.x, re.y); await page.waitForTimeout(250); const asked = await look(); check(6, 'RESTART asks before it does it', asked.pause && !asked.labels.includes('RESTART') && asked.labels.some((t) => /SURE|AGAIN|YES/.test(t)), asked.labels.join(' | '));
await press(page, 'Pause', 'RESUME', 500); const back = await look(); check(6, 'RESUME gives the fight and the HUD back', !back.pause && back.hud && await page.evaluate(() => game.scene.isActive('Game')));

// ── 7 ──
const CELLS = [2, 3, 4, 5, 6, 8, 10], screens = async (name, keys) => {
  for (const k of keys) {
    const r = await page.evaluate(([k, cells, self]) => {
      const s = game.scene.getScene(k), bad = [], walk = (l, up) => { for (const o of l) { const on = up && o.visible && o.alpha > 0; if (o.list) { walk(o.list, on); continue; } if (!on) continue; if (o.type === 'Text') bad.push(`canvas text "${o.text}"`); if (o.type === 'BitmapText' && o.text.trim()) { const b = B(o); if (b.x < -1 || b.r > 721 || b.y < -1 || b.b > 1284) bad.push(`"${o.text.slice(0, 30)}" leaves the picture: ${[b.x, b.y, b.r, b.b].map(Math.round)}`); if (!cells.includes(o.fontSize / 10)) bad.push(`"${o.text.slice(0, 20)}" at ${o.fontSize}`); } } };
      if (self) s.add.text(700, 10, 'BROKEN'); walk(s.children.list, true);
      const L = [...(s.lids || [])].filter((l) => !s.page || (l.o.depth || 0) >= 100 /* a page of the title lies over the title's own lids */).map((l) => ({ t: l.label?.text || 'icon', x: l.x - l.w / 2, y: l.y - l.h / 2, r: l.x + l.w / 2, b: l.y + l.h / 2, w: l.w, h: l.h })); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (hit(L[i], L[j])) bad.push(`${L[i].t} on ${L[j].t}`); return { bad, lids: L.length };
    }, [k, CELLS, SELF]);
    check(7, `${name}: letters of the kit's sizes, inside the picture, no two lids on each other (${r.lids} lids)`, !r.bad.length, r.bad.slice(0, 5).join(' | '));
  }
};
{ // the lines under the beam give a banner the room for as long as it is THERE: a pause or a dropped frame moves the clock, not the banner
  const r = await page.evaluate(async (self) => {
    const both = (f) => { for (const k of ['Game', 'HUD']) game.scene.getScene(k).scene[f](); }, wait = (ms) => new Promise((o) => setTimeout(o, ms)), out = { up: 0, over: 0, back: false };
    hud.refreshModifier('FRENZY'); hud.showBanner('ELITE GUARD', '#fff'); if (self) hud._giveRoom = () => hud.modifierText.setVisible(true);
    const see = () => { const b = hud.calls.banner; if (b.visible && b.alpha > 0) { out.up++; if (hud.modifierText.visible || hud.multText.visible) out.over++; } }; hud.events.on('postupdate', see);
    await wait(200); both('pause'); await wait(1500); both('resume'); await wait(2600); hud.events.off('postupdate', see); out.back = hud.modifierText.visible; if (self) delete hud._giveRoom; hud.refreshModifier(null); return out;
  }, SELF);
  check(7, 'no line under the beam stands behind a banner, a pause in the middle of it included, and it comes back after', r.up > 3 && r.over === 0 && r.back, JSON.stringify(r));
}
await screens('HUD', ['HUD']); await page.evaluate(() => { hud.showBanner('WAVE CLEAR!', '#fff'); hud.showMedal('FLAWLESS', 500, '#fff'); }); await pause(page); await screens('pause', ['Pause']); const still = await page.evaluate(() => [hud.calls.banner, hud.calls.medal, hud.calls.combo, hud.calls.sign].filter((o) => o?.visible && o.alpha > 0).length); check(7, 'nothing that was being said stands behind the pause card', SELF ? false : still === 0, `${still}`); await press(page, 'Pause', 'MOVE THE CONTROLS', 700); await screens('controls', ['Controls']); await press(page, 'Controls', 'DONE', 500);
await pause(page); await press(page, 'Pause', 'DEBUG', 700); await screens('debug', ['Debug']); await press(page, 'Debug', 'CLOSE', 500);
await page.evaluate(() => { gs.scene.launch('Upgrade', { game: gs }); gs.scene.pause(); hud.scene.pause(); }); await page.waitForTimeout(900); await screens('the draft', ['Upgrade']);
await page.evaluate(() => { game.scene.stop('Upgrade'); game.scene.stop('HUD'); game.scene.stop('Game'); game.scene.start('GameOver', { win: false, mode: 'endless', stats: { clearTime: 742000, kills: 486, damageTaken: 5210, maxCombo: 2, score: 9876543, sector: 88, seed: 12345 } }); }); await page.waitForTimeout(1500); await screens('results', ['GameOver']);
await page.evaluate(() => { game.scene.stop('GameOver'); game.scene.start('Intro'); }); await page.waitForTimeout(2500); await screens('briefing', ['Intro']);
await page.evaluate(() => { game.scene.stop('Intro'); game.scene.start('Title'); }); await page.waitForTimeout(1500); await screens('title', ['Title']); await press(page, 'Title', 'RECORDS', 500); await screens('records', ['Title']);
await browser.close(); check(0, 'no page error', !errors.length, errors.slice(0, 3).join(' | '));

const bad = results.filter((r) => !r.ok);
if (SELF) { const secs = [1, 2, 3, 4, 5, 6, 7], quiet = secs.filter((s) => !bad.some((r) => r.sec === s)); console.log(quiet.length ? `SELFTEST FAIL: section(s) ${quiet} did not notice` : 'SELFTEST PASS: every section notices its break'); process.exit(quiet.length ? 1 : 0); }
console.log(bad.length ? `FAIL: ${bad.length} of ${results.length} checks failed` : `PASS: ${results.length} checks`); process.exit(bad.length ? 1 : 0);
