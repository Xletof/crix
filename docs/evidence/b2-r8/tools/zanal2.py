# tonal guard for an electrical layer: full-band periodicity (80 Hz - 4 kHz), flatness, tonal prominence, centroid
import sys, numpy as np, soundfile as sf
from scipy.ndimage import median_filter
def load(p):
    x, SR = sf.read(p, always_2d=True); return x.mean(axis=1), SR
def frames(x, SR, t0=0.0, t1=0.3, N=1024, hop=None):
    hop = hop or int(0.005*SR); w = np.hanning(N); fr = np.fft.rfftfreq(N, 1/SR); res = []
    for i in range(int(t0*SR), int(t1*SR), hop):
        seg = x[i:i+N]
        if len(seg) < N: break
        sw = seg*w; S = np.abs(np.fft.rfft(sw))**2
        b = (fr > 200) & (fr < 12000); P = S[b]; F = fr[b]
        flat = float(np.exp(np.mean(np.log(P+1e-30)))/np.mean(P)); cen = float(np.sum(F*P)/np.sum(P))
        ac = np.fft.irfft(np.abs(np.fft.rfft(sw, 2*N))**2)[:N]; ac /= ac[0]+1e-30
        lo, hi = max(2, int(SR/4000)), int(SR/80)
        # skip the zero-lag lobe: start after the first zero crossing
        z = lo
        while z < hi and ac[z] > 0: z += 1
        k = z + int(np.argmax(ac[z:hi])) if z < hi else lo
        db = 10*np.log10(S+1e-30); med = median_filter(db, size=max(5, int(N*400/SR)))
        pb = (fr > 300) & (fr < 8000); prom = db[pb]-med[pb]
        lvl = 10*np.log10(np.mean(seg**2)+1e-30)
        res.append(dict(t=i/SR, lvl=lvl, flat=flat, cen=cen, per=SR/k, acv=float(ac[k]), prom=float(prom.max()), nprom=int((prom > 15).sum())))
    return res
def summary(p, w0=0.03, w1=0.2):
    x, SR = load(p); R = frames(x, SR); top = max(r['lvl'] for r in R)
    W = [r for r in R if w0 <= r['t'] < w1 and r['lvl'] > top-40]
    wt = np.array([10**(r['lvl']/10) for r in W]); wt /= wt.sum()
    m = lambda k: float(np.sum(wt*np.array([r[k] for r in W])))
    return dict(acv=m('acv'), acvMax=max(r['acv'] for r in W), flat=m('flat'), prom=m('prom'), promMax=max(r['prom'] for r in W), cen=m('cen'))
if __name__ == '__main__':
    for p in sys.argv[1:]:
        s = summary(p); print(f"{p:28s} periodicity {s['acv']:.2f} (max {s['acvMax']:.2f})  flatness {s['flat']:.3f}  tonal-prominence {s['prom']:.1f} dB (max {s['promMax']:.1f})  centroid {s['cen']:.0f} Hz")
