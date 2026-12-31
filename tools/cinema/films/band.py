"""THE BAND AND THE DESK. Drums, a guitar, a music box, basses and leads, all computed (nothing sampled), and the mixing of a film: the
game's own effects are taken from each clip's own track, in place; everything else is laid on tapes and balanced here."""
import importlib, os, sys
import numpy as np
import scipy.signal as sg
from scipy.io import wavfile
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../film')); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import instruments as I
from instruments import SR, hz, Tape, tt, noise, lp, hp, bp, fade, unit, n_of
F = 1 / 60; BEAT = 24 * F; BAR = 4 * BEAT; S16 = BEAT / 4

def kick(f0=170, f1=48, sec=0.42, click=0.5): t = tt(sec); f = f1 + (f0 - f1) * np.exp(-t / 0.022); x = np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.16) * 2.2); return fade(x / np.tanh(2.2) + hp(noise(sec), 2500) * np.exp(-t / 0.003) * click * 0.5, 0.0005, 0.06)
def snare(sec=0.30, tone=190, bright=1.0): t = tt(sec); return fade(np.sin(2 * np.pi * (tone + 90 * np.exp(-t / 0.01)) * t) * np.exp(-t / 0.05) * 0.8 + bp(noise(sec), 900, 9500) * (np.exp(-t / 0.07) * 0.75 + np.exp(-t / 0.008) * 0.6) * bright, 0.0005, 0.05)
def clap(sec=0.32): t = tt(sec); e = sum(np.exp(-np.abs(t - d) / 0.005) * (t >= d - 0.002) for d in (0.0, 0.011, 0.023)) + np.exp(-t / 0.075) * 0.7; return fade(bp(noise(sec), 900, 4800) * e * 0.8, 0.0005, 0.05)
def hat(sec=0.06, open_=False): d = 0.13 if open_ else 0.018; s = 0.32 if open_ else sec; t = tt(s); x = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (4123, 5230, 6811, 8317, 9931)); return fade(hp(x * 0.12 + noise(s) * 0.4, 7200) * np.exp(-t / d), 0.0005, 0.02)
def crash(sec=2.2): t = tt(sec); x = np.stack([hp(noise(sec), 3800) * np.exp(-t / 0.55) + bp(noise(sec), 2000, 6000) * np.exp(-t / 0.2) * 0.5 for _ in range(2)]); return fade(x * 0.5, 0.001, 0.2)
def reverse(sec=0.8): return fade(crash(sec + 0.4)[:, ::-1][:, -n_of(sec):], 0.05, 0.004)
def bass(f, sec, cut=900, drive=2.4): t = tt(sec + 0.05); x = sg.sawtooth(2 * np.pi * f * t) * 0.6 + sg.square(2 * np.pi * f * t * 1.003) * 0.35 + np.sin(np.pi * f * t) * 0.7; e = np.interp(t, [0, 0.004, sec, sec + 0.05], [0, 1, 0.75, 0]); a, b = lp(x, cut), lp(x, cut * 0.35); q = np.exp(-t / 0.09); return fade(np.tanh((a * q + b * (1 - q)) * drive) / np.tanh(drive) * e, 0.001, 0.01)
def lead(f, sec, cut=3600, attack=0.006, det=0.006, vib=0.0): t = tt(sec + 0.16); v = 1 + vib * np.sin(2 * np.pi * 5.6 * t) * np.clip(t * 3 - 0.4, 0, 1); x = sum(sg.sawtooth(2 * np.pi * np.cumsum(f * (1 + d) * v) / SR + i) for i, d in enumerate((-det, 0, det))) / 3 + sg.square(np.pi * f * t) * 0.18; return fade(lp(x, cut) * np.interp(t, [0, attack, sec, sec + 0.16], [0, 1, 0.8, 0]), 0.001, 0.02)
def chip(f, sec, duty=0.25): t = tt(sec); return fade(lp(sg.square(2 * np.pi * f * t, duty), 7000) * np.interp(t, [0, 0.002, sec * 0.8, sec], [0, 1, 0.7, 0]) * 0.5, 0.001, 0.004)
def pluck(f, sec=1.6, bright=0.55, damp=0.996, bend=0.0):
    """a steel string"""
    n = n_of(sec); p = SR / f; N = int(p); r = noise(N / SR)[:N]; r = lp(np.tile(r, 3), 2200 + 5200 * bright)[N:2 * N]; b = np.zeros(1 + N + 1); b[0] = 1; g = damp; fr = p - N; a = np.zeros(N + 3); a[0] = 1; a[N] = -g * (1 - fr) * 0.5; a[N + 1] = -g * 0.5; a[N + 2] = -g * fr * 0.5
    x = np.zeros(n); x[:N] = r - r.mean(); y = sg.lfilter([1], a, x); body = bp(y, 90, 420) * 0.6 + y; t = tt(sec)[:n]
    if bend: idx = np.arange(n) + bend * SR * (1 - np.exp(-t / 0.05)); body = np.interp(idx, np.arange(n), body)
    return fade(unit(body[:n]) * np.exp(-t / (sec * 0.6)), 0.0005, 0.05)
def box(f, sec=1.7, wobble=0.0):
    """a comb and a pin: the music box"""
    t = tt(sec); v = f * (1 + wobble * np.sin(2 * np.pi * 0.9 * t + f)); ph = 2 * np.pi * np.cumsum(v * np.ones_like(t)) / SR; x = np.sin(ph) * np.exp(-t / 0.55) + 0.32 * np.sin(ph * 2.0) * np.exp(-t / 0.22) + 0.22 * np.sin(ph * 5.41) * np.exp(-t / 0.05) + 0.12 * np.sin(ph * 8.9) * np.exp(-t / 0.02); return fade(x * 0.7 + hp(noise(sec), 5000) * np.exp(-t / 0.002) * 0.05, 0.0006, 0.1)
def tuba(f, sec): t = tt(sec + 0.05); x = np.sin(2 * np.pi * f * t) + 0.6 * np.sin(4 * np.pi * f * t) + 0.35 * np.sin(6 * np.pi * f * t) + 0.15 * np.sin(8 * np.pi * f * t); return fade(np.tanh(x * 0.9) * np.interp(t, [0, 0.018, sec * 0.7, sec + 0.05], [0, 1, 0.6, 0]), 0.002, 0.02)
def braam(f=55, sec=2.6): x = I.low_brass(f, sec, 0.02, 0.8, 1500) + I.low_brass(f * 1.498, sec, 0.02, 0.8, 1200) * 0.6 + I.low_brass(f * 2, sec, 0.02, 0.8, 1700) * 0.5; return fade(np.tanh(x * 1.3), 0.002, 0.1)
def riser(sec, f0=200, f1=3200): t = tt(sec); k = t / sec; f = f0 * (f1 / f0) ** k; return fade((lp(sg.sawtooth(2 * np.pi * np.cumsum(f) / SR), 5200) * 0.25 + I.whoosh(sec, 400, 6500, 0.98, 0.02)[0][:len(t)] * 0.7) * k ** 2, 0.01, 0.004)
def key(): return I.struck([1900, 3120, 4870], [0.010, 0.007, 0.004], [0.5, 0.4, 0.3], 0.06, 0.5)
def pop(f=420): t = tt(0.09); return fade(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.4 * np.exp(-t / 0.012))) / SR) * np.exp(-t / 0.022), 0.0005, 0.02)
def slam(): return np.tanh(I.boom(150, 40, 1.3, 0.04, 0.34, 0.8) * 1.3 + np.pad(I.clank(118, 1.1), (0, 9999))[:n_of(1.3)] * 0.30)

class Desk:
    def __init__(s, film, masters, tall, S=1):
        from edit import Edit
        s.E = Edit(tall, 1, masters, os.path.join(os.path.dirname(os.path.abspath(masters)), 'a')); s.mod = importlib.import_module(film); s.mod.cut(s.E); s.E.seal(); s.M, s.tall = masters, tall; s.sec = s.E.now / 60 + 0.02; s.T = {}
    def __getitem__(s, k): return s.T.setdefault(k, Tape(s.sec))
    def at(s, name, k=0): return (s.E.marks[name] + k) * F
    def clip(s, name): return next(c for c in s.E.base if c['at'] == s.E.marks[name])
    def game(s, gain=None, tail=0.10, tape='game', skip=()):
        """every clip's own sound, cut where the picture is cut"""
        names = {v: k for k, v in s.E.marks.items()}
        for c in s.E.base:
            if 'take' not in c or c.get('mute') or names.get(c['at']) in skip: continue
            p = f"{s.M}/{c['take']}-{'tall' if s.tall else 'wide'}.wav"
            if not os.path.exists(p): continue
            r, x = wavfile.read(p); x = (x.astype(np.float32) / (32768 if x.dtype == np.int16 else 1)).T
            if 'map' in c or c['speed'] != 1.0: continue
            a = int(c['src'] / 60 * SR); n = int((c['n'] / 60 + tail) * SR); y = fade(x[:, a:a + n], 0.003, tail * 0.9); g = (gain or {}).get(names.get(c['at']), 1.0) if isinstance(gain, dict) else (gain or 1.0); s[tape].lay(c['at'] * F, y, g)
    def part(s, take, src, n, at, gain=1.0, tape='game'):
        r, x = wavfile.read(f"{s.M}/{take}-{'tall' if s.tall else 'wide'}.wav"); x = x.astype(np.float32).T; s[tape].lay(at, fade(x[:, int(src / 60 * SR):int((src + n) / 60 * SR)], 0.003, 0.05), gain)
    def mix(s, out, level, wet=None, target=-15.0, duck=(), stems=None):
        """level: stem -> dB. wet: stem -> (hall seconds, amount). duck: [(from, to, stem, dB)]"""
        big = {}; tot = np.zeros((2, n_of(s.sec)), np.float32); parts = {}
        for k, t in s.T.items():
            x = t.x[:, :tot.shape[1]].copy()
            for a, b, st, db in duck:
                if st == k: e = np.ones(x.shape[1], np.float32); i, j = int(a * SR), int(b * SR); r = n_of(0.02); g = 10 ** (db / 20); e[max(0, i):j] = g; e = np.convolve(np.pad(e, r // 2, 'edge'), np.ones(r) / r, 'valid')[:x.shape[1]]; x *= e
            if wet and k in wet: sec, am = wet[k]; ir = big.setdefault(sec, I.hall(sec, 3600, 0.014, 4)); x = x + np.stack([sg.fftconvolve(x[c], ir[c])[:x.shape[1]] for c in range(2)]).astype(np.float32) * am
            parts[k] = x * 10 ** (level.get(k, 0) / 20); tot += parts[k]
        tot = hp(tot, 24, 2); g = 10 ** ((target - lufs(tot)) / 20)
        for _ in range(3): y = limit(tot * g); g *= 10 ** ((target - lufs(y)) / 20)
        y = limit(tot * g); y[:, -n_of(0.02):] *= np.linspace(1, 0, n_of(0.02)); wavfile.write(out, SR, y.T.astype(np.float32))
        print(f'{out} {y.shape[1] / SR:.2f}s {lufs(y):.1f} LUFS peak {20 * np.log10(np.abs(y).max()):.1f} dBFS; parts: ' + ', '.join(f'{k} {lufs(p * g):.0f}' for k, p in parts.items()))
        if stems: [wavfile.write(f'{stems}/{k}.wav', SR, (p * g).T.astype(np.float32)) for k, p in parts.items()]
        return y
def limit(x, top=0.80):
    """a look-ahead limiter: the loudest millisecond is turned down before it comes, never folded"""
    p = np.abs(x).max(axis=0); w = n_of(0.004); from_ = sg.lfilter
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    need = np.minimum(1, top / np.maximum(1e-9, maximum_filter1d(p, w * 2 + 1))); r = np.exp(-1 / (0.09 * SR)); e = np.empty_like(need); v = 1.0
    d = need[::16]; q = r ** 16; o = np.empty_like(d)
    for i, n in enumerate(d): v = n if n < v else 1 - (1 - v) * q if 1 - (1 - v) * q < n else n; o[i] = v
    e = np.minimum(need, np.interp(np.arange(len(need)), np.arange(len(d)) * 16, o)); e = uniform_filter1d(e, w); return np.clip(x * e, -top, top)
def lufs(x):
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]; b2, a2 = [1, -2, 1], [1, -1.99004745483398, 0.99007225036621]; k = sg.lfilter(b2, a2, sg.lfilter(b1, a1, x, axis=1), axis=1); w, h = int(0.4 * SR), int(0.1 * SR)
    e = np.array([(k[:, i:i + w] ** 2).mean(axis=1).sum() for i in range(0, max(1, k.shape[1] - w), h)]) + 1e-12; l = -0.691 + 10 * np.log10(e); g = e[l > -70]; t = -0.691 + 10 * np.log10(g.mean()) - 10; return -0.691 + 10 * np.log10(e[l > max(-70, t)].mean())
