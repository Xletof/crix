// render R6 / R7 / R8 (module path arg) with stems at SR; write WAVs; report identities and gains. usage: node rre.mjs mod.mjs outdir [sr] ['{"ASCEND":{...}}']
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const thm = await import(new URL(process.argv[2], 'file://' + process.cwd() + '/').href);
const out = process.argv[3], SR = +(process.argv[4] || 48000); fs.mkdirSync(out, { recursive: true });
if (process.argv[5]) { const o = JSON.parse(process.argv[5]); for (const [K, v] of Object.entries(o)) Object.assign(thm[K], v); }
const h = (a) => createHash('sha256').update(Buffer.from(a.buffer, a.byteOffset, a.byteLength)).digest('hex').slice(0, 16);
const wav = (path, ch) => { const n = ch[0].length, nc = ch.length, b = Buffer.alloc(44 + n * nc * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * nc * 4, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(nc, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * nc * 4, 28); b.writeUInt16LE(nc * 4, 32); b.writeUInt16LE(32, 34); b.write('data', 36); b.writeUInt32LE(n * nc * 4, 40); for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) b.writeFloatLE(ch[c][i], 44 + (i * nc + c) * 4); fs.writeFileSync(path, b); };
const a = thm.renderThunder(SR, { stems: true }), z = thm.renderThunder(SR, { stems: true, variant: 'RZ' }), e = thm.renderThunder(SR, { stems: true, variant: 'RE' });
const eq = (x, y) => x.length === y.length && x.every((v, i) => Object.is(v, y[i]));
const r6in = (r) => ['energy', 'dry', 'body', 'room'].every((k) => [0, 1].every((c) => eq(a.stems[k][c], r.stems[k][c]))) && eq(a.pre, r.pre) && a.impacts.every((b, k) => eq(b, r.impacts[k]));
const firstDiff = (x, y) => { for (let i = 0; i < Math.min(x.length, y.length); i++) if (!Object.is(x[i], y[i])) return i; return -1; };
const sum = (s, k1, k2) => [0, 1].map((c) => s[k1][c].map((v, i) => v + s[k2][c][i]));
const zl = sum(z.stems, 'zap', 'zapRoom'), el = sum(e.stems, 'asc', 'ascRoom');
wav(`${out}/R6.wav`, [a.L, a.R]); wav(`${out}/R7.wav`, [z.L, z.R]); wav(`${out}/R8.wav`, [e.L, e.R]);
wav(`${out}/R7layer.wav`, zl); wav(`${out}/R8layer.wav`, el); wav(`${out}/R7dry.wav`, z.stems.zap); wav(`${out}/R8dry.wav`, e.stems.asc); wav(`${out}/pre.wav`, [a.pre]);
let pk7 = 0, pk8 = 0; for (let i = 0; i < z.L.length; i++) { pk7 = Math.max(pk7, Math.abs(z.L[i]), Math.abs(z.R[i])); pk8 = Math.max(pk8, Math.abs(e.L[i]), Math.abs(e.R[i])); }
const fdL = firstDiff(z.stems.zap[0], e.stems.asc[0]), fdC = firstDiff(z.L, e.L);
console.log(JSON.stringify({ sr: SR, r6InR7: r6in(z), r6InR8: r6in(e), R7L: h(z.L), R8L: h(e.L),
  layerIdenticalToR7UntilMs: +(fdL / SR * 1000).toFixed(2), compositeIdenticalToR7UntilMs: +(fdC / SR * 1000).toFixed(2),
  peakR7: +pk7.toFixed(4), peakR8: +pk8.toFixed(4), gainR7: [z.info.zapGainMinDb, z.info.zapGainMsBelowUnity], gainR8: [e.info.zapGainMinDb, e.info.zapGainMsBelowUnity], peaksR8: e.info.zapPeaks }));
