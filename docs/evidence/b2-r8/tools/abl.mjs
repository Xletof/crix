// R7 ZAP ablations: write the layer's direct stem for each override set. usage: node abl.mjs outdir
import fs from 'node:fs';
const thm = await import(new URL('./thx.mjs', import.meta.url).href);
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true }); const SR = 48000;
const wav = (path, ch) => { const n = ch[0].length, nc = ch.length, b = Buffer.alloc(44 + n * nc * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * nc * 4, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(nc, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * nc * 4, 28); b.writeUInt16LE(nc * 4, 32); b.writeUInt16LE(32, 34); b.write('data', 36); b.writeUInt32LE(n * nc * 4, 40); for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) b.writeFloatLE(ch[c][i], 44 + (i * nc + c) * 4); fs.writeFileSync(path, b); };
const Z0 = JSON.parse(JSON.stringify(thm.ZAP));
const V = {
  r7: {},
  combFb0: { comb: [0.3, 2.4, 0] },
  combOff: { combMix: 0, comb: [0.3, 2.4, 0] },
  formQ1: { formants: Z0.formants.map(([a, b, q, g]) => [a, b, 1, g]) },
  combOffQ1: { combMix: 0, comb: [0.3, 2.4, 0], formants: Z0.formants.map(([a, b, q, g]) => [a, b, 1, g]) },
  noSaw: {},
};
for (const [k, o] of Object.entries(V)) {
  delete thm.ZAP.combMix; Object.assign(thm.ZAP, JSON.parse(JSON.stringify(Z0)), o);
  const r = thm.renderThunder(SR, { stems: true, variant: 'RZ' });
  wav(`${out}/${k}.wav`, r.stems.zap);
}
console.log('ok');
