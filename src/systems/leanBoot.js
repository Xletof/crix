// UNUSED EFFECTS PIPELINES — `?eng=nofx` (engineering candidate, opt-in, NOT a default).
//
// At boot Phaser compiles the shaders of its built-in PreFX / PostFX effects (20 of the 31 programs this game links) and
// allocates the framebuffers they share (58.5 MB of texture at 720×1280). Nothing under src/ uses one: no preFX / postFX
// call, no post pipeline, no custom pipeline. Phaser has its own switch for this, `disablePreFX` / `disablePostFX` in the
// game config. The config lives in main.js, which is frozen, so with the token the same two values are set on the
// game's config as the pipeline manager boots, before it reads them.
//
// This has to happen before `new Phaser.Game`, so it runs when the module loads (BootScene imports it). Without the token
// the module does nothing at all.
import Phaser from 'phaser';
import { setEng, isEng } from './engFlags.js';

export const leanBootStats = { installed: false, applied: false };

const raw = new URLSearchParams(globalThis.location?.search || '').get('eng');
if (raw) setEng(raw);   // the same parse BootScene.create repeats: what is in force before the game exists is what the link asked for
const M = Phaser.Renderer?.WebGL?.PipelineManager?.prototype;
if (raw && isEng('nofx') && Phaser.VERSION === '3.90.0' && typeof M?.boot === 'function') {
  const boot = M.boot;
  M.boot = function (...a) {
    const c = this.game?.config;
    if (c) { c.disablePreFX = true; c.disablePostFX = true; leanBootStats.applied = true; }
    return boot.apply(this, a);
  };
  leanBootStats.installed = true;
}
