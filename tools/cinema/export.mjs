// Cut the masters for an editor: MP4 with the game's own sound, the same picture silent, the sound alone, slowed variants, a
// manifest and a contact sheet. Reads what shoot.mjs wrote; films nothing.
// usage: CINEMA_OUT=masters node tools/cinema/export.mjs --to=DIR [--only=W01,C*] [--jobs=2] [--list]     (--list: manifest and sheet only)
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, readFileSync, writeFileSync, statSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { REEL, SLOW } from './reel.mjs';
import { NOTES, KINDS, STATUS } from './notes.mjs';
import { git, REPO } from './serve.mjs';
const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d, has = (k) => process.argv.includes(`--${k}`);
const from = opt('from', process.env.CINEMA_OUT || '/tmp/cinema'), to = opt('to', '/tmp/cinema-cut'), jobs = +opt('jobs', 2), only = opt('only', '').split(',').filter(Boolean), CRF = opt('crf', '12');
const SHAPE = { tall: ['9x16', '9:16'], wide: ['16x9', '16:9'], game: ['9x16_with-interface', '9:16'] };
const run = (cmd, a) => new Promise((ok, bad) => { const p = spawn(cmd, a); let e = ''; p.stderr.on('data', (d) => { e += d; }); p.on('close', (c) => (c ? bad(new Error(`${cmd} ${a.join(' ')}\n${e.slice(-600)}`)) : ok())); });
const probe = (f) => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-count_packets', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,nb_read_packets,pix_fmt', '-show_entries', 'format=duration,size', '-of', 'json', f]));
// Pixels are never resized here. RGB goes to the standard HD colours by the exact matrix; the file says so, so no player guesses.
const VIDEO = (vf = '') => ['-vf', `${vf}scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', CRF, '-tune', 'animation', '-g', '60', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-r', '60', '-movflags', '+faststart'];

// The game's mix can go over full scale for an instant. Such a clip is turned down as a whole, and says so.
const TOP = 0.95, LEVEL = (peak) => (peak > TOP ? ['-af', `volume=${(TOP / peak).toFixed(4)}`] : []);

const cuts = []; for (const c of REEL) { if (c.spare || (only.length && !only.some((o) => c.id === o || (o.endsWith('*') && c.id.startsWith(o.slice(0, -1)))))) continue; for (const f of c.formats) { const src = join(from, `${c.id}-${f}`); if (!existsSync(`${src}.mkv`)) { console.error(`not filmed: ${c.id}-${f}`); continue; } cuts.push({ c, f, src, name: `${c.id}_${c.slug}_${SHAPE[f][0]}` }); } }
const slows = SLOW.map((s) => ({ ...s, c: REEL.find((c) => c.id === s.id), src: join(from, `${s.id}-${s.format}`) })).filter((s) => cuts.some((q) => q.c === s.c) && existsSync(`${s.src}.mkv`)).map((s) => ({ ...s, name: `${s.id}_${s.c.slug}_${SHAPE[s.format][0]}_SLOW-HALF-SPEED` }));

if (!has('list')) {
  const todo = [...cuts.map((q) => async () => {
    const mp4 = join(to, q.c.section, `${q.name}.mp4`), mute = join(to, 'SILENT', q.c.section, `${q.name}_silent.mp4`), wav = join(to, 'SFX', q.c.section, `${q.name}_sfx.wav`); for (const f of [mp4, mute, wav]) mkdirSync(dirname(f), { recursive: true });
    if (existsSync(mp4) && statSync(mp4).mtimeMs > statSync(`${q.src}.mkv`).mtimeMs) return;
    const { frames, peak } = JSON.parse(readFileSync(`${q.src}.json`));
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${q.src}.mkv`, ...(peak > 0 ? ['-i', `${q.src}.wav`, '-map', '0:v', '-map', '1:a', ...LEVEL(peak), '-c:a', 'aac', '-b:a', '256k'] : []), ...VIDEO(), '-t', String(frames / 60), mp4]);
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp4, '-map', '0:v', '-c', 'copy', '-movflags', '+faststart', mute]); if (peak > 0) await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${q.src}.wav`, ...LEVEL(peak), '-c:a', 'pcm_s24le', wav]);
    const p = probe(mp4), v = p.streams.find((s) => s.codec_type === 'video'); if (+v.nb_read_packets !== frames || v.r_frame_rate !== '60/1') throw new Error(`${q.name}: ${v.nb_read_packets} of ${frames} frames at ${v.r_frame_rate}`);
    console.log(`${q.name} ${frames} frames ${(p.format.size / 1e6).toFixed(1)} MB`);
  }), ...slows.map((s) => async () => {
    // every true frame is shown twice: half speed, 30 different pictures a second. Nothing is drawn in between, and there is no sound.
    const out = join(to, 'VARIANTS', `${s.name}.mp4`); mkdirSync(dirname(out), { recursive: true });
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${s.src}.mkv`, ...VIDEO(`trim=start_frame=${s.from}:end_frame=${s.to},setpts=2*(PTS-STARTPTS),fps=60,`), '-an', out]); console.log(`${s.name}`);
  })];
  let bad = 0; await Promise.all(Array.from({ length: jobs }, async () => { while (todo.length) try { await todo.shift()(); } catch (e) { bad++; console.error(e.message); } })); if (bad) process.exit(1);
}

// ── THE MANIFEST ──
const game = git('log', '-1', '--format=%H', '37b0273', '--', 'src', 'public', 'index.html', 'package.json'), newest = git('rev-parse', '37b0273');
const same = !git('diff', '--name-only', newest, 'HEAD', '--', 'src', 'public', 'index.html', 'package.json'); if (!same) throw new Error('the game has changed since the newest build named here');
const rows = cuts.map(({ c, f, src, name }) => {
  const m = JSON.parse(readFileSync(`${src}.json`)), n = NOTES[c.id] || {}, old = c.ref !== 'HEAD', p = join(to, c.section, `${name}.mp4`);
  return { id: c.id, title: c.title, file: `${c.section}/${name}.mp4`, seconds: +(m.frames / 60).toFixed(2), frames: m.frames, fps: 60, aspect: SHAPE[f][1], size: m.size.join('x'), section: c.section, commit: old ? m.commit : newest, commitDate: git('log', '-1', '--format=%cs', old ? m.commit : newest), version: old ? 'earlier build' : c.look === 'default' ? 'newest code, shipped default' : 'newest code, opt-in looks', flags: m.flags || '(none)', room: c.room || 'as the build starts', interface: f === 'game', sceneType: KINDS[c.kind], status: STATUS[c.status] || STATUS[c.look] || STATUS.candidate, group: c.group || '', framing: n.framing || '', about: n.about || '', sound: m.peak > 0, caveats: [n.caveat, m.peak > 0 ? '' : 'The game makes no sound here, so the clip has no sound track.', m.peak > TOP ? `The sound is turned down by ${(20 * Math.log10(m.peak / TOP)).toFixed(1)} dB so that its loudest instant fits.` : '', KINDS[`${c.kind}_note`], f === 'game' ? KINDS.game_note : ''].filter(Boolean).join(' '), still: Math.min(n.still ?? Math.round(m.frames / 2), m.frames - 1), seed: c.seed ?? 4242, take: `${c.shot}/${c.take}`, errors: m.errors, bytes: existsSync(p) ? statSync(p).size : null };
});
for (const s of slows) { const b = rows.find((r) => r.id === s.id && r.file.includes(SHAPE[s.format][0])); rows.push({ ...b, title: `${b.title}: half speed`, file: `VARIANTS/${s.name}.mp4`, seconds: +((s.to - s.from) / 30).toFixed(2), frames: (s.to - s.from) * 2, section: 'VARIANTS', caveats: `Editorial variant, not real speed: frames ${s.from} to ${s.to} of ${b.file}, each true frame shown twice, nothing drawn in between, no sound. ${b.caveats}`, still: null, sound: false, group: '', bytes: null }); }
mkdirSync(to, { recursive: true });
const q = (v) => `"${String(Array.isArray(v) ? v.join(' | ') : v ?? '').replace(/"/g, '""')}"`, cols = ['id', 'title', 'file', 'seconds', 'aspect', 'size', 'fps', 'section', 'room', 'commit', 'commitDate', 'version', 'flags', 'status', 'sceneType', 'interface', 'sound', 'framing', 'group', 'about', 'caveats', 'seed', 'take'];
writeFileSync(join(to, 'manifest.json'), JSON.stringify({ made: 'tools/cinema (docs in tools/cinema/README.md)', newestBuild: newest, gameCodeLastChanged: game, how: KINDS.how, clips: rows }, null, 1));
writeFileSync(join(to, 'manifest.csv'), [cols.join(','), ...rows.map((r) => cols.map((k) => q(r[k])).join(','))].join('\n') + '\n');
const md = ['# Shot manifest', '', KINDS.how, ''];
for (const sec of [...new Set(rows.map((r) => r.section))]) { md.push(`## ${sec}`, '', '| ID | Clip | Length | Shape | Build | What it is | Watch out for |', '| --- | --- | --- | --- | --- | --- | --- |'); for (const r of rows.filter((x) => x.section === sec)) md.push(`| ${r.id} | **${r.title}**${r.group ? ` (compare: ${r.group})` : ''}<br>\`${r.file.split('/').pop()}\` | ${r.seconds} s | ${r.aspect} | \`${r.commit.slice(0, 7)}\` ${r.commitDate}, ${r.version}<br>\`${r.flags}\` | ${r.sceneType}. ${r.about} ${r.framing}<br>${r.status} | ${r.caveats} |`); md.push(''); }
writeFileSync(join(to, 'MANIFEST.md'), md.join('\n'));

// ── THE CONTACT SHEET ── one frame of every clip. The names are on the sheet, never on the footage.
const pics = join(to, '.stills'); mkdirSync(pics, { recursive: true });
for (const r of rows) if (r.still !== null) { const s = cuts.find((x) => r.file.endsWith(`${x.name}.mp4`)); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String((r.still + 0.25) / 60), '-i', `${s.src}.mkv`, '-frames:v', '1', '-vf', `scale=${r.aspect === '9:16' ? 360 : 640}:-1:flags=area`, '-q:v', '2', join(pics, `${s.name}.jpg`)]); r.pic = `data:image/jpeg;base64,${readFileSync(join(pics, `${s.name}.jpg`)).toString('base64')}`; }
const card = (r) => `<figure class="${r.aspect === '9:16' ? 't' : 'w'}"><img src="${r.pic}"><figcaption><b>${r.id}</b> ${r.title}<br><span>${r.seconds} s · ${r.aspect}${r.interface ? ' · interface' : ''} · ${r.commit.slice(0, 7)}</span></figcaption></figure>`;
const html = `<style>body{margin:0;padding:36px;width:1968px;background:#14171c;color:#e8eaee;font:15px/1.35 'DejaVu Sans',sans-serif}h2{font-size:24px;margin:30px 0 14px;font-weight:600}section{display:flex;flex-wrap:wrap;gap:16px}figure{margin:0}.t{width:204px}.w{width:424px}img{width:100%;display:block}figcaption{padding:7px 0 4px}span{color:#98a0ac;font-size:13px}</style>${[...new Set(rows.map((r) => r.section))].filter((s) => s !== 'VARIANTS').map((sec) => `<h2>${sec}</h2><section>${rows.filter((r) => r.section === sec && r.pic).map(card).join('')}</section>`).join('')}`;
const b = await chromium.launch({ args: ['--no-sandbox'] }), pg = await b.newPage({ viewport: { width: 2040, height: 1000 } }); await pg.setContent(html); await pg.screenshot({ path: join(to, 'contact-sheet.jpg'), type: 'jpeg', quality: 88, fullPage: true }); await b.close();
console.log(`${rows.length} clips listed, ${(rows.reduce((a, r) => a + (r.bytes || 0), 0) / 1e6).toFixed(0)} MB of MP4`);
