"""ROUNDS: the conform. Reads timeline.json, lays the masters end to end, writes the picture.
usage: python3 cut.py MASTERS OUT.mp4 [--size=1920x1080] [--crf=16] [--proxy] [--timeline=vertical.json] [--from=FRAME --to=FRAME]
A clip is {take, in, out} in the take's own ticks (60 a second). Optional: `up` / `down` = frames of fade from / to `tone` (black by
default), `hold` = frames the last picture stays. {tone, n} is n frames of flat black or white. Hard cuts everywhere else."""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); load = lambda name: json.load(open(f'{HERE}/{name}')); TL = load('timeline.json')
TONE = {'black': (0, 0, 0), 'white': (255, 255, 255)}


def clips(tl=None):
    """the timeline with each clip's place in the film"""
    t = 0; out = []
    for c in (tl or TL)['clips']:
        n = c['n'] if 'tone' in c and 'take' not in c else c['out'] - c['in'] + c.get('hold', 0); out.append({**c, 'at': t, 'n': n}); t += n
    return out, t


def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; o = dict(x[2:].split('=') if '=' in x else (x[2:], '1') for x in sys.argv[1:] if x.startswith('--'))
    masters, dest = a; tl = load(o.get('timeline', 'timeline.json')); shape = tl.get('format', 'wide'); W, H = map(int, o.get('size', '1080x1920' if shape == 'tall' else '1920x1080').split('x')); proxy = 'proxy' in o; L, total = clips(tl); f0, f1 = int(o.get('from', 0)), int(o.get('to', total))
    if proxy: W, H = W // 2, H // 2
    enc = ['-c:v', 'libx264', '-preset', 'veryfast' if proxy else o.get('preset', 'slow'), '-crf', '20' if proxy else o.get('crf', '16'), '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', '-g', '120', '-bf', '2', '-movflags', '+faststart']
    out = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '60', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int'] + enc + [dest], stdin=subprocess.PIPE)
    import numpy as np
    size = W * H * 3; done = 0
    flat = lambda tone: np.full(size, 0, np.uint8) if tone == 'black' else np.full(size, 255, np.uint8)
    for c in L:
        a0, a1 = max(c['at'], f0), min(c['at'] + c['n'], f1)
        if a1 <= a0: continue
        if 'take' not in c:
            b = flat(c['tone']).tobytes()
            for _ in range(a1 - a0): out.stdin.write(b)
            done += a1 - a0; continue
        p = f"{masters}/{c['take']}-{shape}.mkv"; first = json.load(open(p[:-4] + '.json')).get('range', [0])[0] or 0; s = c['in'] - first + a0 - c['at']; n = a1 - a0; real = min(n, c['out'] - c['in'] - (a0 - c['at']))
        if s < 0: raise SystemExit(f"{c['take']}: the master starts at {first}, the cut at {c['in']}")
        rd = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-ss', f'{max(0, s - 0.5) / 60:.6f}', '-i', p, '-frames:v', str(real), '-vf', f'scale={W}:{H}:flags=' + ('area' if proxy else 'neighbor'), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
        up, dn = c.get('up', 0), c.get('down', 0); tone = np.array(TONE[c.get('tone', 'black')], np.float32); last = None; got = 0
        for i in range(n):
            b = rd.stdout.read(size) if i < real else last
            if len(b) < size: raise SystemExit(f"{c['take']}: ran out of picture at {c['in'] + i}")
            last = b; k = i + a0 - c['at']; m = min((k + 1) / (up + 1) if up else 1, (c['n'] - k) / (dn + 1) if dn else 1, 1)
            if m < 1: x = np.frombuffer(b, np.uint8).reshape(-1, 3).astype(np.float32); m = m * m * (3 - 2 * m); b = np.clip(x * m + tone * (1 - m) + 0.5, 0, 255).astype(np.uint8).tobytes()
            out.stdin.write(b); got += 1
        rd.stdout.close(); rd.wait(); done += got
    out.stdin.close(); assert out.wait() == 0; print(f'{done} frames, {done / 60:.2f} s, {os.path.getsize(dest) / 1e6:.0f} MB')


if __name__ == '__main__': main()
