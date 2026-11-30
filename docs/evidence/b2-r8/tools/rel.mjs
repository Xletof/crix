// the R8 release alone, RMS per 10 ms, for override sets. usage: node rel.mjs '{"name":{...overrides}}'
const t = await import(process.cwd() + '/thy.mjs');
const sets = JSON.parse(process.argv[2]); const A0 = JSON.parse(JSON.stringify(t.ASCEND)); const sr = 48000;
const rows = {};
for (const [k, o] of Object.entries(sets)) {
  for (const kk of Object.keys(t.ASCEND)) delete t.ASCEND[kk]; Object.assign(t.ASCEND, JSON.parse(JSON.stringify(A0)), o);
  const a = t.__ascend(sr, 0xb28a5c01), n = Math.round(0.2 * sr), X = new Float64Array(n);
  for (let i = 0; i < n; i++) X[i] = a(i / sr) * t.ASCEND.level;
  rows[k] = []; for (let ms = 0; ms < 200; ms += 10) { let s = 0; for (let i = ms * 48; i < ms * 48 + 480; i++) s += X[i] * X[i]; rows[k].push((10 * Math.log10(s / 480 + 1e-20)).toFixed(1)); }
}
console.log('ms        ' + Array.from({ length: 20 }, (_, i) => String(i * 10).padStart(6)).join(''));
for (const [k, r] of Object.entries(rows)) console.log(k.padEnd(10) + r.map((v) => v.padStart(6)).join(''));
