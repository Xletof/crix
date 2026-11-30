// B2-R6: renders the Reactor Thunder buffers off the main thread (systems/b2Thunder.js; a pure,
// seeded function of the sample rate and the variant, so the result is identical to the main-thread
// fallback). B2-R7: `variant` 'RZ' adds the electrical discharge; B2-R8: 'RE' adds the electric
// ascension; absent / 'RT' is R6 exactly.
import { renderThunder } from './b2Thunder.js';

self.onmessage = (e) => {
  const sr = e.data && e.data.sr, variant = (e.data && e.data.variant) || null;
  const t0 = performance.now();
  const v = variant === 'RZ' || variant === 'RE' ? variant : 'RT';
  const r = renderThunder(sr, v !== 'RT' ? { variant: v } : undefined);
  const ms = performance.now() - t0;
  const msg = { sr: r.sr, variant: v, pre: r.pre, L: r.L, R: r.R, impacts: r.impacts, info: r.info, ms };
  self.postMessage(msg, [r.pre.buffer, r.L.buffer, r.R.buffer, ...r.impacts.map((b) => b.buffer)]);
};
