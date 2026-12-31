import { deflateSync, crc32 } from 'zlib';
import { writeFileSync } from 'fs';
/** RGBA pixels as a PNG, k times larger, over a background colour when one is given. */
export function png(file, { w, h, d }, k = 1, bg = null) {
  const W = w * k, H = h * k, raw = Buffer.alloc((W * 4 + 1) * H); let o = 0;
  for (let y = 0; y < H; y++) { raw[o++] = 0; for (let x = 0; x < W; x++) { const i = (((y / k) | 0) * w + ((x / k) | 0)) * 4, a = d[i + 3] / 255; for (let c = 0; c < 3; c++) raw[o++] = bg ? d[i + c] * a + bg[c] * (1 - a) : d[i + c]; raw[o++] = bg ? 255 : d[i + 3]; } }
  const chunk = (t, b) => { const q = Buffer.concat([Buffer.from(t), b]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(b.length); c.writeUInt32BE(crc32(q)); return Buffer.concat([l, q, c]); }, hd = Buffer.alloc(13); hd.writeUInt32BE(W, 0); hd.writeUInt32BE(H, 4); hd[8] = 8; hd[9] = 6;
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
