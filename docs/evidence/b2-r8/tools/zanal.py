# timbre anatomy of an electrical layer stem: peaks, flatness, harmonicity, centroid, periodicity, per 10 ms
import sys, numpy as np, soundfile as sf
x, SR = sf.read(sys.argv[1], always_2d=True); x = x.mean(axis=1)
t1 = float(sys.argv[2]) if len(sys.argv) > 2 else 0.3
N = 2048; hop = int(0.01*SR); f0 = 160
def note(f):
    n = 12*np.log2(f/440)+57; names = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']; r = int(round(n)); return f"{names[r%12]}{r//12}{'+' if n-r>=0 else '-'}{abs(n-r)*100:.0f}c"
w = np.hanning(N); fr = np.fft.rfftfreq(N, 1/SR)
tot = []
for i in range(0, int(t1*SR), hop):
    seg = x[i:i+N]
    if len(seg) < N: break
    S = np.abs(np.fft.rfft(seg*w))**2
    band = (fr > 200) & (fr < 12000)
    P = S[band]; F = fr[band]
    flat = np.exp(np.mean(np.log(P+1e-30)))/np.mean(P)
    cen = np.sum(F*P)/np.sum(P)
    # harmonicity: energy within +-25 Hz of k*160 vs total (200..6k)
    hb = (fr>200)&(fr<6000); hm = hb & (np.abs(((fr+f0/2)%f0)-f0/2) < 25)
    harm = S[hm].sum()/S[hb].sum()
    # top peaks
    from scipy.signal import find_peaks
    db = 10*np.log10(S+1e-30); pk, _ = find_peaks(db, distance=6)
    pk = pk[(fr[pk]>150)&(fr[pk]<9000)]; pk = pk[np.argsort(db[pk])[::-1][:4]]
    # crest of spectrum peaks (narrowness): top peak minus median of its +-300 Hz
    lvl = 10*np.log10(np.mean(seg**2)+1e-20)
    # autocorrelation periodicity (80-1200 Hz)
    ac = np.correlate(seg*w, seg*w, 'full')[N-1:]; ac /= ac[0]+1e-20
    lo, hi = int(SR/1200), int(SR/80); k = lo+np.argmax(ac[lo:hi]); per = SR/k; acv = ac[k]
    tot.append((i/SR, lvl, cen, flat, harm, per, acv, [(fr[p], db[p]) for p in sorted(pk, key=lambda p: fr[p])]))
pmax = max(r[1] for r in tot)
for (t, lvl, cen, flat, harm, per, acv, pks) in tot:
    if lvl < pmax-40: continue
    print(f"{t*1000:5.0f}ms lvl{lvl-pmax:6.1f} cen{cen:6.0f} flat{flat:5.3f} harm{harm:5.2f} ac{per:6.0f}Hz({acv:4.2f},{note(per)}) peaks " + " ".join(f"{f:5.0f}" for f,d in pks))
