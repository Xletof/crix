"""ROUNDS: the sound workshop. Everything here is computed; there are no samples and no libraries of sounds.
Mono instruments return float32 arrays at 48 kHz. `Tape` is the desk they are laid on."""
import numpy as np
from scipy import signal as sg

SR = 48000
rng = np.random.default_rng(327)
A4 = 440.0
NOTE = {'C': -9, 'D': -7, 'E': -5, 'F': -4, 'G': -2, 'A': 0, 'B': 2}


def hz(name):
    """'A4' -> 440"""
    return A4 * 2 ** ((NOTE[name[0]] + (1 if '#' in name else 0) + 12 * (int(name[-1]) - 4)) / 12)


def n_of(sec): return max(1, int(round(sec * SR)))
def tt(sec): return np.arange(n_of(sec)) / SR
def noise(sec): return rng.standard_normal(n_of(sec)).astype(np.float32)


def lp(x, f, order=2): return sg.sosfilt(sg.butter(order, min(f, SR * 0.45), 'low', fs=SR, output='sos'), x, axis=-1)
def hp(x, f, order=2): return sg.sosfilt(sg.butter(order, f, 'high', fs=SR, output='sos'), x, axis=-1)
def bp(x, a, b, order=2): return sg.sosfilt(sg.butter(order, [a, min(b, SR * 0.45)], 'band', fs=SR, output='sos'), x, axis=-1)


def unit(x, peak=1.0):
    m = np.max(np.abs(x)) or 1
    return x * (peak / m)


def fade(x, a=0.005, b=0.005):
    x = np.array(x, dtype=np.float32); na, nb = min(n_of(a), x.shape[-1]), min(n_of(b), x.shape[-1])
    x[..., :na] *= np.sin(np.linspace(0, np.pi / 2, na)) ** 2; x[..., -nb:] *= np.cos(np.linspace(0, np.pi / 2, nb)) ** 2
    return x


def curve(points, n):
    """Piecewise curve through (second, value), one value per sample."""
    return np.interp(np.arange(n) / SR, [p[0] for p in points], [p[1] for p in points])


def drift(sec, rate, depth=1.0):
    """slow random movement, smooth, about -1..1"""
    k = max(4, int(sec * rate) + 4); p = rng.uniform(-1, 1, k)
    from scipy.interpolate import CubicSpline
    return depth * CubicSpline(np.arange(k), p)(np.linspace(1, k - 2, n_of(sec)))


# ── ROOMS ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
def brown(sec, f=80): return unit(hp(lp(np.cumsum(noise(sec + 0.5)) * 0.02, f, 2), 18, 2)[n_of(0.5):][:n_of(sec)])


def wide(fn, *a, **k):
    """two takes of the same noise, one per ear"""
    return np.stack([fn(*a, **k), fn(*a, **k)])


def room_space(sec):
    t = tt(sec); low = wide(brown, sec, 70) * (0.75 + 0.25 * drift(sec, 0.12))
    hull = sum(np.sin(2 * np.pi * f * t + p) * g for f, p, g in [(27.5, 0, 0.5), (55.0, 1, 0.35), (55.35, 2, 0.35), (82.6, 0.5, 0.12)])
    air = wide(lambda s: bp(noise(s), 300, 900), sec); air = air * (0.03 + 0.02 * drift(sec, 0.2))
    return low * 0.55 + hull * 0.35 + air


def room_hangar(sec):
    t = tt(sec); low = wide(brown, sec, 160) * 0.5
    vent = wide(lambda s: bp(noise(s), 700, 2600, 1), sec) * 0.018 * (1 + 0.3 * drift(sec, 0.4))
    hum = (np.sin(2 * np.pi * 60 * t) * 0.10 + np.sin(2 * np.pi * 119.6 * t) * 0.05 + np.sin(2 * np.pi * 180.3 * t) * 0.02) * (1 + 0.15 * drift(sec, 0.5))
    return low + vent + hum


def room_reactor(sec):
    t = tt(sec); beat = 0.55 + 0.45 * np.sin(2 * np.pi * t / 1.2 - np.pi / 2) ** 2
    throb = (np.sin(2 * np.pi * 41.2 * t) + 0.5 * np.sin(2 * np.pi * 82.4 * t + 0.4) + 0.2 * np.sin(2 * np.pi * 123.7 * t)) * beat * 0.42
    fire = wide(lambda s: bp(noise(s), 120, 520), sec); lick = 0.6 + 0.4 * np.abs(drift(sec, 7)); fire = fire * lick * 0.12
    crack = np.zeros((2, n_of(sec)), np.float32)
    for _ in range(int(sec * 7)):
        i = rng.integers(0, n_of(sec) - 900); g = rng.uniform(0.01, 0.05); crack[rng.integers(0, 2), i:i + 300] += noise(300 / SR) * np.exp(-np.arange(300) / 40) * g
    return throb + fire + hp(crack, 900) + wide(brown, sec, 120) * 0.35


def room_cells(sec):
    t = tt(sec); buzz = sum(np.sin(2 * np.pi * 100 * k * t + k) * g for k, g in [(1, 0.10), (2, 0.05), (3, 0.045), (5, 0.018), (7, 0.012), (11, 0.006)])
    flick = np.ones(n_of(sec)); i = 0
    while i < len(flick):
        i += int(rng.uniform(0.5, 2.6) * SR); w = int(rng.uniform(0.03, 0.12) * SR); flick[i:i + w] *= 0.35
    buzz = buzz * lp(flick, 60, 1)
    out = wide(brown, sec, 110) * 0.3 + np.stack([buzz * 0.55, np.roll(buzz, 37) * 0.45]) + wide(lambda s: bp(noise(s), 180, 420), sec) * 0.012
    return out


def room_chamber(sec):
    t = tt(sec); lo = np.stack([np.sin(2 * np.pi * 41.2 * t) + 0.6 * np.sin(2 * np.pi * 61.7 * t), np.sin(2 * np.pi * 41.9 * t) + 0.6 * np.sin(2 * np.pi * 62.3 * t)]) * 0.24 * (0.7 + 0.3 * drift(sec, 0.25))
    glass = sum(np.sin(2 * np.pi * f * t + p) * (0.5 + 0.5 * np.sin(2 * np.pi * r * t + p)) for f, p, r in [(1318.5, 0, 0.11), (1760.7, 1, 0.07), (2637, 2, 0.13)]) * 0.0022
    return lo + glass + wide(brown, sec, 90) * 0.42 + wide(lambda s: bp(noise(s), 240, 700), sec) * 0.008


ROOMS = {'space': room_space, 'hangar': room_hangar, 'reactor': room_reactor, 'cells': room_cells, 'chamber': room_chamber}


# ── THINGS ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
def struck(freqs, decays, gains, sec, bright=0.0):
    t = tt(sec); x = sum(g * np.sin(2 * np.pi * f * t + i) * np.exp(-t / d) for i, (f, d, g) in enumerate(zip(freqs, decays, gains)))
    if bright: x = x + hp(noise(sec), 1800) * np.exp(-t / 0.006) * bright
    return fade(x, 0.0004, 0.02)


def plate(f=210, size=1.0):
    """a small wheel over the seam between two deck plates"""
    r = [1, 2.32, 3.87, 5.11, 7.4]; return struck([f * k * rng.uniform(0.985, 1.015) for k in r], [0.05 * size, 0.03, 0.022, 0.014, 0.01], [1, 0.55, 0.4, 0.3, 0.16], 0.24, 0.10)


def step(weight=1.0, floor='deck'):
    """a boot"""
    t = tt(0.32); heel = np.sin(2 * np.pi * (62 + 40 * np.exp(-t / 0.012)) * t) * np.exp(-t / 0.045)
    scuff = bp(noise(0.32), 700, 3200) * (np.exp(-t / 0.014) * 0.30 + np.exp(-((t - 0.07) / 0.018) ** 2) * 0.10)
    ring = struck([188, 431, 702, 1190], [0.09, 0.06, 0.04, 0.02], [0.3, 0.2, 0.12, 0.06], 0.32) if floor == 'deck' else struck([2100, 3170], [0.012, 0.008], [0.16, 0.1], 0.32)
    return fade((heel * 0.9 * weight + scuff + ring * 0.6), 0.001, 0.05)


def clank(f=140, sec=2.4):
    r = np.array([1, 1.58, 2.24, 2.91, 3.77, 5.03, 6.4]) * f * rng.uniform(0.97, 1.03, 7); return struck(r, np.array([0.8, 0.6, 0.45, 0.3, 0.2, 0.12, 0.08]), [0.6, 0.8, 0.5, 0.45, 0.3, 0.25, 0.15], sec, 0.3)


def boom(f0=95, f1=34, sec=1.6, drop=0.06, decay=0.5, click=0.25):
    t = tt(sec); f = f1 + (f0 - f1) * np.exp(-t / drop); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / decay)
    x = np.tanh(x * 1.6) / np.tanh(1.6) + lp(noise(sec), 900) * np.exp(-t / 0.02) * click
    return fade(x, 0.0008, 0.1)


def door(sec=1.1, shut=True):
    """a blast door: hydraulics, then weight"""
    t = tt(sec); hiss = bp(noise(sec), 900, 5200) * np.exp(-((t - 0.16) / 0.13) ** 2) * 0.20
    run = np.sign(np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, 0.4], [70, 128] if not shut else [128, 74])) / SR)) * np.interp(t, [0, 0.03, 0.36, 0.42], [0, 1, 1, 0]); run = lp(run, 420) * 0.22
    x = hiss + run; b = boom(120, 38, sec - 0.4, 0.05, 0.22, 0.7) * (1.0 if shut else 0.55); i = n_of(0.4); m = min(len(b), len(x) - i); x[i:i + m] += b[:m]
    c = clank(96, sec - 0.4)[:m] * (0.35 if shut else 0.18); x[i:i + m] += c
    return fade(x, 0.003, 0.12)


def whoosh(sec, f0=200, f1=1400, peak=0.5, tail=0.35):
    """something heavy going past"""
    t = tt(sec); env = np.where(t < sec * peak, (t / (sec * peak)) ** 2.2, np.exp(-(t - sec * peak) / tail)); out = np.zeros((2, len(t)))
    for ch in range(2):
        x = noise(sec); y = np.zeros(len(t)); blk = 1024; zi = None
        for i in range(0, len(t), blk):
            c = f0 + (f1 - f0) * env[i]; sos = sg.butter(1, [c * 0.6, min(c * 1.6, 20000)], 'band', fs=SR, output='sos'); zi = np.zeros((sos.shape[0], 2)) if zi is None else zi
            y[i:i + blk], zi = sg.sosfilt(sos, x[i:i + blk], zi=zi)
        out[ch] = y * env
    return fade(unit(out), 0.01, 0.1)


def ion(sec, f0=92, f1=150, peak=0.45):
    """a fighter's engines, ours: two detuned reeds through a shaking throat"""
    t = tt(sec); f = np.interp(t, [0, sec * peak, sec], [f0, f1, f0 * 0.72]); ph = 2 * np.pi * np.cumsum(f) / SR
    x = sg.sawtooth(ph) + sg.sawtooth(ph * 1.513 + 1) * 0.7 + sg.sawtooth(ph * 2.02) * 0.3; x = x * (1 + 0.35 * np.sin(2 * np.pi * 31 * t)); x = bp(x, 160, 1500, 1)
    env = np.exp(-((t - sec * peak) / (sec * 0.2)) ** 2); return fade(unit(np.tanh(unit(x) * 2.2)) * env, 0.05, 0.1)


def chirp(kind=0):
    """the droid's voice: three words of its own"""
    say = {0: [(0.00, 0.07, 880, 1244), (0.10, 0.05, 1318, 1046)], 1: [(0.00, 0.05, 1318, 1318), (0.07, 0.05, 988, 988), (0.14, 0.11, 784, 1175)], 2: [(0.0, 0.035, 1568, 2093), (0.045, 0.035, 1760, 2349), (0.09, 0.035, 1976, 2637), (0.135, 0.05, 2093, 1568)], 3: [(0.0, 0.16, 659, 587)]}[kind]
    out = np.zeros(n_of(0.4), np.float32)
    for at, d, a, b in say:
        t = tt(d); f = np.linspace(a, b, len(t)); ph = 2 * np.pi * np.cumsum(f) / SR; x = np.sin(ph + 1.6 * np.sin(ph * 2.01) * np.exp(-t / 0.03)) * np.sin(np.pi * np.linspace(0, 1, len(t))) ** 0.6; i = n_of(at); out[i:i + len(x)] += x
    return fade(lp(hp(out, 400), 6200), 0.002, 0.03)


def saber(sec, base=73.4):
    """a held blade: two beating reeds and a breath of static"""
    t = tt(sec); w = 1 + 0.004 * np.sin(2 * np.pi * 5.3 * t) + 0.01 * drift(sec, 2); ph = 2 * np.pi * np.cumsum(base * w) / SR
    x = sg.sawtooth(ph) * 0.5 + sg.sawtooth(ph * 1.0071 + 1) * 0.5 + np.sin(ph * 2) * 0.5; x = lp(x, 520) + bp(noise(sec), 1900, 5200) * 0.03; return unit(x)


# ── THE SCORE ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
def tine(f, sec=1.8, bright=1.0):
    """a small struck reed: the droid's instrument"""
    t = tt(sec); m = np.sin(2 * np.pi * f * 3.997 * t) * np.exp(-t / 0.07) * 1.3 * bright; x = np.sin(2 * np.pi * f * t + m) * np.exp(-t / 0.55) + 0.25 * np.sin(2 * np.pi * f * 2.003 * t) * np.exp(-t / 0.22)
    x += bp(noise(sec), 2500, 7000) * np.exp(-t / 0.004) * 0.12; return fade(x, 0.0008, 0.15)


def reed(f, sec, cut=900, attack=0.2, release=0.5, vib=0.004):
    """a bowed, slightly unsteady line"""
    t = tt(sec + release); v = 1 + vib * np.sin(2 * np.pi * 4.7 * t + 1) * np.clip(t / 0.8, 0, 1); x = 0
    for d in (-0.0032, 0.0, 0.0041): x = x + sg.sawtooth(2 * np.pi * np.cumsum(f * (1 + d) * v) / SR + d * 900)
    env = np.interp(t, [0, attack, sec, sec + release], [0, 1, 0.85, 0]); x = lp(x, cut, 2) * 0.7 + lp(x, cut * 0.45, 2) * 0.6; return fade(x / 3 * env, 0.002, 0.05)


def pulse(f, sec=0.1, cut=700, drive=1.8):
    """the engine: one sixteenth"""
    t = tt(sec + 0.09); c = np.exp(-t / 0.05); x = sg.sawtooth(2 * np.pi * f * t) + sg.square(2 * np.pi * f * 0.5 * t) * 0.5; a = lp(x, cut, 2); b = lp(x, cut * 0.3, 2); x = a * c + b * (1 - c)
    env = np.interp(t, [0, 0.002, sec * 0.8, sec + 0.09], [0, 1, 0.55, 0]); return fade(np.tanh(x * drive) / np.tanh(drive) * env, 0.001, 0.01)


def low_brass(f, sec, attack=0.12, release=0.6, cut=640):
    t = tt(sec + release); env = np.interp(t, [0, attack, sec, sec + release], [0, 1, 0.8, 0]); x = 0
    for d in (-0.004, 0.003, 0.0): x = x + sg.sawtooth(2 * np.pi * f * (1 + d) * t + 300 * d)
    y = lp(x, cut, 2) * env + lp(x, cut * 2.4, 2) * env ** 3 * 0.5; y = np.tanh(y * 0.9); return fade(y / 1.4, 0.002, 0.05)


def drum(kind='low'):
    if kind == 'low': return boom(130, 46, 1.1, 0.035, 0.30, 0.35)
    if kind == 'mid': return boom(210, 92, 0.5, 0.02, 0.13, 0.5)
    if kind == 'tick': return struck([2900, 4300, 6100], [0.012, 0.009, 0.006], [0.5, 0.4, 0.3], 0.08, 0.25)
    if kind == 'iron': return struck([311, 523, 847, 1290, 2110], [0.16, 0.12, 0.08, 0.05, 0.03], [0.6, 0.7, 0.5, 0.4, 0.2], 0.6, 0.5)
    raise KeyError(kind)


# ── THE SPACE A SOUND IS IN ─────────────────────────────────────────────────────────────────────────────────────────────────
def hall(sec=2.6, dark=3200, pre=0.018, seed=1):
    r = np.random.default_rng(seed); n = n_of(sec); t = np.arange(n) / SR; out = []
    for _ in range(2):
        x = r.standard_normal(n); hi = lp(x, dark, 1) * np.exp(-t * 6.9 / (sec * 0.55)); lo = lp(x, 500, 1) * 1.6 * np.exp(-t * 6.9 / sec); y = hi + lo; y[:n_of(0.004)] *= 0; out.append(np.concatenate([np.zeros(n_of(pre)), hp(y, 90, 1)]))
    ir = np.stack(out); return ir / np.sqrt((ir ** 2).sum(axis=1, keepdims=True)).mean()


class Tape:
    """one stereo track the length of the film"""
    def __init__(self, sec): self.n = n_of(sec); self.x = np.zeros((2, self.n), np.float32)

    def lay(self, at, y, gain=1.0, pan=0.0):
        y = np.asarray(y, np.float32); y = np.stack([y * np.cos((pan + 1) * np.pi / 4) * 1.414, y * np.sin((pan + 1) * np.pi / 4) * 1.414]) if y.ndim == 1 else y
        i = int(round(at * SR)); a = max(0, -i); m = min(y.shape[1], self.n - i)
        if m > a: self.x[:, i + a:i + m] += y[:, a:m] * gain
        return self

    def wet(self, ir, mix=0.3, dry=1.0):
        w = np.stack([sg.fftconvolve(self.x[c], ir[c])[:self.n] for c in range(2)]); self.x = (self.x * dry + w * mix).astype(np.float32); return self
