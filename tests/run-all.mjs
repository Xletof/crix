// Runs every assertion smoke test in sequence and prints a summary.
//
// Sequential on purpose. Each test drives a real browser against the shared dev
// server on :5173 and several of them reposition enemies, pause physics or stop
// the game loop to take a measurement. Run in parallel they would corrupt each
// other's world state.
//
// Usage:  npm run smoke            (uses the dev server on :5173 if it can prove what it serves, else starts its own)
//         npm run smoke -- --only cluster,flight
//         npm run smoke -- --suite-timeout=25     (minutes per suite; a hung suite fails as TIMEOUT)
//
// EXPERIMENT IDENTITY (EFI-2, tests/exp/identity.mjs). A run is only meaningful against a known build:
//   - a server already on :5173 must answer /__crix/identity for THIS repository's root, with the same source
//     content hash as the working tree and no source change since it started; otherwise the run is REFUSED (exit 3)
//     — the EFI closing run once used a server started before the latest src/ edits;
//   - with nothing on :5173, run-all starts its own dev server in this process (it dies with the run);
//   - the identity is re-checked after every suite; a source change mid-run marks the run INVALID (exit 3);
//   - each suite runs in its own process group, so a timeout or a crash cannot leave a browser behind.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { REPO, repoState, requireIdentity, startDevServer, IdentityError } from './exp/identity.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));

// Assertion tests: these exit non-zero on failure and are what "the suite
// passing" means. The diagnostics (smoke-audio, smoke-fragsfx, diag-flight)
// only print numbers and are deliberately excluded — they have no pass/fail.
//
// smoke-pathing sits between the two. It reports path-quality figures for A/B
// comparison and does NOT fail on them — a ~3-enemy sample at ~20fps proved
// too noisy to gate on — but it does fail when the run itself is broken, so it
// belongs here rather than with the print-only diagnostics.
const TESTS = [
  'smoke-arc',
  'smoke-arena',
  'smoke-boss',
  'smoke-boss-moves',
  'smoke-camera',
  'smoke-champion',
  'smoke-clock',
  'smoke-default',
  'smoke-feel',
  'smoke-world',
  'smoke-models',
  'smoke-shots',
  'smoke-zones',
  'smoke-carry',
  'smoke-champion-placement',
  'smoke-vanguard-screen',
  'smoke-vanguard-front',
  'smoke-vanguard-reinforce',
  'smoke-harrower',
  'smoke-captain',
  'smoke-captain-state',
  'smoke-captain-damage',
  'smoke-arcgrenade',
  'smoke-captel',
  'smoke-captain-step',
  'smoke-captain-rifle',
  'smoke-captain-visual',
  'smoke-captain-closeout',
  'smoke-boost',
  'smoke-cluster',
  'smoke-controls',
  'smoke-debug',
  'smoke-deflect',
  'smoke-depth',
  'smoke-dialogue',
  'smoke-duel',
  'smoke-encdbg',
  'smoke-encounters',
  'smoke-endless',
  'smoke-flight',
  'smoke-hangar',
  'smoke-hum',
  'smoke-junction',
  'smoke-detention',
  'smoke-leak',
  'smoke-march',
  'smoke-moves',
  'smoke-music-tiers',
  'smoke-nemesis',
  'smoke-nemesis-fx',
  'smoke-nemesis-kit',
  'smoke-nemesis-memory',
  'smoke-pathing',
  'smoke-progress',
  'smoke-readability',
  'smoke-rng',
  'smoke-restart',
  'smoke-score',
  'smoke-title',
  'smoke-ui',
  'smoke-vader',
];

const onlyArg = process.argv.indexOf('--only');
const only = onlyArg > -1 ? (process.argv[onlyArg + 1] ?? '').split(',').filter(Boolean) : null;
const chosen = only ? TESTS.filter((t) => only.some((o) => t.includes(o))) : TESTS;

if (!chosen.length) {
  console.error(`no tests matched --only ${only?.join(',')}\navailable: ${TESTS.join(', ')}`);
  process.exit(2);
}

const DEV = 'http://localhost:5173/';
const tArg = process.argv.find((a) => a.startsWith('--suite-timeout='));
const SUITE_MS = (tArg ? +tArg.split('=')[1] : 25) * 60 * 1000;

// Establish the build before running anything (see the header).
const state = repoState();
let ownServer = null, served;
const answering = await fetch(DEV, { signal: AbortSignal.timeout(4000) }).then(() => true, () => false);
try {
  if (!answering) { ownServer = await startDevServer({ root: REPO, port: 5173 }); }
  served = await requireIdentity(DEV, { root: REPO, srcHash: state.srcHash, fresh: true });
} catch (e) {
  if (!(e instanceof IdentityError)) throw e;
  console.error(`REFUSED: ${e.message}\nThe run cannot establish which build it would test. Stop the server on :5173 (run-all then starts its own), or restart it.`);
  process.exit(3);
}
console.log(`identity: HEAD ${state.head.slice(0, 12)}${state.dirty ? ' + uncommitted changes' : ''} · src ${state.srcHash.slice(0, 12)} · ${ownServer ? 'own dev server (this process)' : `external dev server pid ${served.pid}`} · started ${served.startedAt}`);

const run = (name) => new Promise((resolve) => {
  const t0 = Date.now();
  const child = spawn(process.execPath, [join(HERE, `${name}.mjs`)], { stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  let out = '', timedOut = false;
  const kill = () => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} };
  const watchdog = setTimeout(() => { timedOut = true; out += `\nTIMEOUT: ${name} exceeded ${SUITE_MS / 60000} min; its process group was killed\n`; kill(); }, SUITE_MS);
  child.stdout.on('data', (d) => { out += d; });
  child.stderr.on('data', (d) => { out += d; });
  child.on('close', (code) => {
    clearTimeout(watchdog);
    kill();   // anything the suite left behind (a browser after a crash) goes with its group
    const secs = ((Date.now() - t0) / 1000).toFixed(0);
    const summary = out.trimEnd().split('\n').filter(Boolean).pop() ?? '(no output)';
    resolve({ name, code: timedOut ? 124 : code, secs, summary, out });
  });
});

const results = [];
let invalid = null;
for (const name of chosen) {
  process.stdout.write(`${name.padEnd(16)} … `);
  const r = await run(name);
  results.push(r);
  console.log(`${r.code === 0 ? 'PASS' : r.code === 124 ? 'TIMEOUT' : 'FAIL'}  ${r.secs}s`);
  if (r.code !== 0) console.log(r.out.split('\n').slice(-25).join('\n'));
  try { await requireIdentity(DEV, { root: REPO, srcHash: state.srcHash, fresh: true }); }
  catch (e) { invalid = `after ${name}: ${e.message}`; break; }
}
if (ownServer) await ownServer.close();

const failed = results.filter((r) => r.code !== 0);
console.log('\n' + '─'.repeat(60));
for (const r of results) console.log(`${r.code === 0 ? '  ok  ' : ' FAIL '} ${r.name.padEnd(16)} ${r.summary.slice(0, 70)}`);
console.log('─'.repeat(60));
console.log(`${results.length - failed.length}/${results.length} passed`);
if (invalid) { console.log(`\nINVALID RUN — ${invalid}\nThe results above were not all measured on one build; do not use them.`); process.exit(3); }
process.exit(failed.length ? 1 : 0);
