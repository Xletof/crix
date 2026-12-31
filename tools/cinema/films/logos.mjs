// The game's own name, as four of its title screens wrote it, lifted off those screens at eight times their size with nothing behind it.
// usage: node tools/cinema/films/logos.mjs OUTDIR   (env CINEMA_WT)
import { writeFileSync } from 'node:fs';
import { studio, server, strike } from '../crew.mjs';
const out = process.argv[2], NAMES = { yellow: 'e74def1', western: '017cf36', courier: 'c549712', crix: '4333bbe' };
await Promise.all(Object.entries(NAMES).map(async ([name, ref]) => {
  const s = await server(ref), p = await (await studio()).newPage({ viewport: { width: 720, height: 1280 }, hasTouch: true });
  await p.goto(s.base); await p.waitForFunction(() => window.game?.scene?.getScene('Title')?.sys?.isActive(), null, { timeout: 40000 }); await p.waitForTimeout(800);
  const got = await p.evaluate(async () => { await document.fonts?.ready; const r = []; const walk = (l) => { for (const o of l) { if (o.type === 'Text' && o.text) r.push(o); if (o.list) walk(o.list); } }; walk(window.game.scene.getScene('Title').children.list);
    return r.slice(0, 12).map((t) => { t.setResolution(t.text === 'CRIX' ? 8 : 6); return { text: t.text, style: [t.style.fontFamily, t.style.fontSize, t.style.color, t.style.stroke, t.style.strokeThickness], y: t.y, angle: t.angle, url: t.canvas.toDataURL() }; }); });
  got.forEach((g, i) => { if (/^(CRIX|ARENA|WANTED|A BOUNTY|DRAW|PLAY|ENGAGE)/.test(g.text)) { writeFileSync(`${out}/${name}-${g.text === 'CRIX' ? 'logo' : g.text.split(' ')[0].toLowerCase().replace('!', '')}${g.text === 'CRIX' && i ? i : ''}.png`, Buffer.from(g.url.split(',')[1], 'base64')); console.log(name, i, JSON.stringify(g.text), g.style.join(' '), g.angle); } });
  await p.close(); }));
await strike();
