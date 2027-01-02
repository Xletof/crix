// G1 — THE PLANTED-SHOT RELEASE (HUMAN brief, 2027-01-02; register #6). OPT-IN: `?gunners=g1`.
//
// Installed from `GameScene.spawnEnemyAt` on ordinary movement-v2.2 Gunners and Riflemen only (Regular and Elite; never a
// nemesis). Absent, nothing is installed and the frozen class runs as it ships. `src/entities/Enemy.js` is not touched.
//
// THE DEFECT (frozen `EnemyShooter._maybeFireAt` + `_tickSwarmLegs`): `fireCd` counts down only while he has a line, and
// `_warnFlashed` is cleared only by the shot. A line cut inside the 300 ms warning leaves both as they are, and the v2.2
// plant reads them: under 160 ms left he stands, above it he crawls at 30%, until the player shows himself again. Then the
// rest of that old warning is all the player gets: the gun's glow went out 360 ms after it began, so the shot comes unannounced.
//
// THE RULE: a warning whose line has been gone for `dropMs` without a break is over. The shot is dropped, the glow goes out,
// the plant ends (the frozen legs walk on by themselves and choose a spot with a line), and the next line starts a whole new
// warning. A shorter gap is a flicker: the shot goes on exactly as in the frozen game, and only the glow is told to
// wait with it, so it is still lit when the shot comes.
//
// While he has his line this writes nothing. It casts no ray of its own (the frozen cooldown says whether there was a line:
// it moves only when there was), and draws no random number.

export const GUNNER_RELEASE = {
  warnMs: 300,   // the frozen warning's length (read-only mirror of `_maybeFireAt`'s WARN)
  dropMs: 150,   // an unbroken blind spell this long ends the warning
};

/** Per ordinary v2.2 Gunner or Rifleman, once, from `spawnEnemyAt`. */
export function installGunnerRelease(e) {
  if (e._gunnerRelease) return;
  const S = e._gunnerRelease = { blindMs: 0, dropped: false, drops: 0 };
  const fire = e._maybeFireAt;
  e._maybeFireAt = function (delta, player) {
    // dropped: wait just above the warning, so the first tick with a line lands on its start, whatever the frame rate
    if (S.dropped) this.fireCd = GUNNER_RELEASE.warnMs + delta - 1e-6;
    const before = this.fireCd;
    fire.call(this, delta, player);
    if (this.fireCd !== before) { S.blindMs = 0; S.dropped = false; return; }   // he had his line
    if (!this._warnFlashed) return;
    S.blindMs += delta;
    const gun = this._weaponFx;
    if (S.blindMs < GUNNER_RELEASE.dropMs) {
      if (gun?.chargeT >= 0) gun.chargeT -= delta;     // the glow waits with the shot, or a flicker leaves the shot unlit
      return;
    }
    S.blindMs = 0; S.dropped = true; S.drops++;
    this._warnFlashed = false;
    if (gun) gun.chargeT = -1;   // the charge in the gun goes out with the shot
  };
}
