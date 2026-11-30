// the R6 / R7 renders and stems at 48 kHz (float WAV, converted to FLAC by the caller)
import fs from 'node:fs';
const thm = await import('/home/user/crix/src/systems/b2Thunder.js');
const out = process.argv[2], SR = 48000;
const wav = (path, chans) => { const n = chans[0].length, nc = chans.length, b = Buffer.alloc(44 + n * nc * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * nc * 4, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(nc, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * nc * 4, 28); b.writeUInt16LE(nc * 4, 32); b.writeUInt16LE(32, 34); b.write('data', 36); b.writeUInt32LE(n * nc * 4, 40); for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) b.writeFloatLE(chans[c][i], 44 + (i * nc + c) * 4); fs.writeFileSync(path, b); };
const a = thm.renderThunder(SR, { stems: true }), z = thm.renderThunder(SR, { stems: true, variant: 'RZ' });
wav(`${out}/render-R6-event.wav`, [a.L, a.R]); wav(`${out}/render-R7-event.wav`, [z.L, z.R]); wav(`${out}/render-windup-rush-R6-R7.wav`, [a.pre]);
for (const k of ['energy', 'dry', 'body', 'room']) wav(`${out}/stem-R6-${k}.wav`, a.stems[k]);
wav(`${out}/stem-R7-electrical-discharge-direct.wav`, z.stems.zap); wav(`${out}/stem-R7-electrical-discharge-room.wav`, z.stems.zapRoom);
// R7's own copies of the R6 stems are identical sample for sample (checked here, reported)
const eq = (x, y) => x.length === y.length && x.every((v, i) => Object.is(v, y[i]));
console.log(JSON.stringify({ r7HasR6StemsIdentical: ['energy', 'dry', 'body', 'room'].every((k) => [0, 1].every((c) => eq(a.stems[k][c], z.stems[k][c]))) }));
