# close-up log-frequency spectrograms (0-350 ms after the blast): the R7 and R8 electrical layers alone, and the R8 event (B2-R8; from the B2-R7 tool)
import sys, numpy as np, soundfile as sf
from PIL import Image, ImageDraw
D = sys.argv[1]; OUT = sys.argv[2]; SR = 48000
def load(p): x, _ = sf.read(p, always_2d=True); return x.mean(axis=1)
sigs = [('R7 electrical discharge alone (direct + its room)', load(f'{D}/stem-R7-electrical-discharge-direct.wav') + load(f'{D}/stem-R7-electrical-discharge-room.wav')),
        ('R8 electric ascension alone (direct + its room)', load(f'{D}/stem-R8-electric-ascension-direct.wav') + load(f'{D}/stem-R8-electric-ascension-room.wav')),
        ('R8 event (R6 + the ascension)', load(f'{D}/render-R8-event.wav'))]
T = 0.35; n = 1024; hop = 48; fmin, fmax = 60, 14000; H = 300; Wd = int(T * SR / hop)
freqs = np.fft.rfftfreq(n, 1 / SR); rows = np.geomspace(fmin, fmax, H)
idx = [np.argmin(np.abs(freqs - f)) for f in rows[::-1]]
ims = []; ref = None
for name, x in sigs:
    x = np.concatenate([np.zeros(n // 2), x[:int(T * SR) + n]])
    S = np.array([np.abs(np.fft.rfft(x[i:i + n] * np.hanning(n))) for i in range(0, Wd * hop, hop)]).T
    db = 20 * np.log10(S + 1e-9)
    top = db.max(); v = np.clip((db - (top - 52)) / 52, 0, 1)[idx]
    # an inferno-like ramp: black -> purple -> orange -> pale yellow
    r = np.clip(1.6 * v, 0, 1); g = np.clip(1.9 * v - 0.75, 0, 1); b = np.clip(np.where(v < 0.45, 1.3 * v, 1.15 - 1.3 * (v - 0.45)), 0, 1) + np.clip(3 * v - 2.4, 0, 1)
    rgb = (np.stack([r, g, np.clip(b, 0, 1)], -1) * 255).astype(np.uint8)
    im = Image.fromarray(rgb).resize((Wd * 2, H)); dr = ImageDraw.Draw(im); dr.text((6, 4), name, fill=(255, 255, 0))
    for f in [100, 300, 1000, 3000, 10000]:
        y = int(H * (1 - np.log(f / fmin) / np.log(fmax / fmin))); dr.line([(0, y), (12, y)], fill=(200, 200, 200)); dr.text((14, y - 6), f'{f // 1000}k' if f >= 1000 else str(f), fill=(200, 200, 200))
    for ms in [50, 100, 150, 200, 250, 300]:
        xx = int(ms / 1000 * SR / hop) * 2; dr.line([(xx, H - 10), (xx, H)], fill=(200, 200, 200)); dr.text((xx + 2, H - 14), f'{ms}ms', fill=(200, 200, 200))
    ims.append(im)
S = Image.new('RGB', (ims[0].width, H * 3 + 8), (0, 0, 0))
for k, im in enumerate(ims): S.paste(im, (0, k * (H + 4)))
S.save(OUT); print(OUT, S.size)
