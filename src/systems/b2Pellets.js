// B2-R7 — SUPER PELLET LIFECYCLE DIAGNOSTIC (`&b2pd=1` records; `&b2pd=2` also draws the overlay).
// DEBUG ONLY. HUMAN-authorized investigation (2026-11-30): on a handset the HUMAN saw Super shells
// "disappear after hitting enemy", a "half complete semi arc" after a Super into a crowd, shells that
// "point somewhere else", and one that "ricocheted like started moving different direction".
//
// What it records (it READS game state; it never writes it, and it draws no `Math.random`):
//   CAST     id, tick, requested and spawned pellet counts, tap / hold, the hold's locks, the
//            fan's centre heading, the player's centre and the real muzzle, the time scale
//   PELLET   id `cast.k`, pool slot and `_gen`, fan slot and slot angle, launch angle (a lock's
//            directed angle or the slot's), the lock it was aimed at (with the perpendicular miss
//            of that line from the lock's centre and the contact threshold), speed, damage, range,
//            pierce, owner, texture, scale, rotation, body
//   PER TICK position, velocity, rotation, active, visible, alpha, body enabled, homing, pierce,
//            distance travelled; the worst heading / speed / rotation error against the launch; how
//            many ticks it was hidden, body-less, or under an enemy sprite (depth)
//   CONTACT  enemy id and type, hp before / after, died, damage, the Bulwark field's frontal side,
//            the pellet's state just before and after the sweep that hit
//   END      one reason: `range` (Bullet.preUpdate), `wall` (handleBulletWallHits), `vader-absorb`
//            (the DEFLECTION catch), `room-clear` (_clearRoomEntities), a rig's own label, or
//            `unexplained` (a kill outside every known path; the stack is kept) / `unexplained-diff`
//            (the pellet stopped being this shot without any kill: a per-tick state diff)
// Installed from systems/b2Flagship.js AFTER the targeting candidate, so its `_superBlast` wrapper is
// the outermost and it sees the hold's plan before the candidate consumes it.
import { PLAYER } from '../config.js';

const TAU = Math.PI * 2;
const wrapAng = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const deg = (r) => (r * 180) / Math.PI;
const r1 = (v) => Math.round(v * 10) / 10;

export function installB2PelletDiag(scene, api, wrap, { overlay = false } = {}) {
  const grp = scene.playerSuperBullets;
  if (!grp) return null;
  const MAX_CASTS = 200, MAX_PATH = 120;
  const casts = [], recs = [], live = new Map(), patched = new Set();
  const enemyId = new WeakMap(); let enemySeq = 0;
  const idOf = (e) => { if (!e) return null; let k = enemyId.get(e); if (!k) { k = ++enemySeq; enemyId.set(e, k); } return k; };
  const stats = { casts: 0, requested: 0, spawned: 0, contacts: 0, kills: 0, deaths: 0, ends: {}, unexplained: 0, dirErrMaxDeg: 0, speedErrMax: 0, rotErrMaxDeg: 0, hiddenTicks: 0, bodyOffTicks: 0, occludedTicks: 0, liveTicks: 0 };
  let cur = null, ctx = null, rigCtx = null, absorbed = false, tick = 0, castSeq = 0, pending = null;

  // ── the cast: the outermost `_superBlast` wrapper ─────────────────────────
  wrap(scene, '_superBlast', (prev) => function (angle) {
    const p = this.player;
    const plan = api.superInput?.state?.plan ?? null;
    const n = PLAYER.superPellets, half = (n - 1) / 2, step = (PLAYER.superSpreadDeg * Math.PI) / 180 / Math.max(1, n - 1);
    const locks = plan ? plan.locks.filter((e) => e && e.active && e.alive) : [];
    const c = {
      id: ++castSeq, tick, angle, requested: n, spawned: 0, reported: null,
      input: plan ? (locks.length ? 'hold-locks' : 'hold') : 'tap',
      locks: locks.map((e) => ({ id: idOf(e), type: e.enemyType ?? (e === scene.boss ? 'vader' : '?'), x: r1(e.x), y: r1(e.y), r: e.cfg?.radius ?? 22, bearing: p ? Math.atan2(e.y - p.y, e.x - p.x) : null, e })),
      center: p ? { x: r1(p.x), y: r1(p.y) } : null,
      muzzle: p ? { x: r1(p.x + Math.cos(angle) * (PLAYER.radius + 14)), y: r1(p.y + Math.sin(angle) * (PLAYER.radius + 14)) } : null,
      timeScale: scene.time?.timeScale ?? 1, physicsPaused: !!scene.physics?.world?.isPaused,
      slots: Array.from({ length: n }, (_, i) => angle + (i - half) * step), k: 0, pellets: [],
    };
    cur = c; casts.push(c); if (casts.length > MAX_CASTS) casts.shift();
    stats.casts++; stats.requested += n;
    try { return prev.call(this, angle); } finally {
      // B2-R8 `&b2tb=1`: what the bounded launch actually served (the plan above holds every remembered lock)
      const L = api.superInput?.state?.launch;
      if (L && plan && L.heading === angle) { c.actionable = L.actionable.map(idOf); c.remembered = L.remembered.map(idOf); api.superInput.state.launch = null; }
      cur = null;
    }
  });
  const onBlastEv = (count) => { const c = casts[casts.length - 1]; if (c && c.reported == null && c.tick === tick) c.reported = count; };
  scene.events.on('player-super-blast', onBlastEv);

  // ── each pellet: the group's own fire (the candidate's per-cast re-aim calls through this) ──
  const fire0 = grp.fire;
  const myFire = function (x, y, a, speed, dmg, range, opts = {}) {
    const b = fire0.call(this, x, y, a, speed, dmg, range, opts);
    if (cur) {
      const c = cur, k = c.k++, slotAng = c.slots[k] ?? a, directed = Math.abs(wrapAng(a - slotAng)) > 1e-9;
      if (!b) { c.pellets.push({ k, failed: true }); return b; }
      c.spawned++; stats.spawned++;
      // the lock this pellet was aimed at: the candidate aims a directed pellet along the bearing
      // from the hero's CENTRE to the lock; the pellet leaves from the MUZZLE (Hypothesis D)
      let lock = null;
      if (directed) for (const L of c.locks) if (L.bearing != null && Math.abs(wrapAng(L.bearing - a)) < 1e-9) { lock = L; break; }
      const thr = b.body ? b.body.width / 2 : 14;
      let lockGeom = null;
      if (lock) {
        const dx = lock.x - x, dy = lock.y - y, along = dx * Math.cos(a) + dy * Math.sin(a), perp = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a));
        lockGeom = { perp: r1(perp), along: r1(along), threshold: r1(thr + lock.r - 2), clears: perp < thr + lock.r - 2 };
      }
      const rec = {
        id: `${c.id}.${k}`, cast: c.id, k, slot: grp.getChildren().indexOf(b), gen: b._gen, input: c.input,
        slotAngDeg: r1(deg(slotAng)), angDeg: r1(deg(a)), ang: a, directed, lock: lock ? { id: lock.id, type: lock.type } : null, lockGeom,
        from: { x: r1(x), y: r1(y) }, speed, dmg, range, piercing: !!opts.piercing, owner: opts.owner ?? null,
        tex: b.texture?.key ?? null, rot0Deg: r1(deg(b.rotation)), bodyW: b.body?.width ?? null,
        path: [], contacts: [], end: null, worst: { dirDeg: 0, speed: 0, rotDeg: 0 }, hidden: 0, bodyOff: 0, occluded: 0, alphaMin: 1, ticks: 0, scale: null,
        hitLock: false,
      };
      if (!patched.has(b)) {
        const proto = Object.getPrototypeOf(b), myKill = function (...ka) { onKill(this); return proto.kill.apply(this, ka); };
        b.kill = myKill; b.__b2pdKill = myKill; patched.add(b);
      }
      live.set(b, rec); recs.push(rec); c.pellets.push({ k, id: rec.id });
    }
    return b;
  };
  grp.fire = myFire;

  // ── terminations: every kill of a tracked pellet, with the path it came through ──
  function end(rec, b, reason, detail) {
    if (rec.end) return;
    rec.end = { tick, reason, x: r1(b.x), y: r1(b.y), traveled: r1(b.traveled ?? 0), range: b.range, ...(detail ? { detail } : {}) };
    stats.ends[reason] = (stats.ends[reason] || 0) + 1;
    if (reason.startsWith('unexplained')) stats.unexplained++;
    live.delete(b);
  }
  function onKill(b) {
    const rec = live.get(b);
    if (!rec || !b.active || b._gen !== rec.gen) return;
    let reason = rigCtx || ctx;
    if (ctx === 'enemy-sweep') reason = absorbed ? 'vader-absorb' : 'unexplained';
    if (!reason) reason = (b.traveled ?? 0) >= b.range ? 'range' : 'unexplained';
    absorbed = false;
    end(rec, b, reason, reason === 'unexplained' ? String(new Error().stack || '').split('\n').slice(2, 7).join(' | ') : null);
  }
  const onAbsorb = () => { absorbed = true; };
  scene.events.on('boss-absorbed', onAbsorb);
  wrap(scene, 'handleBulletWallHits', (prev) => function (group, ...a) {
    if (group !== grp) return prev.call(this, group, ...a);
    const was = ctx; ctx = 'wall';
    try { return prev.call(this, group, ...a); } finally { ctx = was; }
  });
  wrap(scene, '_clearRoomEntities', (prev) => function (...a) {
    const was = ctx; ctx = 'room-clear';
    try { return prev.apply(this, a); } finally { ctx = was; }
  });

  // ── contacts: the Super sweep, with the pellet / enemy pair taken from the overlap test ──
  const velOf = (b) => ({ vx: r1(b.body?.velocity?.x ?? 0), vy: r1(b.body?.velocity?.y ?? 0), active: !!b.active, visible: !!b.visible });
  const onEnemyHit = (e, amount) => {
    if (!pending) return;
    for (let i = pending.length - 1; i >= 0; i--) if (pending[i].e === e && pending[i].dmg == null) { pending[i].dmg = amount; break; }
  };
  scene.events.on('enemy-hit', onEnemyHit);
  wrap(scene, 'handleBulletEnemyHits', (prev) => function (group, ...a) {
    if (group !== grp) return prev.call(this, group, ...a);
    const co = this.circleOverlap, own = Object.prototype.hasOwnProperty.call(this, 'circleOverlap'), self = this, was = ctx;
    pending = [];
    this.circleOverlap = function (b, e) {
      const hit = co.call(self, b, e);
      if (hit) {
        const rec = live.get(b);
        if (rec && b._gen === rec.gen) {
          const fa = Math.atan2(b.body.velocity.y, b.body.velocity.x);
          pending.push({ rec, b, e, hpBefore: e.hp, aliveBefore: !!e.alive, before: velOf(b), frontal: !!(e._blocksFrontal && e.isFrontalHit?.(fa)), dmg: null });
        }
      }
      return hit;
    };
    ctx = 'enemy-sweep';
    try { return prev.call(this, group, ...a); } finally {
      if (own) this.circleOverlap = co; else delete this.circleOverlap;
      ctx = was;
      for (const q of pending) {
        const after = velOf(q.b), same = q.b._gen === q.rec.gen;
        const c = { tick, enemy: idOf(q.e), type: q.e.enemyType ?? (q.e === scene.boss ? 'vader' : '?'), hpBefore: r1(q.hpBefore ?? 0), hpAfter: r1(q.e.hp ?? 0), died: q.aliveBefore && !q.e.alive, dmg: q.dmg, frontal: q.frontal, before: q.before, after: same ? after : { gone: true }, continues: same && q.b.active };
        q.rec.contacts.push(c); stats.contacts++; if (c.died) stats.kills++;
        if (q.rec.lock && q.rec.lock.id === c.enemy) q.rec.hitLock = true;
      }
      pending = null;
    }
  });

  // ── per tick: sample every live pellet; a pellet that stopped being this shot without a kill is
  //    `unexplained-diff` ──
  function sample() {
    tick++;
    const enemies = scene.enemies?.getChildren?.() || [];
    for (const [b, rec] of live) {
      if (!b.active || b._gen !== rec.gen) { end(rec, b, 'unexplained-diff', `active ${b.active}, gen ${b._gen} vs ${rec.gen}`); continue; }
      rec.ticks++; stats.liveTicks++;
      const vx = b.body?.velocity?.x ?? 0, vy = b.body?.velocity?.y ?? 0, sp = Math.hypot(vx, vy);
      const dErr = Math.abs(deg(wrapAng(Math.atan2(vy, vx) - rec.ang))), sErr = Math.abs(sp - rec.speed) / rec.speed, rErr = Math.abs(deg(wrapAng(b.rotation - rec.ang)));
      if (dErr > rec.worst.dirDeg) rec.worst.dirDeg = dErr; if (sErr > rec.worst.speed) rec.worst.speed = sErr; if (rErr > rec.worst.rotDeg) rec.worst.rotDeg = rErr;
      if (dErr > stats.dirErrMaxDeg) stats.dirErrMaxDeg = dErr; if (sErr > stats.speedErrMax) stats.speedErrMax = sErr; if (rErr > stats.rotErrMaxDeg) stats.rotErrMaxDeg = rErr;
      if (!b.visible) { rec.hidden++; stats.hiddenTicks++; }
      if (b.body && b.body.enable === false) { rec.bodyOff++; stats.bodyOffTicks++; }
      if (b.alpha < rec.alphaMin) rec.alphaMin = b.alpha;
      if (!rec.scale) rec.scale = [b.scaleX, b.scaleY];
      // under an enemy sprite: an enemy drawn above the pellet (y-sorted depth) whose body covers it
      let occ = false;
      for (const e of enemies) { if (!e.active || !e.visible || (e.depth ?? 0) <= (b.depth ?? 0)) continue; const rr = (e.cfg?.radius ?? 22); if (Math.abs(e.x - b.x) < rr && Math.abs(e.y - b.y) < rr * 1.2) { occ = true; break; } }
      if (occ) { rec.occluded++; stats.occludedTicks++; }
      if (rec.path.length < MAX_PATH) rec.path.push([tick, r1(b.x), r1(b.y), r1(vx), r1(vy), b.visible ? 1 : 0, occ ? 1 : 0]);
    }
    if (overlay) draw();
  }
  scene.events.on('postupdate', sample);

  // ── the overlay (`&b2pd=2` only): ids, launch bearings, paths, contacts, termination reasons ──
  // THE OVERLAY MUST NOT DRAW GAMEPLAY RANDOMNESS. A Phaser Text makes its canvas texture under a UUID
  // key, and Phaser's UUID draws `Math.random` 31 times: the overlay's 41 labels drew 1,271 values from
  // the stream the AI rolls from, and a seeded fight diverged (measured: at tick 51 when built at
  // install, at the first blast when built lazily). So the labels are built under a private stream,
  // and only when there is something to show (the first cast).
  let g = null, labels = [], hud = null, built = false;
  const priv = (() => { let s = 0x2b7d0001; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
  const COL = { slot: 0x7fe0ff, directed: 0xc58cff, path: 0xffffff, contact: 0xffb040, end: { range: 0x9aa4b0, wall: 0xd8d8d8, 'vader-absorb': 0x80ff80, 'room-clear': 0x6060ff, unexplained: 0xff2020, 'unexplained-diff': 0xff2020 } };
  const LETTER = { range: 'R', wall: 'W', 'vader-absorb': 'V', 'room-clear': 'C', unexplained: '?', 'unexplained-diff': '?!' };
  function build() {
    built = true;
    const mr = Math.random; Math.random = priv;
    try { buildObjects(); } finally { Math.random = mr; }
  }
  function buildObjects() {
    g = scene.add.graphics().setDepth(9600);
    for (let i = 0; i < 40; i++) labels.push(scene.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '13px', color: '#ffffff', stroke: '#000000', strokeThickness: 3 }).setDepth(9601).setVisible(false));
    hud = scene.add.text(8, 92, '', { fontFamily: 'monospace', fontSize: '13px', color: '#ffffff', stroke: '#000000', strokeThickness: 3, backgroundColor: '#00000088' }).setScrollFactor(0).setDepth(9602);
  }
  function draw() {
    if (!built) { if (!casts.length) return; build(); }
    g.clear(); let li = 0;
    const recent = recs.filter((r) => !r.end || tick - r.end.tick < 90).slice(-25);
    for (const r of recent) {
      const col = r.directed ? COL.directed : COL.slot;
      g.lineStyle(1, col, 0.8); g.lineBetween(r.from.x, r.from.y, r.from.x + Math.cos(r.ang) * r.range, r.from.y + Math.sin(r.ang) * r.range);
      if (r.path.length > 1) { g.lineStyle(2, COL.path, 0.9); g.beginPath(); g.moveTo(r.from.x, r.from.y); for (const q of r.path) g.lineTo(q[1], q[2]); g.strokePath(); }
      for (const c of r.contacts) { const q = r.path.find((s) => s[0] === c.tick) || r.path[r.path.length - 1]; if (q) { g.lineStyle(2, COL.contact, 1); g.lineBetween(q[1] - 5, q[2] - 5, q[1] + 5, q[2] + 5); g.lineBetween(q[1] - 5, q[2] + 5, q[1] + 5, q[2] - 5); } }
      const last = r.end ? r.end : r.path.length ? { x: r.path[r.path.length - 1][1], y: r.path[r.path.length - 1][2] } : r.from;
      if (r.end) { g.lineStyle(2, COL.end[r.end.reason] ?? 0xff2020, 1); g.strokeRect(last.x - 7, last.y - 7, 14, 14); }
      const t = labels[li++]; if (t) t.setPosition(last.x + 9, last.y - 18).setText(`${r.id}${r.directed ? '*' : ''}${r.end ? ' ' + (LETTER[r.end.reason] ?? r.end.reason) : ''}${r.contacts.length ? ' x' + r.contacts.length : ''}`).setVisible(true);
    }
    for (; li < labels.length; li++) labels[li].setVisible(false);
    const c = casts[casts.length - 1];
    if (c) {
      const ps = recs.filter((r) => r.cast === c.id), alive = ps.filter((r) => !r.end).length, ends = {};
      for (const r of ps) if (r.end) ends[r.end.reason] = (ends[r.end.reason] || 0) + 1;
      hud.setText(`b2pd cast ${c.id} ${c.input}${c.locks.length ? `(${c.locks.length})` : ''}: ${c.spawned}/${c.requested} spawned, ${alive} alive, ends ${Object.entries(ends).map(([k, v]) => `${LETTER[k] ?? k}${v}`).join(' ') || '-'} | all: ${stats.contacts} contacts, ${stats.unexplained} unexplained`);
    }
  }

  const strip = (r) => { const { ang, ...rest } = r; return rest; };
  const out = {
    stats, casts, recs, live,
    /** a rig's own termination label for kills it causes itself (e.g. a staging purge) */
    setContext(label) { rigCtx = label || null; },
    summary() {
      return { ...stats, castsKept: casts.length, pelletsKept: recs.length, alive: live.size,
        anomalies: recs.filter((r) => r.worst.dirDeg > 0.5 || r.worst.speed > 0.01 || r.worst.rotDeg > 0.5 || r.bodyOff > 0 || (r.end && r.end.reason.startsWith('unexplained'))).map((r) => r.id) };
    },
    export() { return JSON.parse(JSON.stringify({ casts: casts.map(({ slots, locks, ...c }) => ({ ...c, locks: locks.map(({ e, ...L }) => L), slotsDeg: slots.map((s) => r1(deg(s))) })), pellets: recs.map(strip), summary: out.summary() })); },
    destroy() {
      scene.events.off('postupdate', sample);
      scene.events.off('player-super-blast', onBlastEv);
      scene.events.off('boss-absorbed', onAbsorb);
      scene.events.off('enemy-hit', onEnemyHit);
      if (grp.fire === myFire) grp.fire = fire0;
      for (const b of patched) if (b.kill === b.__b2pdKill) { delete b.kill; delete b.__b2pdKill; }
      patched.clear(); live.clear();
      for (const o of [g, hud, ...labels]) { try { o?.destroy(); } catch (_) { /* */ } }
    },
  };
  return out;
}
