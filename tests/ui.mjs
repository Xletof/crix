// Finding things on the interface the way a player does: by what they say. Every button is a `Lid` (src/ui/kit.js) and stands in its
// scene's `lids` set, so a rig presses "PAUSED > MOVE THE CONTROLS" and not a coordinate that the next layout moves.

/** Everything lettered and visible in a scene: [{ t, x, y, r, b }] in picture px, top to bottom. Newlines read as spaces; the box is the letters', without the line's blank rows. */
export const said = (page, scene) => page.evaluate((k) => {
  const s = window.game.scene.getScene(k), out = [], walk = (l, up) => { for (const o of l) { const on = up && o.visible && o.alpha > 0; if (o.list) walk(o.list, on); else if (on && (o.type === 'BitmapText' || o.type === 'Text') && o.text.trim()) { const b = o.getBounds(), g = b.global || b, k = o.fontSize / 10, R = o.type === 'Text' ? b : { x: g.x, y: g.y + k, right: g.x + g.width, bottom: g.y + g.height - k }; out.push({ t: o.text.replace(/\s+/g, ' ').trim(), x: R.x, y: R.y, r: R.right, b: R.bottom }); } } };
  walk(s?.children?.list || [], true); return out.sort((a, b) => a.y - b.y);
}, scene);

/** The middle of the lid whose label contains `label`, or null: { x, y, w, h, text }. */
export const lid = (page, scene, label) => page.evaluate(([k, q]) => {
  const all = [...(window.game.scene.getScene(k)?.lids || [])], l = all.find((o) => o.label?.text === q) || all.find((o) => o.label?.text?.includes(q));
  return l ? { x: l.x, y: l.y, w: l.w, h: l.h, text: l.label.text } : null;
}, [scene, label]);

/** Press it with a real pointer. Throws when it is not there, naming what is. */
export async function press(page, scene, label, wait = 260) {
  const l = await lid(page, scene, label);
  if (!l) throw new Error(`no lid "${label}" in ${scene}; there: ${await page.evaluate((k) => [...(window.game.scene.getScene(k)?.lids || [])].map((o) => o.label?.text).join(' | '), scene)}`);
  const c = await page.evaluate(() => { const r = window.game.canvas.getBoundingClientRect(); return { x: r.left, y: r.top, k: r.width / 720 }; });
  await page.mouse.click(c.x + l.x * c.k, c.y + l.y * c.k); await page.waitForTimeout(wait); return l;
}

/** The HUD's pause lid, then the pause card is up. */
export async function pause(page) { await page.mouse.click(676, 120); await page.waitForFunction(() => window.game.scene.isActive('Pause') && window.game.scene.getScene('Pause').lids?.size, null, { timeout: 15000 }); await page.waitForTimeout(300); }

/** For a seeded comparison with a build before the interface renovation (2026-12-31): every page of this browser gives the random numbers that
 *  letters take (Phaser's object ids, the HUD, the kit) from a stream of their own, so both builds play the same fight. Call before any page. */
export function lettersApart(browser) {
  const open = browser.newPage.bind(browser);
  browser.newPage = async (...a) => {
    const p = await open(...a);
    await p.addInitScript(() => {
      Error.stackTraceLimit = 30; let f = Math.random, z = 777;
      const w = () => { if (!/UUID|\/systems\/HUD\.js|\/src\/ui\//.test(new Error().stack)) return f(); z = (Math.imul(z, 1664525) + 1013904223) >>> 0; return z / 4294967296; };
      Object.defineProperty(Math, 'random', { configurable: true, get: () => w, set: (v) => { f = v; } });
    });
    return p;
  };
}
