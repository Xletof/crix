"""WHAT A CUT MUST SURVIVE.
python3 check.py FILM MASTERS [--tall]   before rendering: every clip as the edit uses it, looking for a black side (the picture ran past the wall of the room)
python3 check.py OUT.mp4                 after: frames against sound, how far picture jumps and sound onsets are apart, black stretches, black sides"""
import importlib, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np

def grey(path, tall, src=0, n=None):
    w, h = (90, 160) if tall else (160, 90)
    p = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(src / 60), '-i', path, '-map', '0:v', *(['-frames:v', str(n)] if n else []), '-vf', f'scale={w}:{h}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True)
    return np.frombuffer(p.stdout, np.uint8).reshape(-1, h, w)
def sides(v):
    """[side, frames, first, last, widest part of the picture] wherever a side is pure black and the rest is lit"""
    lit, out = v.mean((1, 2)) > 14, []
    for k, z in (('left', v), ('right', v[:, :, ::-1]), ('top', v.transpose(0, 2, 1)), ('bottom', v[:, ::-1].transpose(0, 2, 1))):
        col = z.max(1) < 6; run = np.where(col.all(1), col.shape[1], np.argmin(col, 1)); q = np.where(lit & (run > 1))[0]
        if len(q): out.append((k, len(q), int(q[0]), int(q[-1]), round(run[q].max() / col.shape[1], 2)))
    return out
def edit(film, M, tall):
    import edit as cutting
    E = cutting.Edit(tall, 1, M, os.path.join(os.path.dirname(os.path.abspath(M)), 'a')); importlib.import_module(film).cut(E); C = [c for c in E.base if c.get('take')]
    look = lambda c: sides(grey(f"{M}/{c['take']}-{'game' if c.get('phone') else 'tall' if tall else 'wide'}.mkv", tall, c['src'], int(c['n'] * c['speed']) + 1))
    with ThreadPoolExecutor(3) as p: R = list(p.map(look, C))
    print(f"{film} {'tall' if tall else 'wide'}: {len(C)} clips, {sum(map(bool, R))} with a black side"); [print('  at', c['at'], c['take'], r) for c, r in zip(C, R) if r]; return not any(R)
def finished(path):
    w, h = map(int, subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path], capture_output=True, text=True).stdout.strip().split(',')[:2]); v = grey(path, h > w); n = len(v)
    a = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-map', '0:a', '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32); long = len(a) / 48000
    a = np.pad(a, (0, max(0, n * 800 - len(a))))[:n * 800].reshape(n, 800); e = np.log10(np.sqrt((a ** 2).mean(1)) + 1e-4); on = np.maximum(0, np.diff(e, prepend=e[0]))
    f = v.astype(np.float32); jump = np.minimum(np.abs(np.diff(f, axis=0, prepend=f[:1])).mean((1, 2)), 60); lag = {k: float(np.corrcoef(jump[20:-20], np.roll(on, k)[20:-20])[0, 1]) for k in range(-8, 9)}; best = max(lag, key=lag.get)
    dark, runs, s = list(f.mean((1, 2)) < 3) + [False], [], None
    for i, x in enumerate(dark):
        if x and s is None: s = i
        if not x and s is not None: runs.append((s, i - s)); s = None
    S = sides(v); print(f"{os.path.basename(path)}: {w}x{h}, {n} frames ({n / 60:.2f} s), sound {long:.2f} s, sound is {best} frames off the picture (fit {lag[best]:.2f})\n  black stretches (frame, length): {runs}\n  black sides: {S or 'none'}")
    return best == 0 and abs(long - n / 60) < 0.05 and not S
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; sys.exit(0 if (finished(a[0]) if a[0].endswith('.mp4') else edit(a[0], a[1], '--tall' in sys.argv)) else 1)
