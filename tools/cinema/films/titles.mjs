// Stills of the title screen of any build. usage: node tools/cinema/films/titles.mjs OUTDIR ref,ref...   (env CINEMA_WT)
import { studio, server, strike } from '../crew.mjs';
const [, , out, refs] = process.argv;
for (const ref of refs.split(',')) { const s = await server(ref), p = await (await studio()).newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 2, hasTouch: true });
  try { await p.goto(s.base); await p.waitForFunction(() => window.game?.scene?.getScene('Title')?.sys?.isActive(), null, { timeout: 30000 }); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/title-${ref}.png` }); console.log(ref, 'ok'); } catch (e) { console.log(ref, String(e).slice(0, 160)); } await p.close(); }
await strike();
