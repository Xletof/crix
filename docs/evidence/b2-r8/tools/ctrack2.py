# smoothed contour: centroid of the power spectrum averaged over 30 ms (5 ms hops), arc rate, level; plus checks
import sys, numpy as np, soundfile as sf
def track(p):
    x, SR = sf.read(p, always_2d=True); x = x.mean(1); n = 512; fr = np.fft.rfftfreq(n, 1/SR); b = (fr > 200) & (fr < 12000); w = np.hanning(n)
    hop = int(0.005*SR); frames = [np.abs(np.fft.rfft(x[i:i+n]*w))**2 for i in range(0, int(0.6*SR), hop)]
    t = np.arange(len(frames))*0.005 + n/2/SR; out = []
    for k in range(len(frames)):
        S = np.mean(frames[max(0, k-3):k+3], axis=0); out.append((t[k], np.sum(fr[b]*S[b])/np.sum(S[b]), 10*np.log10(np.sum(S)+1e-20)))
    return np.array(out), x, SR
for p in sys.argv[1:]:
    tr, x, SR = track(p); top = tr[:, 2].max()
    pick = lambda ms: tr[np.argmin(np.abs(tr[:, 0]-ms/1000))]
    MS = [6, 15, 25, 35, 45, 60, 80, 100, 130, 170, 220, 300]
    print(p.split('/')[-2]+'/'+p.split('/')[-1])
    print('  ms      ', ' '.join(f'{m:>5d}' for m in MS)); print('  centroid', ' '.join(f'{int(pick(m)[1]):5d}' for m in MS)); print('  level dB', ' '.join(f'{pick(m)[2]-top:5.1f}' for m in MS))
    seg = tr[(tr[:, 0] >= 0.012) & (tr[:, 0] <= 0.06)]; dip = seg[:, 2].min() - pick(12)[2]
    a = tr[(tr[:, 0] >= 0.025) & (tr[:, 0] <= 0.035)][:, 1].mean(); c = tr[(tr[:, 0] >= 0.07) & (tr[:, 0] <= 0.09)][:, 1].mean()
    print(f'  dip 12-60 ms vs 12 ms: {dip:.1f} dB | centroid 25-35 ms {a:.0f} -> 70-90 ms {c:.0f} ({c-a:+.0f} Hz)')
# resonance trajectories: the strongest peak (smoothed spectrum, 1/6-octave smoothing) in two bands over time
def peaks(p, bands=((600, 1900), (1900, 4800))):
    x, SR = sf.read(p, always_2d=True); x = x.mean(1); n = 2048; fr = np.fft.rfftfreq(n, 1/SR); w = np.hanning(n); hop = int(0.005*SR)
    rows = []
    for ms in (20, 30, 40, 55, 70, 90, 120, 160):
        i = int(ms/1000*SR) - n//2
        segs = [np.abs(np.fft.rfft(x[max(0, j):max(0, j)+n]*w))**2 for j in range(i-2*hop, i+3*hop, hop)]
        S = np.convolve(np.mean(segs, 0), np.ones(9)/9, 'same')
        rows.append((ms, [int(fr[(fr >= lo) & (fr < hi)][np.argmax(S[(fr >= lo) & (fr < hi)])]) for lo, hi in bands]))
    return rows
for p in sys.argv[1:]:
    r = peaks(p); print('  peaks  ', ' '.join(f'{ms}ms:{a}/{b}' for ms, (a, b) in r))
