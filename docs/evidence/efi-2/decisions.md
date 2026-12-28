# EFI-2: HUMAN decisions, frozen-file exceptions and risks

EFI-2 moved no default. The HUMAN decisions of 2026-12-12 are recorded below, each with its exact scope. The handset
results are in `handset-results.md`. The HUMAN closed the round on 2026-12-28 without giving a verdict on the candidate.

## HUMAN decisions recorded (EFI-2 deployment brief, 2026-12-12)

- **Opt-in device evaluation: ACCEPTED.** The independent review accepts EFI-2 for opt-in device evaluation,
  including `gfx`, `hudtext`, `lc31` and the separately identified `b2td` correction. The existing opt-in candidate
  is deployed to `FRIX` for physical evaluation (`handset-protocol.md`). This is not a promotion: R1 remains the
  default, and no `?eng` token is on unless the link names it.
- **HUD.js widened exception: ACCEPTED** for its reviewed font and WebGL-restoration behaviour only (decision 3
  below; recorded in `tests/scope-authorizations.json`). Not general permission to modify HUD.js.
- **Test-assertion repairs: ACCEPTED** (all seven, `tests.md` §B).
- **Four-tier verification workflow: ACCEPTED.** Impact selection remains an iteration aid, not a replacement for
  full release verification.
- **The official full-suite result stays 45/52** with its classification (`README.md` §Integration gate). The later
  arcgrenade room-sweep repair is validated separately (`tests.md` §B, AB7–AB9). No blanket green is claimed.
- **Retirement of `smoke-champion`: DEFERRED.**
- **Promotion of any candidate to a default: NOT AUTHORIZED.** It waits for the handset results and the HUMAN
  verdict.
- Not authorized: new optimizations, gameplay changes, default promotion, B3.

## HUMAN decisions requested at EFI-2's close (answered above)

1. **Review the integrated candidate on a handset** (`handset-protocol.md`). Moving `FRIX` to a build that carries
   EFI-2 is the HUMAN's call, because the brief forbids moving it before HUMAN review. Until then the protocol's
   links are prospective.
2. **The B2 teardown exception (`?eng=b2td`).** This is the one change to the frozen B2 source (`b2Flagship.js`),
   made under the brief's narrow clause. It is its own token, outside the `efi2` package, and has its own commit
   and evidence:
   - ownership, lifecycle and behavioural preservation were established by the independent memory review;
   - the census shows it removes exactly B2's per-restart `destroy` subscription, independently of lc31;
   - the `cycle` workload is EQUIVALENT on state, GL stream and pixels.

   Decide whether the handset candidate carries it (`&eng=efi2,b2td`, as the protocol proposes) or not
   (`&eng=efi2`).
3. **The HUD.js exception has grown beyond the diff EFI's review saw.** HUD.js was one of the three previously
   frozen files accepted for the reviewed EFI candidates (brief §1). The hudtext edge cases that §4 directs added
   two signals: font-load events for a late font, and a WebGL-restore count for a context loss. The diff grew from
   +29 to +45, and then to the current record (the ledger prints it). These were recorded with `--authorize`
   citing §1 and §4. The ledger reviewer correctly notes that this is self-authorization: the ledger cannot
   authenticate a HUMAN. Confirm or reject the widened HUD.js exception.
4. **Promotion of any candidate to a default** (`gfx`, `hudtext`, `lc31`, `b2td`, the recorder): not done, and not
   proposed before a handset verdict.
5. **Retire `smoke-champion`.** It exists only for the HUMAN-rejected Interdictor, and it crashes in the shared
   Champion seam on `feaca08` too. Retirement is proposed, not done: removing a suite is a governance decision.
6. **`smoke-arcgrenade`'s death-sweep scope** (HANDOVER register #9): repaired in EFI-2 (49f8183) to count the dead
   Captain's own grenade, with A/B evidence (`raw/w5/arcgrenade-ab.txt`). It was listed as "proposed, not made" at
   EFI's close; the brief's §7B authorized the repair. Listed for visibility.
7. **The four-tier test workflow** (`tests.md`): which tier gates what stays the HUMAN's choice. `npm run smoke`
   and the HUMAN handset verdict remain the release gates. Nothing was demoted.

## Frozen-file exceptions in the candidate, each opt-in, each recorded in `tests/scope-authorizations.json`

| File | Token(s) | Authority | What it does with the token off |
|---|---|---|---|
| `src/scenes/GameScene.js` | `lc31` | brief §1 (accepted EFI candidate) | shipped code path |
| `src/systems/juice.js` | `lc31` | brief §1 | shipped code path |
| `src/systems/HUD.js` | `lc31`, `hudtext` | brief §1, §4 (widened: decision 3, HUMAN-accepted 2026-12-12 for the reviewed font and WebGL-restoration behaviour only) | shipped code path |
| `src/systems/b2Flagship.js` | `b2td` | brief, B2 clause: "a separately identified exception … with its own commit and evidence" | shipped code path; NEVER_PIN exception, listed on every ledger run |

Flag-off equivalence: every candidate file is identical in behaviour with no `?eng` and no `?perf`. This was shown on
state, GL stream and pixels against `91cc253` (EFI's close) and against `feaca08` (`SCOPE_END`); the final run is in
`findings.md` §flag-off.

## Risks

- **The lab is not a phone.** Every equivalence and cost figure comes from desktop Chromium with SwiftShader
  (software rendering). MobilePipeline was exercised under an Android UA, but no phone GPU, driver or compositor
  was involved. The handset protocol is the only test of the gain.
- **gfx cache:** a renderer-level change. Its fallback is the original renderer: on a custom pipeline, an oversize
  buffer, an unknown opcode or a non-numeric operand, it falls back. Verified by fallback counters and 10 source
  mutants. A Phaser upgrade invalidates the equivalence argument, and the install refuses unless `loop.frame` is
  numeric and the pipeline methods are Phaser's own.
- **hudtext:** the readout re-renders only on a colour change, a font-load event, a face-set change or a WebGL
  restore. A glyph change by any other route would be missed. None is known; the three edge cases are covered.
- **lc31 / b2td:** at game destroy, which play never reaches, earlier runs' teardowns no longer re-run. Nothing
  else differs on any reachable path (census v3, `cycle` workload).
- **Recorder:** opt-in, and its own cost is reported per frame. The overlay (`perf=1`) is a DOM layer that a mobile
  compositor may treat differently, so comparisons use `perf=2`. Safari quantizes timing to about 1 ms. Heap
  figures exist on Android only, and only coarsely.
- **Retained memory:** the per-restart and per-room growth that remains is reported, not fixed (`findings.md`
  §memory). It is the opposite of a crash risk only if it stays flat over a long session; the long-session figure is
  the handset's to give.
- **Recorder export on Pause:** `store()` writes the session to `localStorage` when Pause opens. That is one
  synchronous write while the game is paused. Its size was not measured on a phone (integrated review finding 9).
- **Build coupling:** `vite.config.js` imports `tests/exp/vite-identity-plugin.mjs` to stamp each build's identity
  (`/__crix_identity`, `CRIX_BUILD_STAMP`). The production build therefore depends on a file under `tests/`. That
  file must stay dependency-free, and a broken plugin breaks `npm run build` and the Pages deploy (integrated
  review finding 8).
- **Recorder reports the tokens it ran with:** `meta.eng` lists the tokens requested, active and ignored, and
  `gfxCache` reports its counters per session and per page. A handset file therefore shows which arm it came from,
  but a mistyped link still runs: it lists the bad token under `ignored` and does not refuse.
- **B0 production quirk:** B0 reads `window.game`, which exists only in dev builds. The PERF export avoids that by
  taking the game from its installer. B0 is unchanged (frozen instrument); noted only.
