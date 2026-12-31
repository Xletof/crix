"""THE SCORES of the three films. usage: python3 scores.py FILM MASTERS OUT.wav [--tall]
All of it is computed here and in band.py; the shots, blasts and steps are the game's own, from each clip's track, cut where the picture is cut."""
import sys
from band import *
B = 24                                                                              # frames in a beat (150 to the minute)
N = lambda s: hz(s)

class Band:
    """a small band that plays from any frame to any other"""
    def __init__(s, d): s.d = d; s.mem = {}
    def one(s, k, fn):
        if k not in s.mem: s.mem[k] = fn()
        return s.mem[k]
    def hit(s, tape, f, k, fn, g=1.0, pan=0.0): s.d[tape].lay(f * F, s.one(k, fn), g, pan)
    def kick(s, f, g=1.0): s.hit('drums', f, 'kick', kick, g)
    def snare(s, f, g=1.0): s.hit('drums', f, 'snare', lambda: snare(0.34, 185, 1.1), g * 0.8); s.hit('drums', f, 'clap', clap, g * 0.35)
    def hat(s, f, g=1.0, o=False): s.hit('drums', f, ('hat', o, int(f / 6) % 3), lambda: hat(0.06, o), g * 0.22, 0.25)
    def crash(s, f, g=1.0): s.hit('drums', f, 'crash', crash, g * 0.55)
    def tom(s, f, k='low', g=1.0): s.hit('drums', f, ('tom', k), lambda: I.drum(k), g)
    def bass(s, f, n, name, g=1.0, cut=900): s.hit('bass', f, ('b', name, n, cut), lambda: bass(N(name), n * F * 0.92, cut), g * 0.62)
    def lead(s, f, n, name, g=1.0, vib=0.0, pan=0.0): s.hit('lead', f, ('l', name, n), lambda: lead(N(name), n * F * 0.92, 3800, vib=vib), g * 0.34, pan)
    def chip(s, f, n, name, g=1.0, pan=0.0, duty=0.25): s.hit('chip', f, ('c', name, n, duty), lambda: chip(N(name), n * F, duty), g * 0.22, pan)
    def brass(s, f, n, name, g=1.0): s.hit('brass', f, ('br', name, n), lambda: I.low_brass(N(name), n * F, 0.03, 0.25, 1500), g * 0.5)
    def box(s, f, name, g=1.0, wob=0.0, pan=0.0): s.hit('box', f, ('x', name, wob), lambda: box(N(name), 1.7, wob), g * 0.42, pan)
    def beat(s, f0, beats, g=1.0, hats=2, kicks=(0, 1.5, 2), snares=(1, 3), fill=False, ghosts=True):
        """a break that starts on its own one, wherever that falls"""
        for b in range(beats):
            q = b % 4; last = fill and b >= beats - 1
            for k in kicks:
                if int(k) == q and not last: s.kick(f0 + (b + k % 1) * B, g)
            if q in snares and not last: s.snare(f0 + b * B, g)
            if last: [s.snare(f0 + b * B + 6 * i, g * (0.45 + 0.18 * i)) for i in range(4)]
            for i in range(hats): s.hat(f0 + b * B + i * B / hats, g * (1 if i == 0 else 0.6), o=(i == hats - 1 and q == 3))
            if ghosts and q == 2 and not last: s.snare(f0 + b * B + 18, g * 0.22)
    def line(s, f0, beats, roots, g=1.0, pat=(1, 0, 1, 1, 0, 1, 1, 0), cut=900):
        """eighths under the drums; one root a bar"""
        for e in range(beats * 2):
            r = roots[(e // 8) % len(roots)]
            if pat[e % 8]: s.bass(f0 + e * 12, 12, r, g, cut)
    def arp(s, f0, beats, chords, g=1.0, step=6, duty=0.25, voice=None):
        for i in range(int(beats * B / step)):
            c = chords[int(i * step // 96) % len(chords)]; n = c[[0, 1, 2, 3, 2, 1, 3, 2][i % 8] % len(c)]; (voice or s.chip)(f0 + i * step, step, n, g * (1 if i % 4 == 0 else 0.7), pan=(-0.35 if i % 2 else 0.35))
    def tune(s, f0, notes, g=1.0, voice=None):
        """notes: (beat, length in beats, name)"""
        for b, l, n in notes: (voice or s.lead)(f0 + b * B, l * B, n, g)

EM = [['E4', 'G4', 'B4', 'E5'], ['C4', 'E4', 'G4', 'C5'], ['G4', 'B4', 'D5', 'G5'], ['D4', 'F#4', 'A4', 'D5']]; ROOT = ['E1', 'C1', 'G1', 'D1']
HOOK = [(0, 0.5, 'E5'), (0.75, 0.25, 'E5'), (1, 0.5, 'G5'), (1.5, 0.5, 'B5'), (2, 1, 'A5'), (3, 0.5, 'G5'), (3.5, 0.5, 'E5'), (4, 0.5, 'C5'), (4.75, 0.25, 'C5'), (5, 0.5, 'E5'), (5.5, 0.5, 'G5'), (6, 1.5, 'F#5'), (7.5, 0.5, 'D5')]
def swoosh(d, f, sec=0.22, g=0.4): d['fx'].lay(f * F - sec * 0.55, I.whoosh(sec, 500, 5200, 0.55, 0.35), g)
def zap(sec=0.16): t = tt(sec); return fade(sg.square(2 * np.pi * np.cumsum(180 + 2400 * np.exp(-t / 0.03)) / SR) * np.exp(-t / 0.045) * 0.5 + hp(noise(sec), 3000) * np.exp(-t / 0.02) * 0.3, 0.0005, 0.02)
def keys(d, at, n, per=2.0, g=0.16):
    for i in range(n): d['fx'].lay((at + i * per) * F, key(), g * (0.8 + 0.2 * (i * 7 % 3)), -0.2 + 0.2 * (i % 3))
def tick(f=2100): t = tt(0.05); return fade(np.sin(2 * np.pi * f * t) * np.exp(-t / 0.006) + bp(noise(0.05), 1500, 6000) * np.exp(-t / 0.002) * 0.5, 0.0003, 0.01)

def devlog(d):
    b = Band(d); m = lambda n, k=0: d.E.marks[n] + k; fx = d['fx']
    d.game({'P01': 1.0, 'west': 0.9, 'mute': 0.5, 'button': 1.1})
    # before July there is no music in this game, and none in this film: a voice for every caption, a crack for every build
    for n, k in [('P01', 24), ('P01', 168), ('west', 40), ('space', 18), ('space', 102), ('sneak', 40), ('mute', 24), ('mute', 118)]: fx.lay(m(n, k) * F, pop(420), 0.55)
    for n in ('P02', 'P03', 'P06', 'P07', 'P08', 'P09', 'P10'): fx.lay(m(n) * F, zap(), 0.34); fx.lay(m(n) * F, kick(200, 55, 0.3), 0.5); swoosh(d, m(n), 0.2, 0.3)
    for n, w in (('P06', 20), ('P07', 41), ('P08', 46), ('P09', 29), ('P10', 18)): keys(d, m(n), int(min(w, 44) / 1), 1.0 if w > 30 else 2.0, 0.10)
    swoosh(d, m('west'), 0.4, 0.4)
    for i, (k, f) in enumerate([(192, 'E3'), (198, 'B3'), (204, 'E4'), (216, 'G4'), (222, 'F#4'), (228, 'D4'), (240, 'E4')]): d['string'].lay(m('west', k) * F, pluck(N(f), 2.2, 0.7), 0.75, -0.15 + 0.05 * i)
    for k in (192, 216): b.tom(m('west', k), 'low', 0.9)
    fx.lay(m('space') * F, I.struck([1400, 2210, 3170], [0.05, 0.03, 0.02], [0.4, 0.3, 0.2], 0.12), 0.0)
    for i in range(9): d['string'].lay(m('sneak', 12 + i * 24) * F, pluck(N(['E2', 'G2', 'E2', 'A2', 'E2', 'A#2', 'A2', 'G2', 'E2'][i]), 0.35, 0.2), 0.30)      # on its toes
    d['fx'].lay(m('swarm', 12) * F, slam(), 0.8); swoosh(d, m('swarm'), 0.5, 0.5)
    for k in (92, 188): d['fx'].lay(m('swarm', k) * F, I.boom(120, 38, 1.2), 0.45)
    # it IS playing: the same eight bars, sixty decibels down; then the commit that turned it up
    f0 = m('mute', 118) - 96
    # the band, which grows up as the game does
    A = m('drop'); b.crash(A); fx.lay(A * F, slam(), 1.0)
    b.beat(A, 8, fill=False); b.line(A, 8, ROOT); b.arp(A, 8, EM, 1.1); b.tune(A, HOOK, 1.0, lambda f, n, x, g: b.chip(f, n, x, g * 1.6, duty=0.5)); b.arp(m('mute', 22), 9, EM, 0.012)
    A = m('shrink'); w = tt(0.34); s0 = np.sin(2 * np.pi * np.cumsum(420 * np.exp(-w / 0.10) + 60) / SR) * np.exp(-w / 0.2); fx.lay((A + 12) * F, fade(s0, 0.002, 0.05), 0.5)                  # everything squeezes with him and holds its breath
    b.beat(A, 1, hats=0, kicks=(0,), snares=()); [d['fx'].lay((A + 24 + 12 * i) * F, tick(2100 if i % 2 else 1600), 0.22) for i in range(8)]
    fx.lay((m('pop') - 40) * F, riser(50 * F, 200, 2400), 0.35)
    A = m('pop'); b.crash(A, 1.0); b.beat(A, 4, hats=2, fill=True); b.line(A, 4, ['C1']); b.arp(A, 4, [EM[1]], 1.0)
    A = m('vader'); fx.lay(A * F, braam(41.2, 1.6), 0.55); b.beat(A, 6, kicks=(0, 0.5, 2), snares=(2,), hats=1); b.line(A, 6, ['E1', 'F1'], 1.0, cut=600); [b.brass(A + 48 * i, 36, x, 0.8) for i, x in enumerate(['E2', 'F2', 'E2'])]
    A = m('twice'); L = [(0, 0.5, 'E5'), (1, 0.5, 'G5'), (2, 0.5, 'A5'), (3, 0.5, 'B5'), (4, 0.5, 'A5'), (5, 0.5, 'G5')]                                                                       # and every note on it is played twice
    b.beat(A, 6, kicks=(0, 2), snares=(1, 3), hats=2, ghosts=False); [b.snare(A + B * i + 5, 0.55) for i in (1, 3, 5)]; [b.kick(A + B * i + 5, 0.55) for i in (0, 2, 4)]; b.line(A, 6, ['E1', 'C1']); b.tune(A, L, 0.9); b.tune(A + 5, L, 0.6)
    for i, n in enumerate(('P22', 'P19', 'P20', 'P21')): A = m(n); b.crash(A, 0.6); fx.lay(A * F, zap(), 0.22); b.beat(A, 2, hats=4, kicks=(0, 0.75), snares=(1,)); b.line(A, 2, [ROOT[i]]); b.arp(A, 2, [EM[i]], 0.9); b.tune(A, [(0, 1.8, EM[i][3])], 0.9)
    A = m('captain'); b.beat(A, 6, kicks=(0, 1.5, 2), hats=4); b.line(A, 6, ['E1', 'G1']); b.arp(A, 6, [EM[0], EM[2]], 0.6); b.tune(A, HOOK[:7], 0.8)
    A = m('fitting'); b.beat(A, 8, kicks=(0, 2), snares=(), hats=2, g=0.7); b.line(A, 8, ['C1', 'D1'], 0.8); [fx.lay((A + 48 + 12 * i) * F, I.clank(170 + 20 * i, 1.0), 0.10) for i in range(0)]
    A = m('him'); b.box(A, 'E5'); b.box(A + 6, 'G5'); b.box(A + 12, 'B5'); b.box(A + 18, 'E6'); b.beat(A + 48, 2, hats=4, kicks=(0,), snares=(1,), fill=True); fx.lay((A + 40) * F, riser(56 * F, 300, 3000), 0.3)
    A = m('button'); b.beat(A, 4, hats=2); b.line(A, 4, ['E1']); b.arp(A, 4, [EM[0]], 0.8); fx.lay((A + 40) * F, riser(62 * F, 180, 3600), 0.45)                                              # and then its own noise and nothing else
    A = m('floor2'); b.crash(A); b.beat(A, 4, hats=4, fill=True); b.line(A, 4, ['D1']); b.arp(A, 4, [EM[3]], 1.0); b.tune(A, [(0, 1, 'D5'), (1, 1, 'F#5'), (2, 1, 'A5'), (3, 1, 'B5')], 1.0)
    A = m('now0'); b.crash(A, 1.2); fx.lay(A * F, slam(), 0.8); b.beat(A, 12, hats=4, kicks=(0, 0.75, 1.5, 2, 2.75), fill=True); b.line(A, 12, ['E1', 'C1', 'D1'], 1.1, pat=(1,) * 8, cut=1300); b.arp(A, 12, [EM[0], EM[1], EM[3]], 0.9); b.tune(A, HOOK + [(8, 1, 'D5'), (9, 1, 'F#5'), (10, 1, 'A5'), (11, 1, 'D6')], 1.2)
    [b.brass(A + 96 * i, 90, x, 1.0) for i, x in enumerate(['E2', 'C2', 'D2'])]
    # four names, each in the manner of its day
    A = m('name0'); [b.chip(A + 6 * i, 6, x, 2.0, duty=0.5) for i, x in enumerate(['C5', 'E5', 'G5', 'C6', 'G5', 'C6'])]; fx.lay(A * F, slam(), 0.6)
    A = m('name1'); [d['string'].lay((A + 6 * i) * F, pluck(N(x), 1.6, 0.7), 0.8) for i, x in enumerate(['E3', 'B3', 'E4', 'G4', 'F#4', 'E4'])]; b.tom(A, 'low', 1.2)
    A = m('name2'); [b.lead(A + 12 * i, 12, x, 1.4) for i, x in enumerate(['C5', 'D5', 'E5', 'F#5'])]; b.snare(A + 24, 0.7); b.snare(A + 36, 0.9); b.snare(A + 42, 1.0); fx.lay((A - 6) * F, riser(54 * F, 300, 4200), 0.45); fx.lay(A * F, slam(), 0.6)
    A = m('logo'); [(fx.lay((A + 6 * i) * F, slam(), 0.55 + 0.15 * i), b.lead(A + 6 * i, 6, x, 1.4)) for i, x in enumerate(['E5', 'G5', 'A5', 'B5'])]; b.crash(A + 18, 1.4)
    [b.brass(A + 18, 170, x, 1.0) for x in ('E1', 'E2', 'B2')]; [b.lead(A + 24, 150, x, 0.7, pan=p) for x, p in (('E4', -0.3), ('B4', 0.3), ('E5', 0))]; b.tom(A + 48, 'low', 1.0); b.tom(A + 96, 'low', 0.7)
    [b.box(A + 224 + 24 * i, x, 0.8) for i, x in enumerate(['E5', 'G5', 'A5'])]; b.box(A + 312, 'E6', 1.0); fx.lay((A + 312) * F, pop(620), 0.25)
    d.part('P01', 189, 14, (m('black') + 6) * F, 1.1)                                        # the first gun, once more
    return dict(level=dict(game=2.5, fx=-1.5, drums=-6.5, bass=0, lead=-0.5, chip=0, brass=-4, box=-2, string=-3), wet=dict(lead=(1.4, 0.10), chip=(0.9, 0.05), box=(2.2, 0.25), string=(2.4, 0.28), brass=(1.8, 0.14), fx=(1.6, 0.05)), target=-14.5,
                duck=[(m('button', 100) * F, m('floor2') * F, k, -60) for k in ('drums', 'bass', 'chip', 'lead')])

def count(d):
    b = Band(d); m = lambda n, k=0: d.E.marks[n] + k; fx = d['fx']; d.game({'two': 0.7}); A = m('five'); d.part('T05', 0, 150, A * F, 1.1); d.part('T05', 150, 100, (A + 164) * F, 1.2)
    big = lambda f, g=1.0, note=36.7: (fx.lay(f * F, slam(), g), fx.lay(f * F, braam(note, 1.5), 0.32 * g))
    pulse = lambda f0, beats, g=0.5, note='D1': [b.bass(f0 + 6 * i, 6, note, g * (1 if i % 4 == 0 else 0.55), 420) for i in range(beats * 4)]
    clock = lambda f0, n, g=0.3: [fx.lay((f0 + B * i) * F, tick(1900 if i % 2 else 2500), g) for i in range(n)]
    A = m('one'); clock(A, 4); big(A + 96); clock(A + 120, 7); pulse(A + 144, 6, 0.5); b.tom(A + 144, 'low', 1.1); [b.tom(A + 144 + 48 * i, 'low', 0.8) for i in (1, 2)]; fx.lay((A + 240) * F, riser(48 * F, 160, 2200), 0.3)
    A = m('two'); big(A, 0.9); b.tom(A + 24, 'low', 1.0); b.beat(A + 48, 10, hats=2, kicks=(0, 1.5, 2), fill=True); b.line(A + 48, 10, ['D1', 'A#0', 'C1'], 0.9); b.arp(A + 48, 10, [['D4', 'F4', 'A4', 'D5'], ['A#3', 'D4', 'F4', 'A#4'], ['C4', 'E4', 'G4', 'C5']], 0.6)
    A = m('three'); big(A); b.tom(A + 24, 'low', 1.0); pulse(A + 48, 5, 0.6); fx.lay((A + 120) * F, riser(48 * F, 200, 2600), 0.35); big(A + 168, 0.6, 32.7); pulse(A + 192, 2, 0.5, 'C1'); big(A + 240, 0.7, 29.1); clock(A + 264, 2, 0.4)
    for i, n in enumerate(('four', 'four2', 'four3', 'four4')): A = m(n); big(A, 0.75, [36.7, 43.65, 49.0, 27.5][i]); b.beat(A, 2, hats=4, kicks=(0, 0.75), snares=(1,)); b.line(A, 2, [['D1', 'F1', 'G1', 'A0'][i]], 1.0); b.tune(A, [(0, 0.5, ['D5', 'F5', 'G5', 'A5'][i]), (0.75, 1.1, ['D5', 'F5', 'G5', 'A5'][i])], 0.8)
    A = m('five'); big(A, 0.9); b.tom(A + 36, 'low', 0.9); pulse(A + 48, 4, 0.6); fx.lay((A + 58) * F, riser(92 * F, 120, 4200), 0.6); fx.lay((A + 150) * F, I.boom(95, 28, 2.6, 0.08, 0.7)[:n_of(0.2)] * np.linspace(1, 0, n_of(0.2)), 0.9); fx.lay((A + 164) * F, I.boom(95, 28, 2.6, 0.08, 0.7), 0.9); fx.lay((A + 164) * F, crash(1.6), 0.4)
    A = m('six'); big(A, 0.9); b.tom(A + 24, 'low', 0.9); pulse(A + 48, 6, 0.55)
    for i in range(6): f = A + 186 + 24 * i; b.kick(f, 1.1); b.snare(f, 0.7); fx.lay(f * F, I.clank(110 + 14 * i, 1.0), 0.18); b.lead(f, 20, ['D5', 'C5', 'A4', 'G4', 'F4', 'D4'][i], 1.0); b.brass(f, 20, ['D2', 'C2', 'A1', 'G1', 'F1', 'D1'][i], 1.0)
    [b.hat(A + 168 + 6 * i, 0.8) for i in range(28)]
    A = m('vader'); d['sab'].lay((A - 40) * F, I.saber(6.0), 0.16); fx.lay((A + 96) * F, slam(), 1.0); fx.lay((A + 96) * F, braam(27.5, 2.6), 0.75); fx.lay((A + 144) * F, braam(29.1, 2.4), 0.75); b.tom(A + 144, 'low', 1.3); [b.tom(A + 192 + 12 * i, 'low', 0.5 + 0.12 * i) for i in range(5)]
    A = m('back0'); R = ['D1', 'A#0', 'G0', 'A0']; b.crash(A, 1.2)
    b.beat(A, 12, hats=4, kicks=(0, 0.5, 1.5, 2, 2.75), fill=True, g=1.05); b.line(A, 12, R, 1.1, pat=(1,) * 8, cut=1100); T = [(0, 1, 'D5'), (1, 0.5, 'F5'), (1.5, 0.5, 'E5'), (2, 1, 'D5'), (3, 1, 'A4'), (4, 1, 'A#4'), (5, 0.5, 'D5'), (5.5, 0.5, 'C5'), (6, 2, 'A#4'), (8, 1, 'G4'), (9, 1, 'A#4'), (10, 1, 'A4'), (11, 1, 'C#5')]; b.tune(A, T, 1.0)
    for i in range(4): x = m(f'back{i}'); fx.lay(x * F, slam(), 0.55); b.brass(x, 66, ['D2', 'A#1', 'G1', 'A1'][i], 1.1); swoosh(d, x, 0.3, 0.35)
    A = m('fifteen'); big(A, 1.0); b.tom(A + 24, 'low', 0.8)
    for i in range(15): fx.lay((A + 42 + 6 * i) * F, key(), 0.22); b.chip(A + 42 + 6 * i, 6, ['D4', 'F4', 'A4', 'D5', 'F5', 'A5', 'G5', 'E5', 'C5', 'E5', 'G5', 'A5', 'C6', 'D6', 'F6'][i], 1.6); b.kick(A + 42 + 6 * i, 0.4 if i % 2 else 0.7)
    A = m('how'); keys(d, A, 17, 1.6, 0.2)
    A = m('rush'); n = (m('name') - A) // B; b.crash(A, 1.2); fx.lay(A * F, slam(), 0.8); b.beat(A, n, hats=4, kicks=(0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5), snares=(1, 3), fill=True); b.line(A, n, R, 1.1, pat=(1,) * 8, cut=1400); b.tune(A, [(q * 1.0, 0.95, x) for q, x in enumerate(['D5', 'F5', 'A5', 'G5', 'A#5', 'A5', 'G5', 'F5', 'G5', 'A5', 'A#5', 'C6'][:n])], 1.1); fx.lay((m('name') - 150) * F, riser(150 * F, 140, 5200), 0.8); fx.lay((A + 24) * F, slam(), 0.5)
    [b.snare(m('name') - 72 + 6 * i, 0.3 + 0.06 * i) for i in range(12)]
    A = m('name'); fx.lay(A * F, crash(2.0), 0.35)
    for i, x in enumerate(['D', 'F', 'G', 'A']): f = A + 48 + 24 * i; fx.lay(f * F, slam(), 1.0); b.brass(f, 22 if i < 3 else 210, x + '1', 1.4); b.brass(f, 22 if i < 3 else 210, x + '2', 1.0); b.lead(f, 22 if i < 3 else 200, x + '4', 1.2); b.lead(f, 22 if i < 3 else 200, x + '5', 0.7)
    b.crash(A + 120, 1.5); [b.lead(A + 120, 200, x, 0.6, pan=p) for x, p in (('D4', -0.3), ('F#5', 0.3), ('D5', 0))]; b.tom(A + 168, 'low', 1.1); b.tom(A + 216, 'low', 0.8)
    A = m('zero'); d['sab'].lay((A + 60) * F, I.saber(2.2), 0.3)
    return dict(level=dict(game=2.5, fx=-2.5, drums=-6.5, bass=1.5, lead=-0.5, chip=2, brass=-4, sab=-2), wet=dict(lead=(1.8, 0.14), brass=(2.4, 0.2), fx=(2.2, 0.09), drums=(1.0, 0.04), sab=(2.0, 0.2)), target=-14.5)

SCALE = dict(white='C5', green='D5', red='E5', orange='F5', blue='G5', purple='A5', gray='B5')
def colours(d):
    b = Band(d); m = lambda n, k=0: d.E.marks[n] + k; fx = d['fx']; d.game(); d.part('C04', d.E.pick(34, 14), 100, m('orange') * F, 1.1)
    # the tune: eight beats a verse, over a tuba that is doing its best
    V = [(0, 'G5'), (0.5, 'E5'), (1, 'C5'), (1.5, 'E5'), (2, 'G5'), (3, 'E5'), (4, 'F5'), (4.5, 'D5'), (5, 'B4'), (5.5, 'D5'), (6, 'F5'), (7, 'D5')]; OOM = ['C2', 'G2', 'C2', 'G2', 'G1', 'D2', 'G1', 'B1']
    def verse(f0, beats, g=1.0, wob=0.0, start=0):
        for r in range(0, beats, 8):
            for q, x in V:
                if r + q < beats: b.box(f0 + (r + q) * B, x, 0.62 * g, wob, 0.15 if q % 1 else -0.15)
        for q in range(beats): d['tuba'].lay((f0 + q * B) * F, b.one(('t', OOM[q % 8]), lambda x=OOM[q % 8]: tuba(N(x), 0.22)), 0.30 * g); q % 2 and d['tuba'].lay((f0 + q * B) * F, b.one('ch', lambda: hat(0.05)), 0.05 * g)
    def ring(f, x, g=1.0): [b.box(f, y, g * v) for y, v in ((x, 1.3), (x[:-1] + str(int(x[-1]) + 1), 0.5))]; fx.lay(f * F, pop(330), 0.3); swoosh(d, f + 4, 0.24, 0.35)
    A = m('cover'); keys(d, A + 12, 10, 1.4, 0.08); [(b.box(A + 38 + 6 * i, x, 0.9), fx.lay((A + 41 + 6 * i) * F, pop(300 + 40 * i), 0.3)) for i, x in enumerate(['C5', 'D5', 'E5', 'F5', 'G5', 'A5'])]; keys(d, A + 84, 9, 2, 0.1); b.box(A + 108, 'C5'); b.box(A + 108, 'E5'); b.box(A + 108, 'G5')
    for i, (c, x) in enumerate(SCALE.items()): ring(m(c + '0'), x)
    verse(m('white'), 6, 0.9); verse(m('white', 240), 0)
    verse(m('green'), 8, 0.9); verse(m('red'), 3, 0.9)
    for i in range(3): fx.lay(m(f'red{i + 1}') * F, slam(), 0.35 + 0.1 * i); b.box(m(f'red{i + 1}'), ['E5', 'F5', 'F#5'][i], 1.0, 0.004 * (i + 1))
    fx.lay(m('red3', 30) * F, slam(), 0.6); fx.lay((m('orange0') - 40) * F, riser(40 * F, 250, 2600), 0.35)
    fx.lay(m('orange0') * F, I.boom(110, 34, 1.6), 0.9); fx.lay(m('orange', 48) * F, I.boom(100, 30, 2.2), 0.7)
    verse(m('orange', 96), 3, 0.7, 0.006); verse(m('blue'), 4, 0.85, 0.004); verse(m('blue2'), 5, 0.85, 0.006)
    A = m('purple'); [b.box(A + 24 * i, x, 0.7, 0.01) for i, x in enumerate(['A4', 'E5', 'A4', 'E5'])]; [fx.lay((A + 120 + 24 * i) * F, tick(1500), 0.16) for i in range(5)]
    A = m('gray'); [b.box(A + 48 * i, x, 0.6, 0.014) for i, x in enumerate(['B4', 'F5', 'B4'])]
    # black has no note
    A = m('black0'); fx.lay(A * F, I.boom(70, 28, 2.0), 0.45); L = m('flash0') - A; d['low'].lay((A + 60) * F, I.room_chamber((L - 60) * F), 0.35)
    fx.lay(m('black', 170) * F, slam(), 0.9); d['sab'].lay(m('black', 168) * F, I.saber((L - 60 - 168) * F + 0.3), 0.30); fx.lay(m('black', 206) * F, braam(32.7, 1.9), 0.85); [b.tom(m('black', 252 + 12 * i), 'low', 0.5 + 0.15 * i) for i in range(4)]
    # the same tune, in the dark
    A = m('flash0'); L = (m('rev') - A) // B; D = {'G5': 'G5', 'E5': 'D#5', 'C5': 'C5', 'F5': 'F5', 'D5': 'D5', 'B4': 'B4'}; b.crash(A, 1.3)
    b.beat(A, L, hats=4, kicks=(0, 0.5, 1.5, 2, 2.75), fill=True, g=1.05); b.line(A, L, ['C1', 'G0', 'G#0', 'G0'], 1.15, pat=(1,) * 8, cut=1100)
    for r in range(0, L, 8): [b.lead(A + (r + q) * B, 11 if q % 2 == 0 and q not in (2, 3, 6, 7) or q % 1 else 22, D[x], 1.1) for q, x in V if r + q < L]; [b.lead(A + (r + q) * B, 11, D[x][:-1] + '4', 0.6) for q, x in V if r + q < L]
    [b.brass(A + 96 * i, 88, x, 1.1) for i, x in enumerate(['C2', 'G1', 'G#1', 'G1']) if 96 * i < L * B]
    for i in range(5): fx.lay(m(f'flash{i}') * F, slam(), 0.6)
    for i, x in enumerate(SCALE.values()): f = m('rev') + 24 * i; ring(f, x, 1.0); b.lead(f, 22, x, 0.9); b.kick(f, 1.0); b.kick(f + 12, 0.7); b.snare(f + 12, 0.35 + 0.09 * i); b.bass(f, 22, ['C1', 'D1', 'E1', 'F1', 'G1', 'A1', 'B1'][i])
    # seven notes up, and wait
    A = m('quiz0'); fx.lay(A * F, pop(300), 0.4); swoosh(d, A, 0.2, 0.3)
    A = m('quiz'); [fx.lay((A + 24 * i) * F, tick(1500 if i % 2 else 2000), 0.26 + 0.02 * i) for i in range(9)]; [b.box(A + 48 * i, 'B4', 0.4 + 0.08 * i, 0.01) for i in range(1, 5)]; fx.lay((A + 228 - 96) * F, riser(96 * F, 150, 4600), 0.7); [b.snare(A + 228 - 48 + 6 * i, 0.2 + 0.09 * i) for i in range(8)]
    A = A + 228; fx.lay(A * F, slam(), 1.2); b.crash(A, 1.6); [b.brass(A, 180, x, 1.1) for x in ('C1', 'C2', 'G2')]; [b.lead(A, 180, x, 0.8, pan=p) for x, p in (('C5', 0), ('E5', 0.3), ('G4', -0.3), ('C6', 0))]; b.tom(A + 48, 'low', 1.0); ring(A + 120, 'C6', 1.0); [b.box(A + 126 + 6 * i, x, 0.7) for i, x in enumerate(['E6', 'G6'])]
    A = m('next'); ring(A, 'G5', 0.8); b.box(A + 24, 'E5', 0.9); b.box(A + 24, 'C5', 0.9); fx.lay((A + 24) * F, pop(300), 0.35); b.box(m('circle', 12), 'C5', 0.9, 0.012)
    return dict(level=dict(game=3.0, fx=-2.5, drums=-7, bass=-1, lead=-3, brass=-6, box=-2, tuba=0, low=-6, sab=-4), wet=dict(box=(1.6, 0.16), lead=(1.6, 0.12), brass=(2.2, 0.16), fx=(1.8, 0.07), tuba=(0.8, 0.08)), target=-14.5)

def boom(path, f, breath=7):
    """the name comes down on frame f: a breath, then the finished mix steps back for a deep hit. Nothing else in the file moves"""
    from scipy.io import wavfile
    sr, x = wavfile.read(path); q = round(F * sr); a, b = f * q, (f + 90) * q; pre = breath * q; t = np.arange(b - a) / sr; top = np.abs(x).max()
    g = np.concatenate([np.interp(np.arange(pre), [0, pre * 0.6, pre * 0.93, pre], [1, 0.30, 0.30, 1]), 1 - 0.48 * np.exp(-(t / 0.34) ** 2)])
    low = I.boom(120, 29, 1.5, 0.075, 0.55, 0.3)[:b - a]; hit = np.zeros(b - a); hit[:len(low)] += low; c = slam()[:b - a]; hit[:len(c)] += 0.45 * c; hit *= np.interp(t, [0, 1.2, 1.5], [1, 1, 0]); hit /= np.abs(hit).max()
    y = x[a - pre:b].astype(np.float64) * g[:, None]; y[pre:] += 0.60 * top * hit[:, None]; e = np.abs(y).max(1); w = int(0.004 * sr); need = np.minimum(1, top / np.maximum(e, 1e-9))
    need = np.lib.stride_tricks.sliding_window_view(np.pad(need, (w, w), constant_values=1), 2 * w + 1).min(1); k = np.hanning(2 * w + 1); need = np.convolve(np.pad(need, w, constant_values=1), k / k.sum(), 'valid'); x[a - pre:b] = np.clip(y * need[:, None], -top, top); wavfile.write(path, sr, x)

if __name__ == '__main__':
    A = [x for x in sys.argv[1:] if not x.startswith('--')]; d = Desk(A[0], A[1], '--tall' in sys.argv); d.mix(A[2], **globals()[A[0]](d)); 'boom' in d.E.marks and boom(A[2], d.E.marks['boom'], d.E.marks['breath'])
