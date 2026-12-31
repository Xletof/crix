"""ROUNDS: the sound. The game's own effects come from each take's own track, in place. The rooms, the foley and the score are
computed here (instruments.py). The score is a round: one tune in three phrases that fit over each other. The droid's wheels keep
its beat (24 frames, 150 a minute), the rifle fires its sixteenths (6 frames, the game's own cadence).
usage: python3 sound.py MASTERS OUT.wav [--stems=DIR]"""
import json, os, sys
import numpy as np
from scipy.io import wavfile
import instruments as I
from instruments import SR, hz, Tape
from cut import clips

M, OUT = [x for x in sys.argv[1:] if not x.startswith('--')]; OPT = dict(x[2:].split('=') for x in sys.argv[1:] if x.startswith('--'))
CL, TOTAL = clips(); SEC = TOTAL / 60; BY = {c['take']: c for c in CL if 'take' in c}
F = 1 / 60; BEAT = 24 * F; BAR = 96 * F
start = lambda take: BY[take]['at'] * F
end = lambda take: (BY[take]['at'] + BY[take]['n']) * F
at = lambda take, tick: (BY[take]['at'] + tick - BY[take]['in']) * F
note = lambda take: json.load(open(f'{M}/{take}-wide.json'))
Z = end('R19')                                                              # the white
rooms, fx, foley, music, deep = (Tape(SEC) for _ in range(5)); far = Tape(SEC); near = Tape(SEC)   # near: the foley that sits close; far: what comes through a wall

# ── ROOMS ── one per place; they overlap a little so that a cut is heard to change the air, or stop dead where the picture does
def room(kind, a, b, gain, up=0.05, down=0.05):
    y = I.ROOMS[kind](b - a); rooms.lay(a, I.fade(y, up, down), gain)
room('space', 0, at('R01', 620), 0.34, 1.4, 3.6)
room('hangar', at('R01', 380), end('R08'), 0.30, 4.6, 0.02)
room('reactor', start('R09') - 0.02, end('R11'), 0.36, 0.02, 0.02)
room('cells', start('R12') - 0.02, end('R13'), 0.42, 0.3, 0.05)
room('chamber', start('R14') - 0.05, end('R18'), 0.50, 0.05, 0.004)
room('chamber', at('R20', 0) - 0.3, end('R20'), 0.42, 1.2, 0.6)
room('hangar', start('R21') - 0.5, end('R21'), 0.26, 0.8, 0.004)

# ── THE GAME'S OWN EFFECTS ──
GAIN = {t: 1.0 for t in ('R03', 'R04', 'R15', 'R05', 'R08', 'R09', 'R10', 'R11', 'R16', 'R17', 'R22', 'R18', 'R19', 'R21', 'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7')}
for c in CL:
    if c.get('take') not in GAIN: continue
    r, x = wavfile.read(f"{M}/{c['take']}-wide.wav"); assert r == SR; x = (x.astype(np.float32) / (32768 if x.dtype == np.int16 else 1)).T
    a = int(c['in'] / 60 * SR); n = int(c['n'] / 60 * SR); tail = int({'R08': 0.5, 'R11': 0.35, 'R19': 0.0, 'R18': 0.0}.get(c['take'], 0.12) * SR); y = I.fade(x[:, a:a + n + tail], 0.003, max(0.004, tail / SR * 0.95)); (far if c['take'] == 'R21' else fx).lay(c['at'] * F, y, GAIN[c['take']])

# ── THE DROID ── its motor follows its real speed; its wheels go over a seam every 13.6 texels, which at its own pace is the beat
def droid(take, gain, pan=lambda k: 0.0, near_k=lambda k: 1.0, until=None):
    c = BY[take]; P = [m for m in note(take)['moments'] if m[0] != 'walk' and m[1] is not None]; k = np.array([p[0] for p in P], float); xy = np.array([[p[1], p[2]] for p in P], float)
    ks = np.arange(c['in'], until or c['out']); x = np.interp(ks, k, xy[:, 0]); y = np.interp(ks, k, xy[:, 1]); v = np.hypot(np.gradient(x), np.gradient(y)) * 60; v = np.convolve(v, np.ones(9) / 9, 'same'); v[v < 6] = 0
    n = int(len(ks) / 60 * SR); vs = np.interp(np.arange(n) / SR * 60, np.arange(len(ks)), v); g = np.interp(np.arange(n) / SR * 60, np.arange(len(ks)), [near_k(q) for q in ks]); pn = np.interp(np.arange(n) / SR * 60, np.arange(len(ks)), [pan(q) for q in ks])
    f = 74 + vs * 1.7; ph = 2 * np.pi * np.cumsum(f) / SR; from scipy import signal as sg
    motor = I.bp(sg.sawtooth(ph) * 0.6 + sg.sawtooth(ph * 3.02) * 0.25 + sg.square(ph * 0.5) * 0.2, 170, 1900, 1) * np.clip(vs / 34, 0, 1.6) ** 0.7
    w = motor * g * 0.10; near.lay(c['at'] * F, np.stack([w * np.cos((pn + 1) * np.pi / 4), w * np.sin((pn + 1) * np.pi / 4)]) * 1.4, gain)
    run = np.cumsum(v / 60); nxt = 2.0; ticks = []
    for i, r in enumerate(run):
        while r >= nxt:
            t = (c['at'] + i) * F; ticks.append(i + c['in']); q = near_k(ks[i]); near.lay(t, I.plate(232), 0.20 * gain * q, pan(ks[i])); near.lay(t + 0.075, I.plate(196), 0.13 * gain * q, pan(ks[i])); nxt += 13.6
    return ticks
def say(take, tick, kind, gain=0.3, pan=0.0): near.lay(at(take, tick), I.chirp(kind), gain, pan)

lerp = lambda pts: (lambda k: float(np.interp(k, [p[0] for p in pts], [p[1] for p in pts])))
droid('R01', 1.0, lerp([(400, -0.4), (560, -0.2), (640, 0.1), (860, 0.0), (930, 0.25)]), lerp([(330, 0.05), (440, 0.25), (560, 0.45), (700, 0.9), (1104, 1.0)]))
say('R01', 1010, 1, 0.24, 0.25)
droid('R04', 1.0, lerp([(90, 0.25), (150, -0.9)])); say('R04', 98, 2, 0.30, 0.2)
droid('R12', 0.8, lerp([(20, -0.3), (90, 0.0), (240, -0.25), (360, -0.9)]), lerp([(24, 0.6), (120, 0.9), (330, 0.7), (456, 0.25)]))
droid('R13', 1.0, lerp([(20, -0.1), (232, -0.9)])); say('R13', 88, 3, 0.26, -0.1)
droid('R21', 1.0, lerp([(0, -0.1), (300, 0.05), (600, 0.05), (660, -0.9)])); say('R21', 372, 0, 0.24, 0.05); say('R21', 604, 2, 0.30, 0.0)

# ── THE STATION ── doors, ships, boots
near.lay(at('R01', 652), np.stack([I.ion(1.5, 84, 168, 0.5)] * 2), 0.17); near.lay(at('R01', 640), I.whoosh(1.7, 160, 1300, 0.5, 0.3), 0.20)
deep.lay(at('R01', 650), I.boom(70, 30, 1.6, 0.2, 0.6, 0.05), 0.35)
for t, f, g, p in [(1.6, 71, 0.05, -0.5), (6.2, 96, 0.035, 0.6), (9.6, 122, 0.05, -0.6), (12.4, 88, 0.06, 0.5), (16.1, 140, 0.05, 0.7)]: far.lay(t, I.clank(f), g, p)
near.lay(at('R03', 28), I.door(1.1, False), 0.46)
for k in (48, 72, 96, 120, 144): near.lay(at('R03', k), I.step(1.3), 0.40, 0.0)
near.lay(at('R12', 322), I.door(1.1, False), 0.34); near.lay(at('R13', 38), I.door(1.2, True), 0.62); near.lay(start('R14') + 0.03, I.door(1.2, True), 0.20)
def boots(take, gain, floor, a=0, b=1e9):
    for m in note(take)['moments']:
        if m[0] == 'walk' and '-walk-' in str(m[2]) and m[2][-1] in '25' and max(a, BY[take]['in']) <= m[1] < min(b, BY[take]['out']): near.lay(at(take, m[1]), I.step(1.0, floor), gain * I.rng.uniform(0.85, 1.1), -0.05 if m[2][-1] == '2' else 0.05)
boots('R12', 0.17, 'deck'); boots('R14', 0.20, 'glass'); boots('R20', 0.20, 'glass')

# ── THE CHAMBER ── the lights dip, and he is there
near.lay(at('R14', 527), I.lp(I.noise(0.05), 3000) * 0.5, 0.35); deep.lay(at('R14', 531), I.boom(60, 26, 2.2, 0.1, 0.8, 0.1), 0.8)
near.lay(at('R14', 562), I.lp(I.noise(0.04), 3000) * 0.5, 0.30)
def blade(a, b, gain, up=0.02, down=0.05): near.lay(a, I.fade(I.saber(b - a), up, down), gain)
blade(at('R14', 561), end('R14'), 0.055, 0.25); blade(start('R16'), end('R16'), 0.05); blade(start('R17'), at('R17', 78), 0.05); blade(start('R22'), end('R22'), 0.06)
blade(start('R18'), at('R18', 138), 0.085, 0.02, 0.01); blade(at('R18', 180), end('R18'), 0.13, 0.03, 0.003)
for i, k in enumerate((62, 64, 72, 80)): near.lay(at('R20', k), I.clank(150 + 24 * i, 0.9), 0.10, (-1) ** i * 0.4)

# ── THE SCORE ── one tune, three phrases, four chords: A minor, F, C, G
P1 = [['A4', 'C5', 'E5', 'C5'], ['A4', 'C5', 'F5', None], ['G4', 'C5', 'E5', 'D5'], ['B4', None, 'D5', None]]
P2 = [['E5', 'E5', None, 'E5', None, 'D5', 'C5', None], ['C5', 'C5', None, 'C5', None, 'D5', 'C5', None], ['E5', 'E5', None, 'E5', None, 'G5', 'E5', None], ['D5', 'D5', None, 'D5', None, 'C5', 'B4', None]]
P3 = [['E4', 'A4'], ['A4', 'F4'], ['G4', 'E4'], ['D4', 'B4']]
BASS = ['A1', 'F1', 'C2', 'G1']
def down(n, k=1): return hz(n) / 2 ** k
def walk(t, bars, fn, phrase, first=0):
    for b in range(bars):
        P = phrase[(b + first) % 4]; d = BAR / len(P)
        for i, n in enumerate(P):
            if n: fn(t + b * BAR + i * d, n, d)
def engine(t, bars, g, cut0=420, cut1=900, first=0, last=None):
    k = 0; N = bars * 16
    for b in range(bars):
        for i in range(16):
            f = hz(BASS[(b + first) % 4]); acc = 1.0 if i % 4 == 0 else 0.62 if i % 2 == 0 else 0.45; music.lay(t + b * BAR + i * 6 * F, I.pulse(f * (2 if i % 8 == 6 else 1), 0.085, cut0 + (cut1 - cut0) * k / N), g * acc, 0.0); k += 1
def drums(t, bars, g, pattern='xxx'):
    for b in range(bars):
        u = t + b * BAR
        for i in (0, 1.5, 2.5) if pattern == 'run' else (0,) if pattern == 'half' else (0, 2): deep.lay(u + i * BEAT, I.drum('low'), g)
        for i in (1, 3) if pattern == 'run' else (2,) if pattern == 'half' else (): music.lay(u + i * BEAT, I.drum('iron'), g * 0.30, 0.15); deep.lay(u + i * BEAT, I.drum('mid'), g * 0.45)
        if pattern == 'run':
            for i in range(8): music.lay(u + i * BEAT / 2, I.drum('tick'), g * (0.10 if i % 2 else 0.06), -0.3)
tine = lambda g, o=0: (lambda t, n, d: music.lay(t, I.tine(hz(n) * 2 ** o), g, 0.12))
reed = lambda g, o=-1, cut=900: (lambda t, n, d: music.lay(t, I.reed(hz(n) * 2 ** o, d * 0.96, cut, 0.12, 0.3), g, -0.15))
brass = lambda g, o=-2, cut=640: (lambda t, n, d: music.lay(t, I.low_brass(hz(n) * 2 ** o, d * 0.94, 0.05, 0.25, cut), g, 0.0))
stab = lambda g: (lambda t, n, d: music.lay(t, I.pulse(hz(n), 0.11, 2200, 1.4), g, 0.25))

# I. the wheels start, and the tune with them; it stops when the droid does, a note short
t0 = round(at('R01', 520) / BEAT) * BEAT; walk(t0, 4, tine(0.115), P1)
music.lay(t0, I.reed(hz('A2'), BAR * 2, 420, 1.2, 0.6), 0.10); music.lay(t0 + 2 * BAR, I.reed(hz('C3'), BAR * 1.6, 420, 0.6, 1.2), 0.09)
# the gate: one low stroke for each of them
g0 = start('R03')
for i, k in enumerate((48, 72, 96, 120, 144)): deep.lay(at('R03', k), I.drum('low'), 0.42 + 0.05 * i); music.lay(at('R03', k), I.low_brass(hz('A1') * (1, 1, 1.0595, 1.0595, 1.0)[i], 0.34, 0.02, 0.25, 420 + 90 * i), 0.16 + 0.02 * i)
# II. the first round is the downbeat
D = at('R04', 84); n1 = int(round((start('R09') - D) / BAR)); engine(D, n1, 0.20, 380, 1100); drums(D, n1, 0.62, 'run'); walk(D, n1, stab(0.075), P2); walk(D + BAR, n1 - 1, brass(0.17), P3, 1); walk(D + 2 * BAR, n1 - 2, tine(0.07, 1), P1, 2)
deep.lay(at('R05', 134), I.boom(110, 26, 1.5, 0.09, 0.5, 0.5), 0.95); near.lay(at('R05', 134), I.clank(64, 1.6), 0.20)     # the hammer
# III. fire to fire: the floor drops out, then all three phrases
R = start('R09'); deep.lay(R, I.boom(90, 27, 3.2, 0.12, 1.3, 0.3), 0.95); nb = int(round((start('R11') - R) / BAR)); music.lay(R, I.reed(hz('A2'), 2 * BAR, 520, 0.02, 0.8), 0.16); music.lay(R, I.reed(hz('E3'), 2 * BAR, 520, 0.4, 0.8), 0.10)
walk(R, nb, brass(0.20, -2, 760), P3); drums(R + 2 * BAR, 2, 0.5, 'half'); G = R + 4 * BAR; engine(G, nb - 4, 0.17, 420, 1200); drums(G, nb - 4, 0.52, 'run'); walk(G + 2 * BAR, nb - 6, stab(0.06), P2, 2); walk(G + 4 * BAR, nb - 8, tine(0.055, 1), P1, 0)
# the charge: the engine climbs, and there is nothing under the release
S = start('R11'); REL = at('R11', 130)
for i in range(int((REL - S) / (6 * F)) - 2): music.lay(S + i * 6 * F, I.pulse(hz('A1') * 2 ** (i / 16), 0.08, 500 + 130 * i), 0.13 + 0.006 * i)
deep.lay(REL, I.boom(120, 24, 2.6, 0.09, 0.9, 0.5), 1.0)
# IV. the cells: the tune at half speed, through a wall
for b, bar in enumerate(P1[:3]):
    for i, n in enumerate(bar):
        if n: far.lay(start('R12') + 1.2 + (b * 4 + i) * BEAT * 1.5, I.tine(hz(n) / 2, 2.4, 0.5), 0.10, -0.2)
music.lay(start('R12') + 0.4, I.reed(hz('A2'), 6.2, 300, 2.0, 0.8, 0.002), 0.085); music.lay(start('R12') + 3.4, I.reed(hz('E3'), 3.0, 300, 1.6, 0.8, 0.002), 0.055)
# V. the chamber: no tune. Two low notes that do not agree, and his pulse
V = at('R14', 562); W = end('R14')
for n, g, p in [('A1', 0.22, -0.3), ('A#1', 0.20, 0.3), ('E2', 0.10, 0.0)]: music.lay(V, I.low_brass(hz(n), W - V - 0.1, W - V - 0.3, 0.12, 520), g, p)
u = W; i = 0
while u < at('R18', 40) - 0.05:
    deep.lay(u, I.drum('low'), 0.66); music.lay(u, I.low_brass(hz(('E2', 'F2', 'E2', 'D#2', 'E2', 'G2', 'F2', 'D#2')[i % 8]) / 1, 0.62, 0.03, 0.2, 620), 0.20); music.lay(u + BEAT, I.drum('iron'), 0.13, 0.2); deep.lay(u + BEAT * 1.5, I.drum('low'), 0.40); u += 2 * BEAT; i += 1
deep.lay(at('R18', 41), I.boom(80, 24, 2.4, 0.2, 0.8, 0.1), 0.9); near.lay(at('R18', 41), I.whoosh(0.8, 120, 900, 0.1, 0.2), 0.12)
for k in range(48, 214, 24): deep.lay(at('R18', k), I.drum('low'), 0.26 + 0.10 * (k % 48 == 0))
# VI. what he was: the tune's notes climb through every way the game has ever sounded
from scipy import signal as sg
def beep(f, d, kind):
    t = I.tt(d)
    if kind == 0: x = sg.square(2 * np.pi * f * t, 0.5)
    elif kind == 1: x = np.round(sg.sawtooth(2 * np.pi * f * t, 0.5) * 4) / 4
    elif kind == 2: x = np.repeat((sg.sawtooth(2 * np.pi * f * t) + sg.square(2 * np.pi * f * 1.5 * t) * 0.4)[::6], 6)[:len(t)]
    elif kind == 3: x = np.repeat((sg.sawtooth(2 * np.pi * f * t) + sg.sawtooth(2 * np.pi * f * 1.004 * t))[::3], 3)[:len(t)]
    else: return I.fade(I.reed(f, d, 1400 + 500 * kind, 0.005, 0.02), 0.002, 0.01)
    return I.fade(I.lp(x, 5000), 0.002, 0.01)
for i, (e, n) in enumerate(zip(['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7'], ['A4', 'C5', 'E5', 'F5', 'G5', 'A5', 'B5'])): music.lay(start(e), beep(hz(n) / (2 if i > 1 else 1), BY[e]['n'] * F, i), 0.10 + 0.02 * i); deep.lay(start(e), I.drum('mid'), 0.30 + 0.07 * i)
Q = start('R19'); rel = at('R19', 80); d = rel - Q - 0.12; music.lay(Q, I.reed(hz('E3'), d, 1100, d * 0.9, 0.03), 0.22); music.lay(Q, I.reed(hz('B3'), d, 1500, d * 0.95, 0.03), 0.18)
t = I.tt(d); music.lay(Q, I.fade(I.lp(sg.sawtooth(2 * np.pi * np.cumsum(110 * 2 ** (2 * (t / d) ** 2)) / SR), 2400) * (t / d) ** 2, 0.01, 0.01), 0.16)
deep.lay(rel, I.boom(140, 22, 3.0, 0.10, 1.2, 0.6), 1.15)
for n, g, p in [('A1', 0.34, 0), ('E2', 0.24, -0.3), ('A2', 0.2, 0.3), ('C3', 0.16, 0)]: music.lay(rel, I.low_brass(hz(n), 0.8, 0.01, 0.1, 1500), g, p)
# the white, and what is left of it
tz = I.tt(4.6); ring = (np.sin(2 * np.pi * hz('E6') * 2 * tz) + 0.4 * np.sin(2 * np.pi * 3951 * tz)) * np.exp(-tz / 1.1); CUT = Z + 0.05
# VII. after: the tune once, slowly; then the droid again, and this time all three phrases, small
af = start('R20') + 1.9
for i, n in enumerate(['A4', 'C5', 'E5', 'D5', 'B4']): music.lay(af + i * BEAT * 1.0, I.tine(hz(n), 2.6, 0.6), 0.09, 0.1)
Y = round(at('R21', 84) / BEAT) * BEAT; walk(Y, 4, tine(0.115), P1); walk(Y + 4 * BAR, 1, tine(0.115), P1); music.lay(Y + 4 * BAR + 0, I.reed(hz('A2'), BAR * 1.2, 420, 0.3, 0.8), 0.09)
walk(Y + 0 * BAR, 4, reed(0.050, -1, 620), P3); walk(Y + 2 * BAR, 2, (lambda t, n, d: music.lay(t, I.tine(hz(n) * 2, 0.8, 0.4), 0.032, 0.4)), P2, 2)
T = at('R21', 690); deep.lay(T, I.boom(62, 27.5, 4.0, 0.3, 1.8, 0.02), 0.55)
for n, g, p in [('A1', 0.16, 0), ('E2', 0.10, -0.4), ('A2', 0.08, 0.4), ('C3', 0.045, 0.2)]: music.lay(T, I.reed(hz(n), 2.4, 460, 0.9, 1.6, 0.002), g, p)

# ── THE DESK ──
small, big = I.hall(1.3, 3800, 0.010, 3), I.hall(3.6, 2600, 0.024, 5)
def share(tape, windows):
    """a send that is open only in some places: [(from, to, amount)]"""
    e = np.zeros(tape.n, np.float32)
    for a, b, g in windows: e[max(0, int(a * SR)):int(b * SR)] = g
    e = np.convolve(np.pad(e, 240, 'edge'), np.ones(481) / 481, 'valid')[:tape.n]; return tape.x * e
def through(x, ir): return np.stack([sg.fftconvolve(x[c], ir[c])[:x.shape[1]] for c in range(2)])
places = [(start('R01'), end('R08'), 0.16), (start('R09'), end('R11'), 0.14), (start('R12'), end('R13'), 0.34), (start('R14'), end('R18'), 0.42), (start('R19'), Z, 0.30), (start('R20'), end('R20'), 0.42), (start('R21'), SEC, 0.18)]
wet = through(share(fx, places) + share(near, places) * 0.9, big); wetm = through(music.x, small) * 0.20 + through(share(music, [(0, start('R03'), 0.35), (start('R12'), start('R14'), 0.4), (start('R20'), SEC, 0.4)]), big)
farx = I.lp(far.x, 1500, 1); farw = farx * 0.7 + through(farx, big) * 0.9
bed = rooms.x + farw
def level(x, t, g):  # a rider's hand: points (second, gain)
    return x * np.interp(np.arange(x.shape[1]) / SR, t, g).astype(np.float32)
stems = {'rooms': bed, 'effects': fx.x, 'foley': near.x, 'space': wet, 'score': music.x + wetm, 'low': deep.x + through(deep.x, small) * 0.12}

# ── THE FADERS ── how loud each stem stands in each part of the film, in LUFS (K-weighted, over the part). The balance inside a part is untouched.
def k_weight(x):
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]; b2, a2 = [1, -2, 1], [1, -1.99004745483398, 0.99007225036621]
    return sg.lfilter(b2, a2, sg.lfilter(b1, a1, x, axis=1), axis=1)
def lufs(kx, a, b): return -0.691 + 10 * np.log10((kx[:, int(a * SR):int(b * SR)] ** 2).mean(axis=1).sum() + 1e-12)
place = lambda first, last=None: (0.0 if first == 'black' else start(first), end(last or first))
FADERS = [  #        rooms  effects  foley  space  score   low
    ((0.0, end('R01')),            (-33, None, -27.5, -35, -28.5, -38)),
    (place('R03'),                 (-38, -27, -25, -34, -26, -25)),
    (place('R04'),                 (-37, -17, -30, -28, -26, -27)),
    (place('R15'),                 (-38, -16.5, None, -27, -20.5, -23)),
    (place('R05'),                 (-38, -16, None, -27, -20.5, -21)),
    (place('R08'),                 (-38, -14, None, -25, -20.5, -22)),
    (place('R09'),                 (-31, -25, None, -36, -21, -24)),
    (place('R10'),                 (-34, -16.5, None, -29, -22.5, -26)),
    (place('R11'),                 (-34, -15, None, -25, -24, -21)),
    (place('R12'),                 (-35, None, -31.5, -36, -30.5, -41)),
    (place('R13'),                 (-35, None, -26, -34, -38, None)),
    (place('R14'),                 (-34, None, -28.5, -34, -28, -30)),
    (place('R16'),                 (-37, -16.5, -34, -27, -22, -23)),
    (place('R17'),                 (-37, -16.5, -33, -27, -22, -23)),
    (place('R22'),                 (-37, -15.5, -33, -26, -21.5, -23)),
    (place('R18'),                 (-37, -18, -29, -28, -32, -25)),
    (place('E1'),                  (None, -17, None, -34, -19, -26)),
    (place('E2'),                  (None, -17, None, -34, -19, -25)),
    (place('E3'),                  (None, None, None, None, -18, -24)),
    (place('E4'),                  (None, -17, None, -34, -18.5, -23)),
    (place('E5'),                  (None, -17, None, -34, -18.5, -22)),
    (place('E6'),                  (None, -16.5, None, -34, -18, -21)),
    (place('E7'),                  (None, -16, None, -34, -18, -20)),
    ((start('R19'), Z),            (None, -14.5, None, -23, -17.5, -18)),
    ((Z, end('R20')),              (-34, None, -31, -36, -31, -43)),
    ((start('R21'), SEC),          (-35, None, -29.5, -37, -28, -33)),
]
report = []
for i, (name, x) in enumerate(list(stems.items())):
    kx = k_weight(x); g = np.ones(x.shape[1], np.float32); row = []
    for (a, b), want in FADERS:
        have = lufs(kx, a, b); db = 0.0 if want[i] is None or have < -75 else want[i] - have; row.append(round(db, 1)); g[int(round(a * SR)):int(round(b * SR))] = 10 ** (db / 20)
    w = int(0.03 * SR); g = np.convolve(np.pad(g, (w // 2, w - w // 2 - 1), 'edge'), np.ones(w) / w, 'valid'); stems[name] = x * g.astype(np.float32); report.append((name, row))
mix = sum(stems.values())
# hard silences: at the black, at the white, at the last cut
def gate(x, a, b, floor=0.0, rel=0.004):
    n = x.shape[1]; e = np.ones(n, np.float32); i, j = int(a * SR), int(b * SR); e[i:j] = floor; w = int(rel * SR); e[max(0, i - w):i] = np.linspace(1, floor, min(w, i)); return x * e
mix = gate(mix, end('R18'), start('E1')); mix = gate(mix, CUT, start('R20') - 0.3)
mix[:, int(Z * SR):int(Z * SR) + len(ring)] += (ring * np.interp(tz, [0, 0.02], [0, 1]) * 0.022).astype(np.float32)
# a ceiling, and nothing else
mix = I.hp(mix, 24, 2).astype(np.float32)
def ceiling(x, c=0.84, look=0.004):
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    up = sg.resample_poly(x, 4, 1, axis=1); pk = np.max(np.abs(up), axis=0).reshape(-1, 4).max(axis=1)[:x.shape[1]]; w = int(look * SR) * 2 + 1; g = np.minimum(1, c / np.maximum(maximum_filter1d(pk, w), 1e-9)); return x * uniform_filter1d(g, w).astype(np.float32)
mix = ceiling(mix * float(OPT.get('gain', 1.0)))
wavfile.write(OUT, SR, (np.clip(mix, -1, 1).T * 32767 * 1.0).astype(np.int16)); print(f'{SEC:.2f} s  peak {np.abs(mix).max():.3f}')
if 'stems' in OPT:
    os.makedirs(OPT['stems'], exist_ok=True)
    for k, x in stems.items(): wavfile.write(f"{OPT['stems']}/{k}.wav", SR, (np.clip(x.T, -1, 1) * 32767).astype(np.int16))
    for name, row in report: print(f'{name:8s}', row)
    K = {k: k_weight(x) for k, x in {**stems, 'MIX': mix}.items()}
    for c in CL: print(f"{c['at'] * F:6.2f} {c.get('take', c.get('tone')):6s}" + ''.join(f'{k} {lufs(x, c["at"] * F, (c["at"] + c["n"]) * F):6.1f}  ' for k, x in K.items()))
