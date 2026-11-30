// render R6 and R7 (blast + pre + stems), check identities, write float WAVs for analysis
import fs from 'node:fs';
const thm = await import('/home/user/crix/src/systems/b2Thunder.js');
const out = process.argv[2], SR = +(process.argv[3] || 48000);
const wav = (path, chans, sr) => {
  const n = chans[0].length, nc = chans.length, b = Buffer.alloc(44 + n * nc * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * nc * 4, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(nc, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * nc * 4, 28); b.writeUInt16LE(nc * 4, 32); b.writeUInt16LE(32, 34); b.write('data', 36); b.writeUInt32LE(n * nc * 4, 40);
  for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) b.writeFloatLE(chans[c][i], 44 + (i * nc + c) * 4);
  fs.writeFileSync(path, b);
};
const t0 = performance.now(); const a = thm.renderThunder(SR, { stems: true, rawStems: true }); const ta = performance.now() - t0;
const t1 = performance.now(); const z = thm.renderThunder(SR, { stems: true, rawStems: true, variant: 'RZ' }); const tz = performance.now() - t1;
const eq = (x, y) => x.length === y.length && x.every((v, i) => Object.is(v, y[i]));
const rep = { sr: SR, renderMs: { R6: +ta.toFixed(0), R7: +tz.toFixed(0) } };
rep.identical = {
  pre: eq(a.pre, z.pre), impacts: a.impacts.every((b, k) => eq(b, z.impacts[k])),
  energyBeforeLimiter: [0, 1].every((c) => eq(a.stemsRaw.energy[c], z.stemsRaw.energy[c])),
  dryBeforeLimiter: [0, 1].every((c) => eq(a.stemsRaw.dry[c], z.stemsRaw.dry[c])),
  bodyBeforeLimiter: [0, 1].every((c) => eq(a.stemsRaw.body[c], z.stemsRaw.body[c])),
  roomBeforeLimiter: [0, 1].every((c) => eq(a.stemsRaw.room[c], z.stemsRaw.room[c])),
};
// limiter gain curves
const ga = a.limiterGain, gz = z.limiterGain; let maxd = 0, nd = 0, last = -1, minA = 1, minZ = 1;
for (let i = 0; i < ga.length; i++) { const d = Math.abs(20 * Math.log10(gz[i] / ga[i])); if (d > 1e-4) { nd++; last = i; } maxd = Math.max(maxd, d); minA = Math.min(minA, ga[i]); minZ = Math.min(minZ, gz[i]); }
rep.limiter = { R6maxGrDb: +(-20 * Math.log10(minA)).toFixed(2), R7maxGrDb: +(-20 * Math.log10(minZ)).toFixed(2), maxDiffDb: +maxd.toFixed(3), samplesDiffering: nd, lastDifferMs: +(last / SR * 1000).toFixed(1) };
rep.peaksBeforeLimiter = { R6: a.info.peaksBeforeLimiter, R7: z.info.peaksBeforeLimiter };
// stems sum to composite (R7, before the end fade): max residual
let res = 0; const n = z.L.length - Math.round(0.06 * SR);
for (let i = 0; i < n; i++) { const s = z.stems.energy[0][i] + z.stems.dry[0][i] + z.stems.body[0][i] + z.stems.room[0][i] + z.stems.zap[0][i]; res = Math.max(res, Math.abs(s - z.L[i])); }
rep.stemSumResidualR7 = res;
fs.writeFileSync(`${out}/report-${SR}.json`, JSON.stringify(rep, null, 1));
wav(`${out}/R6-blast-${SR}.wav`, [a.L, a.R], SR); wav(`${out}/R7-blast-${SR}.wav`, [z.L, z.R], SR);
wav(`${out}/pre-${SR}.wav`, [a.pre], SR);
for (const k of ['energy', 'dry', 'body', 'room']) { wav(`${out}/stem-R6-${k}-${SR}.wav`, a.stems[k], SR); wav(`${out}/stem-R7-${k}-${SR}.wav`, z.stems[k], SR); }
wav(`${out}/stem-R7-zap-${SR}.wav`, z.stems.zap, SR);
console.log(JSON.stringify(rep, null, 1));
