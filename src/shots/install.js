// F1 — FIRE IN PIXEL ART (`…&shots=f1`, opt-in candidate; docs/engineering/shots.md).
//
// PreloadScene calls `armShots` last, once every sheet is painted. The bolts are painted here; everything else happens in a
// `Shots` layer made with each run of the game, after the game and every other layer have built theirs, so its seams are the
// outermost and the guns are already drawn when it asks where a barrel ends. Without the flag nothing here runs.
import Phaser from 'phaser';
import { isShotsF1 } from '../systems/debug.js';
import { paintSheet, sheetStats } from './sheet.js';
import { paintBurst } from './burst.js';
import { Shots } from './layer.js';

export function armShots(preload) {
  if (!isShotsF1()) return;
  paintSheet(preload); paintBurst(preload);
  const gs = preload.scene.get('Game');
  if (!gs || gs.__f1armed) return;
  gs.__f1armed = true;
  const E = gs.sys.events, EV = Phaser.Scenes.Events;
  let layer = null;
  E.on(EV.CREATE, () => { layer = new Shots(gs); if (typeof window !== 'undefined') window.__crixShots = { layer, sheet: sheetStats }; });
  E.on(EV.SHUTDOWN, () => { layer?.end(); layer = null; });
}
