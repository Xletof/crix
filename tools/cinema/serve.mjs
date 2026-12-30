// Serves any commit of the game for filming. HEAD is served from the checkout; any other commit from a detached worktree under
// CINEMA_WT (never inside the checkout), which is only read. Nothing in a build is edited: the film rig is added over HTTP.
import { createServer } from 'vite';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HERE = dirname(fileURLToPath(import.meta.url)), REPO = resolve(HERE, '../..');
export const WT = process.env.CINEMA_WT || join(tmpdir(), 'crix-cinema-worktrees');
export const git = (...a) => execFileSync('git', ['-C', REPO, ...a], { encoding: 'utf8' }).trim();
export const full = (ref) => git('rev-parse', `${ref}^{commit}`);

/** Folder holding `ref`'s files. A clean checkout already on that commit is used as it is. */
export function tree(ref) {
  const sha = full(ref); if (sha === full('HEAD') && !git('status', '--porcelain', '--', 'src', 'public', 'index.html', 'package.json')) return { sha, dir: REPO };
  const dir = join(WT, sha.slice(0, 12));
  if (!existsSync(join(dir, 'index.html'))) { mkdirSync(WT, { recursive: true }); git('worktree', 'prune'); git('worktree', 'add', '--detach', dir, sha); }
  if (!existsSync(join(dir, 'node_modules'))) symlinkSync(join(REPO, 'node_modules'), join(dir, 'node_modules'));      // the lockfile has pinned phaser 3.90.0 since the first commit
  return { sha, dir };
}

/** `sink(kind, query, body)` receives what the page sends back: frames, sound, notes. */
export async function serve(ref, sink = () => {}) {
  const { sha, dir } = tree(ref);
  const server = await createServer({
    root: dir, configFile: false, base: './', publicDir: 'public', logLevel: 'error', clearScreen: false, cacheDir: join(WT, `.vite-${sha.slice(0, 12)}-${process.pid}`),
    define: { __BUILD_ID__: JSON.stringify(sha.slice(0, 7)) }, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null, fs: { strict: false } }, optimizeDeps: { include: ['phaser'] },
    plugins: [{ name: 'crix-cinema', configureServer(s) {
      s.middlewares.use('/__cinema/', (req, res) => {
        const url = new URL(req.url, 'http://x');
        if (req.method === 'POST') { const parts = []; req.on('data', (d) => parts.push(d)); req.on('end', async () => { try { await sink(url.pathname.slice(1), url.searchParams, Buffer.concat(parts)); res.end('ok'); } catch (e) { res.statusCode = 500; res.end(String(e)); } }); return; }
        const file = resolve(HERE, `.${url.pathname}`); if (!file.startsWith(HERE) || !existsSync(file)) { res.statusCode = 404; res.end(); return; }
        res.setHeader('content-type', 'text/javascript'); res.setHeader('cache-control', 'no-store'); res.end(readFileSync(file));
      });
    } }],
  });
  await server.listen();
  return { sha, dir, base: `http://127.0.0.1:${server.httpServer.address().port}/`, close: () => server.close() };
}
