// EXPERIMENT IDENTITY AND OWNERSHIP — know which build a measurement measures, or refuse to measure (EFI-2 W0).
//
// Two process failures in EFI motivated this module (docs/evidence/efi/README.md §4.5):
//   1. a full regression ran against a dev server started before the latest src/ edits;
//   2. a "baseline" comparison ran against HEAD, because killing the `npx` wrapper left its Vite child serving :5173.
// The structural answers:
//   ARTIFACTS  production builds made from a CLEAN WORKTREE of an exact commit, stored immutably with an identity
//              manifest (commit, tree, content hash, dependency versions, dist hash). Reused only if the dist still
//              hashes to its manifest. Files are made read-only.
//   SERVERS    run INSIDE the experiment's own Node process (node:http for artifacts, Vite's createServer for dev),
//              so no server can outlive or be confused with the experiment: when the process ends, they end. A port
//              that is already taken is a refusal, never a reuse.
//   CHECKS     every served build answers an identity endpoint; runners compare it with the expected identity before
//              and after the measurement, and refuse (exit 3) when they cannot establish it.
//   CHILDREN   anything spawned runs in its own process group and is killed by group (kill(-pgid)), never by the
//              wrapper's pid; worktrees are removed in `finally` and on exit.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { hashTree, hashGitTree } from './tree-hash.mjs';
import { crixIdentity } from './vite-identity-plugin.mjs';

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const ART_DIR = process.env.CRIX_ARTIFACTS || path.join(REPO, 'tests/lab/.artifacts');
export class IdentityError extends Error {}
export const refuse = (msg) => { throw new IdentityError(msg); };

export function git(args, cwd = REPO, { raw = false } = {}) {
  const out = execFileSync('git', ['-c', 'core.quotepath=off', '-c', 'color.ui=never', ...args], { cwd, maxBuffer: 256 << 20, stdio: ['ignore', 'pipe', 'pipe'] });
  return raw ? out : out.toString().trim();
}
export function resolveRev(rev) {
  try { return git(['rev-parse', '--verify', `${rev}^{commit}`]); } catch { return refuse(`unknown revision "${rev}"`); }
}
export function depVersions(root = REPO) {
  const v = (p) => { try { return JSON.parse(fs.readFileSync(path.join(root, 'node_modules', p, 'package.json'), 'utf8')).version; } catch { return null; } };
  return { phaser: v('phaser'), vite: v('vite'), node: process.version };
}
function lockVersions(text) {
  try { const l = JSON.parse(text); return { phaser: l.packages?.['node_modules/phaser']?.version ?? null, vite: l.packages?.['node_modules/vite']?.version ?? null }; } catch { return { phaser: null, vite: null }; }
}
export function repoState() {
  const head = git(['rev-parse', 'HEAD']);
  const dirty = git(['status', '--porcelain', '--', 'src', 'index.html', 'public', 'vite.config.js', 'package.json', 'package-lock.json']) !== '';
  return { head, dirty, srcHash: hashTree(REPO).hash };
}

// ── cleanup registry: process groups and worktrees die with the experiment ──────────────────────────────────────
const groups = new Set(), worktrees = new Set();
function cleanupSync() {
  for (const pid of groups) { try { process.kill(-pid, 'SIGKILL'); } catch {} }
  groups.clear();
  for (const wt of worktrees) { try { execFileSync('git', ['worktree', 'remove', '--force', wt], { cwd: REPO, stdio: 'ignore' }); } catch {} try { fs.rmSync(wt, { recursive: true, force: true }); } catch {} }
  worktrees.clear();
  try { execFileSync('git', ['worktree', 'prune'], { cwd: REPO, stdio: 'ignore' }); } catch {}
}
process.on('exit', cleanupSync);
// A refusal is an answer, not a crash: print the reason and exit 3 (the code every runner uses for "not measured").
process.on('uncaughtException', (e) => {
  if (e instanceof IdentityError) { console.error(`REFUSED: ${e.message}`); process.exit(3); }
  console.error(e); process.exit(1);
});
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanupSync(); process.exit(130); });

// Spawn in a NEW process group; stop() kills the whole group (wrapper and every child) and waits for it to end.
export function spawnGroup(cmd, args, opts = {}) {
  const child = spawn(cmd, args, { ...opts, detached: true });
  groups.add(child.pid);
  const done = new Promise((r) => child.on('close', (code, sig) => { groups.delete(child.pid); r({ code, sig }); }));
  const stop = async (ms = 5000) => {
    try { process.kill(-child.pid, 'SIGTERM'); } catch {}
    const t = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} }, ms);
    const r = await done; clearTimeout(t); groups.delete(child.pid); return r;
  };
  return { child, done, stop };
}

// ── ARTIFACTS ───────────────────────────────────────────────────────────────────────────────────────────────────
function hashDir(dir) {
  const files = [];
  const walk = (a, r) => { for (const n of fs.readdirSync(a).sort()) { const p = path.join(a, n), q = r ? `${r}/${n}` : n; if (fs.statSync(p).isDirectory()) walk(p, q); else files.push(q); } };
  walk(dir, '');
  const h = crypto.createHash('sha256');
  for (const f of files) h.update(`${f}\0${crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, f))).digest('hex')}\n`);
  return { hash: h.digest('hex'), files: files.length };
}
export function verifyArtifact(art) {
  const now = hashDir(art.dist).hash;
  if (now !== art.identity.distHash) refuse(`artifact ${art.identity.id} changed on disk (dist ${now.slice(0, 12)} ≠ manifest ${art.identity.distHash.slice(0, 12)})`);
  return true;
}
function setReadOnly(dir) { for (const n of fs.readdirSync(dir)) { const p = path.join(dir, n); if (fs.statSync(p).isDirectory()) setReadOnly(p); else fs.chmodSync(p, 0o444); } }

async function viteBuild(cwd, outDir, stamp, extra = []) {
  const job = spawnGroup(process.execPath, [path.join(cwd, 'node_modules/vite/bin/vite.js'), 'build', '--outDir', outDir, '--emptyOutDir', ...extra], { cwd, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CRIX_BUILD_STAMP: stamp } });
  let log = ''; job.child.stdout.on('data', (d) => { log += d; }); job.child.stderr.on('data', (d) => { log += d; });
  const t = setTimeout(() => job.stop(), 10 * 60 * 1000);
  const { code } = await job.done; clearTimeout(t);
  if (code !== 0) refuse(`vite build failed in ${cwd} (exit ${code}):\n${log.slice(-2000)}`);
  return log;
}

// buildArtifact('feaca08') — a commit, built from a clean detached worktree; buildArtifact('WORKTREE') — the current
// working tree (identity marked dirty when it differs from HEAD; for iteration, never for a final claim).
// minify: false builds an UNMINIFIED artifact (id suffix `-nomin`): readable class and function names for heap
// snapshots and profiles. Never for timing comparisons against a minified build.
export async function buildArtifact(rev = 'HEAD', { force = false, log = console.error, minify = true } = {}) {
  fs.mkdirSync(ART_DIR, { recursive: true });
  const installed = depVersions(REPO);
  let id, srcRoot, sha = null, tree = null, srcHash, lockText, dirty = false, wt = null;
  if (rev === 'WORKTREE') {
    const st = repoState(); srcHash = st.srcHash; dirty = st.dirty; sha = st.head;
    id = `wt-${srcHash.slice(0, 12)}${minify ? '' : '-nomin'}`; srcRoot = REPO; lockText = fs.readFileSync(path.join(REPO, 'package-lock.json'), 'utf8');
  } else {
    sha = resolveRev(rev); tree = git(['rev-parse', `${sha}^{tree}`]);
    srcHash = hashGitTree(sha, REPO, git).hash; id = `${sha.slice(0, 12)}${minify ? '' : '-nomin'}`;
    lockText = git(['show', `${sha}:package-lock.json`]);
  }
  const dir = path.join(ART_DIR, id), dist = path.join(dir, 'dist'), manifest = path.join(dir, 'identity.json');
  if (!force && fs.existsSync(manifest)) {
    const identity = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    const art = { dir, dist, identity };
    if (identity.srcHash === srcHash) { verifyArtifact(art); return art; }
  }
  const lock = lockVersions(lockText);
  if (lock.phaser !== installed.phaser || lock.vite !== installed.vite) refuse(`dependency mismatch for ${rev}: its lockfile wants phaser ${lock.phaser} / vite ${lock.vite}, node_modules has ${installed.phaser} / ${installed.vite}`);
  try {
    if (rev !== 'WORKTREE') {
      wt = path.join(ART_DIR, `.wt-${id}-${process.pid}`);
      worktrees.add(wt);
      git(['worktree', 'add', '--detach', '--force', wt, sha]);
      fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(wt, 'node_modules'));
      const got = hashTree(wt).hash;
      if (got !== srcHash) refuse(`worktree of ${sha.slice(0, 12)} does not hash to its git tree (${got.slice(0, 12)} ≠ ${srcHash.slice(0, 12)})`);
      srcRoot = wt;
    }
    if (fs.existsSync(dir)) { fs.chmodSync(dir, 0o755); fs.rmSync(dir, { recursive: true, force: true }); }
    fs.mkdirSync(dir, { recursive: true });
    log(`[identity] building ${id} from ${rev === 'WORKTREE' ? 'the working tree' : 'a clean worktree of ' + sha.slice(0, 12)} …`);
    // The stamp is pinned (vite.config.js honours CRIX_BUILD_STAMP from EFI-2; older trees ignore it and stamp the
    // build time), so a rebuild of the same source is byte-identical where the tree supports it.
    await viteBuild(srcRoot, dist, `${id} lab`, minify ? [] : ['--minify', 'false']);
    if (rev === 'WORKTREE' && hashTree(REPO).hash !== srcHash) refuse('the working tree changed during the build');
    const d = hashDir(dist);
    const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
    const identity = {
      kind: 'artifact', id, rev, sha, tree, srcHash, dirty, deps: installed, lock, minify,
      builtAt: new Date().toISOString(), distHash: d.hash, distFiles: d.files,
      entry: (html.match(/assets\/index-[^"']+\.js/) || [null])[0],
    };
    fs.writeFileSync(manifest, JSON.stringify(identity, null, 2));
    setReadOnly(dist);
    return { dir, dist, identity };
  } finally {
    if (wt) { try { git(['worktree', 'remove', '--force', wt]); } catch {} fs.rmSync(wt, { recursive: true, force: true }); worktrees.delete(wt); }
  }
}

// ── SERVERS (in-process) ────────────────────────────────────────────────────────────────────────────────────────
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.map': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const listen = (server, port) => new Promise((ok, bad) => { server.once('error', (e) => bad(e.code === 'EADDRINUSE' ? new IdentityError(`port ${port} is already in use by another process: refusing to share it`) : e)); server.listen(port, '127.0.0.1', () => ok()); });

export { viteBuild, hashDir };

// A MUTANT build: the working tree with source patches applied, built in a private copy (the repository is never
// edited). Used to prove that a judge rejects a deliberately broken candidate. patches: [{ file, find, replace }];
// every `find` must occur exactly once, or the mutant is refused (a patch that silently does nothing proves nothing).
// A private copy of the working tree's served parts with `patches` applied; caller removes it (or exit does).
export function makePatchedTree(name, patches) {
  fs.mkdirSync(ART_DIR, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(ART_DIR, `.mut-${name}-`));
  worktrees.add(tmp);
  for (const part of ['src', 'public', 'index.html', 'vite.config.js', 'package.json', 'package-lock.json', 'tests/exp']) {
    const from = path.join(REPO, part); if (!fs.existsSync(from)) continue;
    fs.cpSync(from, path.join(tmp, part), { recursive: true });
  }
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(tmp, 'node_modules'));
  // the tree the mutant is derived from, hashed from the COPY (not the live repo): a source edit that lands while a
  // mutant is being prepared shows up here, and the caller can refuse a mutant whose base is not its candidate
  const baseSrcHash = hashTree(tmp).hash;
  for (const pt of patches) {
    const f = path.join(tmp, pt.file), text = fs.readFileSync(f, 'utf8');
    const n = text.split(pt.find).length - 1;
    if (n !== 1) refuse(`mutant ${name}: patch target occurs ${n} times in ${pt.file} (must be exactly once)`);
    fs.writeFileSync(f, text.replace(pt.find, pt.replace));
  }
  return { dir: tmp, baseSrcHash, remove: () => { fs.rmSync(tmp, { recursive: true, force: true }); worktrees.delete(tmp); } };
}

// A mutant of a GIVEN base source (`base` = its srcHash): an artifact already built from that base is used; one is
// built only if the live tree still is that base. Lets an experiment keep using its mutants after the tree moves on.
export function findPatched(name, base) {
  if (!fs.existsSync(ART_DIR)) return null;
  for (const d of fs.readdirSync(ART_DIR)) {
    if (!d.startsWith(`mut-${name}-`)) continue;
    const f = path.join(ART_DIR, d, 'identity.json'); if (!fs.existsSync(f)) continue;
    const identity = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (identity.mutant?.name === name && identity.baseSrcHash === base) { const art = { dir: path.join(ART_DIR, d), dist: path.join(ART_DIR, d, 'dist'), identity }; verifyArtifact(art); return art; }
  }
  return null;
}
export async function buildPatched(name, patches, { log = console.error, base = null } = {}) {
  if (base) { const hit = findPatched(name, base); if (hit) return hit; }
  const st = repoState();
  if (base && st.srcHash !== base) refuse(`mutant ${name} of source ${base.slice(0, 12)}: not built, and the tree is now ${st.srcHash.slice(0, 12)}`);
  const pt = makePatchedTree(name, patches), tmp = pt.dir;
  try {
    const srcHash = hashTree(tmp).hash;
    if (srcHash === pt.baseSrcHash) refuse(`mutant ${name} changes nothing`);
    const id = `mut-${name}-${srcHash.slice(0, 8)}`;
    const dir = path.join(ART_DIR, id), dist = path.join(dir, 'dist');
    // a cached mutant with this id was built from exactly this patched tree, hence from this base
    if (fs.existsSync(path.join(dir, 'identity.json'))) { const art = { dir, dist, identity: { ...JSON.parse(fs.readFileSync(path.join(dir, 'identity.json'), 'utf8')), baseSrcHash: pt.baseSrcHash } }; verifyArtifact(art); return art; }
    fs.mkdirSync(dir, { recursive: true });
    log(`[identity] building mutant ${name} …`);
    await viteBuild(tmp, dist, `${id} lab`);
    const d = hashDir(dist);
    const identity = { kind: 'artifact', id, rev: `WORKTREE+mutant:${name}`, sha: st.head, srcHash, baseSrcHash: pt.baseSrcHash, dirty: true, mutant: { name, patches }, deps: depVersions(REPO), builtAt: new Date().toISOString(), distHash: d.hash, distFiles: d.files };
    fs.writeFileSync(path.join(dir, 'identity.json'), JSON.stringify(identity, null, 2));
    setReadOnly(dist);
    return { dir, dist, identity };
  } finally { pt.remove(); }
}

export async function serveArtifact(art, { port }) {
  verifyArtifact(art);
  const root = art.dist;
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    res.setHeader('cache-control', 'no-store');
    res.setHeader('x-crix-build', art.identity.id);
    if (u.pathname === '/__identity.json') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ ...art.identity, servedBy: process.pid, port })); return; }
    let p = path.normalize(decodeURIComponent(u.pathname)).replace(/^(\.\.[/\\])+/, '');
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(root, p);
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; res.end('not found'); return; }
    res.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream');
    fs.createReadStream(f).pipe(res);
  });
  await listen(server, port);
  server.unref();   // in-process: it never keeps a finished experiment alive
  const url = `http://localhost:${port}/`;
  return { url, identity: art.identity, close: () => new Promise((r) => server.close(() => r())) };
}

// An in-process Vite dev server for `root` (the repo, or a worktree), with the identity endpoint added even when
// that tree's own vite.config.js predates it.
export async function startDevServer({ root = REPO, port = 5173 } = {}) {
  const { createServer } = await import(path.join(REPO, 'node_modules/vite/dist/node/index.js'));
  const server = await createServer({ root, configFile: path.join(root, 'vite.config.js'), logLevel: 'error', clearScreen: false, server: { port, strictPort: true, host: '127.0.0.1' }, plugins: [crixIdentity()] })
    .catch((e) => refuse(`could not create a dev server for ${root}: ${e.message}`));
  try { await server.listen(); } catch (e) { await server.close(); refuse(/in use/i.test(e.message) ? `port ${port} is already in use by another process: refusing to share it` : e.message); }
  const url = `http://localhost:${port}/`;
  return { url, server, close: () => server.close() };
}

// ── CHECKS ──────────────────────────────────────────────────────────────────────────────────────────────────────
export async function servedIdentity(url) {
  for (const p of ['__identity.json', '__crix/identity']) {
    try {
      const r = await fetch(new URL(p, url), { signal: AbortSignal.timeout(8000), headers: { 'cache-control': 'no-store' } });
      if (!r.ok) continue;
      const t = await r.text();
      if (t.trimStart().startsWith('{')) return JSON.parse(t);   // Vite answers unknown paths with index.html
    } catch {}
  }
  return null;
}

// expect: { id?, srcHash?, root?, fresh? }. Returns the identity, or throws IdentityError with the reason.
export async function requireIdentity(url, expect = {}) {
  const got = await servedIdentity(url);
  if (!got) refuse(`${url} does not report an identity (not a CRIX artifact server, or a dev server started without tests/exp/vite-identity-plugin.mjs): cannot establish which build it serves`);
  if (expect.id && got.id !== expect.id) refuse(`${url} serves build ${got.id}, expected ${expect.id}`);
  if (expect.srcHash && got.srcHash !== expect.srcHash) refuse(`${url} serves source ${String(got.srcHash).slice(0, 12)}, expected ${expect.srcHash.slice(0, 12)}`);
  if (expect.root && got.root && path.resolve(got.root) !== path.resolve(expect.root)) refuse(`${url} serves ${got.root}, expected ${expect.root}`);
  if (expect.fresh && got.kind === 'dev' && got.changedSinceStart) refuse(`${url}: source changed since this dev server started (${got.changes.map((c) => c.rel).slice(0, 5).join(', ')}): restart it before measuring`);
  return got;
}

export const short = (idn) => idn ? (idn.kind === 'artifact' ? `artifact ${idn.id}${idn.dirty ? ' (dirty)' : ''} src ${idn.srcHash.slice(0, 12)}` : `dev ${idn.root} src ${String(idn.srcHash).slice(0, 12)} started ${idn.startedAt}${idn.changedSinceStart ? ' CHANGED' : ''}`) : 'unknown';
