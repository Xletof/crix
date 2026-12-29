// ─────────────────────────────────────────────────────────────────────────────
// M1's FRAME CLOCK (`?motion=m1`): the game runs at one speed from its first frame.
//
// Phaser measures the time between frames and hands the game a smoothed value. For 120 frames after boot, and again after
// every return to the page, it caps that value at 16.67 ms ("cooling down"). A phone that needs longer than that for a
// frame in its first seconds then plays in slow motion (0.45 of real speed at 30 fps), and jumps to full speed when the
// 120 frames are up. The HUMAN saw exactly that on 2026-12-29: slow at first, then "the whole game was faster".
// And a frame that took up to 200 ms is counted whole, spread over the next ten: a burst of speed after every hitch.
//
// Here a frame is worth the time it took, averaged over ten frames as Phaser does. A hitch is worth no more than a short
// frame does: what it cost is dropped, never played back fast. A steady slow rate is not a hitch, and is followed.
// ─────────────────────────────────────────────────────────────────────────────

export const CLOCK = { frames: 10, hitchMs: 50, hitchOf: 2.5 };

/** `(measured ms) => ms the game should advance`. `target` = one 60 Hz frame, `max` = the longest step ever given. */
export function frameClock(target = 1000 / 60, max = 200) {
  const past = new Array(CLOCK.frames).fill(target);
  let i = 0, sum = target * CLOCK.frames;
  return (delta) => {
    const d = Math.min(Math.max(0, delta), max, Math.max(CLOCK.hitchMs, (sum / CLOCK.frames) * CLOCK.hitchOf));
    sum += d - past[i]; past[i] = d; i = (i + 1) % CLOCK.frames;
    return sum / CLOCK.frames;
  };
}

/** Puts it on the game's own loop. A caller that steps the game by hand (every test rig) never passes through it. */
export function steadyClock(loop) {
  if (!loop || loop.__m1clock) return;
  loop.__m1clock = true;
  loop.smoothDelta = frameClock(loop._target, loop._min);
}
