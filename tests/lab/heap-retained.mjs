// LAB: RETAINED MEMORY ACROSS RESTARTS AND ROOM TRANSITIONS (EFI-2 W4, register #31).
//
// Question: does the retained heap grow per Pause-menu restart and per room transition, does it stabilise, and
// what retains the growth? Retained memory is measured separately from listener counts (lc31-listeners.mjs).
//
// Method, per arm (configuration × flags, same build, seeded, stepped):
//   1. boot, fire for --ticks; then --restarts restarts as PauseScene._restart does, each followed by --ticks of
//      firing; then --rooms room transitions through the game's own GameScene._transitionToNext (sector advance,
//      camera fade, loadRoom), each followed by --ticks of firing.
//   2. after every cycle: three forced major GCs (CDP HeapProfiler.collectGarbage), then Runtime.getHeapUsage
//      (exact bytes, not performance.memory's bucketed value) → retained MB.
//   3. slopes by least squares over cycles 2…N (cycle 1 still pays first-use costs), and a "stabilises" verdict:
//      the second half of the series has a slope under --stable MB/cycle.
//   4. with --snapshots: heap snapshots after restart 2 and after the last restart; a dominator tree
//      (Cooper–Harvey–Kennedy, weak edges excluded) for each; per-class count / self / retained-size growth per
//      restart; for the top growing classes, the dominator chain of their newest instance up to a GC root.
//      With --rooms above 4, the same after room transition 4 (every arena visited once) and after the last.
//
// usage: node tests/lab/heap-retained.mjs [--cfg=A,E] [--flags=,eng=lc31,eng=efi2] [--restarts=8] [--rooms=6]
//        [--ticks=120] [--snapshots] [--base=WORKTREE] [--out=file.json]
import fs from 'node:fs';
import { launch, boot, run, CFG, opt, openBuild, writeJSON } from './lab.mjs';

const BASE = String(opt('base', 'WORKTREE')), NR = +opt('restarts', 8), NT = +opt('rooms', 6), TICKS = +opt('ticks', 120);
const cfgs = String(opt('cfg', 'A,E')).split(','), flagsList = String(opt('flags', ',eng=lc31')).split(',');
const SNAP = !!opt('snapshots', false), STABLE = +opt('stable', 0.05), OUT = opt('out', null);
const build = await openBuild(BASE);
console.log(`HEAP RETAINED @ ${build.label} | restarts ${NR}, room transitions ${NT}, ${TICKS} ticks each${SNAP ? ' | snapshots' : ''}`);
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
    const c = cls(i); let r = byClass.get(c); if (!r) byClass.set(c, r = { count: 0, self: 0, retainedTop: 0 });
    r.count++; r.self += nodes[i * NF + nS];
    // retained size counted once per class: only instances not dominated by another instance of the same class
    let d = idom[i], nested = false; for (let h = 0; h < 6 && d > 0; h++, d = idom[d]) if (cls(d) === c) { nested = true; break; }
    if (!nested) r.retainedTop += retained[i];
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
  const survivors = (afterId) => {
    const g = new Map();
    for (let i = 0; i < N; i++) {
      if (post[i] < 0 || nodes[i * NF + nI] <= afterId) continue;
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
  const heap = async () => { for (let k = 0; k < 3; k++) await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576; };
  const series = { restart: [], room: [] }, snaps = {};
  await run(page, { kind: 'fire', ticks: TICKS, render: true, state: false });
  series.restart.push(await heap());
  for (let k = 1; k <= NR; k++) {
    await page.evaluate(() => { const g = window.__G; g.scene.stop('HUD'); g.scene.stop('Game'); g.scene.start('Game', { mode: 'endless', seed: 4242 }); for (let i = 0; i < 600 && !(g.scene.getScene('Game')?.roomSpec && g.scene.getScene('Game')?.player); i++) window.__step(); });
    await run(page, { kind: 'fire', ticks: TICKS, render: true, state: false });
    series.restart.push(await heap());
    if (SNAP && (k === 2 || k === NR)) snaps[k] = analyse(await snapshot(cdp));
  }
  const rooms = [];
  for (let k = 1; k <= NT; k++) {
    const room = await page.evaluate(() => { const gs = window.__G.scene.getScene('Game'); gs._transitionToNext(); for (let i = 0; i < 60; i++) window.__step(); return gs.roomSpec?.id; });
    rooms.push(room);
    await run(page, { kind: 'fire', ticks: TICKS, render: true, state: false });
    series.room.push(await heap());
    // room snapshots: once every arena has been visited (transition 4), and after the last transition
    if (SNAP && NT > 4 && (k === 4 || k === NT)) snaps['room' + k] = analyse(await snapshot(cdp));
  }
  const errs = page.__errs; await ctx.close();
  return { series, snaps, rooms, errs };
}
const slope = (ys, from = 1) => { const xs = ys.map((_, i) => i).slice(from), y = ys.slice(from); const n = xs.length; if (n < 2) return null; const mx = xs.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n; let nu = 0, de = 0; for (let i = 0; i < n; i++) { nu += (xs[i] - mx) * (y[i] - my); de += (xs[i] - mx) ** 2; } return nu / de; };
const half = (ys) => slope(ys.slice(Math.floor(ys.length / 2)), 0);

function diff(cell, what, a, b, per, label) {
  const rows = [];
  for (const [k, vb] of b.byClass) { const va = a.byClass.get(k) || { count: 0, self: 0, retainedTop: 0 }; rows.push({ cls: k, dCount: (vb.count - va.count) / per, dSelfKB: (vb.self - va.self) / 1024 / per, dRetKB: (vb.retainedTop - va.retainedTop) / 1024 / per }); }
  rows.sort((x, y) => y.dSelfKB - x.dSelfKB);
  console.log(`   snapshots after ${label}: ${a.nodes} → ${b.nodes} nodes, retained ${(a.totalRetained / 1048576).toFixed(2)} → ${(b.totalRetained / 1048576).toFixed(2)} MB`);
  console.log(`   top classes by self-size growth per ${what} (count / self KB / top-level retained KB):`);
  for (const x of rows.slice(0, 14)) console.log(`     ${x.cls.padEnd(46).slice(0, 46)} ${x.dCount.toFixed(1).padStart(8)} ${x.dSelfKB.toFixed(1).padStart(8)} ${x.dRetKB.toFixed(1).padStart(9)}`);
  const key = what === 'restart' ? '' : 'Room';
  cell['classGrowth' + key] = rows.slice(0, 40);
  const chains = cell['chains' + key] = {};
  for (const x of rows.filter((y) => y.dCount >= 0.9 && !y.cls.startsWith('(')).slice(0, 5)) {
    const i = b.newest(x.cls); if (i < 0) continue;
    chains[x.cls] = b.chain(i);
    console.log(`   newest ${x.cls}: ${chains[x.cls].slice(0, 10).join('  ')}`);
  }
  // what holds what was born between the two snapshots and survived
  const sv = b.survivors(a.maxId);
  const tot = sv.reduce((t, x) => t + x.selfKB, 0);
  cell['survivors' + key] = { totalKB: tot / per, groups: sv.slice(0, 30).map((x) => ({ ...x, selfKB: x.selfKB / per, count: x.count / per })) };
  console.log(`   born after the first snapshot and still alive: ${(tot / per).toFixed(1)} KB per ${what}; by owner (count / self KB per ${what} / distinct owners):`);
  for (const x of sv.slice(0, 14)) console.log(`     ${x.key.padEnd(58).slice(0, 58)} ${(x.count / per).toFixed(1).padStart(8)} ${(x.selfKB / per).toFixed(1).padStart(8)} ${String(x.owners).padStart(6)}`);
}

const report = { build: build.identity, args: { NR, NT, TICKS }, cells: [] };
for (const c of cfgs) for (const flag of flagsList) {
  const r = await arm(c, flag);
  const sR = slope(r.series.restart, 2), sT = slope(r.series.room, 1), hR = half(r.series.restart), hT = half(r.series.room);
  const cell = { cfg: c, flag: flag || '(off)', restartMB: r.series.restart.map((x) => +x.toFixed(3)), roomMB: r.series.room.map((x) => +x.toFixed(3)), rooms: r.rooms, slopeRestart: sR, slopeRoom: sT, secondHalfRestart: hR, secondHalfRoom: hT, errs: r.errs.length };
  console.log(`\n${c} ${cell.flag}: restarts ${cell.restartMB.join(' ')} MB | slope ${sR?.toFixed(3)} MB/restart (2nd half ${hR?.toFixed(3)}: ${hR != null && hR < STABLE ? 'stabilises' : 'still growing'})`);
  console.log(`   room transitions (${r.rooms.join(' → ')}): ${cell.roomMB.join(' ')} MB | slope ${sT?.toFixed(3)} MB/transition (2nd half ${hT?.toFixed(3)}: ${hT != null && hT < STABLE ? 'stabilises' : 'still growing'}) | page errors ${cell.errs}`);
  if (SNAP && r.snaps[2] && r.snaps[NR]) diff(cell, 'restart', r.snaps[2], r.snaps[NR], NR - 2, `restart 2 → ${NR}`);
  if (SNAP && r.snaps.room4 && r.snaps['room' + NT]) diff(cell, 'room', r.snaps.room4, r.snaps['room' + NT], NT - 4, `room transition 4 → ${NT}`);
  report.cells.push(cell);
}
if (OUT) writeJSON(OUT, report);
await browser.close();
