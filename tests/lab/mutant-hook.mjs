// MUTANT HOOK — plant an in-page mutant into an UNEDITED suite:
//   CRIX_MUTANT=stale-enemy-hit node --import ./tests/lab/mutant-hook.mjs tests/smoke-restart.mjs
// Inert without CRIX_MUTANT. Patches the shared Playwright chromium.launch so every new page / context gets the
// mutant's init script (tests/lab/mutants.mjs) before any navigation. The suite file and its assertions are
// untouched: a suite that still passes with the mutant planted cannot see that class of bug.
import { initScriptFor } from './mutants.mjs';

const NAME = process.env.CRIX_MUTANT;
if (NAME) {
  const script = initScriptFor(NAME);
  const pw = await import('/opt/node22/lib/node_modules/playwright/index.mjs');
  const ch = pw.chromium, launch = ch.launch.bind(ch);
  const wrapCtx = async (ctx) => { if (!ctx.__mut) { ctx.__mut = true; await ctx.addInitScript({ content: script }); } return ctx; };
  ch.launch = async (...a) => {
    const b = await launch(...a);
    const nc = b.newContext.bind(b); b.newContext = async (...x) => wrapCtx(await nc(...x));
    const np = b.newPage.bind(b); b.newPage = async (...x) => { const p = await np(...x); await wrapCtx(p.context()); return p; };
    return b;
  };
  process.stderr.write(`[mutant-hook] planted ${NAME}\n`);
}
