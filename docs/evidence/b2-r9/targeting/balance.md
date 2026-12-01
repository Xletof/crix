# B2-R9 targeting matrix (staged, killable; the real input paths)

Headings in degrees relative to the first lock's direction (0); the pivoted group sits at the scenario's angle.
"served" = locks actionable at the launch (all locks in the original); "maxDev" = the widest pellet from the committed heading.

## T1: quick tap at the nearest (aligned line of 5)

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 0 | 0 | 0 | 0 | 0 / 5 | 15 | 2240 | 5 | 5 |  |
| R8 bounded | - | - | 0 | 0 | 0 | 0 | 0 / 5 | 15 | 2240 | 5 | 5 |  |
| R9 intent | tap | 0 | 0 | 0 | 0 | 0 | 0 / 5 | 15 | 2240 | 5 | 5 |  |
| R9, stick steers (no anchor) | tap | 0 | 0 | 0 | 0 | 0 | 0 / 5 | 15 | 2240 | 5 | 5 |  |
| R9, no target gate | tap | 0 | 0 | 0 | 0 | 0 | 0 / 5 | 15 | 2240 | 5 | 5 |  |

## T2: stationary hold, no adjustment (forward crowd of 12)

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 0 | 0 | 5 | 5 | 4 / 1 | 12.5 | 6716 | 10 | 16 |  |
| R8 bounded | - | - | 0 | 0 | 5 | 5 | 4 / 1 | 12.5 | 6716 | 10 | 16 |  |
| R9 intent | initial | 0 | 0 | 0 | 5 | 5 | 4 / 1 | 12.5 | 6716 | 10 | 16 | initial@0ms(0) |
| R9, stick steers (no anchor) | initial | 0 | 0 | 0 | 5 | 5 | 4 / 1 | 12.5 | 6716 | 10 | 16 | initial@0ms(0) |
| R9, no target gate | initial | 0 | 0 | 0 | 5 | 5 | 4 / 1 | 12.5 | 6716 | 10 | 16 | initial@0ms(0) |

## T3a: hold + incidental stick drift (force 0.3, wandering ±90)

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 90 | -4 | 1 | 1 | 1 / 4 | 15 | 6930 | 12 | 18 |  |
| R8 bounded | - | - | 90 | -4 | 1 | 1 | 1 / 4 | 15 | 6930 | 12 | 18 |  |
| R9 intent | initial | 0 | -4 | -4 | 5 | 5 | 5 / 0 | 14.8 | 6716 | 10 | 16 | initial@0ms(0) |
| R9, stick steers (no anchor) | initial | 0 | -4 | -4 | 5 | 5 | 5 / 0 | 14.8 | 6716 | 10 | 16 | initial@0ms(0) |
| R9, no target gate | initial | 0 | -4 | -4 | 5 | 5 | 5 / 0 | 14.8 | 6716 | 10 | 16 | initial@0ms(0) |

## T3b: hold + short side taps on the keys (6 ticks = 100 ms, then 10 neutral)

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 75 | -9 | 1 | 1 | 0 / 5 | 15 | 6930 | 12 | 18 |  |
| R8 bounded | - | - | 75 | -9 | 1 | 1 | 0 / 5 | 15 | 6930 | 12 | 18 |  |
| R9 intent | initial | 0 | -9 | -9 | 5 | 5 | 4 / 1 | 13.2 | 6716 | 10 | 16 | initial@0ms(0) |
| R9, stick steers (no anchor) | initial | 0 | -9 | -9 | 5 | 5 | 4 / 1 | 13.2 | 6716 | 10 | 16 | initial@0ms(0) |
| R9, no target gate | initial | 0 | -9 | -9 | 5 | 5 | 4 / 1 | 13.2 | 6716 | 10 | 16 | initial@0ms(0) |

## T4a: strafing at +90 from before the press, through the hold (crowd ahead)

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 90 | -55 | 1 | 1 | 1 / 4 | 15 | 6686 | 9 | 15 |  |
| R8 bounded | - | - | 90 | -55 | 1 | 1 | 1 / 4 | 15 | 6686 | 9 | 15 |  |
| R9 intent | initial | -31 | -55 | -55 | 5 | 5 | 5 / 0 | 7.5 | 4590 | 7 | 11 | initial@0ms(-31) |
| R9, stick steers (no anchor) | initial | -31 | -55 | -55 | 5 | 5 | 5 / 0 | 7.5 | 4590 | 7 | 11 | initial@0ms(-31) |
| R9, no target gate | initial | -31 | -55 | -55 | 5 | 5 | 5 / 0 | 7.5 | 4590 | 7 | 11 | initial@0ms(-31) |

## T4b: strafing at +90 from before the press, a 2nd group along the strafe

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 90 | -90 | 3 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 |  |
| R8 bounded | - | - | 90 | -90 | 3 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 |  |
| R9 intent | initial | 90 | -90 | -90 | 3 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(90) |
| R9, stick steers (no anchor) | initial | 90 | -90 | -90 | 3 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(90) |
| R9, no target gate | initial | 90 | -90 | -90 | 3 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(90) |

## T5a: deliberate 45 deg stick pivot (1 ahead, 3 at +45)

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 45 | -70 | 4 | 4 | 4 / 1 | 114.8 | 1792 | 4 | 4 |  |
| R8 bounded | - | - | 45 | -70 | 4 | 1 | 1 / 4 | 15 | 448 | 1 | 1 |  |
| R9 intent | pivot | 0 | 45 | 45 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(45) |
| R9, stick steers (no anchor) | pivot | 0 | 45 | 45 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(45) |
| R9, no target gate | pivot | 0 | 45 | 45 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(45) |

## T5b: deliberate 90 deg stick pivot (1 ahead, 3 at +90)

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 90 | -46 | 4 | 4 | 4 / 1 | 136 | 1792 | 4 | 4 |  |
| R8 bounded | - | - | 90 | -46 | 4 | 1 | 1 / 4 | 15 | 448 | 1 | 1 |  |
| R9 intent | pivot | 0 | 90 | 90 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(90) |
| R9, stick steers (no anchor) | pivot | 0 | 90 | 90 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(90) |
| R9, no target gate | pivot | 0 | 90 | 90 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(90) |

## T5c: deliberate 180 deg stick pivot (1 ahead, 3 behind)

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | -180 | 0 | 4 | 4 | 3 / 2 | 180 | 1792 | 4 | 4 |  |
| R8 bounded | - | - | -180 | 0 | 4 | 1 | 0 / 5 | 15 | 448 | 1 | 1 |  |
| R9 intent | pivot | 0 | 180 | 180 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(-180) |
| R9, stick steers (no anchor) | pivot | 0 | -180 | -180 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(-180) |
| R9, no target gate | pivot | 0 | 180 | 180 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(-180) |

## T5d: deliberate 90 deg pivot on the KEYS (F held + WASD)

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 90 | -45 | 4 | 4 | 4 / 1 | 134.9 | 1792 | 4 | 4 |  |
| R8 bounded | - | - | 90 | -45 | 4 | 1 | 1 / 4 | 15 | 448 | 1 | 1 |  |
| R9 intent | pivot | 0 | 90 | 90 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(90) |
| R9, stick steers (no anchor) | pivot | 0 | 90 | 90 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(90) |
| R9, no target gate | pivot | 0 | 90 | 90 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(90) |

## T5e: deliberate 180 deg pivot on the KEYS (F held + WASD)

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 165 | -8 | 4 | 4 | 4 / 1 | 152.6 | 1792 | 4 | 4 |  |
| R8 bounded | - | - | 165 | -8 | 4 | 1 | 1 / 4 | 15 | 448 | 1 | 1 |  |
| R9 intent | pivot | 0 | -163 | -163 | 4 | 2 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(-178) |
| R9, stick steers (no anchor) | pivot | 0 | 165 | 165 | 4 | 0 | 0 / 5 | 15 | 0 | 0 | 0 | initial@0ms(0) pivot@167ms(165) |
| R9, no target gate | pivot | 0 | -163 | -163 | 4 | 2 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(-178) |

## T6: pivot to +90, then the stick back to neutral before the release

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 90 | -41 | 4 | 4 | 3 / 2 | 131.3 | 1792 | 4 | 4 |  |
| R8 bounded | - | - | 90 | -41 | 4 | 1 | 0 / 5 | 15 | 448 | 1 | 1 |  |
| R9 intent | pivot | 0 | 90 | 90 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(90) |
| R9, stick steers (no anchor) | pivot | 0 | 90 | 90 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(90) |
| R9, no target gate | pivot | 0 | 90 | 90 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@167ms(90) |

## T7a: explicit drag to +90 while the stick retreats to -90

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 90 | 90 | 4 | 4 | 4 / 1 | 41.2 | 1792 | 4 | 4 |  |
| R8 bounded | - | - | 90 | 90 | 4 | 3 | 3 / 2 | 15 | 1344 | 3 | 3 |  |
| R9 intent | explicit | 0 | 90 | 90 | 4 | 3 | 3 / 2 | 15 | 1344 | 3 | 3 | initial@0ms(0) explicit@50ms(90) |
| R9, stick steers (no anchor) | explicit | 0 | 90 | 90 | 4 | 3 | 3 / 2 | 15 | 1344 | 3 | 3 | initial@0ms(0) explicit@50ms(90) |
| R9, no target gate | explicit | 0 | 90 | 90 | 4 | 3 | 3 / 2 | 15 | 1344 | 3 | 3 | initial@0ms(0) explicit@50ms(90) |

## T7b: drag to +90, the drag back to centre, then the stick at -90

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | -90 | -90 | 4 | 4 | 4 / 1 | 177.6 | 1792 | 4 | 4 |  |
| R8 bounded | - | - | -90 | -90 | 4 | 0 | 0 / 5 | 15 | 0 | 0 | 0 |  |
| R9 intent | explicit | 0 | 90 | 90 | 4 | 3 | 3 / 2 | 15 | 1344 | 3 | 3 | initial@0ms(0) explicit@50ms(90) |
| R9, stick steers (no anchor) | explicit | 0 | 90 | 90 | 4 | 3 | 3 / 2 | 15 | 1344 | 3 | 3 | initial@0ms(0) explicit@50ms(90) |
| R9, no target gate | explicit | 0 | 90 | 90 | 4 | 3 | 3 / 2 | 15 | 1344 | 3 | 3 | initial@0ms(0) explicit@50ms(90) |

## T8: mouse aim at +90 while walking (WASD) to -90

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 90 | 90 | 4 | 4 | 4 / 1 | 42.7 | 1792 | 4 | 4 |  |
| R8 bounded | - | - | 90 | 90 | 4 | 3 | 3 / 2 | 15 | 1344 | 3 | 3 |  |
| R9 intent | explicit | 0 | 90 | 90 | 4 | 3 | 3 / 2 | 15 | 1344 | 3 | 3 | initial@0ms(0) explicit@50ms(88) |
| R9, stick steers (no anchor) | explicit | 0 | 90 | 90 | 4 | 3 | 3 / 2 | 15 | 1344 | 3 | 3 | initial@0ms(0) explicit@50ms(88) |
| R9, no target gate | explicit | 0 | 90 | 90 | 4 | 3 | 3 / 2 | 15 | 1344 | 3 | 3 | initial@0ms(0) explicit@50ms(88) |

## T9: five slots filled ahead (a tight cluster), then a 90 deg pivot to 3 more

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 90 | -49 | 5 | 5 | 5 / 0 | 20.7 | 2240 | 5 | 5 |  |
| R8 bounded | - | - | 90 | -49 | 5 | 5 | 5 / 0 | 20.7 | 2240 | 5 | 5 |  |
| R9 intent | pivot | -8 | 90 | 90 | 5 | 0 | 0 / 5 | 15 | 1344 | 3 | 3 | initial@0ms(-8) pivot@667ms(90) |
| R9, stick steers (no anchor) | pivot | -8 | 90 | 90 | 5 | 0 | 0 / 5 | 15 | 1344 | 3 | 3 | initial@0ms(-8) pivot@667ms(90) |
| R9, no target gate | pivot | -8 | 90 | 90 | 5 | 0 | 0 / 5 | 15 | 1344 | 3 | 3 | initial@0ms(-8) pivot@667ms(90) |

## T17a: analog pivot 15 deg off a group at +90 (stick at +75), a long hold while walking

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 75 | -75 | 4 | 4 | 4 / 1 | 133.9 | 1792 | 4 | 4 |  |
| R8 bounded | - | - | 75 | -75 | 4 | 1 | 1 / 4 | 15 | 448 | 1 | 1 |  |
| R9 intent | pivot | 0 | 143 | 143 | 4 | 1 | 1 / 4 | 15 | 448 | 1 | 1 | initial@0ms(0) pivot@167ms(92) |
| R9, stick steers (no anchor) | pivot | 0 | 75 | 75 | 3 | 0 | 0 / 5 | 15 | 0 | 0 | 0 | initial@0ms(0) pivot@167ms(75) |
| R9, no target gate | pivot | 0 | 143 | 143 | 4 | 1 | 1 / 4 | 15 | 448 | 1 | 1 | initial@0ms(0) pivot@167ms(92) |

## T17b: analog pivot 20 deg off a group behind (stick at 160), a long hold while walking

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 160 | -13 | 2 | 2 | 2 / 3 | 103.1 | 1344 | 3 | 3 |  |
| R8 bounded | - | - | 160 | -13 | 2 | 1 | 1 / 4 | 15 | 448 | 1 | 1 |  |
| R9 intent | initial | 0 | -13 | -13 | 1 | 1 | 1 / 4 | 15 | 448 | 1 | 1 | initial@0ms(0) |
| R9, stick steers (no anchor) | initial | 0 | -13 | -13 | 1 | 1 | 1 / 4 | 15 | 448 | 1 | 1 | initial@0ms(0) |
| R9, no target gate | pivot | 0 | 160 | 160 | 1 | 0 | 0 / 5 | 15 | 0 | 0 | 0 | initial@0ms(0) pivot@167ms(160) |

## T18: pivot into a crowd of 12 at +90 (1 grunt ahead, nearest)

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 90 | -50 | 5 | 5 | 5 / 0 | 160.2 | 5302 | 8 | 12 |  |
| R8 bounded | - | - | 90 | -50 | 5 | 1 | 1 / 4 | 15 | 448 | 1 | 1 |  |
| R9 intent | pivot | 0 | 90 | 90 | 5 | 1 | 0 / 5 | 15 | 6034 | 10 | 16 | initial@0ms(0) pivot@167ms(90) |
| R9, stick steers (no anchor) | pivot | 0 | 90 | 90 | 5 | 1 | 0 / 5 | 15 | 6034 | 10 | 16 | initial@0ms(0) pivot@167ms(90) |
| R9, no target gate | pivot | 0 | 90 | 90 | 5 | 1 | 0 / 5 | 15 | 6034 | 10 | 16 | initial@0ms(0) pivot@167ms(90) |

## T19: pivot to 3 grunts at +90 (-8, 0, +8 deg), the centre one killed before the release

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 90 | -48 | 3 | 3 | 2 / 3 | 158.6 | 1792 | 4 | 3 |  |
| R8 bounded | - | - | 90 | -48 | 3 | 1 | 0 / 5 | 15 | 896 | 2 | 1 |  |
| R9 intent | pivot | 0 | 90 | 90 | 3 | 2 | 2 / 3 | 20.8 | 1344 | 3 | 2 | initial@0ms(0) pivot@167ms(90) |
| R9, stick steers (no anchor) | pivot | 0 | 90 | 90 | 3 | 2 | 2 / 3 | 20.8 | 1344 | 3 | 2 | initial@0ms(0) pivot@167ms(90) |
| R9, no target gate | pivot | 0 | 90 | 90 | 3 | 2 | 2 / 3 | 20.8 | 1344 | 3 | 2 | initial@0ms(0) pivot@167ms(90) |

## T10a: moving targets (8 grunts at full speed), hold no input

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | -10 | -10 | 5 | 5 | 4 / 1 | 28.3 | 2688 | 6 | 6 |  |
| R8 bounded | - | - | -10 | -10 | 5 | 4 | 3 / 2 | 17.6 | 2240 | 5 | 5 |  |
| R9 intent | initial | -10 | -10 | -10 | 5 | 4 | 3 / 2 | 17.6 | 2240 | 5 | 5 | initial@0ms(-10) |
| R9, stick steers (no anchor) | initial | -10 | -10 | -10 | 5 | 4 | 3 / 2 | 17.6 | 2240 | 5 | 5 | initial@0ms(-10) |
| R9, no target gate | initial | -10 | -10 | -10 | 5 | 4 | 3 / 2 | 17.6 | 2240 | 5 | 5 | initial@0ms(-10) |

## T10b: moving group at +90, stick pivot, wind-up while they move

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 90 | -46 | 4 | 4 | 4 / 1 | 169.9 | 1792 | 4 | 4 |  |
| R8 bounded | - | - | 90 | -46 | 4 | 1 | 1 / 4 | 15 | 896 | 2 | 2 |  |
| R9 intent | pivot | 0 | 172 | 172 | 4 | 0 | 0 / 5 | 15 | 896 | 2 | 2 | initial@0ms(0) pivot@167ms(90) |
| R9, stick steers (no anchor) | pivot | 0 | 90 | 90 | 4 | 0 | 0 / 5 | 15 | 448 | 1 | 1 | initial@0ms(0) pivot@167ms(90) |
| R9, no target gate | pivot | 0 | 172 | 172 | 4 | 0 | 0 / 5 | 15 | 896 | 2 | 2 | initial@0ms(0) pivot@167ms(90) |

## T11a: close ring of 6 at 80 px, hold no input

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 0 | 0 | 1 | 1 | 0 / 5 | 15 | 448 | 1 | 1 |  |
| R8 bounded | - | - | 0 | 0 | 1 | 1 | 0 / 5 | 15 | 448 | 1 | 1 |  |
| R9 intent | initial | 0 | 0 | 0 | 1 | 1 | 0 / 5 | 15 | 448 | 1 | 1 | initial@0ms(0) |
| R9, stick steers (no anchor) | initial | 0 | 0 | 0 | 1 | 1 | 0 / 5 | 15 | 448 | 1 | 1 | initial@0ms(0) |
| R9, no target gate | initial | 0 | 0 | 0 | 1 | 1 | 0 / 5 | 15 | 448 | 1 | 1 | initial@0ms(0) |

## T11b: close ring of 6, analog stick turning a full circle

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | -30 | 62 | 3 | 3 | 3 / 2 | 110.2 | 2240 | 5 | 5 |  |
| R8 bounded | - | - | -30 | 62 | 3 | 1 | 1 / 4 | 15 | 896 | 2 | 2 |  |
| R9 intent | pivot | 0 | 176 | 176 | 3 | 1 | 1 / 4 | 15 | 1344 | 3 | 3 | initial@0ms(0) pivot@450ms(164) pivot@733ms(-123) |
| R9, stick steers (no anchor) | pivot | 0 | -30 | -30 | 3 | 0 | 0 / 5 | 15 | 0 | 0 | 0 | initial@0ms(0) pivot@450ms(145) |
| R9, no target gate | pivot | 0 | -47 | -47 | 3 | 0 | 0 / 5 | 15 | 0 | 0 | 0 | initial@0ms(0) pivot@233ms(73) pivot@450ms(164) pivot@733ms(-123) pivot@950ms(-47) |

## T12: retreat: hold, then the stick straight away from the crowd (nothing behind)

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 180 | 5 | 1 | 1 | 1 / 4 | 15 | 6746 | 11 | 17 |  |
| R8 bounded | - | - | 180 | 5 | 1 | 1 | 1 / 4 | 15 | 6746 | 11 | 17 |  |
| R9 intent | initial | 0 | 5 | 5 | 5 | 5 | 5 / 0 | 9.1 | 6930 | 12 | 18 | initial@0ms(0) |
| R9, stick steers (no anchor) | initial | 0 | 5 | 5 | 5 | 5 | 5 / 0 | 9.1 | 6930 | 12 | 18 | initial@0ms(0) |
| R9, no target gate | pivot | 0 | 180 | 180 | 5 | 0 | 0 / 5 | 15 | 0 | 0 | 0 | initial@0ms(0) pivot@233ms(-180) |

## T13: weave: hold, strafing +90 / -90 every 14 ticks (233 ms), nothing at the sides

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | -90 | -12 | 1 | 1 | 1 / 4 | 15 | 6900 | 11 | 17 |  |
| R8 bounded | - | - | -90 | -12 | 1 | 1 | 1 / 4 | 15 | 6900 | 11 | 17 |  |
| R9 intent | initial | 0 | -12 | -12 | 5 | 5 | 5 / 0 | 16.3 | 6716 | 10 | 16 | initial@0ms(0) |
| R9, stick steers (no anchor) | initial | 0 | -12 | -12 | 5 | 5 | 5 / 0 | 16.3 | 6716 | 10 | 16 | initial@0ms(0) |
| R9, no target gate | pivot | 0 | -90 | -90 | 5 | 0 | 0 / 5 | 15 | 0 | 0 | 0 | initial@0ms(0) pivot@167ms(90) pivot@400ms(-90) pivot@633ms(90) pivot@867ms(-90) |

## T14: release, then the stick at 180 through the wind-up (forward crowd)

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 0 | 0 | 5 | 5 | 4 / 1 | 11 | 6716 | 10 | 16 |  |
| R8 bounded | - | - | 0 | 0 | 5 | 5 | 4 / 1 | 11 | 6716 | 10 | 16 |  |
| R9 intent | initial | 0 | 0 | 0 | 5 | 5 | 4 / 1 | 11 | 6716 | 10 | 16 | initial@0ms(0) |
| R9, stick steers (no anchor) | initial | 0 | 0 | 0 | 5 | 5 | 4 / 1 | 11 | 6716 | 10 | 16 | initial@0ms(0) |
| R9, no target gate | initial | 0 | 0 | 0 | 5 | 5 | 4 / 1 | 11 | 6716 | 10 | 16 | initial@0ms(0) |

## T15: wide group ±40 at 300 px, analog sweep -40..+40

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 40 | -101 | 3 | 3 | 3 / 2 | 59.7 | 1344 | 3 | 3 |  |
| R8 bounded | - | - | 40 | -101 | 3 | 2 | 2 / 3 | 15 | 1344 | 3 | 3 |  |
| R9 intent | pivot | -40 | -15 | -15 | 2 | 0 | 0 / 5 | 15 | 448 | 1 | 1 | initial@0ms(-40) pivot@383ms(14) |
| R9, stick steers (no anchor) | pivot | -40 | 40 | 40 | 2 | 0 | 0 / 5 | 15 | 448 | 1 | 1 | initial@0ms(-40) pivot@383ms(-3) |
| R9, no target gate | pivot | -40 | -15 | -15 | 2 | 0 | 0 / 5 | 15 | 448 | 1 | 1 | initial@0ms(-40) pivot@383ms(14) |

## T16: R7 row 8: a lock on the left (170 px), then the stick ahead to 3 grunts

| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| original | - | - | 0 | -136 | 4 | 4 | 4 / 1 | 136 | 1792 | 4 | 4 |  |
| R8 bounded | - | - | 0 | -136 | 4 | 1 | 1 / 4 | 15 | 448 | 1 | 1 |  |
| R9 intent | pivot | -90 | 0 | 0 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(-90) pivot@167ms(0) |
| R9, stick steers (no anchor) | pivot | -90 | 0 | 0 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(-90) pivot@167ms(0) |
| R9, no target gate | pivot | -90 | 0 | 0 | 4 | 3 | 2 / 3 | 15 | 1344 | 3 | 3 | initial@0ms(-90) pivot@167ms(0) |

## Totals over every scenario

| condition | damage | kills | widest pellet |
|---|---|---|---|
| original | 90110 | 166 | 180 |
| R8 bounded | 67336 | 119 | 20.7 |
| R9 intent | 77118 | 137 | 20.8 |
| R9, stick steers (no anchor) | 73534 | 129 | 20.8 |
| R9, no target gate | 61680 | 111 | 20.8 |
