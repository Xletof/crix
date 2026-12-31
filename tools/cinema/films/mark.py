"""THE NAME, IN THE GAME'S OWN ART. The letters of the title screen (same shapes, same red) painted the way the game paints now: on its grid, five shades with one job
each, a slab like the crates: a lit upper face, a dark front, a black outline, a shadow on the deck. Drawn in cells, moved in cells, never scaled smooth, never faded:
heat is a step along the ramp. land() puts it over the picture."""
import cv2, numpy as np
from edit import ease, clamp
#        outline         rim            deep           dark           shade          HUE            light          hot            white
RAMP = np.array([(8, 6, 12), (44, 6, 18), (88, 8, 22), (138, 14, 26), (196, 22, 26), (250, 34, 30), (255, 104, 70), (255, 186, 144), (255, 248, 238)], np.float32)
SIZES = {'big': dict(h=44, t=13, v=12, w=dict(C=45, R=47, I=13, X=52), gap=4, r=11, depth=7), 'small': dict(h=36, t=10, v=10, w=dict(C=34, R=35, I=10, X=38), gap=3, r=8, depth=6)}
SS = 16

def shape(ch, z):
    """one letter as cells: drawn sixteen times too big, a cell is his if half of it is"""
    w, h, t, v, r = z['w'][ch], z['h'], z['t'], z['v'], z['r']; m = np.zeros((h * SS, w * SS), np.uint8); P = lambda L, c=1: cv2.fillPoly(m, [np.round(np.array(L) * SS).astype(np.int32)], c)
    def box(x0, y0, x1, y1, c, tl=0, tr=0, br=0, bl=0):
        L = []
        for (cx, cy, q, a0) in ((x0 + tl, y0 + tl, tl, 180), (x1 - tr, y0 + tr, tr, 270), (x1 - br, y1 - br, br, 0), (x0 + bl, y1 - bl, bl, 90)): L += [(cx + q * np.cos(np.radians(a0 + a)), cy + q * np.sin(np.radians(a0 + a))) for a in (range(0, 91, 6) if q else (0,))]
        P(L, c)
    if ch == 'C': box(0, 0, w, h, 1, tl=r, bl=r, tr=1, br=1); box(t, v, w + 2, h - v, 0, tl=2, bl=2)
    if ch == 'I': box(0, 0, w, h, 1, 1, 1, 1, 1)
    if ch == 'R':
        b = round(h * 0.66); box(0, 0, w, b, 1, tl=1, tr=r, br=r * 0.9); P([(w * 0.40, b - 3), (w * 0.40 + t * 1.45, b - 3), (w, h), (w - t * 1.5, h)]); box(0, 0, t, h, 1, tl=1, bl=1, br=1); box(t, v, w - t, b - v + 2, 0, 1, 2, 2, 1)
    if ch == 'X': d = t * 1.38; P([(0, 0), (d, 0), (w, h), (w - d, h)]); P([(w - d, 0), (w, 0), (d, h), (0, h)])
    m = cv2.resize(m.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA) >= 0.5
    if ch == 'X': m = m & m[:, ::-1] | m & m[::-1] | m[:, ::-1] & m[::-1]
    return m
def move(m, dx, dy):
    o = np.zeros_like(m); h, w = m.shape; o[max(0, dy):min(h, h + dy), max(0, dx):min(w, w + dx)] = m[max(0, -dy):min(h, h - dy), max(0, -dx):min(w, w - dx)]; return o
PAD = 3
def letter(ch, z):
    """-> shade index per cell (-1: nothing). PAD cells of air around the face, and the front below it"""
    m = shape(ch, z); h, w = m.shape; D = z['depth']; M = np.zeros((h + D + 2 * PAD, w + 2 * PAD), bool); M[PAD:PAD + h, PAD:PAD + w] = m; s = np.full(M.shape, -1, np.int8); y, x = np.mgrid[:M.shape[0], :M.shape[1]]; y = y - PAD; x = x - PAD
    body = M.copy()
    for d in range(1, D + 1): q = move(M, 0, d); new = q & ~body; s[new] = 3 if d <= 1 else 2 if d < D - 1 else 1; body |= q
    s[M] = 5; low = M & (y >= round(h * 0.70)); s[low] = 4
    up1, dn1, lf1, rt1 = M & ~move(M, 0, 1), M & ~move(M, 0, -1), M & ~move(M, 1, 0), M & ~move(M, -1, 0); up2 = M & ~move(M, 0, 2) & ~up1; dn2 = M & ~move(M, 0, -2) & ~dn1
    for a, b in ((0.10, 5), (0.32, 2)): q = x + y - round(a * h); s[M & ~low & (q % 58 < b)] = 6          # light across the plate
    run = lf1 & move(lf1, 0, 1) & move(lf1, 0, -1); run |= move(run, 0, 1) | move(run, 0, -1); s[rt1 & ~up1] = 4; s[run & ~dn1] = 6; s[dn2 & ~low] = 4; s[dn2 & low] = 3; s[dn1] = 3; s[up2] = 6; s[up1] = 7
    hi = s >= 6; s[(s == 6) & ~(move(hi, 0, 1) | move(hi, 0, -1) | move(hi, 1, 0) | move(hi, -1, 0))] = 4; s[(s == 5) & move(hi, 0, 1) & move(hi, 1, 0)] = 6      # no lone cells
    out = body.copy()
    for a in (-1, 0, 1):
        for b in (-1, 0, 1): out |= move(body, a, b)
    s[out & ~body] = 0; return s
def cells(E): c = 8 * E.S; return E.H // c, E.W // c, c
class Mark:
    """hits: the frame each letter comes down. The last one shakes the whole name"""
    def __init__(s, E, at, n, y, hits, size=None, out=0, big=1.0):
        s.E, s.at, s.n, s.hits, s.out, s.big = E, at, n, [h - at for h in hits], out, big; s.h, s.w, s.c = cells(E); z = s.z = SIZES[size or E.pick('big', 'small')]; s.B = s.hits[-1] + 2
        total = sum(z['w'].values()) + 3 * z['gap']; x = (s.w - total) // 2; s.top = round(y * s.h) - (z['h'] + z['depth']) // 2; s.L = []
        for i, ch in enumerate('CRIX'): q = letter(ch, z); s.L.append((q, x - PAD, s.top - PAD, i)); x += z['w'][ch] + z['gap']
        s.cx, s.cy = s.w / 2, s.top + (z['h'] + z['depth']) / 2; R = np.random.default_rng(150); s.gx, s.gy = np.meshgrid(np.arange(s.w), np.arange(s.h)); s.hash = R.random((s.h, s.w)); s.sparks = []; s.embers = []
        for i, (q, x0, y0, _) in enumerate(s.L):
            cx, cy = x0 + q.shape[1] / 2, y0 + q.shape[0] / 2
            for _ in range(14): a = R.uniform(0, 2 * np.pi); d = np.array([np.cos(a), np.sin(a)]); s.sparks.append((s.hits[i] + 2, cx + d[0] * q.shape[1] * 0.45, cy + d[1] * q.shape[0] * 0.45, *(d * R.uniform(1.2, 3.6)), int(R.integers(12, 26))))
        for _ in range(90): a = R.uniform(0, 2 * np.pi); d = np.array([np.cos(a), np.sin(a) * 0.8]); s.sparks.append((s.B, s.cx + np.cos(a) * total * 0.46, s.cy + np.sin(a) * z['h'] * 0.6, *(d * R.uniform(1.5, 6.5)), int(R.integers(16, 46))))
        s.rays = [(a + R.uniform(-0.09, 0.09), R.uniform(0.7, 1.3), int(R.integers(1, 3))) for a in np.linspace(0, 2 * np.pi, 34, endpoint=False)]
        for _ in range(40): s.embers.append((s.B + int(R.integers(4, max(6, n - s.B))), s.cx + R.uniform(-0.55, 0.55) * total, s.cy + R.uniform(-0.1, 0.75) * z['h'], R.uniform(0.10, 0.28), R.uniform(0, 6.3), int(R.integers(40, 90))))
    def put(s, m, i, a=1.0): s.rgb[m] = s.rgb[m] * (1 - a) + RAMP[i] * a; s.a[m] = s.a[m] * (1 - a) + a
    def dot(s, x, y, i, k=1):
        x, y = int(round(x)), int(round(y))
        if x < 0 or y < 0 or x + k > s.w or y + k > s.h: return
        s.rgb[y:y + k, x:x + k] = RAMP[i]; s.a[y:y + k, x:x + k] = 1
    def ring(s, t, life, far, thick, cx, cy, near=6):
        if not 0 <= t < life: return
        p = t / life; r = near + (far - near) * ease['out'](p); d = np.hypot(s.gx - cx, (s.gy - cy)); w = max(1, thick * (1 - p)); m = (d < r) & (d >= r - w)
        if p > 0.45: m &= s.hash > (p - 0.45) * 1.7
        s.put(m, [8, 8, 6, 5, 4, 3][min(5, int(p * 6))]); q = (d < r - w) & (d >= r - 2.6 * w) & (p < 0.7); s.put(q, 4 if p < 0.35 else 2, 0.45)
    def __call__(s, cv, k, F):
        s.rgb = np.zeros((s.h, s.w, 3), np.float32); s.a = np.zeros((s.h, s.w), np.float32); T = k - s.B
        heat = lambda t, st: next((v for lim, v in zip(st, (5, 4, 3, 2, 1)) if t < lim), 0) if t >= 0 else 0
        idx = np.full((s.h, s.w), -1, np.int8); H = heat(T, (4, 9, 16, 26, 40)); wide = (3, 5, 4, 3, 2, 2, 1, 1, 0)[min(8, T)] if T >= 0 else 0; kick = (3, 3, 2, 1, 0, -1, -1, 0, 0)[min(8, T)] if T >= 0 else 0
        for q, x0, y0, i in s.L:
            t = k - s.hits[i]
            if t < 0: continue
            q = q.copy(); g = max(H, 5 if t < 5 else heat(t - 2, (3, 6, 11, 18, 28)))
            q[q > 0] = np.minimum(8, q[q > 0] + g); dy = kick if T >= 0 else (2, 2, 1, 0)[min(3, t - 2)] if t >= 2 else 0; dx = [-2, -1, 1, 2][i] * wide // 2
            if T < 0: dy += sum((1 if 2 <= k - h < 4 else 0) for j, h in enumerate(s.hits) if j > i)
            if t < 2: f = (2.1, 1.4)[t]; hh, ww = q.shape; q = cv2.resize(q, (round(ww * f), round(hh * f)), interpolation=cv2.INTER_NEAREST); x0 -= round(ww * (f - 1) / 2); y0 -= round(hh * (f - 1) / 2)
            X, Y = x0 + dx, y0 + dy; a0, b0 = max(0, -X), max(0, -Y); q = q[b0:s.h - Y, a0:s.w - X]; r = idx[Y + b0:Y + b0 + q.shape[0], X + a0:X + a0 + q.shape[1]]; r[q >= 0] = q[q >= 0]
        body = idx >= 0
        if not body.any(): return
        # on the deck: its light, its shadow, the wave
        d = cv2.distanceTransform((~body).astype(np.uint8), cv2.DIST_L2, 5); e = 1 + (1.3 * clamp(1 - T / 30) if T >= 0 else 0)
        for rad, al in ((17, 0.07), (11, 0.10), (6, 0.14), (3, 0.18)): m = d < rad * e; s.put(m, 3 if e < 1.5 else 5, min(0.5, al * (1 + 0.8 * (e - 1))))
        for i, h in enumerate(s.hits[:-1]): q = s.L[i]; s.ring(k - h - 2, 14, 40, 4, q[1] + q[0].shape[1] / 2, q[2] + q[0].shape[0] / 2, 22) if h != s.hits[-1] else None
        s.ring(T, 34, 170 * s.big, 11, s.cx, s.cy, 34); s.ring(T - 6, 30, 120 * s.big, 5, s.cx, s.cy, 34)
        if 0 <= T < 13:
            for a, v, w in s.rays:
                r1 = (30 + 150 * ease['out'](clamp((T + 1) / 11))) * v; r0 = max(20, r1 - 46 * (1 - T / 13)); n = np.arange(r0, r1, 0.6); x = np.round(s.cx + np.cos(a) * n * 1.15).astype(int); y = np.round(s.cy + np.sin(a) * n * 0.8).astype(int)
                for b in range(w): ok = (x + b >= 0) & (x + b < s.w) & (y >= 0) & (y < s.h); s.rgb[y[ok], x[ok] + b] = RAMP[8 if T < 4 else 7 if T < 8 else 5]; s.a[y[ok], x[ok] + b] = 1
        for b, x, y, v, ph, life in s.embers:
            t = k - b
            if 0 <= t < life: s.dot(x + 1.6 * np.sin(ph + t * 0.06), y - v * t * 1.6, 7 if t < 6 else 6 if t < life * 0.4 else 5 if t < life * 0.7 else 3)
        m = move(body, 3, 5) & ~body; s.put(m, 0, 0.55)
        # the glint
        g = (k - s.B - 66) % 156 if k > s.B + 66 else -1
        if 0 <= g < 75: u = s.gx + s.gy - (s.L[0][1] + s.top) - g * 4; m = body & (idx >= 3); idx[m & (u >= 0) & (u < 7)] = np.minimum(8, idx[m & (u >= 0) & (u < 7)] + 2); idx[m & (u >= 10) & (u < 12)] = np.minimum(8, idx[m & (u >= 10) & (u < 12)] + 1)
        s.rgb[body] = RAMP[idx[body]]; s.a[body] = 1
        for b, x, y, vx, vy, life in s.sparks:
            t = k - b
            if 0 <= t < life: u = 9 * (1 - np.exp(-t / 9)); p = t / life; s.dot(x + vx * u, y + vy * u + 0.012 * t * t, [8, 8, 7, 6, 5, 3][int(p * 6)], 2 if p < 0.45 else 1)
        left = s.n - k
        if s.out and left <= s.out: gone = s.hash > left / (s.out + 1); s.a[gone] = 0; s.rgb[gone] = 0
        c = s.c; q = np.where(s.a > 0)
        if not len(q[0]): return
        y0, y1, x0, x1 = q[0].min(), q[0].max() + 1, q[1].min(), q[1].max() + 1; a = np.repeat(np.repeat(s.a[y0:y1, x0:x1], c, 0), c, 1)[:, :, None]; col = np.repeat(np.repeat(s.rgb[y0:y1, x0:x1], c, 0), c, 1); r = cv[y0 * c:y1 * c, x0 * c:x1 * c]; r[:] = np.clip(r * (1 - a) + col, 0, 255).astype(np.uint8)
def land(E, at, n, y, hits, tag, tag_y, out=0, size=None, big=1.0):
    """the name from frame at for n frames; its line from frame tag"""
    M = Mark(E, at, n, y, hits, size, out, big); E.over(at, n, M, 6); E.marks['boom'] = hits[-1]; E.marks['breath'] = 2 if 0 < hits[-1] - hits[-2] < 12 else 7; E.text("A BOUNTY HUNTER'S TALE", tag, at + n - tag, y=tag_y, cell=E.pick(7, 6), color=(144, 216, 255), how='slam', out=out and 6, z=7); return at + M.B
def whole(size):
    """the whole name, one shade index per cell"""
    z = SIZES[size]; L = [letter(c, z) for c in 'CRIX']; c = np.full((L[0].shape[0], sum(z['w'].values()) + 3 * z['gap'] + 2 * PAD), -1, np.int8); x = 0
    for ch, q in zip('CRIX', L): r = c[:, x:x + q.shape[1]]; r[q >= 0] = q[q >= 0]; x += z['w'][ch] + z['gap']
    return c
def module(path):
    """the same cells for the game's title screen (src/title/logoCells.js)"""
    from edit import word
    row = lambda r: "  '" + ''.join('.' if v < 0 else str(v) for v in r) + "',\n"; line = np.where(word("A BOUNTY HUNTER'S TALE")[0] > 0, 1, -1)
    open(path, 'w').write("// GENERATED by `python3 tools/cinema/films/mark.py --js src/title/logoCells.js`. Paint there, not here.\n// One character per cell: '.' is nothing, a digit is a step of RAMP (LINE: 1 is a lit cell).\n"
        + f"export const RAMP = {[[int(v) for v in c] for c in RAMP]};\n" + "export const NAME = [\n" + ''.join(map(row, whole('big'))) + "];\nexport const LINE = [\n" + ''.join(map(row, line)) + "];\n")
if __name__ == '__main__':
    import sys
    if sys.argv[1] == '--js': module(sys.argv[2]); sys.exit()
    rows = []
    for k in SIZES:
        z = SIZES[k]; L = [letter(c, z) for c in 'CRIX']; H = max(q.shape[0] for q in L); W = sum(z['w'].values()) + 3 * z['gap'] + 2 * PAD; c = np.full((H, W), -1, np.int8); x = 0
        for ch, q in zip('CRIX', L): r = c[:, x:x + q.shape[1]]; r[q >= 0] = q[q >= 0]; x += z['w'][ch] + z['gap']
        im = np.full((H + 8, 186, 3), (52, 60, 92), np.uint8); im[4:4 + H, 4:4 + W][c >= 0] = RAMP[c[c >= 0]]; rows.append(im); print(k, W - 2 * PAD, H)
    im = np.vstack(rows); cv2.imwrite(sys.argv[1], cv2.resize(im, None, fx=8, fy=8, interpolation=cv2.INTER_NEAREST)[:, :, ::-1])
