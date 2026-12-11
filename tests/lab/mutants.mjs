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
  // A kill reported twice: every 'enemy-died' emitted on any Phaser emitter is emitted a second time, so a kill fires
  // two death events and (through the scoring that listens to it) scores twice. smoke-restart's kill checks.
  'double-enemy-died': function doubleEnemyDied(P) {
    const proto = P.Events.EventEmitter.prototype, emit = proto.emit;
    proto.emit = function (ev, ...a) { const r = emit.call(this, ev, ...a); if (ev === 'enemy-died') emit.call(this, ev, ...a); return r; };
  },
  // The original register bug behind smoke-restart's medal checks: the HUD reuses its lazily created medal Text across
  // a restart, so the first medal after a restart writes to a destroyed object. Today two guards stop it (shutdown sets
  // `_medalText = null`, and the lane rebuilds a Text that is not `active`); losing either alone is an EQUIVALENT
  // mutant (measured: 16/16 with only the first lost). This loses both: assignments of null to `_medalText` are
  // swallowed, and a destroyed Text still reads `active`.
  'stale-medal-text': function staleMedalText(P) {
    Object.defineProperty(P.Scene.prototype, '_medalText', { configurable: true, get() { return this.__staleMedal; }, set(v) { if (v !== null) { this.__staleMedal = v; if (v) v.__medal = true; } } });
    // only the medal Text keeps reading `active` after destroy; every other Text behaves normally
    Object.defineProperty(P.GameObjects.Text.prototype, 'active', { configurable: true, get() { return this.__medal ? this.__everActive === true : this.__act; }, set(v) { this.__act = v; if (v) this.__everActive = true; } });
  },
};

// The page-side wrapper: capture Phaser's global assignment and run the installer on it.
export function initScriptFor(name) {
  const fn = MUTANTS[name]; if (!fn) throw new Error(`unknown mutant ${name}; known: ${Object.keys(MUTANTS).join(', ')}`);
  return `(() => { const install = ${fn.toString()}; let P; Object.defineProperty(window, 'Phaser', { configurable: true, get() { return P; }, set(v) { P = v; try { install(v); window.__mutant = ${JSON.stringify(name)}; } catch (e) { window.__mutantErr = String(e); } } }); })();`;
}
