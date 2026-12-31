// Node side: opens a build in a browser and films one take of it. Used by shoot.mjs, scout.mjs and the survey of old builds.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, renameSync } from 'node:fs';
import { inflateRaw } from 'node:zlib';
import { promisify } from 'node:util';
import { dirname } from 'node:path';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serve, HERE } from './serve.mjs';

const inflate = promisify(inflateRaw), sinks = new Map(), servers = new Map();
async function sink(kind, q, body) { const s = sinks.get(q.get('id')); if (!s) throw new Error('nobody asked for this'); return s[kind](q, body); }
export async function server(ref) { if (!servers.has(ref)) servers.set(ref, serve(ref, sink)); return servers.get(ref); }
export async function closeAll() { for (const s of servers.values()) await (await s).close(); servers.clear(); }
let browser = null;
export const studio = async () => (browser ||= await chromium.launch({ args: ['--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--autoplay-policy=no-user-gesture-required'] }));
export async function strike() { await browser?.close(); browser = null; await closeAll(); }

/** A page with one build running in it, ready to roll. */
export async function set({ ref = 'HEAD', flags = '', seed, start, room, settle, touch = true, quiet = false }) {
  const s = await server(ref), b = await studio(), page = await b.newPage({ viewport: { width: 720, height: 1280 }, hasTouch: touch }), errors = [];
  page.on('pageerror', (e) => { errors.push(e.message); if (!quiet) console.error(`  pageerror ${e.message}`); }); page.on('console', (m) => { if (m.type() === 'error' && !quiet && !/404|favicon/.test(m.text())) console.error(`  console ${m.text().slice(0, 200)}`); });
  await page.addInitScript({ content: readFileSync(join(HERE, 'page/clock.js'), 'utf8') });
  await page.goto(`${s.base}?nodlg=1${flags ? `&${flags}` : ''}`);
  const info = await page.evaluate(async (o) => { const r = window.__rig = await import('/__cinema/page/rig.js'); return r.boot(o); }, { seed, start, room, settle });
  return { page, info, errors, sha: s.sha };
}

/** Lossless frames and the game's own sound of one take. `out` without extension: writes out.mkv (or out-%d.png for stills) and out.wav. */
export async function film(page, { shot, take, view, out, stills = null, sound = true, from = 0, to = null }) {
  const id = `${process.pid}-${Math.random().toString(36).slice(2)}`; mkdirSync(dirname(out), { recursive: true });
  const { w, h, ss = 1 } = view, W = w * ss, H = h * ss, q = new Map(); let writing = false, next = 0, ff = null, err = '', wav = null;
  const vf = `vflip${ss > 1 ? `,scale=${w}:${h}:flags=area` : ''}`;
  if (stills) ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', '1', '-i', '-', '-vf', `${vf},format=rgb24`, '-start_number', '0', `${out}-%02d.png`]);
  else ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', '60', '-i', '-', '-vf', `${vf},format=gbrp`, '-c:v', 'libx264rgb', '-preset', 'ultrafast', '-qp', '0', '-pix_fmt', 'rgb24', `${out}.part.mkv`]);
  ff.stderr.on('data', (d) => { err += d; }); ff.stdin.on('error', () => {});
  const done = new Promise((r) => ff.on('close', r));
  sinks.set(id, {
    async frame(p, body) { q.set(+p.get('n'), await inflate(body)); if (writing) return; writing = true; while (q.has(next)) { const b = q.get(next); q.delete(next++); if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r)); } writing = false; },
    async pcm(p, body) { wav = body; const f = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', p.get('rate'), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', `${out}.wav`]); f.stdin.end(body); await new Promise((r) => f.on('close', r)); },
  });
  let res; try { res = await page.evaluate((o) => window.__rig.roll(o), { shot, take, view, id, stills, sound, from, to }); } finally { ff.stdin.end(); await done; sinks.delete(id); }
  if (err) throw new Error(`ffmpeg: ${err}`); if (!stills) renameSync(`${out}.part.mkv`, `${out}.mkv`);
  if (wav) { const f = new Float32Array(wav.buffer, wav.byteOffset, wav.byteLength / 4); let pk = 0; for (const v of f) pk = Math.max(pk, Math.abs(v)); res.peak = +pk.toFixed(3); }
  return res;
}
export const note = (file, o) => writeFileSync(file, JSON.stringify(o, null, 1));
