# EFI-2 failed, invalidated and corrected experiments

Kept because each one could have been believed. Every entry names what went wrong, how it was found, and what now
makes it impossible or visible. Rules distilled from these are in `docs/engineering/testing.md`, "Experiments must
know what they ran".

## Invalid measurements

1. **The captain-closeout damage-tick probe.** A raw Playwright probe measured the Arc Grenade tick at 23 instead
   of the authored 46, which looked like a hidden damage scaler. Its server was a suite A/B job serving the
   `nade-tick-half` mutant on :5173, and 23 = 46 × 0.5. The identity-checked rerun reads 46. The real cause of
   the inherited failure was different: the player was already dead when the check ran. Now a probe goes
   through `startDevServer` / `openBuild` and `requireIdentity`, never a bare port. Details:
   `raw/w5/invalidated-probe-captain-closeout.md`.
2. **J1, first launch (gfx boundary workload with 10 source mutants).** The mutant builds were derived from the
   working tree when each was built, so they were not bound to the candidate's source: the tree was moving, and a
   mutant could have been a mutant of different code. The job was stopped and rerun after two changes. Mutants
   are now `mutant:<name>@<srcHash>`, and `verify-candidate` refuses a mutant whose `baseSrcHash` is not the
   candidate's.
3. **Listener census v1 miscounted the shipped arm.** It told stale closures from fresh ones by counting source
   texts, and a shared object was mutated between samples (memory review, finding 3). The census now identifies
   handlers by function-object identity.
4. **Listener census v2's first run (`raw/w2/census-v2-first-run.txt`) failed every candidate. The candidates
   were not the cause.** It counted as "stale" everything registered in run 0 that was still present later. That
   includes Phaser's scene systems and plugins, which subscribe once per scene instance by design (77 handlers,
   constant across restarts). It also compared population-driven `anims:remove` listeners, one per live animated
   sprite. v3 judges growth per restart, so instance-level handlers cancel out, and only reports population
   events. The same run showed the real signal: shipped +9 handlers per restart on A, lc31 +0.
5. **Recorder v2, first cut** (`raw/w3/recorder-v2-first-cut-*.txt`). It passed its own 18 checks, but two of
   them enforced the defect:
   - the pairing check required that work done between frames be booked to the next frame;
   - the hidden-page check fed a 1000 ms interval that Phaser's real loop never produces, because `resume()`
     resets the delta.

   The first cut also serialised the wave OBJECT into every slow entry. The lab's state judge had the same flaw:
   it hashed `[object Object]`, a constant. The rebuilt check fails on each of these through a dedicated source
   mutant: `perf-between`, `perf-hidden-delta`, `perf-wave-object`.
6. **Recorder: Title and boot frames classed as `transition`.** This was found by the rebuilt check, not by the
   review. A Game scene that was never started sits at Phaser status INIT (1), which the recorder read as "being
   built". Fixed: only START, LOADING and CREATING (2–4) count as being built.

7b. **The `late` workload was the fire workload.** It was added in 3faea43 as "the AUTHORED late-sector composition
   (hangar, sector 8)" with the query `room=hangar&sector=8`. The game honours `room=` and `sector=` only together
   with `encdbg` (`debug.js` `parseEncDebugParams`). Found by reading chain v3's step 3b: the candidate's `late`
   cells had exactly the same GL call counts and cache hits (18015/22200) as its `fire` cells. Every `late` cell
   before the fix measured the ordinary opening fight. Now `encdbg=1&room=hangar&sector=8` ("overlay only, no
   forcing"); every `late` cell was re-run after the fix (`raw/w7/final-late-cells.txt`). Rule kept: a new workload
   must show in its own output that it reached the state it names (room, sector, enemy count), not just that its
   query was passed.

## Checks that passed on the bug (A/B against the previous build)

7. **`captain-trace-sticks` v1** only stopped the step trace's fade from reaching 0. The catch removes the trace
   on the step's own clock anyway, so this mutant was EQUIVALENT and passed. v2 removes the cleanup itself and
   is caught by the repaired file.
8. **`smoke-captain-visual`** (old file): it passed on `captain-swap-restart`. The repaired file catches it, with
   the walk-front frame index going from #4 to #1.
9. **`smoke-champion-placement`**: the queue recorder was installed after the Game scene had already pulled from
   the queue under load, so 7 checks failed on the unmodified game. The hook is now installed in the same
   evaluate, before `scene.start`, and asserted as a precondition.
10. **`smoke-captain-closeout` step-FX check**: it failed intermittently (fx 6) on the unmodified game, both
    pinned and unpinned. It counted every reaction object, including those from the AI's behaviour after the
    step, while its label and baseline concern step FX. It now counts the step roles only and prints the rest.
11. **Ledger v3**: four self-test mutants escape it (a clean filter, `excludesFile`, `-diff` plus a re-pin, and a
    NEVER_PIN authorization without the flag). A first draft of two of these mutants was too weak to escape even
    v3: a blank line, and no re-pin. They were strengthened until they did, then shown caught by v4.

## Claims corrected after review (memory reviewer)

12. "lc31 removes the restart growth on A": overstated. lc31 moves A only from 0.121 to 0.105 MB per restart;
    most of A's growth is V8 `(code)`.
13. "Growth stabilises": the 30-restart run had no flag-off control, and its 0.05 MB threshold had no basis.
14. "Room growth is the Blink cache": unmeasurable as stated, because `getHeapUsage().usedSize` counts V8 only.
    The v1 room series could not contain the Blink growth it was used to explain.
15. "Survivors per restart" counted everything alive at the second snapshot, which is not a rate.

`findings.md` §memory reports what the v2 lab, which addresses 12–15, measured instead.

16. **"Every quiesced measurement was empty" was true on config A only.** The v2 heap run's own output says, for
    config E, "18 with enemies or bullets left" of 19 (and 31 of 31 in the 30-restart run), and it was first
    summarised as 0 everywhere. The JSON shows what is left: 0 enemies and exactly 4 active members of the bullet
    groups, in every measurement of every E arm (off, lc31, efi2+b2td). A constant cannot make a per-restart or
    per-room slope, so the E slopes stand. But the claim was wrong. The 4 are the player's own B2 bolts, fired during the 30 settle steps:
    fresh shots, not retained objects (`findings.md` §5.1, `raw/w4/quiesce-leftovers.txt`).

17. **The first coverage map was safe but useless.** In the first validation (`raw/w6/validate-v1.txt`), all 7
    planted defects and all 27 expected historical selections were caught, with no misses. But every selection was
    52 of 52 suites, so the selector saved nothing.
    - **Cause:** over HTTP the dev server appends an inline `//# sourceMappingURL=` comment to every module and
      rewrites its import lines. A module's top-level range therefore never matched the committed file, and
      `collect.mjs` counted it as an unlocated function. The selector's conservative rule ("a suite that ran code
      it could not locate in a changed file is always selected") then fired for every suite and every file it
      loaded. About 105 of each suite's roughly 900 functions were such module bodies (88.4% "located").
    - **How it was missed:** the dry run had used a synthetic map, which had no module bodies.
    - **Fix (400b9b4):** a module's top-level range is recorded as "module loaded" and never as a span. A change
      outside every function already selects ALL. Functions whose own text was rewritten stay unlocated and
      conservative.
    - **Result:** the map was re-collected and validated (`raw/w6/collect.txt`, `validate.txt`; `tests.md` §E).

18. **The room-sweep repair v2 passed the mutant written to catch it.** Review §8 found that v1 (3f78bde) let a
    hazard made by the sweep pass as "born after". v2 (20d7c3a) failed such a hazard unless a living actor other
    than the two Captains under test owned it, and a new mutant, `sweep-spawns-residual`, pushed back a copy of
    the first listed grenade after the sweep. In AB7 v2 PASSED that mutant.
    - **Cause:** the copy keeps the first listed grenade's owner. When the `champdbg` wave Captain has a field down
      at the sweep, that is often his, so the residual names a living bystander and the exemption let it through.
      When only c2's field is listed, it names c2 and v2 catches it (AB8: v2 FAILS the same mutant). v2's catch
      depended on list order.
    - **Fix (00d4d52, v2.1):** the list is read synchronously as `clearHazards` returns, before any tick, so
      anything live there was left or made by the sweep whoever owns it. A hazard born later passes only as its
      living owner's current throw (`owner._nade === h`). A third mutant, `sweep-defers-residual`, makes the
      residual one tick later and tests that rule alone.
    - **Result (AB8):** v2.1 PASS ×5 on the game, FAILS all three mutants, and PASSES a forced legitimate throw ×2
      (`raw/w5/ab7`, `raw/w5/ab8`). The hard order was present in those runs by chance only.
    - **Review of v2.1 (§8b), v2.2 (a0498df):** the later reading waits for at least 3 game ticks, not 120 ms of
      wall time, and AB9 forces the hard order: the wave Captain throws before c2, so his grenade is listed first
      (confirmed in all 10 fixture runs). v2 PASSES both residual mutants ×2 there; v2.2 FAILS them ×2 and passes
      the game ×2; on the plain suite v2.2 PASS ×5 and FAILS all three mutants (`raw/w5/ab9`).

## Equivalent mutants (declared, never counted as coverage)

- `gfx-negzero`: signed zero is equivalent in Phaser 3.90; the reasoning is in `src-mutants.mjs`.
- `gfx-noframe`: changes cost only, so the judges must accept it (1354 compiles vs 364).
