# kit-path emulation (117 ms wind-up hold, 16 ms hand-over, R6_TRIM 0.70): R6 / R7 / R8 loudness, phone band, band deltas,
# second-onset check on the electrical part (composite minus R6), true peaks. usage: lmet.py dir
import sys, json, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import resample_poly, butter, sosfilt
d = sys.argv[1]
def rd(p): x, sr = sf.read(p, always_2d=True); return x, sr
a, SR = rd(f'{d}/R6.wav'); z, _ = rd(f'{d}/R7.wav'); e, _ = rd(f'{d}/R8.wav'); pre = rd(f'{d}/pre.wav')[0][:, 0]
TRIM = 0.70; off = 0.117
def kit(bl):
    gap = int(off*SR); xf = int(0.016*SR); n = gap + len(bl) + SR//2
    y = np.zeros((n, 2)); p = pre.copy(); env = np.ones(len(p)); env[gap:gap+xf] = np.cos(np.pi/2*np.arange(xf)/xf); env[gap+xf:] = 0
    y[:len(p), 0] += p*env; y[:len(p), 1] += p*env; y[gap:gap+len(bl)] += bl; return y*TRIM
A, Z, E = kit(a), kit(z), kit(e)
meter = pyln.Meter(SR, block_size=0.400)
def mom(x):
    best = -99
    for i in range(0, len(x)-int(0.4*SR), int(0.01*SR)):
        try: best = max(best, meter.integrated_loudness(x[i:i+int(0.4*SR)]))
        except Exception: pass
    return best
sos = butter(4, [300, 3400], btype='band', fs=SR, output='sos')
phone = lambda x: np.stack([sosfilt(sos, x[:, 0]), sosfilt(sos, x[:, 1])], 1)
tp = lambda x: 20*np.log10(np.max(np.abs(resample_poly(x, 4, 1, axis=0)))+1e-12)
res = {'sr': SR, 'momR6': round(mom(A), 2), 'momR7': round(mom(Z), 2), 'momR8': round(mom(E), 2)}
res['dR7vsR6'] = round(res['momR7']-res['momR6'], 2); res['dR8vsR6'] = round(res['momR8']-res['momR6'], 2); res['dR8vsR7'] = round(res['momR8']-res['momR7'], 2)
pa, pz, pe = phone(A), phone(Z), phone(E)
res['phoneR7vsR6'] = round(mom(pz)-mom(pa), 2); res['phoneR8vsR6'] = round(mom(pe)-mom(pa), 2)
res['monoR8vsR7'] = round(mom(np.repeat(E.mean(1, keepdims=True), 2, 1))-mom(np.repeat(Z.mean(1, keepdims=True), 2, 1)), 2)
res['truePeakDbtp_raw'] = {'R6': round(tp(a), 2), 'R7': round(tp(z), 2), 'R8': round(tp(e), 2)}
# band energy deltas vs R6 for the electrical part over windows after the blast
def band(x, lo, hi, t0, t1):
    s = x.mean(1); F = np.fft.rfft(s); f = np.fft.rfftfreq(len(s), 1/SR); F[(f < lo) | (f >= hi)] = 0; y = np.fft.irfft(F, len(s))[int((off+t0)*SR):int((off+t1)*SR)]
    return 10*np.log10(np.mean(y*y)+1e-20)
bands = [(60, 250), (250, 1000), (1000, 2000), (2000, 4000), (4000, 8000), (8000, 16000)]; wins = [(0, .02), (.02, .06), (.06, .12), (.12, .25), (.25, .6)]
res['bandDeltaVsR6 R7'] = {f'{lo}-{hi}': [round(band(Z, lo, hi, *w)-band(A, lo, hi, *w), 1) for w in wins] for lo, hi in bands}
res['bandDeltaVsR6 R8'] = {f'{lo}-{hi}': [round(band(E, lo, hi, *w)-band(A, lo, hi, *w), 1) for w in wins] for lo, hi in bands}
# second attack: the composite's onset strength (spectral flux of log magnitude, 10 ms frames) after the blast's
# first 20 ms, as a fraction of the flux at the blast; and the electrical part's 20 ms envelope rises
def flux(x):
    s = x.mean(1)[int(off*SR) - int(0.02*SR):]; n = int(0.01*SR); w = np.hanning(n); prev = None; out = []
    for i in range(0, len(s)-n, n//2):
        m = np.log(np.abs(np.fft.rfft(s[i:i+n]*w))+1e-6)
        if prev is not None: out.append(np.maximum(m-prev, 0).sum())
        prev = m
    return np.array(out)
for k, x in (('R6', A), ('R7', Z), ('R8', E)):
    f = flux(x); i0 = int(0.02*SR/(int(0.01*SR)//2)); blast = f[max(0, i0-2):i0+4].max()
    res[f'fluxAfter20msMaxRatio_{k}'] = round(float(f[i0+8:].max()/blast), 3)
def rises(x):
    s = x.mean(1); n = int(0.02*SR); h = int(0.005*SR); env = np.array([10*np.log10(np.mean(s[i:i+n]**2)+1e-20) for i in range(0, len(s)-n, h)])
    top = env.max(); r = []
    for k in range(4, len(env)):
        lo = env[max(2, k-6):k].min()
        if env[k]-lo > 4 and env[k] > top-25: r.append((k*5, round(env[k]-lo, 1)))
    return r
res['electricalRises>4dB_20msRMS (ms, dB)'] = {'R7': rises(z-a), 'R8': rises(e-a)}
print(json.dumps(res, indent=0))
