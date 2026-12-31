// Title screen: endless as the front door, and the score to beat on it.
//
// The point of this stage is that the high-score mode leads and its record is
// the first thing you read. Both halves are things a layout tweak can silently
// undo — a reordered button or a band nudged under the portrait — and neither
// shows up in any gameplay assertion, so they are checked here as geometry and
// as content.
//
// The fresh-install case matters as much as the populated one: a brand new
// player must not be shown "BEST 0", which reads as a broken readout rather
// than as an invitation.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { said, lid, press } from './ui.mjs';

const URL = 'http://localhost:5173/';
const CHROME = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';

const fail = (m) => { console.error(`FAIL: ${m}`); process.exit(1); };
const checks = [];
const check = (ok, label, detail) => { checks.push({ ok, label, detail }); };

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
page.on('pageerror', (e) => fail(`page error: ${e}`));

const SAVE = {
  runs: 12, wins: 2, bestKills: 486, bestTime: 742000, totalKills: 3120,
  bestScore: 96500, bestScoreEndless: 283542, bestEndlessSector: 9, bestMaxCombo: 2,
};

const load = async (stats) => {
  await page.goto(URL);
  await page.evaluate((st) => {
    if (st === null) localStorage.removeItem('crix.stats');
    else localStorage.setItem('crix.stats', JSON.stringify(st));
  }, stats);
  await page.reload();
  await page.waitForTimeout(4200);
};

const snapshot = async () => {
  const texts = await said(page, 'Title'), find = (frag) => texts.find((o) => o.t.includes(frag)) || null;
  const box = (l) => l && { t: l.text, x: l.x - l.w / 2, y: l.y - l.h / 2, r: l.x + l.w / 2, b: l.y + l.h / 2 };
  // He occupies roughly the middle of his frame; the rest of the cell is transparent padding, so inset to the drawn area.
  const portrait = await page.evaluate(() => { const b = window.game.scene.getScene('Title').hero.getBounds(), pad = b.height * 0.14; return { t: '(him)', x: b.x, y: b.y + pad, r: b.right, b: b.bottom - pad }; });
  return {
    all: texts.map((o) => o.t), best: find('BEST'), rankLine: find('RANK '), prompt: find('NO SCORE YET'), portrait,
    endless: box(await lid(page, 'Title', 'ENDLESS')), campaign: box(await lid(page, 'Title', 'CAMPAIGN')), records: box(await lid(page, 'Title', 'RECORDS')),
  };
};

await load(SAVE);
const withRecord = await snapshot();

// The rank shown must be the ENDLESS rank for the endless best — using the
// campaign table here would over-grade it, which is the whole reason the two
// tables are separate.
const expectedRank = await page.evaluate(async (best) => {
  const { rankFor } = await import('/src/data/ranks.js');
  return { endless: rankFor(best, 'endless').name, campaign: rankFor(best, 'campaign').name };
}, SAVE.bestScoreEndless);

// Records overlay.
await press(page, 'Title', 'RECORDS', 600);
const page1 = await said(page, 'Title');
// A row is a name on the left and its value on the right, on one line.
const row = (name) => { const n = page1.find((o) => o.t === name); return n ? page1.filter((o) => o !== n && Math.abs(o.y + o.b - n.y - n.b) < 20 && o.x > n.r).map((o) => o.t).join(' ') : ''; };
const records = { endless: row('BEST SCORE, ENDLESS'), campaign: row('BEST SCORE, CAMPAIGN'), all: page1.map((o) => o.t) };
await press(page, 'Title', 'BACK', 300);
const back = (await said(page, 'Title')).some((o) => o.t === 'BEST SCORE, ENDLESS');

await load(null);
const fresh = await snapshot();

await browser.close();

const overlaps = (a, b) => !!a && !!b && a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;

// ── The score to beat ────────────────────────────────────────────────────
check(!!withRecord.best && withRecord.best.t.includes('283,542'),
  'the endless record is on the title screen',
  withRecord.best ? withRecord.best.t : 'no BEST line');
check(!!withRecord.rankLine && withRecord.rankLine.t.includes(`RANK ${expectedRank.endless}`),
  'it is graded with the ENDLESS table, not the campaign one',
  `line "${withRecord.rankLine?.t}", endless rank ${expectedRank.endless}, campaign rank would be ${expectedRank.campaign}`);
check(!!withRecord.rankLine && withRecord.rankLine.t.includes('SECTOR 9'),
  'and shows how deep that run got', withRecord.rankLine?.t);
check(!!withRecord.rankLine && /S AT|TOP RANK/.test(withRecord.rankLine.t),
  'and what the next rank up would cost', withRecord.rankLine?.t);

// ── Endless leads ────────────────────────────────────────────────────────
check(!!withRecord.endless && !!withRecord.campaign && withRecord.endless.y < withRecord.campaign.y,
  'ENDLESS sits above CAMPAIGN — it is the front door now',
  `endless y=${Math.round(withRecord.endless?.y)}, campaign y=${Math.round(withRecord.campaign?.y)}`);

// ── Nothing collides ─────────────────────────────────────────────────────
check(!overlaps(withRecord.best, withRecord.portrait) && !overlaps(withRecord.rankLine, withRecord.portrait),
  'the score band clears the portrait',
  `band ${Math.round(withRecord.best?.y)}..${Math.round(withRecord.rankLine?.b)}, portrait ends ${Math.round(withRecord.portrait?.b)}`);
check(!overlaps(withRecord.rankLine, withRecord.endless) && !overlaps(withRecord.best, withRecord.endless),
  'and clears the ENDLESS button',
  `rank line ends ${Math.round(withRecord.rankLine?.b)}, button starts ${Math.round(withRecord.endless?.y)}`);
check(!overlaps(withRecord.endless, withRecord.campaign) && !overlaps(withRecord.campaign, withRecord.records),
  'the three buttons do not overlap each other', '');

// ── Fresh install ────────────────────────────────────────────────────────
check(!fresh.best, 'a player with no record is not shown a BEST line',
  fresh.best ? `showed "${fresh.best.t}"` : '');
check(!!fresh.prompt, 'they get an invitation instead', fresh.all.join(' | ').slice(0, 120));
check(!fresh.all.some((t) => /BEST\s+0\b/.test(t)), 'and never a zero score, which reads as broken',
  fresh.all.filter((t) => /BEST/.test(t)).join(', '));
check(!!fresh.endless && !!fresh.campaign && fresh.endless.y < fresh.campaign.y,
  'endless still leads on a fresh install', '');

// ── Records overlay ──────────────────────────────────────────────────────
check(records.endless.startsWith('283,542'), 'the records page carries the endless best', records.all.join(' | ').slice(0, 200));
check(records.campaign.startsWith('96,500'), 'and the campaign best separately', records.campaign);
check(records.endless.endsWith(` ${expectedRank.endless}`) && / [SABCD]$/.test(records.campaign), 'both bests are shown with the rank they earned', `${records.endless} / ${records.campaign}`);
check(!back, 'BACK takes the page off again', '');

for (const c of checks) {
  console.log(`  ${c.ok ? 'ok  ' : 'FAIL'}  ${c.label}${c.ok || !c.detail ? '' : ' — ' + c.detail}`);
}
const failed = checks.filter((c) => !c.ok);
if (failed.length) fail(`${failed.length} of ${checks.length} checks failed: ${failed.map((f) => f.label).join('; ')}`);
console.log(`PASS: ${checks.length} checks — endless leads, and its record is the first thing you read`);
