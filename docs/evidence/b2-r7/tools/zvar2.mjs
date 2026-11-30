// render R7 with ZAP overrides; write WAVs + limiter extra; usage: node zvar.mjs outdir '{"level":0.5}'
import fs from 'node:fs';
const thm = await import('/home/user/crix/src/systems/b2Thunder.js');
const out = process.argv[2], SR = +(process.env.SR || 48000); if (process.argv[3]) { const o = JSON.parse(process.argv[3]); for (const [k, v] of Object.entries(o)) thm.ZAP[k] = v; }
const wav = (path, chans) => { const n = chans[0].length, nc = chans.length, b = Buffer.alloc(44 + n * nc * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * nc * 4, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(nc, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * nc * 4, 28); b.writeUInt16LE(nc * 4, 32); b.writeUInt16LE(32, 34); b.write('data', 36); b.writeUInt32LE(n * nc * 4, 40); for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) b.writeFloatLE(chans[c][i], 44 + (i * nc + c) * 4); fs.writeFileSync(path, b); };
const a = thm.renderThunder(SR, { stems: true, rawStems: true }), z = thm.renderThunder(SR, { stems: true, rawStems: true, variant: 'RZ' });
const eq = (x, y) => x.length === y.length && x.every((v, i) => Object.is(v, y[i]));
const ident = ['energy', 'dry', 'body', 'room'].every((k) => [0, 1].every((c) => eq(a.stems[k][c], z.stems[k][c]))) && eq(a.pre, z.pre) && a.impacts.every((b, k) => eq(b, z.impacts[k]));
const zs = [0, 1].map((c) => z.stems.zap[c].map((v, i) => v + z.stems.zapRoom[c][i]));
let pk = 0; for (let i = 0; i < z.L.length; i++) pk = Math.max(pk, Math.abs(z.L[i]), Math.abs(z.R[i]));
wav(`${out}/R6.wav`, [a.L, a.R]); wav(`${out}/R7.wav`, [z.L, z.R]); wav(`${out}/zap.wav`, zs); wav(`${out}/zapdry.wav`, z.stems.zap); wav(`${out}/pre.wav`, [a.pre]);
console.log(JSON.stringify({ r6StemsIdenticalInR7: ident, peakR7: +pk.toFixed(3), zapGainMinDb: z.info.zapGainMinDb, zapGainMsBelowUnity: z.info.zapGainMsBelowUnity, zapPeaks: z.info.zapPeaks }));
