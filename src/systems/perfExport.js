// ── PERF DATA EXPORT — the handset end of `?perf=1|2` ────────────────────────────────────────────────────────────
//
// Engineering candidate (EFI-2), opt-in and NOT a default. Created only by installPerfRecorder, so without `?perf`
// none of this exists. Modelled on the B0 DATA flow (systems/b0Report.js), which it does not touch: B0's schema,
// storage keys and button are unchanged, and the two can run side by side (this button sits below B0's).
//
//   play → open the Pause menu (or reach Game Over / the Title) → PERF DATA → Share JSON
//   (Android cannot share a .json file: Share then offers the same JSON as a .txt; where no file can be shared,
//   Download JSON; or Copy JSON)
//
// The button shows only OUTSIDE play (Pause menu, Game Over, Title), so it can never be pressed mid-fight, and the
// panel stops its touches from reaching the game. The session report is stored on this device when the Pause menu
// opens and when the page is hidden or closed, so a reload or an app switch does not lose it, and only if the
// session recorded anything since it was last stored. One key per session (`crix-perf-v2:<id>`, newest KEEP listed
// in `crix-perf-v2-index`, the oldest dropped when storage is full), so a store writes only its own session and never
// reads or rewrites another; B0's keys are never touched. Never during play: report() and JSON.stringify run only
// then. No network: Share hands a file to the OS share sheet; nothing is sent by the page.
const PREFIX = 'crix-perf-v2:', INDEX = 'crix-perf-v2-index', KEEP = 4;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const v = (x, d = '—') => (x == null ? d : x);

function summaryHTML(rep) {
  const rows = Object.entries(rep.categories).filter(([, c]) => c.frames > 0).map(([k, c]) =>
    `<tr><td>${k}</td><td>${c.seconds}</td><td>${c.frames}</td><td>${v(c.fps)}</td><td>${v(c.frameMs.p50)}</td><td>${v(c.frameMs.p95)}</td><td>${v(c.frameMs.p99)}</td><td>${v(c.frameMs.max)}</td>`
    + `<td>${c.framesOver['33.4ms']} / ${c.framesOver['50ms']} / ${c.framesOver['100ms']}</td><td>${v(c.updateMs.p95)}</td><td>${v(c.renderMs.p95)}</td><td>${v(c.uploads.perFrame)}</td><td>${v(c.audioNodes.perSecond)}</td></tr>`).join('');
  const tags = Object.entries(rep.tags).filter(([, t]) => t.frames > 0).map(([k, t]) => `<tr><td>${k}</td><td>${t.frames}</td><td>${t.slow}</td></tr>`).join('');
  const slow = (rep.slowFrames.worst || []).slice(0, 12).map((s) =>
    `<tr><td>${s.t}</td><td>${s.cat}</td><td>${s.frameMs}</td><td>${s.work.updateMs}</td><td>${s.work.renderMs}</td><td>${s.work.inputMs}</td><td>${s.unaccountedMs}</td><td>${s.work.uploads}</td><td>${s.work.audioNodes}</td><td>${esc((s.ctx.tags || []).join(' '))}</td></tr>`).join('');
  const own = rep.recorder || {};
  const m = rep.meta, h = rep.heapMB;
  return `<h1 id="perf-title">PERF ${esc(m.build || '')}</h1>
  <p class="perf-meta">${esc(m.flags || '')}</p>
  <p class="perf-meta">session ${esc(rep.session.id)} · ${rep.session.seconds}s · runs started ${rep.session.starts} · room changes ${rep.session.roomChanges} · hidden intervals excluded ${rep.excluded.interrupted.intervals} (${rep.excluded.interrupted.seconds}s)</p>
  <p class="perf-meta">${esc(m.ua || '')} · dpr ${v(m.dpr)} · ${v(m.screen)} · cores ${v(m.cores)} · heap ${h.available ? `${v(h.start)} → peak ${v(h.peak)} → ${v(h.now)} MB` : 'not exposed by this browser'}</p>
  <h2>Frames by category (ms)</h2><div class="perf-tw"><table><tr><th>category</th><th>s</th><th>frames</th><th>fps</th><th>p50</th><th>p95</th><th>p99</th><th>max</th><th>&gt;33 / 50 / 100</th><th>update p95</th><th>render p95 (CPU)</th><th>uploads/f</th><th>audio nodes/s</th></tr>${rows}</table></div>
  <h2>Play-frame context</h2><div class="perf-tw"><table><tr><th>tag</th><th>frames</th><th>before a slow frame</th></tr>${tags || '<tr><td colspan="3">no play frames yet</td></tr>'}</table></div>
  <h2>Slowest frames (${rep.slowFrames.seen} over ${rep.slowFrames.thresholdMs} ms)</h2><div class="perf-tw"><table><tr><th>t s</th><th>cat</th><th>ms</th><th>update</th><th>render</th><th>input</th><th>outside</th><th>uploads</th><th>audio</th><th>tags</th></tr>${slow}</table></div>
  <p class="perf-meta">Render times are main-thread CPU, not GPU. Timer step ${v(m.timerResolutionMs)} ms. Recorder's own time ${v(own.perRecordUs)} µs per frame. Definitions travel inside the JSON.</p>`;
}

export function installPerfExport(api, game) {
  if (typeof document === 'undefined') return null;
  const ls = {
    index() { try { const a = JSON.parse(localStorage.getItem(INDEX) || '[]'); return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []; } catch (_) { return []; } },
    setIndex(a) { try { localStorage.setItem(INDEX, JSON.stringify(a)); return true; } catch (_) { return false; } },
    get(id) { try { return JSON.parse(localStorage.getItem(PREFIX + id) || 'null'); } catch (_) { return null; } },
    put(id, text) { try { localStorage.setItem(PREFIX + id, text); return true; } catch (_) { return false; } },
    drop(id) { try { localStorage.removeItem(PREFIX + id); } catch (_) { /* */ } },
  };
  let storedId = null, storedVersion = -1;
  function store() {
    const id = api.sessionId(), ver = api.version();
    if (id === storedId && ver === storedVersion) return false;          // nothing new since the last store
    let text; try { text = JSON.stringify(api.report()); } catch (_) { return false; }
    let idx = ls.index().filter((x) => x !== id);
    while (idx.length >= KEEP) ls.drop(idx.shift());                      // the oldest beyond KEEP
    let ok = ls.put(id, text);
    while (!ok && idx.length) { ls.drop(idx.shift()); ok = ls.put(id, text); }   // quota: drop the oldest and retry
    if (ok) idx.push(id);
    ls.setIndex(idx);
    if (ok) { storedId = id; storedVersion = ver; }
    return ok;
  }

  const css = document.createElement('style');
  css.textContent = `
  #perf-btn{position:fixed;top:calc(env(safe-area-inset-top,0px) + 62px);left:8px;z-index:41;display:none;
    font:700 14px/1 system-ui,sans-serif;color:#0b0d12;background:#ffd27f;border:0;border-radius:8px;padding:12px 14px;min-height:44px}
  #perf-panel{position:fixed;inset:0;z-index:42;display:none;background:#0b0d12f2;color:#e8edf2;overflow:auto;-webkit-overflow-scrolling:touch;
    touch-action:pan-x pan-y;user-select:text;-webkit-user-select:text;font:14px/1.45 system-ui,sans-serif;
    padding:calc(env(safe-area-inset-top,0px) + 12px) 12px calc(env(safe-area-inset-bottom,0px) + 24px)}
  #perf-panel h1{font-size:18px;margin:6px 0}#perf-panel h2{font-size:15px;margin:16px 0 6px;color:#ffd27f}
  #perf-panel .perf-meta{margin:4px 0;color:#c9d2db;font-size:12.5px;word-break:break-word}
  #perf-panel .perf-tw{overflow-x:auto;-webkit-overflow-scrolling:touch}
  #perf-panel table{border-collapse:collapse;font-size:12px;min-width:100%}
  #perf-panel th,#perf-panel td{border:1px solid #2a3440;padding:3px 5px;text-align:left;white-space:nowrap}
  #perf-panel th{background:#16202a;color:#ffe7b8;font-weight:600}
  #perf-bar{position:sticky;top:0;background:#0b0d12;padding:6px 0 8px;display:flex;flex-wrap:wrap;gap:8px;border-bottom:1px solid #2a3440;z-index:1}
  #perf-bar button,#perf-bar select{font:600 14px system-ui,sans-serif;min-height:44px;padding:8px 12px;border-radius:8px;border:1px solid #3a4856;background:#16202a;color:#e8edf2}
  #perf-bar button.perf-primary{background:#ffd27f;color:#0b0d12;border-color:#ffd27f}
  #perf-status{font-size:13px;color:#ffd27f;min-height:18px;margin-top:6px}`;
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.id = 'perf-btn'; btn.type = 'button'; btn.textContent = 'PERF DATA';
  const panel = document.createElement('div'); panel.id = 'perf-panel';
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'perf-title');
  document.body.append(btn, panel);
  for (const el of [btn, panel]) for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup']) el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });

  let shown = null;
  const fileName = (rep) => `crix-perf-${String(rep.meta.build || 'build').replace(/[^\w.-]+/g, '_').slice(0, 40)}-${rep.session.id}.json`;
  const status = (t) => { const el = panel.querySelector('#perf-status'); if (el) el.textContent = t; };
  function download(rep) {
    const blob = new Blob([JSON.stringify(rep)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = fileName(rep);
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    status(`Downloaded ${fileName(rep)}`);
  }
  // Android's share sheet refuses application/json files; the same JSON as text/plain (.txt) is accepted there.
  async function share(rep) {
    const text = JSON.stringify(rep);
    try {
      for (const [name, type] of [[fileName(rep), 'application/json'], [fileName(rep).replace(/\.json$/, '.json.txt'), 'text/plain']]) {
        const file = new File([text], name, { type });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: `CRIX PERF ${rep.session.id}` });
          status(type === 'text/plain' ? `Shared as ${name} (the JSON as text).` : 'Shared.'); return;
        }
      }
    } catch (err) { if (err && err.name === 'AbortError') { status('Share cancelled.'); return; } }
    download(rep); status('This browser cannot share files — downloaded instead.');
  }
  async function copy(rep) {
    const text = JSON.stringify(rep);
    try { await navigator.clipboard.writeText(text); status(`JSON copied (${Math.round(text.length / 1024)} KB).`); return; } catch (_) { /* fallback */ }
    const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0';
    panel.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (_) { /* */ }
    ta.remove(); status(ok ? 'JSON copied.' : 'Copy failed — use Share or Download.');
  }
  function sessions() {
    let live = null; try { live = api.report(); } catch (_) { /* */ }
    const out = ls.index().filter((id) => id !== live?.session?.id).map((id) => ls.get(id)).filter((r) => r?.session?.id);
    if (live) out.push(live);
    return out;
  }
  function open(id) {
    const all = sessions();
    shown = (id && all.find((r) => r.session.id === id)) || all.at(-1) || null;
    const opts = all.map((r) => `<option value="${esc(r.session.id)}"${shown && r.session.id === shown.session.id ? ' selected' : ''}>${esc(`${r.session.startedAt.slice(5, 16).replace('T', ' ')} · ${r.session.seconds}s${r === all.at(-1) ? ' · this page' : ''}`)}</option>`).join('');
    panel.innerHTML = `<div id="perf-bar">
      <button type="button" class="perf-primary" data-a="share">Share JSON</button>
      <button type="button" data-a="dl">Download JSON</button>
      <button type="button" data-a="copy">Copy JSON</button>
      <button type="button" data-a="close">Close</button>
      <select aria-label="Session" data-a="pick">${opts}</select>
      <button type="button" data-a="reset">New session</button>
      <button type="button" data-a="clear">Delete stored</button>
      <div id="perf-status" role="status" aria-live="polite" style="flex-basis:100%"></div></div>
      ${shown ? summaryHTML(shown) : '<p>No session.</p>'}`;
    panel.style.display = 'block'; panel.scrollTop = 0;
  }
  function close() { panel.style.display = 'none'; panel.innerHTML = ''; shown = null; }
  panel.addEventListener('click', (e) => {
    const a = e.target?.closest?.('[data-a]')?.dataset?.a;
    if (!a) return;
    if (a === 'close') close();
    else if (a === 'share' && shown) share(shown);
    else if (a === 'dl' && shown) download(shown);
    else if (a === 'copy' && shown) copy(shown);
    else if (a === 'reset') {
      if (confirm('Store this session on the device and start a new one?')) { store(); api.reset(); open(); status('New session started.'); }
    } else if (a === 'clear') {
      if (confirm('Delete stored PERF sessions on this device (the current one stays)? Export anything you need first.')) {
        for (const id of ls.index()) ls.drop(id);
        ls.setIndex([]); storedId = null; storedVersion = -1; open(); status('Stored sessions deleted.');
      }
    }
  });
  panel.addEventListener('change', (e) => { if (e.target?.dataset?.a === 'pick') open(e.target.value); });
  btn.addEventListener('click', () => open());

  // Visibility (a DOM timer, 4 Hz, reads scene state only). Shown in the Pause menu and when no run is going.
  // The game comes from the installer: `window.game` exists only in dev builds, and the handset plays production.
  const sm = () => game?.scene;
  const active = (k) => { try { return !!sm()?.isActive(k); } catch (_) { return false; } };
  let wasPause = false, btnShown = false;
  const showBtn = (v) => { if (v !== btnShown) { btnShown = v; btn.style.display = v ? 'block' : 'none'; } };
  // Called by the recorder when it closes a play / transition record: the button never outlives the menu by up to a
  // timer tick, where it would take a thumb's touch from the move stick (integrated review finding 4).
  const playing = () => { if (btnShown) showBtn(false); };
  setInterval(() => {
    const pause = active('Pause');
    const outside = pause || active('GameOver') || (active('Title') && !active('Game'));
    showBtn(outside && panel.style.display !== 'block');
    if (pause && !wasPause) store();      // the Pause menu opening is a quiet moment: keep a copy on the device
    wasPause = pause;
    if (!outside && panel.style.display === 'block') close();
  }, 250);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') store(); });
  window.addEventListener('pagehide', store);
  return { open, close, store, sessions, playing };
}
