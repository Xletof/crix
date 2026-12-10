// IN-PAGE MUTANTS for mutation-testing checks without editing the game or the suite.
//
// Each mutant is a self-contained installer `(Phaser) => void` run the moment Phaser assigns its global (before the
// Game is constructed). The SAME mutant is planted into an original suite (tests/lab/mutant-hook.mjs, a preload) and
// into its converted check (lab `protos`), so both can be shown to reject it.
export const MUTANTS = {
  // A restart leak of the kind register #31 and smoke-restart guard against: every registration of 'enemy-hit' on a
  // Phaser emitter also adds an UNTRACKED no-op listener. GameScene removes only the handlers it tracked
  // (`_ownEvents`), so one stale listener survives each restart.
  'stale-enemy-hit': function staleEnemyHit(P) {
    const proto = P.Events.EventEmitter.prototype, on = proto.on, noop = function () {};
    proto.on = function (ev, fn, ctx) { const r = on.call(this, ev, fn, ctx); if (ev === 'enemy-hit' && fn !== noop) on.call(this, ev, noop); return r; };
  },
};

// The page-side wrapper: capture Phaser's global assignment and run the installer on it.
export function initScriptFor(name) {
  const fn = MUTANTS[name]; if (!fn) throw new Error(`unknown mutant ${name}; known: ${Object.keys(MUTANTS).join(', ')}`);
  return `(() => { const install = ${fn.toString()}; let P; Object.defineProperty(window, 'Phaser', { configurable: true, get() { return P; }, set(v) { P = v; try { install(v); window.__mutant = ${JSON.stringify(name)}; } catch (e) { window.__mutantErr = String(e); } } }); })();`;
}
