# one common export gain for every render and stem (the loudest true peak, 4x oversampled, at -1 dBTP), FLAC 24-bit;
# the stems still sum to their event (checked after the gain and the 24-bit quantisation)
import sys, os, json, glob, numpy as np, soundfile as sf
from scipy.signal import resample_poly
src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True)
files = sorted(glob.glob(f'{src}/*.wav')); X = {os.path.basename(f)[:-4]: sf.read(f, always_2d=True) for f in files}
tp = lambda x: 20*np.log10(np.max(np.abs(resample_poly(x, 4, 1, axis=0)))+1e-12)
raw = {k: round(tp(x), 2) for k, (x, sr) in X.items()}
g = -1.2 - max(raw.values()); lin = 10**(g/20)   # -1.2: under -1 dBTP by this 4x meter and by ffmpeg ebur128
for k, (x, sr) in X.items(): sf.write(f'{dst}/{k}.flac', x*lin, sr, subtype='PCM_24')
out = {k: round(tp(sf.read(f'{dst}/{k}.flac', always_2d=True)[0]), 2) for k in X}
def recon(ev, stems):
    E = sf.read(f'{dst}/{ev}.flac', always_2d=True)[0]; S = sum(sf.read(f'{dst}/{s}.flac', always_2d=True)[0] for s in stems); n = len(E) - int(0.06*48000)
    return float(20*np.log10(np.max(np.abs(E[:n]-S[:n]))+1e-12) - 20*np.log10(np.max(np.abs(E))+1e-12))
r6 = ['stem-R6-energy', 'stem-R6-dry', 'stem-R6-body', 'stem-R6-room']
rep = {'exportGainDb': round(g, 2), 'truePeakRawDbtp': raw, 'truePeakExportDbtp': out,
       'stemsResidualVsEventPeakDb': {'R7': round(recon('render-R7-event', r6 + ['stem-R7-electrical-discharge-direct', 'stem-R7-electrical-discharge-room']), 1), 'R8': round(recon('render-R8-event', r6 + ['stem-R8-electric-ascension-direct', 'stem-R8-electric-ascension-room']), 1)}}
json.dump(rep, open(f'{dst}/export.json', 'w'), indent=1); print(json.dumps(rep, indent=1))
