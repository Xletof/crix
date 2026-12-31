"""The vertical cut's sound: the film's own mix, laid under the same ticks. Each clip brings the sound it has in the film; a black or white keeps what followed the clip before it.
usage: python3 vertical_sound.py FILM.wav OUT.wav"""
import sys
import numpy as np
from scipy.io import wavfile
from cut import clips, load

SR, x = wavfile.read(sys.argv[1]); x = x.astype(np.float32) / 32768; FILM = {c['take']: c for c in clips()[0] if 'take' in c}
L, total = clips(load('vertical.json')); out = np.zeros((total * SR // 60, 2), np.float32); X = int(0.006 * SR); src = 0
for c in L:
    if 'take' in c: f = FILM[c.get('sound', c['take'])]; src = f['at'] + c['in'] - f['in']
    a, n = c['at'] * SR // 60, c['n'] * SR // 60; s = src * SR // 60; y = x[s:s + n + X].copy(); src += c['n']; r = np.linspace(0, 1, X)[:, None]
    if a: y[:X] *= r
    if len(y) > n: y[n:] *= r[::-1][:len(y) - n]
    if c is L[0]: y[:SR // 2] *= np.linspace(0, 1, SR // 2)[:, None]
    if c is L[-1]: y *= np.linspace(1, 0, len(y))[:, None] ** 1.5
    m = min(len(y), len(out) - a); out[a:a + m] += y[:m]
print(f'{total / 60:.2f} s, peak {np.abs(out).max():.3f}'); wavfile.write(sys.argv[2], SR, (np.clip(out, -1, 1) * 32767).astype(np.int16))
