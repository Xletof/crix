"""THE CUTTING ROOM. A film is a Python file that lays clips, lettering, logos and hits on one timeline (sixtieths of a second), once for
the wide picture and once for the tall one. This file draws it: every frame from the lossless masters, at 1080p or natively at 4K.
usage: python3 edit.py FILM MASTERS OUT.mp4 [--tall] [--4k] [--from=F --to=F] [--jobs=4] [--sound=X.wav] [--crf=14] [--stills=0,60,..]"""
import bisect, importlib, json, math, os, subprocess, sys
import cv2
import numpy as np
cv2.setNumThreads(1)
HERE = os.path.dirname(os.path.abspath(__file__)); FONT = {k: np.array([[int(c) for c in r] for r in v], np.uint8) for k, v in json.load(open(f'{HERE}/font.json')).items()}
INK, PALE, STEEL, RED, DARKRED, SKY, GOLD = (8, 10, 18), (238, 243, 250), (142, 158, 184), (255, 32, 32), (102, 0, 0), (144, 216, 255), (255, 208, 80)
ease = {'out': lambda t: 1 - (1 - t) ** 3, 'in': lambda t: t ** 3, 'io': lambda t: t * t * (3 - 2 * t), 'back': lambda t: 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2, 'lin': lambda t: t}
clamp = lambda v, a=0.0, b=1.0: max(a, min(b, v))

def word(s, gap=2):
    """the letters of a line as one grid of cells, and where each starts"""
    G = [FONT.get(c, FONT['?']) for c in s]; w = sum(g.shape[1] + gap for g in G) - gap; m = np.zeros((10, max(1, w)), np.uint8); X = []; x = 0
    for g in G: m[:, x:x + g.shape[1]] = g; X.append((x, g.shape[1])); x += g.shape[1] + gap
    return m, X

class Reader:
    """frames of one master in order; it may skip and wait, and goes back only by opening the file again"""
    def __init__(s, path, w, h, src):
        s.path, s.w, s.h, s.p, s.i, s.f = path, w, h, None, -1, None; s.src = src
        q = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height:format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True).stdout.split(); s.size = tuple(int(v) for v in q[0].split(',')[:2]); s.n = round(float(q[1]) * 60)
    def open(s, i):
        if s.p: s.p.kill(); s.p.wait()
        vf = [] if s.size == (s.w, s.h) else ['-vf', f'scale={s.w}:{s.h}:flags=' + ('neighbor' if s.size[0] < s.w else 'area')]
        s.p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-ss', f'{max(0, i - 0.5) / 60:.6f}', '-i', s.path, *vf, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, bufsize=s.w * s.h * 3); s.i = i - 1
    def get(s, i):
        i = min(max(0, i), s.n - 1)
        if s.p is None or i < s.i or i > s.i + 150: s.open(i)
        while s.i < i:
            b = s.p.stdout.read(s.w * s.h * 3); s.i += 1
            if len(b) < s.w * s.h * 3: break
            s.f = np.frombuffer(b, np.uint8).reshape(s.h, s.w, 3)
        return s.f

class Edit:
    def __init__(s, tall, scale, masters, assets):
        s.tall, s.S, s.M, s.A = tall, scale, masters, assets; s.w, s.h = (1080, 1920) if tall else (1920, 1080); s.W, s.H = s.w * scale, s.h * scale
        s.base, s.top, s.fx, s.now, s.marks, s._img = [], [], [], 0, {}, {}
    # ── the timeline ──
    def shot(s, take, n, src=0, speed=1.0, name=None, wipe=None, wn=12, flip=False, **k):
        """n frames of a take from its frame src. wipe: how it takes over from the picture before it."""
        c = dict(take=take, at=s.now, n=int(n), src=src, speed=speed, wipe=wipe, wn=wn, flip=flip, **k); s.base.append(c); s.marks[name or f"{take}@{s.now}"] = s.now; s.now += int(n); return c['at']
    def flat(s, n, color=(0, 0, 0), name=None, **k):
        c = dict(color=color, at=s.now, n=int(n), wipe=k.pop('wipe', None), wn=k.pop('wn', 12), **k); s.base.append(c); s.marks[name or f'flat@{s.now}'] = s.now; s.now += int(n); return c['at']
    def pick(s, wide, tall): return tall if s.tall else wide
    def over(s, at, n, fn, z=0): s.top.append((z, len(s.top), int(at), int(n), fn))
    def text(s, t, at, n, x=0.5, y=0.75, cell=None, color=PALE, how='rise', out=4, align='mid', edge=True, z=5, per=1.2, gap=2, wrap=None, lead=5, alpha=1.0):
        """x, y: the middle of the line, as parts of the picture (or cells when align is 'left'/'right': then x is that edge). how: rise | cut | type | slam | stamp"""
        cell = cell or s.pick(6, 6); L = t if isinstance(t, list) else [t]
        if wrap: L = [q for p in L for q in s.wrap(p, wrap, cell, gap)]
        hh = (len(L) * 10 + (len(L) - 1) * lead) * cell; y0 = y * s.h - hh / 2; done = 0
        for i, l in enumerate(L):
            m, X = word(l, gap); w = m.shape[1] * cell; x0 = x * s.w - (w / 2 if align == 'mid' else 0 if align == 'left' else w); k = done; done += len(l)
            s.over(at, n, Line(s, m, X, round(x0), round(y0 + i * (10 + lead) * cell), cell, color, how, out, int(n), k, per, edge, alpha), z)
        return done
    def wrap(s, t, width, cell, gap=2):
        R, cur = [], ''
        for q in t.split(' '):
            c = f'{cur} {q}'.strip()
            if cur and word(c, gap)[0].shape[1] * cell > width * s.w: R.append(cur); cur = q
            else: cur = c
        return R + [cur]
    def pic(s, name):
        if name not in s._img:
            im = cv2.imread(f'{s.A}/{name}.png', cv2.IMREAD_UNCHANGED); ys, xs = np.where(im[:, :, 3] > 8); im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; im = im[:, :, [2, 1, 0, 3]].astype(np.float32); im[:, :, :3] *= im[:, :, 3:] / 255; s._img[name] = im
        return s._img[name]
    def logo(s, name, at, n, width=0.5, x=0.5, y=0.45, pose=None, z=10, cut=None):
        """a picture with see-through edges. width: part of the picture's width. pose(k) -> dict(scale, dx, dy, alpha, white, turn). cut: (from, to) parts of its width, for one letter"""
        im = s.pic(name); s.over(at, n, Picture(s, im, width * s.W / im.shape[1], x, y, pose, cut), z)
    def rect(s, at, n, box, color, alpha=1.0, z=1, fade=0):
        def f(cv, k, F):
            x0, y0, x1, y1 = [round(v) for v in (box(k) if callable(box) else box)]; a = alpha * (1 if not fade else clamp(min(k + 1, n - k) / fade)); x0, x1, y0, y1 = max(0, x0 * s.S), min(s.W, x1 * s.S), max(0, y0 * s.S), min(s.H, y1 * s.S)
            if x1 > x0 and y1 > y0: r = cv[y0:y1, x0:x1]; r[:] = color if a >= 1 else cv2.addWeighted(r, 1 - a, np.full_like(r, color), a, 0)
        s.over(at, n, f, z)
    # ── hits on the whole picture ──
    def shake(s, at, amp=10, n=14): s.fx.append(('shake', int(at), n, amp))
    def punch(s, at, amt=0.05, n=12): s.fx.append(('punch', int(at), n, amt))
    def impact(s, at, n=2, dark=INK, light=PALE, level=70): s.fx.append(('impact', int(at), n, (dark, light, level)))
    def dim(s, at, n, amt=0.5, a=8, b=8, box=None): s.fx.append(('dim', int(at), int(n), (amt, a, b)))
    def grey(s, at, n, amt=1.0, a=6, b=6): s.fx.append(('grey', int(at), int(n), (amt, a, b)))
    def only(s, at, n, hue, rest=0.88):
        """one color is left in the clip that starts at `at`, and everything else in it goes to gray. hue: name in HUES"""
        next(c for c in s.base if c['at'] == at)['only'] = (hue, rest)
    def white(s, at, n=8, color=(255, 255, 255), amt=1.0): s.fx.append(('white', int(at), n, (color, amt)))
    # ── drawing ──
    def source(s, c, f):
        im = s.raw(c, f); im = only(im, *c['only']) if 'only' in c else im
        return im if im.shape[0] == s.H else cv2.resize(im, (s.W, s.H), interpolation=cv2.INTER_NEAREST)
    def raw(s, c, f):
        if 'color' in c:
            if '_f' not in c: c['_f'] = np.full((s.H, s.W, 3), c['color'], np.uint8)
            return c['_f']
        if c.get('phone'): return s.phone(c, f)
        if not os.path.exists(f"{s.M}/{c['take']}-{'tall' if s.tall else 'wide'}.mkv"): c['color'] = (70, 20, 70); print('missing', c['take'], file=sys.stderr); return s.raw(c, f)
        if '_r' not in c: c['_r'] = Reader(f"{s.M}/{c['take']}-{'tall' if s.tall else 'wide'}.mkv", s.w, s.h, c['src'])
        k = f - c['at']; i = c['src'] + (c['map'](k) if 'map' in c else math.floor(k * c['speed'] + 1e-6)); im = c['_r'].get(int(i)); return im[:, ::-1] if c['flip'] else im
    def phone(s, c, f):
        """a master of a whole upright screen, interface and all: held up in the wide picture, filling the tall one"""
        h = s.H if s.tall else round(s.H * 0.94); w = round(h * 9 / 16); path = f"{s.M}/{c['take']}-game.mkv"
        if '_r' not in c: c['_r'] = Reader(path, w, h, c['src'])
        im = c['_r'].get(int(c['src'] + math.floor((f - c['at']) * c['speed'])))
        if s.tall: return im
        x, y, e = (s.W - w) // 2, (s.H - h) // 2, 12 * s.S; q = im[round(h * 0.24):round(h * 0.24) + round(w * 9 / 16)]                   # behind it, the same fight, big and nearly dark
        b = cv2.resize(cv2.resize(q, (240, 135), interpolation=cv2.INTER_AREA), (s.W, s.H), interpolation=cv2.INTER_NEAREST); b = cv2.convertScaleAbs(b, alpha=0.30)
        cv2.rectangle(b, (x - e - 5 * s.S, y - e), (x + w + e + 4 * s.S, y + h + e - 1), (74, 84, 108), -1); cv2.rectangle(b, (x - e, y - e + 4 * s.S), (x + w + e - 1, y + h + e - 1 - 4 * s.S), INK, -1); b[y:y + h, x:x + w] = im; return b
    def draw(s, f):
        i = bisect.bisect_right(s._ats, f) - 1; c = s.base[i]; im = s.source(c, f).copy(); k = f - c['at']
        if c['wipe'] and k < c['wn'] and i: im = WIPES[c['wipe']](s, s.source(s.base[i - 1], f), im, (k + 1) / (c['wn'] + 1), c)
        elif i and '_r' in s.base[i - 1] and k > c['wn'] and s.base[i - 1]['_r'].p: s.base[i - 1]['_r'].p.kill(); s.base[i - 1]['_r'].p = None
        for kind, at, n, v in s.fx:
            q = f - at
            if not 0 <= q < n: continue
            if kind == 'shake':
                a = v * (1 - q / n) ** 2 * s.S; dx, dy = round(a * math.sin(q * 2.3 + at) / 2) * 2, round(a * math.cos(q * 2.9 + at * 2) / 2) * 2; im = cv2.warpAffine(im, np.float32([[1, 0, dx], [0, 1, dy]]), (s.W, s.H), flags=cv2.INTER_NEAREST, borderMode=cv2.BORDER_REFLECT_101)
            elif kind == 'punch':
                z = 1 + v * (1 - ease['out'](q / n)); im = cv2.warpAffine(im, np.float32([[z, 0, s.W / 2 * (1 - z)], [0, z, s.H / 2 * (1 - z)]]), (s.W, s.H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
            elif kind == 'impact':
                d, l, lv = v; g = im.max(axis=2) > lv; im = np.where((g if q % 2 == 0 else ~g)[:, :, None], np.array(l, np.uint8), np.array(d, np.uint8))
            elif kind == 'dim': a = v[0] * clamp(min((q + 1) / v[1], (n - q) / v[2])); im = cv2.convertScaleAbs(im, alpha=1 - a)
            elif kind == 'grey': a = v[0] * clamp(min((q + 1) / v[1], (n - q) / v[2])); g = cv2.cvtColor(cv2.cvtColor(im, cv2.COLOR_RGB2GRAY), cv2.COLOR_GRAY2RGB); im = cv2.addWeighted(im, 1 - a, g, a, 0)
            elif kind == 'white': a = v[1] * (1 - q / n) ** 1.6; im = cv2.addWeighted(im, 1 - a, np.full_like(im, v[0]), a, 0)
        for z, _, at, n, fn in s._top:
            if at <= f < at + n: r = fn(im, f - at, f); im = im if r is None else r
        return im
    def seal(s): s._ats = [c['at'] for c in s.base]; s._top = sorted(s.top, key=lambda q: q[:2]); return s

#       hue from, to (0..180, may wrap), least saturation, least brightness
HUES = {'green': (38, 88, 90, 60), 'red': (168, 8, 120, 90), 'orange': (5, 33, 95, 110), 'blue': (88, 118, 140, 110), 'purple': (120, 165, 60, 50), 'white': None, 'none': None}
def only(im, hue, rest):
    g = cv2.cvtColor(im, cv2.COLOR_RGB2GRAY); G = cv2.cvtColor(cv2.convertScaleAbs(g, alpha=rest), cv2.COLOR_GRAY2RGB)
    if hue == 'none': return G
    if hue == 'white': m = ((im.min(axis=2) > 150)).astype(np.uint8) * 255; m = cv2.dilate(m, np.ones((3, 3), np.uint8)); return np.where(m[:, :, None] > 0, im, cv2.convertScaleAbs(G, alpha=0.72))
    h, u, s1, v1 = HUES[hue]; q = cv2.cvtColor(im, cv2.COLOR_RGB2HSV); H, U, V = q[:, :, 0], q[:, :, 1], q[:, :, 2]; m = (((H >= h) & (H <= u) if h <= u else (H >= h) | (H <= u)) & (U >= s1) & (V >= v1)).astype(np.uint8)
    e = max(3, im.shape[0] // 60 | 1); near = cv2.dilate(m, np.ones((e, e), np.uint8)); m |= near & (V > 205).astype(np.uint8)                                 # the white heart of a round belongs to its color
    q[:, :, 1] = cv2.convertScaleAbs(U, alpha=1.35); return np.where(m[:, :, None] > 0, cv2.cvtColor(q, cv2.COLOR_HSV2RGB), G)

class Line:
    def __init__(s, E, m, X, x, y, cell, color, how, out, n, first, per, edge, alpha): s.__dict__.update(E=E, m=m, X=X, x=x, y=y, c=cell, col=color, how=how, out=out, n=n, first=first, per=per, edge=edge, alpha=alpha); s.done = None
    def __call__(s, cv, k, F):
        S, c = s.E.S, s.c * s.E.S; left = s.n - k; m = np.zeros((s.m.shape[0] + 14, s.m.shape[1]), np.uint8); whole = True                          # seven cells of room above and below
        for i, (x, w) in enumerate(s.X):
            q = k - (s.first + i) * s.per; dy = 0; row = s.m[:, x:x + w]
            if s.how in ('rise',) and q < 7: whole = False; dy = round(7 * (1 - ease['out'](clamp(q / 7)))) if q >= 0 else 99
            elif s.how == 'type' and q < 0: whole = False; dy = 99
            elif s.how == 'drop' and q < 6: whole = False; dy = -round(7 * (1 - ease['in'](clamp(q / 6)))) if q >= 0 else 99
            if s.out and left <= s.out: whole = False; dy = -round(8 * ease['in'](1 - (left - 1) / s.out)) if s.how != 'cut' else dy
            if dy == 99: continue
            if s.how == 'rise' and dy > 0: m[7 + dy:17, x:x + w] = row[:10 - dy]                                                    # out of a slot
            elif dy < 0 and left <= s.out: m[7:17 + dy, x:x + w] = row[-dy:]
            else: m[7 + dy:17 + dy, x:x + w] = row
        big = 1.0
        if s.how in ('slam', 'stamp') and k < 6: big = 1 + (0.9 if s.how == 'slam' else 0.35) * (1 - ease['out'](k / 6)); whole = False
        if not m.any(): return
        a = np.kron(m, np.ones((c, c), np.uint8)); x0, y0 = s.x * S, s.y * S - 7 * c
        if s.how == 'jit': x0 += (F * 7 % 3 - 1) * S
        if big != 1.0: h, w = a.shape; a = cv2.resize(a, (round(w * big), round(h * big)), interpolation=cv2.INTER_NEAREST); x0 -= round((a.shape[1] - w) / 2); y0 -= round((a.shape[0] - h) / 2)
        H, W = cv.shape[:2]; e = max(S * 2, round(c * 0.62)) if s.edge else 0; a = np.pad(a, e + 1); x0 -= e + 1; y0 -= e + 1
        X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(W, x0 + a.shape[1]), min(H, y0 + a.shape[0])
        if X1 <= X0 or Y1 <= Y0: return
        r = cv[Y0:Y1, X0:X1]
        if s.edge: o = cv2.dilate(a, np.ones((2 * e + 1, 2 * e + 1), np.uint8)); o = o[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]
        a = a[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]; col = s.col(k) if callable(s.col) else s.col
        if s.alpha >= 1:
            if s.edge: r[o > 0] = INK
            r[a > 0] = col
        else:
            t = r.copy()
            if s.edge: t[o > 0] = INK
            t[a > 0] = col; r[:] = cv2.addWeighted(r, 1 - s.alpha, t, s.alpha, 0)

class Picture:
    def __init__(s, E, im, k, x, y, pose, cut): s.E, s.im, s.k, s.x, s.y, s.pose, s.cut, s.cache = E, im, k, x, y, pose, cut, {}
    def __call__(s, cv, k, F):
        p = dict(scale=1.0, dx=0, dy=0, alpha=1.0, white=0.0, turn=0.0); p.update(s.pose(k) if s.pose else {});
        if p['alpha'] <= 0: return
        h, w = s.im.shape[:2]; z = s.k * p['scale']; key = round(z, 5), round(p['turn'], 3)
        if key not in s.cache:
            s.cache.clear(); im = s.im
            if p['turn']: d = int(math.hypot(h, w)) + 2; M = cv2.getRotationMatrix2D((w / 2, h / 2), p['turn'], z); D = int(d * z) + 2; M[0, 2] += D / 2 - w / 2; M[1, 2] += D / 2 - h / 2; q = cv2.warpAffine(im, M, (D, D), flags=cv2.INTER_AREA if z < 1 else cv2.INTER_LINEAR)
            else: q = cv2.resize(im, (max(1, round(w * z)), max(1, round(h * z))), interpolation=cv2.INTER_AREA if z < 1 else cv2.INTER_CUBIC)
            s.cache[key] = np.clip(q, 0, 255)
        q = s.cache[key]; H, W = q.shape[:2]; x0 = round(s.x * s.E.W - W / 2 + p['dx'] * s.E.S); y0 = round(s.y * s.E.H - H / 2 + p['dy'] * s.E.S); a0, a1 = (0, W) if not s.cut else (round(W * s.cut[0]), round(W * s.cut[1]))
        X0, Y0, X1, Y1 = max(0, x0 + a0), max(0, y0), min(cv.shape[1], x0 + a1), min(cv.shape[0], y0 + H)
        if X1 <= X0 or Y1 <= Y0: return
        q = q[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]; rgb, a = q[:, :, :3], q[:, :, 3:] / 255
        if p['white']: rgb = rgb * (1 - p['white']) + 255 * a * p['white']
        r = cv[Y0:Y1, X0:X1]; r[:] = np.clip(r * (1 - a * p['alpha']) + rgb * p['alpha'], 0, 255).astype(np.uint8)

# ── how one picture takes over from another ──
def steps(s, c): return c.get('px', 8) * s.S                                      # wipes move in whole texels of the art
def bolt(s, a, b, t, c):
    """he fires, and the round takes the new build out with it, both ways from the middle"""
    q = steps(s, c); mid = int(c.get('from_x', 0.5) * s.W); r = int(t * (s.W / 2 + 6 * q) / q) * q; out = a.copy(); x0, x1 = max(0, mid - r), min(s.W, mid + r); out[:, x0:x1] = b[:, x0:x1]
    col = np.array(c.get('spark', (255, 90, 60)), np.uint8)
    for x, d in ((x0, 1), (x1 - q, -1)):
        if 0 <= x < s.W: out[:, x:x + q] = col
        for j, g in ((1, 3), (2, 6)):
            X = x + d * j * q * 2
            if 0 <= X < s.W: rows = (np.arange(s.H) // q + int(t * 40)) % g == 0; out[rows, X:X + q] = col
    return out
def iris(s, a, b, t, c):
    q = steps(s, c); n = getattr(s, '_ir', None)
    if n is None: y, x = np.mgrid[0:s.H // q + 1, 0:s.W // q + 1]; n = s._ir = np.kron(np.hypot(x - s.W / 2 / q, y - s.H / 2 / q), np.ones((q, q)))[:s.H, :s.W]
    r = t * math.hypot(s.W, s.H) / 2 / q; o = np.where((n < r)[:, :, None], b, a); o[(n < r) & (n > r - 2)] = c.get('spark', (190, 235, 255)); return o
def fall(s, a, b, t, c):
    """columns of texels change one after another, in no order"""
    q = steps(s, c) * 2; n = s.W // q + 1; o = np.random.default_rng(c['at']).permutation(n) / n; m = np.repeat(o < t, q)[:s.W]; out = a.copy(); out[:, m] = b[:, m]; return out
def slide(s, a, b, t, c):
    """the next picture shoves this one off; sx, sy: which way it travels"""
    k = ease['io'](t); sx, sy = c.get('dir', (-1, 0)); dx, dy = int(sx * s.W * k), int(sy * s.H * k); out = np.zeros_like(a)
    if sx: x = s.W + dx if sx < 0 else dx; out[:, :] = np.concatenate([a[:, s.W - x:], b[:, :s.W - x]], 1) if sx < 0 else np.concatenate([b[:, s.W - x:], a[:, :s.W - x]], 1)
    else: y = s.H + dy if sy < 0 else dy; out[:, :] = np.concatenate([a[s.H - y:], b[:s.H - y]], 0) if sy < 0 else np.concatenate([b[s.H - y:], a[:s.H - y]], 0)
    return out
def door(s, a, b, t, c):
    """two dark plates meet and part"""
    k = ease['in'](min(1, t * 2)) if t < 0.5 else 1 - ease['io'](t * 2 - 1); out = (a if t < 0.5 else b).copy(); h = int(s.H / 2 * k); out[:h] = INK; out[s.H - h:] = INK; e = 3 * s.S
    if 0 < h: out[max(0, h - e):h] = STEEL; out[s.H - h:s.H - h + e] = STEEL
    return out
def fade(s, a, b, t, c): return cv2.addWeighted(a, 1 - t, b, t, 0)
WIPES = dict(bolt=bolt, iris=iris, fall=fall, slide=slide, door=door, fade=fade)

def main():
    A = [x for x in sys.argv[1:] if not x.startswith('--')]; O = dict((x[2:].split('=') + ['1'])[:2] for x in sys.argv[1:] if x.startswith('--')); film, masters, out = A; tall = 'tall' in O; S = 2 if '4k' in O else 1
    mod = importlib.import_module(film); E = Edit(tall, S, masters, O.get('assets', os.path.join(os.path.dirname(os.path.abspath(masters)), 'a'))); mod.cut(E); E.seal(); a, b = int(O.get('from', 0)), int(O.get('to', E.now))
    if 'plan' in O: print(E.now, f'{E.now / 60:.2f}s'); [print(f'{v:5d} {v / 60:6.2f} {k}') for k, v in E.marks.items()]; return
    if 'stills' in O:
        L = [int(v) for v in O['stills'].split(',')] if ',' in O['stills'] else list(range(a, b, int(O['stills']))); c = int(O.get('cols', 6 if tall else 4)); w = int(O.get('width', 300 if tall else 480)); h = w * E.h // E.w; sh = np.zeros((math.ceil(len(L) / c) * (h + 18), c * (w + 4), 3), np.uint8)
        for i, f in enumerate(L): im = cv2.resize(E.draw(f), (w, h), interpolation=cv2.INTER_AREA); y, x = i // c * (h + 18), i % c * (w + 4); sh[y + 16:y + 16 + h, x:x + w] = im; cv2.putText(sh, str(f), (x + 2, y + 12), cv2.FONT_HERSHEY_SIMPLEX, 0.42, (255, 255, 90), 1)
        cv2.imwrite(out, sh[:, :, ::-1]); return
    jobs = int(O.get('jobs', 4))
    if jobs > 1:                                                                    # each hand draws its own stretch; the stretches meet on key frames
        t = f'{out}.parts'; os.makedirs(t, exist_ok=True); cutp = [a + (b - a) * i // jobs for i in range(jobs + 1)]; own = [x for x in sys.argv[1:] if x.startswith('--') and x.split('=')[0] not in ('--from', '--to', '--jobs', '--sound')]
        P = [subprocess.Popen([sys.executable, __file__, film, masters, f'{t}/{i}.mp4', *own, f'--from={cutp[i]}', f'--to={cutp[i + 1]}', '--jobs=1']) for i in range(jobs)]; assert all(p.wait() == 0 for p in P)
        open(f'{t}/l.txt', 'w').writelines(f"file '{os.path.abspath(t)}/{i}.mp4'\n" for i in range(jobs)); au = ['-i', O['sound']] if 'sound' in O else []; tr = ['-ss', f'{a / 60}', '-t', f'{(b - a) / 60}'] if au and (a or b != E.now) else []
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', f'{t}/l.txt', *tr, *au, '-c:v', 'copy', *(['-c:a', 'aac', '-b:a', '320k', '-af', f"volume={O.get('gain', '-0.8')}dB", '-shortest'] if au else []), '-movflags', '+faststart', out], check=True); subprocess.run(['rm', '-r', t]); print(out, b - a, 'frames'); return
    enc = ['-c:v', 'libx264', '-preset', O.get('preset', 'faster' if S > 1 else 'medium'), '-crf', O.get('crf', '14'), '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', '-g', '120', '-bf', '2', '-threads', '2']
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{E.W}x{E.H}', '-r', '60', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int', *enc, out], stdin=subprocess.PIPE)
    for f in range(a, b): p.stdin.write(E.draw(f).tobytes())
    p.stdin.close(); assert p.wait() == 0
if __name__ == '__main__': main()
