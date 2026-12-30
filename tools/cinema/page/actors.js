// DIRECTION: what a shot may ask of the cast, the same words on every build. Nothing here changes a rule of the game: the hero is
// moved with his keys, he shoots, dashes and strikes through the game's own calls, and enemies are the game's own spawns.
import { makeThumbs } from './thumbs.js';

export function makeActors(S) {
  const g = window.game, C = window.__clock; const gs = () => S.gs, P = () => S.gs.player; const once = new Set(); let god = true; const thumbs = makeThumbs(S);
  const keyset = () => gs().keys || gs().wasd || gs().cursors || {};
  const api = {
    mod: S.dbg, once(name, fn) { if (!once.has(name)) { once.add(name); fn(); } },
    /** 'WD' and so on: the keys held this tick */
    move(s) { const K = keyset(); for (const k of 'WASD') if (K[k]) K[k].isDown = s.includes(k); },
    put(x, y, f = 0) { const p = P(); p.setVelocity?.(0, 0); p.x = x; p.y = y; p.body.reset(x, y); p.facing = f; p.aim = f; },
    aim(a) { const p = P(); p.aiming = true; p.aim = a; p.facing = a; }, lower() { P().aiming = false; }, thumbs,
    fire(a) { const p = P(); if (a != null) { p.aiming = true; p.aim = a; } if (p.keyboardFire && a == null) p.keyboardFire(); else if (p.tryFire) p.tryFire(a ?? p.aim); },
    dash() { const p = P(); if ('dashCharges' in p) p.dashCharges = Math.max(1, p.dashCharges); p.tryDash?.(); },
    /** the Super down one bearing, wherever the thumbs are */
    super(a) { const p = P(); p.superCharge = p.superMax ?? 9999; if ('superCharge' in p) p.superCharge = 9999; (p.tryFireSuper || p.fireSuper).call(p, a); },
    melee(a) { const p = P(); p.meleeCharge = 99; p.tryMeleeCombo?.(a); },
    spawn(type, x, y, more = {}) { const s = gs(); let e = null; try { e = s.spawnEnemyAt ? s.spawnEnemyAt(type, x, y) : null; } catch (err) { S.log.push(String(err)); } if (e) Object.assign(e, more); return e; },
    foes() { return (gs().enemies?.getChildren?.() || []).filter((e) => e.active && e.alive !== false); },
    near(x = P().x, y = P().y) { let b = null, bd = 1e9; for (const e of api.foes()) { const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; b = e; } } return b; },
    to(e, from = P()) { return Math.atan2(e.y - from.y, e.x - from.x); },
    kill(e, a = 0) { if (e?.alive) { e.hp = 1; e.damage(9999, a); } }, hit(e, n = 60, a = 0) { if (e?.alive) { e.hp = Math.max(e.hp, n * 4); e.damage(n, a); } },
    hurt(n, a) { const was = god; api.god(false); P().damage(n, a); api.god(was); },
    god(v) { god = v; S.dbg?.setGodMode?.(v); },
    /** Empty the room: bodies, rounds, the wave that was coming. */
    hush() {
      const s = gs(); if ('arenaActive' in s) s.arenaActive = false; if (Array.isArray(s._spawnQueue)) s._spawnQueue = []; if ('_roomModifier' in s) s._roomModifier = null; if (s.waves?.stop) s.waves.stop();
      for (const e of (s.enemies?.getChildren?.() || []).slice()) { if (s._destroyEnemyFully) s._destroyEnemyFully(e); else e.destroy(); }
      for (const n of ['playerBullets', 'playerRifleBullets', 'enemyBullets']) for (const b of (s[n]?.getChildren?.() || []).slice()) if (b.active) (b.kill ? b.kill() : b.disableBody?.(true, true));
      for (const q of s.hostileBullets || []) for (const b of q.getChildren()) if (b.active) b.kill();
    },
    quiet() { const s = gs(); s.arenaActive = false; if (Array.isArray(s._spawnQueue)) s._spawnQueue = []; },
    /** numbers, bars, names: interface that stands in the room */
    isLabel(o) { return o.type === 'Text' || o.type === 'BitmapText' || o.__bar === true; },
    barList() { const s = gs(), l = []; for (const e of [...(s.enemies?.getChildren?.() || []), s.boss]) for (const k of ['hpBar', '_armourBar']) if (e?.[k]?.active) l.push(e[k]); return l; },
    bars() { const s = gs(); for (const e of [...(s.enemies?.getChildren?.() || []), s.boss]) for (const k of ['hpBar', 'nameTag', 'label']) if (e?.[k] && !e[k].__bar) { e[k].__bar = true; e[k].__cineSeen = false; } },
    /** Another of the four rooms, by the game's own door code. */
    async room(id) { const { ROOMS } = await import(performance.getEntriesByType('resource').map((r) => r.name).find((n) => /data\/rooms\.js/.test(n))); const spec = ROOMS.find((r) => r.id === id); if (!spec) throw new Error(`no room ${id}: ${ROOMS.map((r) => r.id)}`); gs().loadRoom(spec); },
    vader(x, y, o = { encounter: 3 }) { const s = gs(); s.spawnBoss(x, y, o); const b = s.boss; b.hp = b.hpMax = Math.max(b.hpMax, 1e6); return b; },
    async nemesis(base, traits, x, y, sector = 9) { const u = performance.getEntriesByType('resource').map((r) => r.name).find((n) => /data\/nemesis\.js/.test(n)), { rollNemesis } = await import(u); return api.nem(rollNemesis(sector, { base, traits }), x, y); },
    nem(roll, x, y) { const s = gs(); s._spawnMiniBoss(roll); const e = s.enemies.getChildren().filter((q) => q._nemesis).pop(); e.body.reset(x, y); e._summonT = e._moveCd = 1e9; e.hp = e.hpMax = 1e6; return e; },
    /** the living arena: its clock, and whatever is moving in it (droids, ships, fighters) */
    life: () => window.__crixWorld?.view()?.live, lifeTo(ms) { for (let i = 0; i < 9000 && (api.life()?.t ?? 1e9) < ms; i++) S.step(); },
    movers(n = 60, ok = (o) => o.depth > 0 && o.scrollFactorX === 1) { const l = window.__crixWorld?.view()?.objs || [], was = l.map((o) => [o.x, o.y]); for (let i = 0; i < n; i++) S.step(); return l.filter((o, i) => o.visible && ok(o) && Math.hypot(o.x - was[i][0], o.y - was[i][1]) > 8); },
    /** An empty stage: no consoles to slice, no guns to pick up. */
    bare() { const s = gs(); for (const k of ['terminals', 'weaponPickups']) if (Array.isArray(s[k])) { for (const t of s[k].slice()) t.destroy(); s[k] = []; } },
    note(k, v) { (S.log ||= []).push([S.tick, k, v]); },
    seed: (n) => C.seed(n), steps(n) { for (let i = 0; i < n; i++) S.step(); },
    tick() { thumbs.tick(); api.bars(); if (god && !S.dbg?.setGodMode && P()) { const p = P(); if ('hpMax' in p) p.hp = p.hpMax; else if ('maxHp' in p) p.hp = p.maxHp; else p.hp = Math.max(p.hp || 0, 9e3); } },
  };
  S.dbg?.setGodMode?.(true); return api;
}
