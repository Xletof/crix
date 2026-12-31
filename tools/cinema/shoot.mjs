// Film the reel. Lossless masters, or quick strips of stills to judge a take before it is filmed.
// usage: node tools/cinema/shoot.mjs --only=W01,W02 [--sheet=10 | --at=0,60,90] [--format=tall|wide|game] [--half] [--out=DIR] [--ref=... --look=...]
//        --reel=film/shots.mjs films another list; --4k draws every frame at twice the size; --range=60-300 keeps only those ticks (sound still runs from 0).
import { set, film, strike, note } from './crew.mjs';
import { LOOK } from './builds.mjs';
import { full } from './serve.mjs';
import { join } from 'node:path';
import { existsSync, rmSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d, has = (k) => process.argv.includes(`--${k}`);
const only = opt('only', '').split(',').filter(Boolean), out = opt('out', process.env.CINEMA_OUT || '/tmp/cinema'), sheet = +opt('sheet', 0), at = opt('at', ''), half = has('half') || sheet || at, fmt = opt('format', '');
const { REEL } = await import(`./${opt('reel', 'reel.mjs')}`), big = has('4k') ? 2 : 1;
const SIZE = { tall: [1080, 1920, 'cine'], wide: [1920, 1080, 'cine'], game: [1080, 1920, 'game'] };
const list = REEL.filter((c) => !only.length ? !c.spare : only.some((o) => c.id === o || (o.endsWith('*') && c.id.startsWith(o.slice(0, -1)))));
if (!list.length) { console.error('no such clip'); process.exit(1); }
let bad = 0;
for (const c of list) for (const f of c.formats) {
  if (fmt && f !== fmt) continue; const [W, H, kind] = SIZE[f], name = `${c.id}-${f}`, k = half ? (kind === 'game' ? 720 / W : 0.5) : big, file = join(out, name);
  if (!half && has('missing') && existsSync(`${file}.mkv`)) continue;
  const t = Date.now(); let page = null;
  try {
    const ref = opt('ref', c.ref), look = opt('look', c.look), flags = `${LOOK[look] ?? look}${c.room && !c.late ? `&room=${c.room}` : ''}`;
    const s = await set({ ref, flags, seed: c.seed, start: c.start, room: c.late ? c.room : null, settle: c.settle }); page = s.page;
    const view = { kind, w: W * k, h: H * k, k, ss: half ? 1 : (c.ss || 1), ...(c.view || {}) };
    let stills = null; if (half) { const len = await page.evaluate(async ([a, b]) => (await import(`/__cinema/shots/${a}.js`)).takes[b].ticks, [c.shot, c.take]); stills = at ? at.split(',').map(Number) : Array.from({ length: sheet || 8 }, (_, i) => Math.round(i * (len - 1) / ((sheet || 8) - 1))); for (const q of readdirSync(out)) if (q.startsWith(`${name}-s-`)) rmSync(join(out, q)); }
    const [from, to] = opt('range', c.range || '').split('-').map(Number);
    const r = await film(page, { shot: c.shot, take: c.take, view, out: half ? `${file}-s` : file, stills, from: half ? 0 : from || 0, to: half ? null : to || null });
    if (half) { const cols = kind === 'cine' && f === 'wide' ? 4 : Math.min(8, stills.length); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${file}-s-%02d.png`, '-vf', `scale=${f === 'wide' ? 640 : 300}:-1:flags=area,tile=${cols}x${Math.ceil(stills.length / cols)}:padding=6:color=0x555555`, '-frames:v', '1', `${file}-sheet.png`]); }
    else note(`${file}.json`, { ...c, format: f, commit: full(ref), flags, frames: r.frames, size: [W * k, H * k], range: [from || 0, to || null], ss: view.ss, notes: r.notes, moments: r.moments, peak: r.peak ?? null, hash: r.hash, errors: s.errors, renderMsPerFrame: Math.round(r.ms / r.frames) });
    if (half && has('log') && r.moments) console.log(name, JSON.stringify(r.moments));
    console.log(`${name} ${r.frames} frames ${((Date.now() - t) / 1000).toFixed(0)}s peak ${r.peak ?? '-'}${s.errors.length ? ` ERRORS ${s.errors.length}` : ''}`);
  } catch (e) { bad++; console.error(`${name} FAILED ${String(e.message || e).slice(0, 400)}`); }
  await page?.close();
}
await strike(); process.exit(bad ? 1 : 0);
