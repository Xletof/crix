# original vs bounded, side by side: for each scenario, chosen frames of each film in one row (labelled)
import sys, os
from PIL import Image, ImageDraw
S = sys.argv[1]; out = sys.argv[2]; scen = sys.argv[3].split(','); frames = [int(x) for x in sys.argv[4].split(',')]; sc = float(sys.argv[5]) if len(sys.argv) > 5 else 0.3
rows = []
for s in scen:
    for mode in ('orig', 'bnd'):
        ims = []
        for f in frames:
            p = f'{S}/fr/{s}-{mode}/f{f:03d}.png'
            if not os.path.exists(p): continue
            im = Image.open(p).convert('RGB'); im = im.crop((0, int(im.height * 0.12), im.width, int(im.height * 0.88))); ims.append((f, im.resize((int(im.width * sc), int(im.height * sc)))))
        rows.append((f'{s} {"ORIGINAL" if mode == "orig" else "BOUNDED (b2tb=1)"}', ims))
w, h = rows[0][1][0][1].size; W = w * len(frames); H = (h + 18) * len(rows)
I = Image.new('RGB', (W, H), (0, 0, 0)); d = ImageDraw.Draw(I)
for r, (label, ims) in enumerate(rows):
    y = r * (h + 18); d.text((4, y + 3), label, fill=(255, 255, 0))
    for c, (f, im) in enumerate(ims): I.paste(im, (c * w, y + 18)); d.text((c * w + 4, y + 22), f'f{f:03d}', fill=(255, 255, 255))
I.save(out, quality=85); print(out, I.size)
