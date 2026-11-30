# centroid (20 ms windows) and arc-rate (autocorrelation 120-220 Hz) at fixed times, for each layer file
import sys, numpy as np, soundfile as sf
T = [0.006, 0.015, 0.025, 0.035, 0.05, 0.07, 0.09, 0.12, 0.16, 0.22, 0.3]
for p in sys.argv[1:]:
    x, SR = sf.read(p, always_2d=True); x = x.mean(1); n = int(0.02*SR); w = np.hanning(n); fr = np.fft.rfftfreq(n, 1/SR); b = (fr > 200) & (fr < 12000)
    cs, ps, ls = [], [], []
    for t in T:
        i = max(0, int(t*SR)-n//2); s = x[i:i+n]*w; S = np.abs(np.fft.rfft(s))**2
        cs.append(int(np.sum(fr[b]*S[b])/np.sum(S[b])))
        m = x[i:i+2*n]*np.hanning(2*n); ac = np.fft.irfft(np.abs(np.fft.rfft(m, 4*n))**2)[:2*n]; lo, hi = int(SR/220), int(SR/120); k = lo+np.argmax(ac[lo:hi]); ps.append(round(SR/k, 1))
        ls.append(round(10*np.log10(np.mean(s**2)+1e-20), 1))
    top = max(ls)
    print(p.split('/')[-2]+'/'+p.split('/')[-1]); print('  ms      ', ' '.join(f'{int(t*1000):>5d}' for t in T)); print('  centroid', ' '.join(f'{c:5d}' for c in cs)); print('  rate Hz ', ' '.join(f'{q:5.0f}' for q in ps)); print('  level dB', ' '.join(f'{l-top:5.1f}' for l in ls))
