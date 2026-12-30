// F1 — PLASMA BREAKING ON A WALL. The arenas' own explosion (systems/m1FxPaint.js), the same lobes and the same twelve
// frames, burning in the Super's colours instead of fire's: white, rose, hard red, and a cold smoke.
import Phaser from 'phaser';
import { BLAST, RAMP, blastFrame, blastSize } from '../systems/m1FxPaint.js';

export const BURST = 'f1-burst', BURST_MS = [26, 30, 36, 44, 50, 56, 62, 70, 80, 84, 84, 80];
export const BURST_R = BLAST.M.r;
const PLASMA = ['#ffffff', '#fff2f3', '#ffc4c8', '#ff6a74', '#f01c2c', '#b00a1e', '#620516', '#2e0610'], COLD = ['#8c8894', '#6c6874', '#504c58', '#3b3843', '#292730'];

export function paintBurst(scene) {
  if (scene.textures.exists(BURST)) return;
  const n = blastSize('M'), F = BLAST.frames, W = n * F, px = new Uint8Array(W * n * 4), to = new Map([...RAMP.fire.map((c, i) => [c, PLASMA[i]]), ...RAMP.smoke.map((c, i) => [c, COLD[i]])].map(([a, b]) => [a, parseInt(b.slice(1), 16)]));
  for (let f = 0; f < F; f++) { const c = blastFrame('M', f, 5).c; for (let i = 0; i < c.length; i++) { if (!c[i]) continue; const v = to.get(c[i]), o = (Math.floor(i / n) * W + f * n + (i % n)) * 4; px[o] = v >> 16; px[o + 1] = (v >> 8) & 255; px[o + 2] = v & 255; px[o + 3] = 255; } }
  let tex;
  if (scene.game.renderer.type === Phaser.WEBGL) tex = scene.textures.addUint8Array(BURST, px, W, n);
  else { tex = scene.textures.createCanvas(BURST, W, n); tex.getContext().putImageData(new ImageData(new Uint8ClampedArray(px.buffer), W, n), 0, 0); tex.refresh(); }
  for (let f = 0; f < F; f++) tex.add(`b${f}`, 0, f * n, 0, n, n);
}
