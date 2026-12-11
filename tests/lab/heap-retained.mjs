// LAB: RETAINED MEMORY ACROSS RESTARTS AND ROOM TRANSITIONS (EFI-2 W4, register #31; v2 after independent review).
//
// Question: does the retained heap grow per Pause-menu restart and per room transition, does the growth flatten,
// and what retains it? Retained memory is measured separately from listener counts (lc31-listeners.mjs).
//
// Method, per arm (configuration × flags, same build, seeded, stepped; the shipped arm is the empty flag and is
// always run, so every slope has its control):
//   1. boot, fire for --ticks; then --restarts restarts as PauseScene._restart does, each followed by --ticks of
//      firing; then --rooms room transitions through the game's own GameScene._transitionToNext (sector advance,
//      camera fade, loadRoom), each followed by --ticks of firing.
//   2. QUIESCE before every measurement (v1 measured mid-fight, so the live population, e.g. V8 `(number)` growth,
//      read as retention): spawning stopped, every enemy and bullet removed, 30 steps; the run then goes on from the
//      next restart / transition. --no-quiesce measures as v1 did.
//   3. three forced major GCs (CDP HeapProfiler.collectGarbage), then CDP Runtime.getHeapUsage: the V8 heap (usedSize,
//      exact bytes), and where this Chromium reports them the embedder (Blink / Oilpan) heap and the backing stores
//      (ArrayBuffers, typed arrays); v1 had the V8 heap only, so Blink-side growth was invisible. Plus CDP
//      Memory.getDOMCounters (DOM nodes, JS event listeners). Each series is reported on its own.
//   4. slopes by least squares over cycles 2…N (cycle 1 still pays first-use costs), and the slopes of the first and
//      second half: whether growth flattens is shown by those numbers (v1's fixed "stabilises" threshold is gone).
//   5. with --snapshots: heap snapshots S1 after restart 2, S2 after restart ⌈(2+N)/2⌉, S3 after restart N (rooms:
//      after transition 4, the middle one and the last). Per-class count and SELF-size growth S1 → S3 (v1's
//      top-level retained column double-counted across classes: removed). SURVIVORS: JS objects born between S1 and
//      S2 (snapshot ids are allocation-ordered and stable across snapshots of a page) and still reachable at S3,
//      grouped by the first non-generic object that dominates them, as a rate per cycle; Blink (native) nodes are
//      excluded, their ids are not comparable across snapshots (v1 counted everything alive at the second snapshot,
//      which is not a rate). For the top growing classes, the dominator chain of their newest instance.
//
// usage: node tests/lab/heap-retained.mjs [--cfg=A,E] [--flags=,eng=lc31,eng=efi2+b2td] [--restarts=8] [--rooms=6]
//        [--ticks=120] [--snapshots] [--no-quiesce] [--base=WORKTREE] [--out=file.json]
import fs from 'node:fs';
import { launch, boot, run, CFG, opt, openBuild, writeJSON } from './lab.mjs';

const BASE = String(opt('base', 'WORKTREE')), NR = +opt('restarts', 8), NT = +opt('rooms', 6), TICKS = +opt('ticks', 120);
// flags: comma-separated arms; `+` joins tokens inside one arm (`--flags=,eng=lc31,eng=efi2+b2td`)
const cfgs = String(opt('cfg', 'A,E')).split(','), flagsList = String(opt('flags', ',eng=lc31')).split(',').map((f) => f.replace(/\+/g, ','));
const SNAP = !!opt('snapshots', false), QUIESCE = !opt('no-quiesce', false), OUT = opt('out', null);
if (!flagsList.includes('')) flagsList.unshift('');   // the shipped arm: every slope's control
const build = await openBuild(BASE);
console.log(`HEAP RETAINED v2 @ ${build.label} | restarts ${NR}, room transitions ${NT}, ${TICKS} ticks each | ${QUIESCE ? 'quiesced' : 'NOT quiesced'} measurements${SNAP ? ' | snapshots' : ''}`);
const browser = await launch();

// ── heap snapshot → per-class summary + dominator chains ──
async function snapshot(cdp) {
  const parts = []; const on = (e) => parts.push(e.chunk);
  cdp.on('HeapProfiler.addHeapSnapshotChunk', on);
  await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false, captureNumericValue: false });
  cdp.off('HeapProfiler.addHeapSnapshotChunk', on);
  return JSON.parse(parts.join(''));
}
function analyse(snap) {
  const m = snap.snapshot.meta, NF = m.node_fields.length, EF = m.edge_fields.length;
  const nT = m.node_fields.indexOf('type'), nN = m.node_fields.indexOf('name'), nI = m.node_fields.indexOf('id'), nS = m.node_fields.indexOf('self_size'), nE = m.node_fields.indexOf('edge_count');
  const eT = m.edge_fields.indexOf('type'), eN = m.edge_fields.indexOf('name_or_index'), eTo = m.edge_fields.indexOf('to_node');
  const ntypes = m.node_types[0], etypes = m.edge_types[0], WEAK = etypes.indexOf('weak');
  const nodes = snap.nodes, edges = snap.edges, S = snap.strings, N = nodes.length / NF;
  const first = new Uint32Array(N + 1); for (let i = 0, e = 0; i < N; i++) { first[i] = e; e += nodes[i * NF + nE] * EF; } first[N] = edges.length;
  // reverse edges (CSR), weak excluded
  const indeg = new Uint32Array(N + 1);
  for (let i = 0; i < N; i++) for (let e = first[i]; e < first[i + 1]; e += EF) if (edges[e + eT] !== WEAK) indeg[edges[e + eTo] / NF]++;
  const rfirst = new Uint32Array(N + 1); for (let i = 0; i < N; i++) rfirst[i + 1] = rfirst[i] + indeg[i];
  const rsrc = new Uint32Array(rfirst[N]), redge = new Uint32Array(rfirst[N]), fill = rfirst.slice(0, N);
  for (let i = 0; i < N; i++) for (let e = first[i]; e < first[i + 1]; e += EF) if (edges[e + eT] !== WEAK) { const t = edges[e + eTo] / NF; rsrc[fill[t]] = i; redge[fill[t]++] = e; }
  // iterative DFS post-order from the root (node 0)
  const post = new Int32Array(N).fill(-1), order = new Uint32Array(N); let pn = 0;
  const stack = new Uint32Array(N), it = new Uint32Array(N), seen = new Uint8Array(N); let sp = 0;
  stack[sp++] = 0; seen[0] = 1; it[0] = first[0];
  while (sp) {
    const v = stack[sp - 1]; let pushed = false;
    while (it[v] < first[v + 1]) {
      const e = it[v]; it[v] += EF;
      if (edges[e + eT] === WEAK) continue;
      const t = edges[e + eTo] / NF; if (seen[t]) continue;
      seen[t] = 1; it[t] = first[t]; stack[sp++] = t; pushed = true; break;
    }
    if (!pushed) { sp--; post[v] = pn; order[pn++] = v; }
  }
  // Cooper–Harvey–Kennedy dominators over reachable nodes
  const idom = new Int32Array(N).fill(-1); idom[0] = 0;
  const intersect = (a, b) => { while (a !== b) { while (post[a] < post[b]) a = idom[a]; while (post[b] < post[a]) b = idom[b]; } return a; };
  for (let changed = true, passes = 0; changed && passes < 50; passes++) {
    changed = false;
    for (let k = pn - 2; k >= 0; k--) {
      const b = order[k]; let nd = -1;
      for (let r = rfirst[b]; r < rfirst[b + 1]; r++) { const p = rsrc[r]; if (post[p] < 0 || idom[p] < 0) continue; nd = nd < 0 ? p : intersect(p, nd); }
      if (nd >= 0 && idom[b] !== nd) { idom[b] = nd; changed = true; }
    }
  }
  const retained = new Float64Array(N); for (let i = 0; i < N; i++) retained[i] = nodes[i * NF + nS];
  for (let k = 0; k < pn - 1; k++) { const v = order[k]; if (idom[v] >= 0 && idom[v] !== v) retained[idom[v]] += retained[v]; }
  const cls = (i) => { const t = ntypes[nodes[i * NF + nT]]; const n = S[nodes[i * NF + nN]]; return t === 'object' || t === 'native' ? n : t === 'closure' ? `(closure ${String(n).slice(0, 40)})` : `(${t})`; };
  const byClass = new Map();
  for (let i = 0; i < N; i++) {
    if (post[i] < 0) continue;
    const c = cls(i); let r = byClass.get(c); if (!r) byClass.set(c, r = { count: 0, self: 0 });
    r.count++; r.self += nodes[i * NF + nS];
  }
  // dominator chain of a node, with the edge name its immediate dominator (or a retainer) holds it by
  const edgeName = (e) => { const t = etypes[edges[e + eT]], x = edges[e + eN]; return t === 'element' || t === 'hidden' ? `[${x}]` : String(S[x]); };
  const chain = (i, max = 14) => {
    const out = [];
    for (let v = i, h = 0; v > 0 && h < max; h++) {
      const d = idom[v]; let via = '?';
      for (let r = rfirst[v]; r < rfirst[v + 1]; r++) if (rsrc[r] === d) { via = edgeName(redge[r]); break; }
      if (via === '?' && rfirst[v + 1] > rfirst[v]) via = `~${edgeName(redge[rfirst[v]])}`;
      out.push(`${cls(v)}#${nodes[v * NF + nI]} ←${via}`); v = d;
    }
    return out;
  };
  const newest = (c) => { let best = -1, bid = -1; for (let i = 0; i < N; i++) if (post[i] >= 0 && cls(i) === c && nodes[i * NF + nI] > bid) { bid = nodes[i * NF + nI]; best = i; } return best; };
  // objects born after another snapshot of this page (ids are assigned in allocation order and kept across snapshots)
  // and still reachable, grouped by the first non-generic object that dominates them and the edge it holds them by
  let maxId = 0; for (let i = 0; i < N; i++) if (nodes[i * NF + nI] > maxId) maxId = nodes[i * NF + nI];
  const generic = (c) => /^\(|^system \/|^(Object|Array)$/.test(c);
  const survivors = (afterId, upToId) => {
    const g = new Map(), NATIVE = ntypes.indexOf('native');
    for (let i = 0; i < N; i++) {
      const id = nodes[i * NF + nI];
      if (post[i] < 0 || id <= afterId || id > upToId || nodes[i * NF + nT] === NATIVE) continue;
      let v = i, child = i, h = 0;
      while (v > 0 && generic(cls(v)) && h++ < 40) { child = v; v = idom[v]; }
      let via = '';
      if (v !== i) for (let r = rfirst[child]; r < rfirst[child + 1]; r++) if (rsrc[r] === v) { via = edgeName(redge[r]); break; }
      const key = v <= 0 ? '(root)' : `${cls(v)}${v !== i ? ` .${via}` : ' (itself)'}`;
      let r = g.get(key); if (!r) g.set(key, r = { count: 0, self: 0, owners: new Set() });
      r.count++; r.self += nodes[i * NF + nS]; r.owners.add(v);
    }
    return [...g].map(([key, r]) => ({ key, count: r.count, selfKB: r.self / 1024, owners: r.owners.size })).sort((a, b) => b.selfKB - a.selfKB);
  };
  return { nodes: N, reachable: pn, totalRetained: retained[0], byClass, chain, newest, maxId, survivors };
}

async function arm(c, flag) {
  const q = [CFG[c].q, flag].filter(Boolean).join('&');
  const { ctx, page } = await boot(browser, { base: build.url, q });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('HeapProfiler.enable');
  await cdp.send('Memory.enable').catch(() => {});
  const quiesce = () => page.evaluate(() => {
    const gs = window.__G.scene.getScene('Game'); if (!gs) return null;
    gs.arenaActive = false; gs._spawnQueue = [];
    gs.enemies.getChildren().slice().forEach((e) => gs._destroyEnemyFully(e));
    for (const g2 of [...(gs.hostileBullets || []), gs.playerBullets, gs.playerRifleBullets, gs.playerSuperBullets]) for (const bb of g2?.getChildren?.() || []) if (bb.active) bb.kill?.();
    for (let i = 0; i < 30; i++) window.__step();
    let bullets = 0; for (const g2 of [...(gs.hostileBullets || []), gs.playerBullets, gs.playerRifleBullets, gs.playerSuperBullets]) bullets += g2?.countActive?.() ?? 0;
    return { enemies: gs.enemies.countActive(), bullets };
  });
  const pops = [];
  const heap = async () => {
    if (QUIESCE) pops.push(await quiesce());
    for (let k = 0; k < 3; k++) await cdp.send('HeapProfiler.collectGarbage');
    const u = await cdp.send('Runtime.getHeapUsage');
    const d = await cdp.send('Memory.getDOMCounters').catch(() => ({}));
    const mb = (x) => (typeof x === 'number' ? x / 1048576 : null);
    return { v8: mb(u.usedSize), embedder: mb(u.embedderHeapUsedSize), backing: mb(u.backingStorageSize), domNodes: d.nodes ?? null, jsListeners: d.jsEventListeners ?? null };
  };
  const series = { restart: [], room: [] }, snaps = {};
  const mid = (a, b) => Math.ceil((a + b) / 2);
  await run(page, { kind: 'fire', ticks: TICKS, render: true, state: false });
  series.restart.push(await heap());
  for (let k = 1; k <= NR; k++) {
    await page.evaluate(() => { const g = window.__G; g.scene.stop('HUD'); g.scene.stop('Game'); g.scene.start('Game', { mode: 'endless', seed: 4242 }); for (let i = 0; i < 600 && !(g.scene.getScene('Game')?.roomSpec && g.scene.getScene('Game')?.player); i++) window.__step(); });
    await run(page, { kind: 'fire', ticks: TICKS, render: true, state: false });
    series.restart.push(await heap());
    if (SNAP && NR >= 4 && (k === 2 || k === mid(2, NR) || k === NR)) snaps['r' + k] = analyse(await snapshot(cdp));
  }
  const rooms = [];
  for (let k = 1; k <= NT; k++) {
    const room = await page.evaluate(() => { const gs = window.__G.scene.getScene('Game'); gs._transitionToNext(); for (let i = 0; i < 60; i++) window.__step(); return gs.roomSpec?.id; });
    rooms.push(room);
    await run(page, { kind: 'fire', ticks: TICKS, render: true, state: false });
    series.room.push(await heap());
    // room snapshots: once every arena has been visited (transition 4), the middle one and the last
    if (SNAP && NT >= 6 && (k === 4 || k === mid(4, NT) || k === NT)) snaps['t' + k] = analyse(await snapshot(cdp));
  }
  const errs = page.__errs; await ctx.close();
  return { series, snaps, rooms, errs, pops };
}
const slope = (ys, from = 1) => { const xs = ys.map((_, i) => i).slice(from), y = ys.slice(from); const n = xs.length; if (n < 2) return null; const mx = xs.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n; let nu = 0, de = 0; for (let i = 0; i < n; i++) { nu += (xs[i] - mx) * (y[i] - my); de += (xs[i] - mx) ** 2; } return nu / de; };
const halves = (ys, from) => { const y = ys.slice(from), h = Math.floor(y.length / 2); return [slope(y.slice(0, h + 1), 0), slope(y.slice(h), 0)]; };
const SERIES = [['v8', 'V8 heap MB'], ['embedder', 'Blink (Oilpan) MB'], ['backing', 'backing stores MB'], ['domNodes', 'DOM nodes'], ['jsListeners', 'JS event listeners']];
const n3 = (x) => (x == null ? '-' : (Math.abs(x) >= 100 ? x.toFixed(0) : x.toFixed(3)));
function slopes(list, from) {
  const out = {};
  for (const [k] of SERIES) {
    const ys = list.map((m) => m[k]); if (ys.some((y) => y == null)) { out[k] = null; continue; }
    const [h1, h2] = halves(ys, from);
    out[k] = { values: ys.map((y) => +(+y).toFixed(3)), slope: slope(ys, from), firstHalf: h1, secondHalf: h2 };
  }
  return out;
}
const line = (sl) => SERIES.filter(([k]) => sl[k]).map(([k, label]) => `${label}: slope ${n3(sl[k].slope)} (halves ${n3(sl[k].firstHalf)} → ${n3(sl[k].secondHalf)})`).join(' | ');

function diff(cell, what, s1, s2, s3, perA, perB, label) {
  const rows = [];
  for (const [k, vb] of s3.byClass) { const va = s1.byClass.get(k) || { count: 0, self: 0 }; rows.push({ cls: k, dCount: (vb.count - va.count) / perB, dSelfKB: (vb.self - va.self) / 1024 / perB }); }
  rows.sort((x, y) => y.dSelfKB - x.dSelfKB);
  console.log(`   snapshots ${label}: ${s1.nodes} → ${s2.nodes} → ${s3.nodes} nodes`);
  console.log(`   top classes by SELF-size growth per ${what}, S1 → S3 (count / self KB):`);
  for (const x of rows.slice(0, 14)) console.log(`     ${x.cls.padEnd(46).slice(0, 46)} ${x.dCount.toFixed(1).padStart(8)} ${x.dSelfKB.toFixed(1).padStart(8)}`);
  const key = what === 'restart' ? '' : 'Room';
  cell['classGrowth' + key] = rows.slice(0, 40);
  const chains = cell['chains' + key] = {};
  for (const x of rows.filter((y) => y.dCount >= 0.9 && !y.cls.startsWith('(')).slice(0, 5)) {
    const i = s3.newest(x.cls); if (i < 0) continue;
    chains[x.cls] = s3.chain(i);
    console.log(`   newest ${x.cls}: ${chains[x.cls].slice(0, 10).join('  ')}`);
  }
  // JS objects born between S1 and S2 and still reachable at S3: a survival RATE per cycle of the S1→S2 span
  const sv = s3.survivors(s1.maxId, s2.maxId);
  const tot = sv.reduce((t, x) => t + x.selfKB, 0);
  cell['survivors' + key] = { span: perA, totalKBPerCycle: tot / perA, groups: sv.slice(0, 30).map((x) => ({ ...x, selfKB: x.selfKB / perA, count: x.count / perA })) };
  console.log(`   JS objects born S1→S2 and still alive at S3: ${(tot / perA).toFixed(1)} KB per ${what}; by owner (count / self KB per ${what} / distinct owners):`);
  for (const x of sv.slice(0, 14)) console.log(`     ${x.key.padEnd(58).slice(0, 58)} ${(x.count / perA).toFixed(1).padStart(8)} ${(x.selfKB / perA).toFixed(1).padStart(8)} ${String(x.owners).padStart(6)}`);
}

const report = { build: build.identity, args: { NR, NT, TICKS, QUIESCE }, cells: [] };
for (const c of cfgs) for (const flag of flagsList) {
  const r = await arm(c, flag);
  const cell = { cfg: c, flag: flag || '(off)', restart: slopes(r.series.restart, 2), room: slopes(r.series.room, 1), rooms: r.rooms, quiesced: r.pops, errs: r.errs.length };
  const leftover = (r.pops || []).filter((p) => p && (p.enemies || p.bullets)).length;
  console.log(`\n${c} ${cell.flag}: per restart — ${line(cell.restart)}`);
  console.log(`   per room transition (${r.rooms.join(' → ')}) — ${line(cell.room)}`);
  console.log(`   quiesced measurements: ${QUIESCE ? `${(r.pops || []).length}, ${leftover} with enemies or bullets left` : 'off'} | page errors ${cell.errs}`);
  if (SNAP && r.snaps.r2 && r.snaps['r' + NR]) { const m = Math.ceil((2 + NR) / 2); diff(cell, 'restart', r.snaps.r2, r.snaps['r' + m], r.snaps['r' + NR], m - 2, NR - 2, `after restarts 2 / ${m} / ${NR}`); }
  if (SNAP && r.snaps.t4 && r.snaps['t' + NT]) { const m = Math.ceil((4 + NT) / 2); diff(cell, 'room', r.snaps.t4, r.snaps['t' + m], r.snaps['t' + NT], m - 4, NT - 4, `after room transitions 4 / ${m} / ${NT}`); }
  report.cells.push(cell);
}
if (OUT) writeJSON(OUT, report);
await browser.close();
