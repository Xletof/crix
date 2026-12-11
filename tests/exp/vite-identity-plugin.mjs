// DEV-SERVER IDENTITY — `GET /__crix/identity` (EFI-2; serve-only, it never touches a production build).
//
// Why: a full regression once ran against a dev server started before the latest src/ edits. Vite's module graph
// can then serve stale or doubled modules, and nothing in the results says so. This endpoint lets any runner
// establish, before and during a run, WHICH tree the server is serving and whether that tree has changed since the
// server started:
//   root, pid, startedAt   — which server, from which directory (a worktree's server is not the repo's)
//   srcHashAtStart/srcHash — tests/exp/tree-hash.mjs content hash when it started / now
//   changedSinceStart      — any watched change since start (true even if a file was later changed back: the
//                            module graph is what goes stale, not the bytes)
// `apply: 'serve'`: Vite drops the plugin from `vite build`, so the shipped bundle is unaffected (checked by
// tests/exp/selftest.mjs: dist hash identical with and without it).
import path from 'node:path';
import { hashTree } from './tree-hash.mjs';

const WATCHED = /^(src\/|public\/|index\.html$|vite\.config\.js$|package(-lock)?\.json$)/;

export function crixIdentity() {
  return {
    name: 'crix-identity',
    apply: 'serve',
    configureServer(server) {
      if (server.__crixIdentity) return;   // added both by vite.config.js and by tests/exp/identity.mjs: install once
      server.__crixIdentity = true;
      const root = server.config.root;
      const startedAt = new Date().toISOString();
      const atStart = hashTree(root).hash;
      const changes = [];
      server.watcher.on('all', (ev, file) => {
        const rel = path.relative(root, file).split(path.sep).join('/');
        if (WATCHED.test(rel) && changes.length < 200) changes.push({ ev, rel, t: new Date().toISOString() });
      });
      server.middlewares.use('/__crix/identity', (req, res) => {
        const now = hashTree(root).hash;
        res.setHeader('content-type', 'application/json');
        res.setHeader('cache-control', 'no-store');
        res.end(JSON.stringify({
          kind: 'dev', root, pid: process.pid, port: server.config.server.port, startedAt,
          srcHashAtStart: atStart, srcHash: now, changedSinceStart: changes.length > 0 || now !== atStart,
          changes: changes.slice(0, 20),
        }));
      });
    },
  };
}
