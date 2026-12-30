// Z1 — A SMOOTH DRAWING, REDRAWN IN CELLS. Mines, falling shells, the Captain's field, spawn marks, shock rings: each is a
// Phaser Graphics that some part of the game clears and draws again as it likes. This walks the same list of commands the
// renderer would and lays every line, disc and polygon on the floor's 4 px grid: a line is never thinner than a cell, and a
// faded colour becomes fewer cells instead of a paler one. Same place, same size, same moment; the author stays the author.
const C = 4, TAU = Math.PI * 2, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** The commands of `g` as [kind, points, width, colour, alpha], in cells of the world. */
export function read(g) {
  const b = g.commandBuffer, out = [], cs = Math.cos(g.rotation) * g.scaleX, sn = Math.sin(g.rotation) * g.scaleX, cs2 = Math.cos(g.rotation) * g.scaleY, sn2 = Math.sin(g.rotation) * g.scaleY, big = Math.max(Math.abs(g.scaleX), Math.abs(g.scaleY));
  let M = [cs, sn, -sn2, cs2, g.x, g.y]; const stack = [];
  const at = (x, y) => [(M[0] * x + M[2] * y + M[4]) / C, (M[1] * x + M[3] * y + M[5]) / C];
  const by = (a, b2, c, d, e, f) => { M = [M[0] * a + M[2] * b2, M[1] * a + M[3] * b2, M[0] * c + M[2] * d, M[1] * c + M[3] * d, M[0] * e + M[2] * f + M[4], M[1] * e + M[3] * f + M[5]]; };
  let path = [], cur = null, fc = 0, fa = 1, lc = 0, la = 1, lw = 1;
  for (let i = 0; i < b.length; i++) {
    switch (b[i]) {
      case 0: { // ARC x y r from to anticlockwise overshoot
        const x = b[i + 1], y = b[i + 2], r = b[i + 3], a0 = b[i + 4], anti = b[i + 6]; let da = b[i + 5] - a0; i += 7;
        if (anti) { if (da < -TAU) da = -TAU; else if (da > 0) da = -TAU + (da % TAU); } else if (da > TAU) da = TAU; else if (da < 0) da = TAU + (da % TAU);
        const n = Math.max(4, Math.min(96, Math.ceil((Math.abs(da) * r * big) / 7)));
        if (!cur) path.push((cur = []));
        for (let k = 0; k <= n; k++) { const a = a0 + (da * k) / n; cur.push(at(x + Math.cos(a) * r, y + Math.sin(a) * r)); }
        break;
      }
      case 1: path = []; cur = null; break;
      case 2: if (cur?.length) cur.push(cur[0]); break;
      case 3: { const [x, y, w, h] = [b[i + 1], b[i + 2], b[i + 3], b[i + 4]]; i += 4; out.push([0, [at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)], 0, fc, fa]); break; }
      case 4: { const p = at(b[i + 1], b[i + 2]); i += 2; if (cur) cur.push(p); else path.push((cur = [p])); break; }
      case 5: path.push((cur = [at(b[i + 1], b[i + 2])])); i += 2; break;
      case 6: lw = b[i + 1]; lc = b[i + 2]; la = b[i + 3]; i += 3; break;
      case 7: fc = b[i + 1]; fa = b[i + 2]; i += 2; break;
      case 8: for (const p of path) if (p.length > 2) out.push([0, p, 0, fc, fa]); break;
      case 9: for (const p of path) if (p.length > 1) out.push([1, p, (lw * big) / C, lc, la]); break;
      case 10: out.push([0, [at(b[i + 1], b[i + 2]), at(b[i + 3], b[i + 4]), at(b[i + 5], b[i + 6])], 0, fc, fa]); i += 6; break;
      case 11: { const p = [at(b[i + 1], b[i + 2]), at(b[i + 3], b[i + 4]), at(b[i + 5], b[i + 6])]; i += 6; out.push([1, [...p, p[0]], (lw * big) / C, lc, la]); break; }
      case 14: stack.push(M.slice()); break;
      case 15: M = stack.pop() || M; break;
      case 16: by(1, 0, 0, 1, b[i + 1], b[i + 2]); i += 2; break;
      case 17: by(b[i + 1], 0, 0, b[i + 2], 0, 0); i += 2; break;
      case 18: { const a = b[i + 1]; i += 1; by(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0); break; }
      case 21: fa = b[i + 1]; fc = b[i + 5]; i += 8; break;
      case 22: lw = b[i + 1]; la = b[i + 2]; lc = b[i + 3]; i += 6; break;
      default: return out;
    }
  }
  return out;
}
/** The first line's colour, the last circle's radius, and the first circle (x, y, r0): how a ring was made. */
export function look(g) {
  let line = null, r = 0, x = null, y = 0, r0 = 0;
  const b = g.commandBuffer;
  for (let i = 0; i < b.length; i++) { const c = b[i]; if (c === 0) { r = b[i + 3]; if (x === null) { x = b[i + 1]; y = b[i + 2]; r0 = r; } i += 7; } else if (c === 6) { line = b[i + 2]; i += 3; } else if (c === 7) i += 2; else if (c === 3) i += 4; else if (c === 4 || c === 5) i += 2; }
  return { line, r, x, y, r0 };
}

/** The box of what was read, in cells: [x, y, w, h], or null when there is nothing. */
export function boxOf(list) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [, p, w] of list) { const m = w / 2 + 1; for (const [x, y] of p) { if (x - m < x0) x0 = x - m; if (x + m > x1) x1 = x + m; if (y - m < y0) y0 = y - m; if (y + m > y1) y1 = y + m; } }
  if (!(x1 >= x0)) return null;
  x0 = Math.floor(x0); y0 = Math.floor(y0);
  return [x0, y0, Math.ceil(x1) - x0 + 1, Math.ceil(y1) - y0 + 1];
}

let mark = new Int32Array(0), stamp = 0;
/** Lays `list` into `px`, rows of `W`, whose first cell is (X, Y); `alpha` is the drawing's own. */
export function lay(list, px, W, H, X, Y, alpha = 1) {
  if (mark.length < W * H) { mark = new Int32Array(W * H); stamp = 0; }
  for (const [kind, p, w, col, a0] of list) {
    let a = a0 * alpha; if (a <= 0.02) continue;
    if (kind && w < 0.6) a = Math.max(a, Math.min(0.5, a * 3));                         // dots are half a line: they are a shade stronger for it
    const id = ++stamp, R = (col >> 16) & 255, G = (col >> 8) & 255, B = col & 255;
    const put = (i, j) => {
      const x = i - X, y = j - Y; if (x < 0 || y < 0 || x >= W || y >= H) return;
      const o = y * W + x; if (mark[o] === id) return; mark[o] = id;
      const q = Math.floor(a * 4 + BAYER[((j & 3) << 2) | (i & 3)]) / 4; if (q <= 0) return;
      const v = px[o], va = (v >>> 24) / 255;
      if (q >= 1 || !va) { px[o] = ((Math.min(1, q) * 255) << 24 | B << 16 | G << 8 | R) >>> 0; return; }
      const oa = q + va * (1 - q), k = q / oa;
      px[o] = (Math.round(oa * 255) << 24 | Math.round(((v >> 16) & 255) * (1 - k) + B * k) << 16 | Math.round(((v >> 8) & 255) * (1 - k) + G * k) << 8 | Math.round((v & 255) * (1 - k) + R * k)) >>> 0;
    };
    if (kind === 0) fill(p, put); else if (w < 0.6) hair(p, put); else for (let i = 1; i < p.length; i++) line(p[i - 1], p[i], w, put);
  }
}
// a hairline is thinner than a cell: it becomes a row of dots, two on and two off, all the way along
function hair(p, put) {
  let run = 0;
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], dx = p[i][0] - ax, dy = p[i][1] - ay, L = Math.max(Math.abs(dx), Math.abs(dy)), n = Math.max(1, Math.ceil(L));
    for (let k = 0; k < n; k++) if (((run + (L * k) / n) & 3) < 2) put(Math.floor(ax + (dx * k) / n), Math.floor(ay + (dy * k) / n));
    run += L;
  }
}
function line([ax, ay], [bx, by], w, put) {
  if (w < 1.5) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)))); for (let k = 0; k <= n; k++) put(Math.floor(ax + ((bx - ax) * k) / n), Math.floor(ay + ((by - ay) * k) / n)); return; }
  const h = w / 2, x0 = Math.floor(Math.min(ax, bx) - h), x1 = Math.ceil(Math.max(ax, bx) + h), y0 = Math.floor(Math.min(ay, by) - h), y1 = Math.ceil(Math.max(ay, by) + h), dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const x = i + 0.5 - ax, y = j + 0.5 - ay, u = Math.max(0, Math.min(1, (x * dx + y * dy) / L)); if (Math.hypot(x - u * dx, y - u * dy) <= h) put(i, j); }
}
function fill(p, put) {
  let y0 = Infinity, y1 = -Infinity, cx = 0, cy = 0; for (const [x, y] of p) { if (y < y0) y0 = y; if (y > y1) y1 = y; cx += x; cy += y; }
  let any = false;
  for (let j = Math.floor(y0); j <= Math.ceil(y1); j++) {
    const y = j + 0.5, xs = [];
    for (let i = 0, k = p.length - 1; i < p.length; k = i++) { const [ax, ay] = p[k], [bx, by] = p[i]; if ((ay > y) !== (by > y)) xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay)); }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i] - 0.5); x + 0.5 <= xs[i + 1]; x++) { put(x, j); any = true; }
  }
  if (!any) put(Math.floor(cx / p.length), Math.floor(cy / p.length));      // smaller than a cell is still a cell
}
