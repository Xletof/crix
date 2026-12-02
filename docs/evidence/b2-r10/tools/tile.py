# B2-R10 contact sheet (copied from b2-r9/tools/tile.py; the labels show the launch offsets): rows = conditions, columns = moments; each cell cropped to the game view and scaled.
# usage: python3 tile.py DIR ORIG,R8,R9 hold,release,flight1,flight2 "title"
import sys, json, os
from PIL import Image, ImageDraw
d, conds, moments, title = sys.argv[1], sys.argv[2].split(','), sys.argv[3].split(','), sys.argv[4]
meta = json.load(open(os.path.join(d, 'meta.json')))
W = 330
cells = []
for c in conds:
    row = []
    for m in moments:
        im = Image.open(os.path.join(d, f'{c}-{m}.png')).convert('RGB')
        w, h = im.size
        im = im.crop((0, int(h * 0.30), w, int(h * 0.83)))   # the arena around the hero (the HUD bars and sticks dropped)
        row.append(im.resize((W, int(im.size[1] * W / im.size[0]))))
    cells.append(row)
ch = cells[0][0].size[1]
pad, top, left = 6, 54, 120
sheet = Image.new('RGB', (left + len(moments) * (W + pad), top + len(conds) * (ch + pad)), (16, 18, 28))
g = ImageDraw.Draw(sheet)
g.text((8, 8), title[:150], fill=(235, 240, 255))
for j, m in enumerate(moments):
    g.text((left + j * (W + pad) + 6, 32), m, fill=(200, 210, 240))
for i, c in enumerate(conds):
    y = top + i * (ch + pad)
    info = meta['conds'].get(c, {})
    g.text((8, y + 6), c, fill=(255, 255, 255))
    g.text((8, y + 24), f"locks {info.get('locks')}", fill=(200, 210, 240))
    g.text((8, y + 40), f"directed {info.get('directed')}", fill=(200, 210, 240))
    g.text((8, y + 56), "offsets:", fill=(200, 210, 240))
    for k, o in enumerate(info.get('offsets') or []): g.text((14, y + 72 + 14 * k), f"{o:+g}", fill=(235, 240, 255))
    if info.get('intent'): g.text((8, y + 148), f"{info.get('intent')}", fill=(200, 210, 240))
    for j, im in enumerate(cells[i]):
        sheet.paste(im, (left + j * (W + pad), y))
sheet.save(os.path.join(d, 'sheet.jpg'), quality=86)
