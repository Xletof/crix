// SOURCE IDENTITY — one content hash for everything a served build is made from (EFI-2; harness only, nothing ships).
//
// The hash covers the files Vite reads to produce the game: src/, index.html, public/, vite.config.js, package.json
// and package-lock.json. It is a hash of CONTENT (path + sha256 of bytes), independent of git, mtimes or the
// working-tree state, so the same number identifies a commit's tree, a clean worktree of it, and a dev server
// serving it. Kept dependency-free: the Vite identity plugin imports it inside the dev server.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const TREE_PARTS = ['src', 'index.html', 'public', 'vite.config.js', 'package.json', 'package-lock.json'];

function walk(abs, rel, out) {
  let st;
  try { st = fs.statSync(abs); } catch { return; }
  if (st.isDirectory()) {
    for (const name of fs.readdirSync(abs).sort()) walk(path.join(abs, name), rel ? `${rel}/${name}` : name, out);
  } else if (st.isFile()) out.push(rel);
}

export function treeFiles(root, parts = TREE_PARTS) {
  const files = [];
  for (const p of parts) walk(path.join(root, p), p, files);
  return files.sort();
}

export function hashTree(root, parts = TREE_PARTS) {
  const files = treeFiles(root, parts);
  const h = crypto.createHash('sha256');
  for (const f of files) {
    const fh = crypto.createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex');
    h.update(`${f}\0${fh}\n`);
  }
  return { hash: h.digest('hex'), files: files.length };
}

// The same hash computed from a git tree (no checkout), so a committed revision's identity can be checked
// against what a server says it serves.
export function hashGitTree(sha, cwd, git) {
  const h = crypto.createHash('sha256');
  const ls = git(['ls-tree', '-r', '-z', '--full-tree', sha, '--', ...TREE_PARTS], cwd).split('\0').filter(Boolean);
  const files = ls.map((l) => { const [meta, f] = l.split('\t'); return { f, blob: meta.split(' ')[2] }; })
    .sort((a, b) => (a.f < b.f ? -1 : a.f > b.f ? 1 : 0));
  for (const { f, blob } of files) {
    const bytes = git(['cat-file', 'blob', blob], cwd, { raw: true });
    h.update(`${f}\0${crypto.createHash('sha256').update(bytes).digest('hex')}\n`);
  }
  return { hash: h.digest('hex'), files: files.length };
}
