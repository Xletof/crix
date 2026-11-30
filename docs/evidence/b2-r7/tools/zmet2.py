import sys, json, wave, numpy as np, soundfile as sf, pyloudnorm as pyln
d = sys.argv[1]; import os; SR = int(os.environ.get('SR', '48000'))
def rd(p):
    x, sr = sf.read(p, always_2d=True); return x
a = rd(f'{d}/R6.wav'); z = rd(f'{d}/R7.wav'); zp = rd(f'{d}/zap.wav'); pre = rd(f'{d}/pre.wav')[:,0]
TRIM = 0.70
# kit-path emulation: pre held 117 ms then 16 ms equal-power xfade, blast at 117 ms (both channels)
def kit(bl):
    gap = int(0.117*SR); xf = int(0.016*SR); n = gap + len(bl) + SR//2
    y = np.zeros((n,2)); p = pre.copy()
    env = np.ones(len(p)); env[gap:gap+xf] = np.cos(np.pi/2*np.arange(xf)/xf); env[gap+xf:] = 0
    y[:len(p),0] += p*env; y[:len(p),1] += p*env
    y[gap:gap+len(bl)] += bl
    return y*TRIM
A = kit(a); Z = kit(z)
meter = pyln.Meter(SR, block_size=0.400)
def mom(x):
    # max momentary (400 ms) loudness, sliding 10 ms
    best = -99
    for i in range(0, len(x)-int(0.4*SR), int(0.01*SR)):
        try: l = meter.integrated_loudness(x[i:i+int(0.4*SR)])
        except Exception: continue
        best = max(best, l)
    return best
def st3(x):
    m = pyln.Meter(SR, block_size=3.0)
    return m.integrated_loudness(np.vstack([x, np.zeros((max(0,int(3.2*SR)-len(x)),2))])[:int(3.2*SR)])
_bc = {}
def bandsig(x, lo, hi):
    k = (id(x), lo, hi)
    if k in _bc: return _bc[k]
    s = x.mean(axis=1); F = np.fft.rfft(s); f = np.fft.rfftfreq(len(s), 1/SR)
    F[(f<lo)|(f>=hi)] = 0; y = np.fft.irfft(F, len(s)); _bc[k] = y; return y
def band(x, lo, hi, t0, t1, off):
    y = bandsig(x, lo, hi)[int((off+t0)*SR):int((off+t1)*SR)]
    return 10*np.log10(np.mean(y*y)+1e-20)
off = 0.117
res = {'momR6': round(mom(A),2), 'momR7': round(mom(Z),2)}
res['dMom'] = round(res['momR7']-res['momR6'],2)
res['dShort3s'] = round(st3(Z)-st3(A),2)
tp = lambda x: 20*np.log10(np.max(np.abs(np.repeat(x,1,0)))+1e-12)
res['peakR6'], res['peakR7'] = round(tp(A),2), round(tp(Z),2)
bands = [(60,250),(250,1000),(1000,2000),(2000,4000),(4000,8000)]
wins = [(0,0.02),(0.02,0.06),(0.06,0.12),(0.12,0.25),(0.25,0.6)]
tab = {}
for (lo,hi) in bands:
    tab[f'{lo}-{hi}'] = [round(band(Z,lo,hi,t0,t1,off)-band(A,lo,hi,t0,t1,off),1) for (t0,t1) in wins]
res['bandDeltaDb (rows band, cols 0-20,20-60,60-120,120-250,250-600 ms)'] = tab
print(json.dumps(res, indent=0))
