# contact sheet: sheet.py DIR OUT first last [cols] [scale] [crop: x0,y0,x1,y1]
import sys, os
from PIL import Image, ImageDraw
d, out, a, b = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
cols = int(sys.argv[5]) if len(sys.argv) > 5 else 6; sc = float(sys.argv[6]) if len(sys.argv) > 6 else 0.5
crop = tuple(map(int, sys.argv[7].split(','))) if len(sys.argv) > 7 else None
fs = [f'{d}/f{i:03d}.png' for i in range(a, b + 1) if os.path.exists(f'{d}/f{i:03d}.png')]
ims = []
for p in fs:
    im = Image.open(p).convert('RGB')
    if crop: im = im.crop(crop)
    ims.append(im.resize((int(im.width * sc), int(im.height * sc))))
w, h = ims[0].size; rows = (len(ims) + cols - 1) // cols
S = Image.new('RGB', (cols * w, rows * h), (0, 0, 0)); dr = ImageDraw.Draw(S)
for i, im in enumerate(ims):
    x, y = (i % cols) * w, (i // cols) * h; S.paste(im, (x, y)); dr.text((x + 4, y + 4), os.path.basename(fs[i]), fill=(255, 255, 0))
S.save(out); print(out, S.size)
