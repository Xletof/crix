"""COLORS. A first reader. It has no idea what it is a first reader to. Each lesson takes every other color out of the picture."""
from edit import *
from devlog import title
PAPER = (244, 238, 224); C = dict(WHITE=(250, 250, 250), GREEN=(58, 226, 96), RED=(255, 44, 40), ORANGE=(255, 142, 34), BLUE=(70, 150, 255), PURPLE=(168, 92, 226), GRAY=(112, 120, 136), BLACK=(0, 0, 0))
def cut(E):
    cy = E.pick(0.845, 0.715); lo = E.pick(0.845, 0.815); big = E.pick(7, 7)
    say = lambda t, at, n, **k: E.text(t, at, n, y=k.pop('y', cy), cell=k.pop('cell', big), wrap=k.pop('wrap', E.pick(0.94, 0.88)), **k)
    up = (0, -1)
    def card(w, n, name=None, first=False, **k):
        ink = PALE if w == 'BLACK' else INK; a = E.flat(n, C[w], name=name or w.lower() + '0', wipe=None if first else 'slide', wn=9, dir=up)
        frame(E, a, n, ink); E.text(w, a, n, y=0.5, cell=E.pick(26, 14 if len(w) > 5 else 17), color=ink, edge=False, how='cut', out=0, **k) if not E.base[-1]['wipe'] else E.over(a, n, Card(E, w, ink, E.pick(26, 14 if len(w) > 5 else 17)), 5); return a
    # the cover
    a = E.flat(144, PAPER, name='cover'); frame(E, a, 144, INK); E.text('LEARN YOUR', a + 12, 132, y=E.pick(0.30, 0.38), cell=E.pick(12, 11), color=INK, edge=False, out=0)
    W = list(zip('COLORS', [C['RED'], C['ORANGE'], C['GREEN'], C['BLUE'], C['PURPLE'], INK])); c = E.pick(24, 18); m, X = word('COLORS'); x0 = E.w / 2 - m.shape[1] * c / 2
    for i, (l, q) in enumerate(W): E.text(l, a + 36 + 6 * i, 108 - 6 * i, x=(x0 + (X[i][0] + X[i][1] / 2) * c) / E.w, y=E.pick(0.55, 0.495), cell=c, color=q, edge=False, how='drop', out=0)
    E.text('WITH CRIX', a + 84, 60, y=E.pick(0.80, 0.61), cell=E.pick(8, 8), color=INK, edge=False, how='type', per=2, out=0)
    # 1
    card('WHITE', 48); a = E.shot('C01', 252, 48, name='white', wipe='iris', wn=12); E.only(a, 252, 'white'); say('TROOPERS ARE WHITE.', a + 24, 144, y=E.pick(cy, 0.815)); say('WERE.', a + 222, 30, how='cut', out=0, y=E.pick(cy, 0.815))
    for i in range(5): E.punch(a + 179 + 12 * i, 0.03, 8); E.shake(a + 179 + 12 * i, 10, 9)
    # 2
    card('GREEN', 48); a = E.shot('C02', 192, 24, name='green', wipe='iris', wn=12); E.only(a, 192, 'green'); say('GREEN MEANS GO.', a + 18, 174, out=0)
    # 3
    card('RED', 48); a = E.shot('C31', 84, 22, name='red', wipe='iris', wn=12); E.only(a, 84, 'red'); say('RED MEANS MOVE.', a + 12, 72, out=0)
    for i, (t, src, n) in enumerate([('C32', 34, 48), ('C33', 30, 48), ('C34', 88, 60)]): a = E.shot(t, n, src, name=f'red{i + 1}'); E.only(a, n, 'red'); say('MOVE.', a, n if i < 2 else 30, how='slam', out=0); E.shake(a, 14 + 6 * i, 12)
    say('MOVE!', a + 30, 30, how='slam', out=0, cell=big + 5); E.shake(a + 30, 26, 20)
    # 4
    card('ORANGE', 36, first=True); a = E.shot('C04', 168, E.pick(34, 14), name='orange', wipe='iris', wn=12, map=lambda k: k if k < 48 else 48 + (k - 48) // 5 if k < 118 else 62 + (k - 118)); E.only(a, 168, 'orange'); say('ORANGE MEANS', a + 12, 36, out=0); say('ORANGE MEANS TOO LATE.', a + 50, 118, how='cut', out=0); E.shake(a + 48, 38, 28); E.punch(a + 48, 0.10, 18); E.white(a + 48, 6, (255, 190, 110), 0.6)
    # 5
    card('BLUE', 48); a = E.shot('C05', 108, 36, name='blue', wipe='iris', wn=12); E.only(a, 108, 'blue'); say('BLUE IS YOU.', a + 18, 90, out=0)
    a = E.shot('C06', 132, 20, name='blue2'); E.only(a, 132, 'blue'); say('AND HIM.', a + 12, 120, out=0)
    # 6
    card('PURPLE', 48); a = E.shot('C07', 252, 0, name='purple', wipe='iris', wn=12); E.only(a, 252, 'purple'); say('PURPLE IS FAR AWAY.', a + 24, 84); say('AND PATIENT.', a + 126, 126, out=0)
    # 7, 8
    card('GRAY', 48); a = E.shot('C08', 264, 24, name='gray', wipe='iris', wn=12); E.only(a, 264, 'none', rest=0.95); say('GRAY IS FLOOR.', a + 18, 84); say('BLACK IS NOT.', a + 126, 138, out=0)
    card('BLACK', 60); a = E.shot('C09', 300, 60, name='black', wipe='fade', wn=20); say('BLACK IS QUIET.', a + 66, 84, y=lo); say('RED.', a + 206, 94, how='slam', out=0, color=RED, cell=big + 6, y=lo); E.shake(a + 170, 20, 30); E.shake(a + 206, 26, 20)
    # what it was about all along
    for i, (t, src, n) in enumerate([('C11', 10, 72), ('C12', 14, 60), ('C13', 32, 60), ('C14', 14, 48), ('C15', 14, 48)]):
        E.flat(6, C['RED'], name=f'flash{i}'); a = E.shot(t, n, src, name=f'saber{i}'); E.punch(a, 0.07, 10); E.shake(a, 18, 12); E.only(a, n, 'red', rest=0.8)
        say(['RED MEANS', 'RED MEANS MOVE.', 'MOVE.', 'MOVE.', 'MOVE.'][i], a, n, how='cut' if i < 2 else 'slam', out=0, y=E.pick(0.90, 0.83))
    # revision
    a0 = E.now
    for w, t, src, h in [('WHITE', 'C01', 222, 'white'), ('GREEN', 'C02', 120, 'green'), ('RED', 'C33', 50, 'red'), ('ORANGE', 'C04', E.pick(81, 61), 'orange'), ('BLUE', 'C06', 60, 'blue'), ('PURPLE', 'C07', 130, 'purple'), ('GRAY', 'C08', 250, 'none')]: card(w, 8, name='rev' + w, first=True); a = E.shot(t, 16, src, name='r' + w); E.only(a, 16, h); E.punch(a, 0.05, 8)
    E.marks['rev'] = a0
    # and a question
    a = E.flat(72, PAPER, name='quiz0'); frame(E, a, 72, INK); E.text('NOW A QUIZ.', a, 72, y=0.5, cell=E.pick(14, 11), color=INK, edge=False, how='cut', out=0)
    a = E.shot('C16', 480, 12, name='quiz'); z = a + 228; say('WHAT COLOR IS THIS?', a + 36, 156, y=E.pick(0.86, 0.70)); E.white(z, 12, amt=1.0); E.shake(z, 40, 30); E.punch(z, 0.12, 20)
    w = E.pick(0.66, 0.92); y = 0.5; n = 252; E.dim(z, n, 0.35, 1, 1); E.logo('crix-logo1', z, n, w, y=y, pose=lambda k: dict(scale=1 + 0.35 * (1 - ease['out'](clamp(k / 6))), white=clamp(1 - (k - 2) / 10))); E.logo('crix-a', z + 48, n - 48, w * 0.78, y=y + E.pick(0.225, 0.085), pose=lambda k: dict(alpha=clamp(k / 10)))
    say('CORRECT.', z + 120, 132, how='rise', out=0, y=E.pick(0.90, 0.70), cell=E.pick(5, 5))
    # next week
    a = E.flat(84, PAPER, name='next', wipe='slide', wn=9, dir=up); frame(E, a, 84, INK); E.over(a, 84, Card(E, 'NEXT WEEK:', INK, E.pick(9, 8), y=0.40), 5); E.text('SHAPES', a + 24, 60, y=E.pick(0.57, 0.50), cell=E.pick(20, 16), color=INK, edge=False, how='slam', out=0)
    a = E.shot('P01', 108, 168, name='circle'); say('CIRCLE.', a + 12, 96, out=0)
    E.flat(36, (0, 0, 0), name='end')

def frame(E, at, n, ink):
    """the printed edge of a card; it comes in with the card"""
    c = next(q for q in E.base if q['at'] == at)
    def f(cv, k, F):
        S = E.S; d = 0 if not c['wipe'] else round(E.H * (1 - ease['io']((k + 1) / (c['wn'] + 1)))) if k < c['wn'] else 0; m, t = 34 * S, 7 * S; H, W = cv.shape[:2]; v = np.array(ink, np.uint8)
        y0, y1 = m + d, H - m + d; cv[min(H, y0):min(H, y0 + t), m:W - m] = v; cv[min(H, y0):min(H, y1), m:m + t] = v; cv[min(H, y0):min(H, y1), W - m - t:W - m] = v
        if y1 - t < H: cv[y1 - t:y1, m:W - m] = v
    E.over(at, n, f, 4)
class Card:
    """a word that rides in on its card"""
    def __init__(s, E, w, ink, cell, y=0.5): m, X = word(w); s.E, s.y = E, y; s.l = Line(E, m, X, round(E.w / 2 - m.shape[1] * cell / 2), 0, cell, ink, 'cut', 0, 1, 0, 0, False, 1.0); s.c = cell
    def __call__(s, cv, k, F): d = E_d(k); s.l.y = round(s.y * s.E.h - 5 * s.c + s.E.h * d); s.l(cv, 0, F)
E_d = lambda k, wn=9: 1 - ease['io']((k + 1) / (wn + 1)) if k < wn else 0
