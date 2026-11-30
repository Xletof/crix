// hash every R6 output buffer (and stems) at 44.1k and 48k
import { createHash } from 'node:crypto';
const mod = await import(process.argv[2]);
const variant = process.argv[3] || null;
const h = (a) => createHash('sha256').update(Buffer.from(a.buffer, a.byteOffset, a.byteLength)).digest('hex').slice(0, 16);
const out = {};
for (const sr of [44100, 48000]) {
  const opts = { stems: true }; if (variant) opts.variant = variant;
  const r = mod.renderThunder(sr, opts);
  const o = { pre: h(r.pre), L: h(r.L), R: h(r.R), imp: r.impacts.map(h).join(',') };
  for (const k of Object.keys(r.stems || {})) o['st_' + k] = r.stems[k].map(h).join(',');
  out[sr] = o;
  const r2 = mod.renderThunder(sr, variant ? { variant } : {});
  out[sr].nostemsL = h(r2.L); out[sr].nostemsPre = h(r2.pre);
}
console.log(JSON.stringify(out, null, 1));
