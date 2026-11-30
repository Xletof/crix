// the electrical part across the hand-over, as the kit lays it out (the wind-up rush held 117 ms, then its 16 ms
// cosine fade; the event's rush stem; and in R7 the electrical discharge stems): 10 ms levels after the blast
// against the wind-up rush 15-5 ms before it
const thm = await import('/home/user/crix/src/systems/b2Thunder.js'); const SR = 48000;
const step = (variant) => {
  const r = thm.renderThunder(SR, { stems: true, ...(variant ? { variant } : {}) });
  const gapS = 0.117, W = Math.round(0.25 * SR), Rl = Math.round((0.25 + gapS) * SR), xf = Math.round(thm.THUNDER.xfadeS * SR);
  const mk = (withZap) => { const e = new Float64Array(Rl + r.L.length);
    for (let i = 0; i < r.pre.length && W + i < e.length; i++) { const j = W + i; e[j] += r.pre[i] * (j < Rl ? 1 : j - Rl < xf ? Math.cos((Math.PI / 2) * ((j - Rl) / xf)) : 0); }
    for (let i = 0; i < r.L.length; i++) { e[Rl + i] += r.stems.energy[0][i]; if (withZap && r.stems.zap) e[Rl + i] += r.stems.zap[0][i] + r.stems.zapRoom[0][i]; }
    const lv = (a, b) => { const i0 = Rl + Math.round(a * SR), i1 = Rl + Math.round(b * SR); let s = 0; for (let i = i0; i < i1; i++) s += e[i] * e[i]; return 10 * Math.log10(s / (i1 - i0) + 1e-20); };
    const ref = lv(-0.015, -0.005); return [[0, 0.01], [0.01, 0.02], [0.02, 0.03], [0.04, 0.05], [0.06, 0.07], [0.1, 0.11], [0.15, 0.16]].map(([a, b]) => +(lv(a, b) - ref).toFixed(1));
  };
  return { rushOnly: mk(false), rushPlusElectricalDischarge: variant ? mk(true) : null };
};
console.log(JSON.stringify({ windows_ms: '0-10,10-20,20-30,40-50,60-70,100-110,150-160 re the wind-up rush 15-5 ms before', R6: step(null), R7: step('RZ') }));
