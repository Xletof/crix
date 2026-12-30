// Z1 — PICTURES THAT ARE PAINTED ANEW. A pool of small textures, one texel to a cell, each with the Image that shows it. A
// frame takes as many as it needs; painting one is filling an array and handing it over, whatever is in it.
import Phaser from 'phaser';

const C = 4, round = (n) => { let v = Math.ceil(n / 12) * 12; if ((v & (v - 1)) === 0) v += 12; return v; };   // never a power of two: Phaser would make mipmaps of it

export class Slots {
  constructor(scene, name) { this.scene = scene; this.name = name; this.all = []; this.stats = { made: 0, painted: 0, texels: 0 }; }
  /** A slot of at least w × h cells, blank or as it was left. It stays the caller's until `free`. */
  take(w, h) {
    let best = null;
    for (const s of this.all) if (!s.busy && s.w >= w && s.h >= h && (!best || s.w * s.h < best.w * best.h)) best = s;
    if (!best || best.w * best.h > 4 * w * h + 2000) {
      const old = this.all.find((s) => !s.busy && s !== best);
      if (this.all.length > 23 && old) this._drop(old);
      best = this._make(round(w), round(h));
    }
    best.busy = true; best.used = 0;
    return best;
  }
  free(s) { s.busy = false; s.im.setVisible(false); }
  _make(w, h) {
    const tx = this.scene.textures, key = `${this.name}-${(Slots.n = (Slots.n || 0) + 1)}`, px = new Uint8Array(w * h * 4);
    const tex = tx.addUint8Array(key, px, w, h); tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    const s = { key, w, h, px, words: new Uint32Array(px.buffer), tex, gl: tex.source[0].glTexture, busy: false, im: this.scene.add.image(0, 0, key).setOrigin(0, 0).setScale(C).setVisible(false).setName(`${this.name}`) };
    this.all.push(s); this.stats.made++;
    return s;
  }
  /** Send what was painted. */
  send(s) { const g = s.gl; g.update(s.px, s.w, s.h, g.flipY, g.wrapS, g.wrapT, g.minFilter, g.magFilter, g.format); this.stats.painted++; this.stats.texels += s.w * s.h; }
  /** Show it with its first cell on the cell (X, Y) of the world. */
  show(s, X, Y, depth, blend = 0, alpha = 1) { s.im.setPosition(X * C, Y * C).setDepth(depth).setBlendMode(blend).setAlpha(alpha).setVisible(true); }
  _drop(s) { this.all.splice(this.all.indexOf(s), 1); s.im.destroy(); if (this.scene.textures.exists(s.key)) this.scene.textures.remove(s.key); }
  end() { while (this.all.length) this._drop(this.all[0]); }
}
