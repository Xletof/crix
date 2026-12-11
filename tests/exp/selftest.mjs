// SELF-TEST for tests/exp/identity.mjs: each case reproduces a way an experiment can measure the wrong build, and
// checks the mechanism refuses it. Nothing here needs a browser.
//   node tests/exp/selftest.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { REPO, buildArtifact, serveArtifact, startDevServer, requireIdentity, servedIdentity, spawnGroup, viteBuild, hashDir, git, IdentityError, ART_DIR } from './identity.mjs';
import { hashTree, hashGitTree } from './tree-hash.mjs';

const results = [];
const check = (ok, label, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ' — ' + detail : ''}`); };
const refused = async (fn, re) => { try { await fn(); return { ok: false, msg: 'not refused' }; } catch (e) { return { ok: e instanceof IdentityError && (!re || re.test(e.message)), msg: e.message.split('\n')[0] }; } };
// A killed orphan can linger as a zombie until init reaps it; kill(pid, 0) still succeeds on a zombie, so read the
// process state instead (Z = dead, awaiting reaping).
const alive = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return st.slice(st.lastIndexOf(')') + 2)[0] !== 'Z'; } catch { return false; } };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'crix-exp-'));

// 1. The content hash of a commit equals the hash of a checkout of it (identity is content, not git state).
const head = git(['rev-parse', 'HEAD']);
const clean = git(['status', '--porcelain', '--', 'src', 'index.html', 'public', 'vite.config.js', 'package.json', 'package-lock.json']) === '';
if (clean) check(hashGitTree(head, REPO, git).hash === hashTree(REPO).hash, 'git-tree hash of HEAD equals the working tree hash (clean tree)');
else console.log('skip  git-tree vs working-tree hash (tree is dirty)');

// 2. The identity plugin never reaches a production bundle: same source + pinned stamp, with and without it.
{
  const cfg = fs.readFileSync(path.join(REPO, 'vite.config.js'), 'utf8');
  const stripped = cfg.replace(/^import \{ crixIdentity \}.*\n/m, '').replace(/^\s*plugins: \[crixIdentity\(\)\],\n/m, '');
  const alt = path.join(REPO, '.vite.config.noplugin.mjs');
  fs.writeFileSync(alt, stripped);
  try {
    await viteBuild(REPO, path.join(tmp, 'a'), 'selftest');
    await viteBuild(REPO, path.join(tmp, 'b'), 'selftest', ['--config', alt]);
    await viteBuild(REPO, path.join(tmp, 'c'), 'selftest');
    const a = hashDir(path.join(tmp, 'a')).hash, b = hashDir(path.join(tmp, 'b')).hash, c = hashDir(path.join(tmp, 'c')).hash;
    check(a === c, 'a rebuild of the same source with a pinned stamp is byte-identical (reproducible build)', `${a.slice(0, 12)} / ${c.slice(0, 12)}`);
    check(a === b && stripped !== cfg, 'the bundle is byte-identical with and without the identity plugin', `${a.slice(0, 12)} / ${b.slice(0, 12)}`);
  } finally { fs.rmSync(alt, { force: true }); }
}

// 3. Artifacts: built from a clean worktree, identity served, a wrong expectation refused, no worktree left behind.
const prev = git(['rev-parse', 'HEAD~1']);
const art = await buildArtifact(prev, { log: () => {} });
check(art.identity.sha === prev && art.identity.srcHash === hashGitTree(prev, REPO, git).hash, 'an artifact of HEAD~1 carries its commit and content hash');
check(!fs.readdirSync(ART_DIR).some((n) => n.startsWith('.wt-')) && !git(['worktree', 'list']).includes('.wt-'), 'no build worktree survives the build');
const srv = await serveArtifact(art, { port: 4391 });
const got = await requireIdentity(srv.url, { id: art.identity.id });
check(got.id === art.identity.id && got.servedBy === process.pid, 'the served build reports its identity and its owning process');
let r = await refused(() => requireIdentity(srv.url, { id: 'deadbeef0000' }), /serves build/);
check(r.ok, 'a comparison expecting another build is refused', r.msg);

// 4. A taken port is refused, never shared (the npx trap: a second server silently answering for the first).
r = await refused(() => serveArtifact(art, { port: 4391 }), /already in use/);
check(r.ok, 'serving on a port another server holds is refused', r.msg);
await srv.close();

// 5. A server without an identity is refused (an old dev server, or something else on the port).
const plain = (await import('node:http')).createServer((q, s) => s.end('<!doctype html>')).listen(4392);
r = await refused(() => requireIdentity('http://localhost:4392/'), /does not report an identity/);
check(r.ok, 'a server that cannot say what it serves is refused', r.msg);
plain.close();

// 6. Dev server freshness: a change under src/ after start makes the server refuse a fresh-identity check.
{
  const wt = path.join(tmp, 'wt');
  git(['worktree', 'add', '--detach', '--force', wt, 'HEAD']);
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(wt, 'node_modules'));
  try {
    const dev = await startDevServer({ root: wt, port: 5199 });
    const id0 = await requireIdentity(dev.url, { root: wt, fresh: true, srcHash: hashTree(wt).hash });
    check(id0.changedSinceStart === false, 'a just-started dev server reports a fresh identity for its own root');
    r = await refused(() => requireIdentity(dev.url, { root: REPO }), /serves/);
    check(r.ok, "a worktree's server is not accepted as the repository's", r.msg);
    fs.appendFileSync(path.join(wt, 'src/config.js'), '\n// selftest edit\n');
    let stale = null;
    for (let i = 0; i < 40 && !stale?.changedSinceStart; i++) { await new Promise((ok) => setTimeout(ok, 250)); stale = await servedIdentity(dev.url); }
    r = await refused(() => requireIdentity(dev.url, { fresh: true }), /changed since this dev server started/);
    check(r.ok, 'a src edit after start makes the dev server refuse a fresh check', r.msg);
    execFileSync('git', ['checkout', '--', 'src/config.js'], { cwd: wt });
    await new Promise((ok) => setTimeout(ok, 500));
    r = await refused(() => requireIdentity(dev.url, { fresh: true }), /changed since/);
    check(r.ok, 'reverting the edit does not make it fresh again (the module graph is what went stale)', r.msg);
    await dev.close();
  } finally { git(['worktree', 'remove', '--force', wt]); }
}

// 7. Process groups: stop() kills the wrapper AND its child (the npx trap, reproduced with sh + sleep).
{
  const pidFile = path.join(tmp, 'child.pid');
  const job = spawnGroup('sh', ['-c', `sleep 60 & echo $! > ${pidFile}; wait`], { stdio: 'ignore' });
  for (let i = 0; i < 80 && !(fs.existsSync(pidFile) && fs.readFileSync(pidFile, 'utf8').trim()); i++) await new Promise((ok) => setTimeout(ok, 50));
  const childPid = +fs.readFileSync(pidFile, 'utf8');
  const wasAlive = alive(childPid);
  await job.stop();
  await new Promise((ok) => setTimeout(ok, 200));
  check(wasAlive && !alive(childPid) && !alive(job.child.pid), 'stopping a job kills its whole process group, not only the wrapper', `child ${childPid}`);
  // The old way, for contrast: killing only the wrapper leaves the child alive.
  const pid2 = path.join(tmp, 'child2.pid');
  const job2 = spawnGroup('sh', ['-c', `sleep 60 & echo $! > ${pid2}; wait`], { stdio: 'ignore' });
  for (let i = 0; i < 80 && !(fs.existsSync(pid2) && fs.readFileSync(pid2, 'utf8').trim()); i++) await new Promise((ok) => setTimeout(ok, 50));
  const c2 = +fs.readFileSync(pid2, 'utf8');
  process.kill(job2.child.pid, 'SIGKILL');
  await new Promise((ok) => setTimeout(ok, 200));
  check(alive(c2), 'control: killing only the wrapper pid leaves the child running (the EFI trap)', `child ${c2} alive`);
  await job2.stop();
  try { process.kill(c2, 'SIGKILL'); } catch {}
}

fs.rmSync(tmp, { recursive: true, force: true });
const bad = results.filter((x) => !x).length;
console.log(`\n${results.length - bad}/${results.length} identity checks hold`);
process.exit(bad ? 1 : 0);
