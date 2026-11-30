import sys, numpy as np, soundfile as sf
x,SR=sf.read(sys.argv[1],always_2d=True); x=x.mean(axis=1); off=int(float(sys.argv[2])*SR)
n=int(0.01*SR)
out=[]
for ms in [0,5,10,20,30,45,60,80,100,130,170,220]:
    s=x[off+int(ms*SR/1000):off+int(ms*SR/1000)+n]*np.hanning(n); F=np.abs(np.fft.rfft(s))**2; f=np.fft.rfftfreq(n,1/SR)
    sel=(f>200)&(f<10000); out.append(f"{ms}ms:{int(np.sum(f[sel]*F[sel])/np.sum(F[sel]))}Hz")
print(' '.join(out))
