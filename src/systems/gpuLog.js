// THE GPU LOG of the ?perf recorder: which renderer each page load got, and every loss and recovery of the GPU. A run that
// ends in a white screen cannot be exported, so the log lives in localStorage and the next export carries it. Written
// only on those events (a few hundred bytes), never per frame; exists only with ?perf.
const KEY = 'crix-perf-gpu', MAX = 40;
const read = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (_) { return []; } };
let log = [];

/** `state()` says where the game was, for each event. */
export function installGpuLog(game, { build, state }) {
  log = read();
  const t0 = performance.now(), load = Date.now().toString(36);
  const add = (what, more) => { log.push({ at: new Date().toISOString(), load, s: +((performance.now() - t0) / 1000).toFixed(1), what, ...more }); log = log.slice(-MAX); try { localStorage.setItem(KEY, JSON.stringify(log)); } catch (_) { /* full or blocked: this page's export still has it */ } };
  const where = () => { try { return state(); } catch (_) { return null; } };
  add('load', { renderer: game.renderer?.gl ? 'webgl' : 'canvas', build, eng: new URLSearchParams(globalThis.location?.search || '').get('eng') ?? 'default' });
  for (const t of ['webglcontextlost', 'webglcontextrestored', 'contextlost', 'contextrestored']) game.canvas?.addEventListener(t, () => add(t, where()));
  // `keep` (systems/gpuRecovery.js) reports what it did
  for (const t of ['crixrecovered', 'crixgaveup']) game.canvas?.addEventListener(t, (e) => add(t, { ...where(), ...e.detail }));
}
export const gpuLog = () => log;
