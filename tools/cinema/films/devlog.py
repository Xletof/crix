"""PATCH NOTES. One run to the right, 966 commits long. Every date, hour, count and quoted message is the repository's own."""
import math
import numpy as np
from edit import *
BEAT, BAR = 24, 96
#        master: (commit number, date shown)
BUILD = {'P01': (1, 'MAY 26 21:41'), 'P02': (5, 'MAY 27 00:39'), 'P03': (6, 'MAY 27 01:02'), 'P04': (7, 'MAY 27 09:27'), 'P05': (9, 'MAY 27 10:17'), 'P06': (26, 'MAY 28 03:13'), 'P07': (27, 'MAY 28 03:34'), 'P08': (29, 'MAY 28 14:02'), 'P09': (37, 'MAY 29 11:36'), 'P10': (38, 'MAY 29 12:08'),
         'P11': (71, 'JUL 10 13:19'), 'P12': (78, 'JUL 11 22:50'), 'P13': (88, 'JUL 22 12:53'), 'P14': (93, 'JUL 23 08:28'), 'PDB': (93, 'JUL 23 08:28'), 'P15': (105, 'JUL 24 12:52'), 'P16': (110, 'JUL 26 14:30'), 'P17': (190, 'AUG 5 11:02'), 'P18': (271, 'AUG 14 14:23'), 'P22': (311, 'AUG 25 09:22'), 'P19': (319, 'AUG 27 11:30'), 'P20': (340, 'SEP 2 10:22'), 'P21': (342, 'SEP 2 14:40'),
         'P23': (372, 'SEP 14 11:59'), 'P24': (503, 'NOV 3 18:56'), 'P26': (506, 'NOV 4 09:16'), 'P25': (701, 'NOV 30 21:43'), 'P27': (933, 'DEC 30 08:26'), 'END': (966, 'DEC 31 08:54')}

def cut(E):
    cy = E.pick(0.80, 0.705); big = E.pick(7, 7); mid = E.pick(5, 5); wrap = E.pick(0.9, 0.88)
    say = lambda t, at, n, **k: E.text(t, at, n, y=k.pop('y', cy), cell=k.pop('cell', big), wrap=k.pop('wrap', wrap), **k)
    log = []                                                                       # (frame, commit, date) for the line along the top
    def shot(take, n, src=0, **k):
        a = E.shot(take, n, src, name=k.pop('name', take), **k); b = k.get('build', take)
        if b in BUILD: log.append((a, *BUILD[b]))
        return a
    bolt = dict(wipe='bolt', wn=11)

    # ── MAY ──
    a = shot('P01', 288); say('HE IS A CIRCLE.', a + 24, 120, how='rise'); say('HE HAS A GUN.', a + 168, 108)
    a = shot('P02', 72, 14, **bolt, px=10); say('HE HAS ARMS.', a + 4, 66, out=0)
    a = shot('P03', 72, 14, **bolt, px=10); say('HE IS VERY SHINY.', a + 4, 66, out=0)
    a = shot('P04', 296, 0, wipe='fall', wn=16, px=10, name='west'); say('HE IS A COWBOY.', a + 40, 120)
    drop = lambda k: dict(scale=1 + 0.5 * (1 - ease['out'](clamp(k / 7))), white=clamp(1 - k / 5))
    E.logo('western-logo1', a + 192, 104, E.pick(0.46, 0.80), y=E.pick(0.30, 0.27), pose=lambda k: dict(drop(k), turn=3)); E.logo('western-wanted', a + 216, 80, E.pick(0.36, 0.70), y=E.pick(0.70, 0.375)); E.shake(a + 192, 14)
    a = shot('P05', 192, 0, name='space'); E.marks['space'] = a; say('HE IS NOT A COWBOY.', a + 18, 78); say('THE WESTERN LASTED 50 MINUTES.', a + 102, 90, cell=mid, out=0)
    # five heroes in two days, in the words of the log
    L = [('P06', 'OVERHAUL ALL SPRITES'), ('P07', 'REDESIGN ALL CHARACTER SPRITES AS TOP-DOWN'), ('P08', 'REDESIGN ALL CHARACTER SPRITES AS TRUE TOP-DOWN'), ('P09', 'SPRITE REDESIGN: TOP-DOWN 3/4'), ('P10', 'REAL 2D-GAME MODEL')]; end = E.now + 48 * 4 + 72
    for i, (t, w) in enumerate(L):
        a = shot(t, 72 if i == 4 else 48, 12, **bolt, px=10); y0 = E.pick(0.70, 0.62); E.text(w, a, end - a, x=0.5, y=y0 + i * E.pick(0.055, 0.032), cell=E.pick(4, 3), how='type', per=0.35, out=0, color=lambda k, last=(i == 4): PALE if last or k < 48 else STEEL); E.punch(a, 0.03, 8)
    # ── JULY ──
    a = shot('P11', 216, E.pick(30, 88), name='sneak'); say('IT IS A STEALTH GAME.', a + 40, 150, cell=E.pick(4, 4))
    a = shot('P12', 264, 4, name='swarm'); say('IT IS NOT A STEALTH GAME.', a + 12, 100, how='slam'); E.shake(a, 18, 18); E.shake(a + 92, 22, 18); E.shake(a + 188, 22, 18)
    a = shot('P13', 216, 0, name='mute'); say('WE ADDED MUSIC.', a + 24, 78); say('(IT IS PLAYING NOW.)', a + 118, 98, cell=mid, out=0)
    a = shot('P14', 96, 6, name='drop'); shot('PDB', 96, 6, name='drop2'); E.punch(a + 96, 0.05, 10); say('FIX: INAUDIBLE MUSIC', a, 96, how='slam', out=5); E.white(a, 10, amt=0.85); E.shake(a, 20, 16); E.punch(a, 0.08, 14)
    # the Super that squeezed him: stopped at its smallest
    a = shot('P15', 144, 0, name='shrink', map=lambda k: 12 + k if k < 15 else 27 if k < 120 else 27 + (k - 119)); say('THE SUPER MAKES HIM SMALLER.', a + 24, 96); measure(E, a + 26, 94)
    a = shot('P16', 96, 14, name='pop', **bolt, px=10); say('FIXED.', a + 26, 64); E.shake(a + 11, 24, 18); E.white(a + 10, 6, amt=0.6)
    # ── AUGUST ──
    a = shot('P17', 144, E.pick(20, 0), name='vader', **bolt, px=8); say('WE ADDED VADER.', a + 14, 118)
    a = shot('P18', 144, 40, name='twice', wipe='slide', wn=10); say('EVERY HIT ON HIM IS PRINTED TWICE.', a + 10, 134, cell=mid, out=0); say('EVERY HIT ON HIM IS PRINTED TWICE.', a + 48, 96, cell=mid, y=cy + E.pick(0.085, 0.085), out=0)
    f0 = E.now
    for i, t in enumerate(['P22', 'P19', 'P20', 'P21']): a = shot(t, 48, 10, **bolt, px=8); E.punch(a, 0.03, 8)
    say('THEN WE DREW THE FLOOR.', f0 + 6, 180)
    a = shot('P23', 144, 30, name='captain', **bolt, px=8); say('WE ADDED A CAPTAIN.', a + 12, 60); say('HE IS GOOD AT THIS.', a + 78, 66)
    a = shot('P24', 168, 0, name='fitting', wipe='slide', wn=10); say('EVERYBODY GETS NEW ARMOR.', a + 14, 72); say('ALMOST EVERYBODY.', a + 94, 74, out=0)
    a = shot('P26', 96, 10, name='him', wipe='iris', wn=14, px=8); say('OH. HIM TOO.', a + 16, 76); E.white(a, 8, amt=0.4)
    a = shot('P25', 216, 0, name='button', **bolt, px=8); say('134 COMMITS. ONE BUTTON.', a + 12, 84); E.shake(a + 104, 30, 26); E.white(a + 103, 8, amt=0.5)
    a = shot('P27', 96, 10, name='floor2', wipe='fall', wn=14, px=8); say('THEN WE DREW THE FLOOR AGAIN.', a + 8, 88, out=0)
    # ── DECEMBER: what it is now ──
    for i, (t, src, n) in enumerate([('T91', 60, 48), ('T94', 40, 48), ('T93', 34, 48), ('T82', 40, 48), ('T92', 30, 48), ('T84', 50, 48)]): a = shot(t, n, src, name=f'now{i}', build='END' if not i else None, **(bolt if i else {}), px=8); E.punch(a, 0.04, 8)
    # ── THE NAME: four title screens ──
    for i, (t, src, lg, sub, w, ang) in enumerate([('P03', 40, 'yellow-logo1', 'yellow-arena', 0.50, 2), ('P04', 200, 'western-logo1', 'western-wanted', 0.52, 3), ('P08', 40, 'courier-logo1', 'courier-a', 0.50, 0)]):
        a = shot(t, 48, src, name=f'name{i}', build='END'); E.dim(a, 48, 0.45, 1, 1); E.logo(lg, a, 48, E.pick(w, 0.80), y=E.pick(0.42, 0.42), pose=lambda k, g=ang: dict(drop(k), turn=g)); E.logo(sub, a, 48, E.pick(0.34, 0.62), y=E.pick(0.72, 0.555)); E.shake(a, 12, 10)
    a = shot('P28', 480, 0, name='logo', build='END'); E.dim(a, 192, 0.62, 1, 40); title(E, a, 192)
    say('966 COMMITS LATER,', a + 224, 78, y=E.pick(0.76, 0.66)); say('HIS HITBOX IS STILL A CIRCLE.', a + 312, 140, y=E.pick(0.76, 0.66), out=0); ring(E, a + 312, 140); E.base[-1]['n'] = 452; E.now = a + 452
    E.flat(40, (0, 0, 0), name='black')
    top(E, log, end=a + 192)

def title(E, a, n, w=None, y=None, sub=True):
    """the name as it is today, one letter a sixteenth, and its line"""
    w = w or E.pick(0.56, 0.90); y = y or E.pick(0.255, 0.34); C = [(0, 0.302), (0.302, 0.617), (0.617, 0.706), (0.706, 1.0)]
    for i, c in enumerate(C): E.logo('crix-logo1', a + i * 6, n - i * 6, w, y=y, cut=c, pose=lambda k: dict(dy=-round(26 * (1 - ease['out'](clamp(k / 6)))), white=clamp(1 - (k - 1) / 6), alpha=clamp((n - k - 1) / 8) if n - k < 9 else 1.0))
    E.shake(a + 18, 16, 14); E.white(a, 5, (255, 60, 50), 0.35)
    if sub: E.logo('crix-a', a + 48, n - 48, w * 0.78, y=E.pick(0.735, y + 0.085), pose=lambda k: dict(alpha=clamp(k / 10) * (clamp((n - 48 - k - 1) / 8) if n - 48 - k < 9 else 1)))

def measure(E, at, n):
    """how tall he is, how tall he should be"""
    S = E.S
    def f(cv, k, F):
        cx, cyy = E.W // 2, E.H // 2; u = 3 * S; full, now = 150 * S, 110 * S; x = cx - 150 * S; e = ease['out'](clamp(k / 10))
        for h, X, col in ((full, x - 40 * S, STEEL), (now, x, RED)):
            h = int(h * e); y0, y1 = cyy - h // 2, cyy + h // 2; cv[y0:y1, X:X + u] = col
            for y in (y0, y1 - u): cv[y:y + u, X - 4 * u:X + 5 * u] = col
    E.over(at, n, f, 4); E.text('100%', at + 6, n - 6, x=0.5 - 262 / E.w, y=0.5, cell=E.pick(4, 4), color=STEEL, align='mid', out=0); E.text('72%', at + 12, n - 12, x=0.5 - 150 / E.w, y=0.5 - 100 / E.h, cell=E.pick(4, 4), color=RED, out=0)

def ring(E, at, n, r=None, dx=0, dy=0):
    """the circle his body has been since the first commit, drawn round him in texels"""
    px = E.pick(11, 10) * E.S; R = RING['r'] / 4; ox, oy = RING['dx'] / 4, RING['dy'] / 4
    def f(cv, k, F):
        on = clamp(k / 26); N = int(R + 3); cx, c_y = E.W / 2 + ox * px, E.H / 2 + oy * px
        for v in range(-N, N + 1):
            for u in range(-N, N + 1):
                d = math.hypot(u, v); ang = (math.atan2(v, u) + math.pi / 2) % (2 * math.pi)
                if abs(d - R) < 0.55 and ang <= on * 2 * math.pi: x, y = int(cx + (u - 0.5) * px), int(c_y + (v - 0.5) * px); cv[y:y + px, x:x + px] = (90, 255, 120)
    E.over(at, n, f, 4)
RING = {'r': 22, 'dx': 0, 'dy': 0}

def top(E, log, end):
    """the line along the top: a day, a commit, and how far along that is"""
    c = E.pick(3, 3); y = E.pick(0.052, 0.082); x0, x1 = E.pick((0.045, 0.955), (0.07, 0.93))
    for i, (a, n, d) in enumerate(log):
        b = log[i + 1][0] if i + 1 < len(log) else end
        if i and log[i - 1][2] == d: continue
        j = next((q for q in range(i + 1, len(log)) if log[q][2] != d), None); b = log[j][0] if j else end; E.text(d, a, b - a, x=x0, y=y, cell=c, align='left', how='cut', out=0, z=8)
    def count(cv, k, F):
        i = max(j for j, q in enumerate(log) if q[0] <= F); a, n, _ = log[i]; was = log[i - 1][1] if i else 0; v = round(was + (n - was) * ease['out'](clamp((F - a + 1) / 14)))
        m, X = word(f'COMMIT {v}/966'); w = m.shape[1] * c; Line(E, m, X, round(x1 * E.w - w), round(y * E.h - 5 * c), c, PALE, 'cut', 0, 1, 0, 0, True, 1.0)(cv, 0, F)
        S = E.S; Y = round((y * E.h + 9 * c) * S); X0, X1 = round(x0 * E.W), round(x1 * E.W); t = 3 * S; cv[Y - S:Y + t + S, X0 - S:X1 + S] = INK; cv[Y:Y + t, X0:X1] = (70, 80, 104); P = X0 + round((X1 - X0) * v / 966); cv[Y:Y + t, X0:P] = PALE; cv[Y - 3 * S:Y + t + 3 * S, max(X0, P - 2 * S):P + 2 * S] = RED
    E.over(0, end, count, 8)
