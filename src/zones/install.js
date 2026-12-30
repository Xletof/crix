// Z1 — RINGS AND WARNING ZONES IN PIXEL ART (`…&zones=z1`, opt-in candidate; docs/engineering/zones.md).
//
// PreloadScene calls `armZones` after `armShots`; a `FloorLayer` is made with each run of the game, last of all, so its hands
// are the outermost. It needs WebGL (its pictures are painted anew each frame). Without the flag nothing here runs.
import Phaser from 'phaser';
import { isZonesZ1 } from '../systems/debug.js';
import { FloorLayer } from './layer.js';

export function armZones(preload) {
  if (!isZonesZ1() || preload.game.renderer.type !== Phaser.WEBGL) return;
  const gs = preload.scene.get('Game'); if (!gs || gs.__z1armed) return; gs.__z1armed = true;
  const E = gs.sys.events, EV = Phaser.Scenes.Events; let layer = null;
  E.on(EV.CREATE, () => { layer = new FloorLayer(gs); if (typeof window !== 'undefined') window.__crixZones = { layer }; });
  E.on(EV.SHUTDOWN, () => { layer?.end(); layer = null; });
}
