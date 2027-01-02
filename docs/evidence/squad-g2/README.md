# G2: the squad (`?gunners=g2`)

CANDIDATE, opt-in, 2027-01-02. Not approved; the plain link is unchanged. Code: `src/squad/nav.js`, `src/squad/squad.js`. Test: `tests/smoke-squad.mjs`.
Measuring: `tests/diag-squad.mjs`. Play: https://xletof.github.io/crix/?gunners=g2

## Why G1 was not enough

1. Inside their band the frozen v2.2 legs (`_pickDest`, `_scoreSpot`) only try straight walks. Right behind a container there is none to any place with a line, in 340 tries of 340. What is left is the old blind leg, into the crate, over and over.
2. They test a walk with sight. A hole in the floor lets sight through, so a Gunner at a pit chooses walks across it and slides along its edge.
3. G1's measure was standing still (under 0.5 px a tick). A man pacing 2 px at a wall moves, so it read 0.4 s where he was stuck for a minute. The measure here is being boxed in: the longest spell without a line inside a 40 px circle.

## The recorded container (`crate.csv`)

One man above it, a still player right below, 60 s, five placements, Regular and Elite.

| | never saw the player | first line, the others | longest boxed in |
|---|---|---|---|
| today (G1 the same) | 3 of 20 | 0.9 to 8.2 s | **57.2 s** |
| G2 | 0 of 20 | 0.5 to 1.2 s | **0.3 s** |

Right beside it is a hole in the floor: an Elite Gunner from 1280,360 against the same player leaned on its edge for 43.8 s with G1 and was held on one spot for 2.0 s at most with G2.

Any place to any place out of sight, 60 in each of the four rooms: today 4 of 240 never find him in 7 s and the longest boxed in is 5.0 s; with G2 all find him, the last after 3.2 s, the longest boxed in 0.4 s.

## Whole fights (`fights.csv`)

R0's progression cells, 16 fights of 30 s each way, the full look, an autopilot that shoots back. Means; the fights part company at the first step, so these are tendencies.

| | today | G2 |
|---|---|---|
| longest boxed in, worst fight | 13.5 s | 1.1 s (the breath behind cover) |
| longest on one spot, worst fight | 13.5 s | 2.3 s |
| time without a line | 42% | 36% |
| shots a minute | 118 | 110 |
| their hits a minute | 96 | 90 |
| shots from an unlit gun, a fight | 12 | 0 |
| under the push: a hiding player / peek and shoot / circling | - | 33% / 8% / 0% |

A player who keeps cover between himself and ONE man was out of sight for up to 24 s (30 s in Detention and Junction), now 2.6 to 4.2 s; from three men in Junction, 29 s, now 0.8 s.

## Frame cost

`tests/diag-squad.mjs` times nothing; this was measured by running every man's tick 400 times on the spot at 40 moments of a fight, shots muted, in this container.

| a man's tick | 6 men | 24 men |
|---|---|---|
| today | 1.4 µs | 1.4 µs |
| G2 | 1.1 to 1.3 µs | 1.3 to 1.5 µs |

24 men: 36 µs, 0.2% of a 16.7 ms frame. First built it cost up to twice today's; what brought it down: one sight line a tick instead of four, corners no shortest walk can bend at left out, distances worked out only when a straight walk fails, and his own
goal weighed first so most others drop at the first sum. The room's map: up to 36 ms cold at a sixth of this speed, now 8 to 15, while the room loads.

## Checks, 2027-01-02

- `smoke-squad` 58 of 58. Section 7: the plain link, `?look=r1`, `?baseline=legacy` and `?gunners=g1` are `570c798` tick for tick and draw for draw.
- Pass: `gunners` 72 (20 of them fail beside other suites, none alone), `default` 43, `feel` 114, `motion-m1` 82, `carry` 102, `bulwark` 92, `roster-gunner` 72, `gait-v2` 16, `move-v2` 9, `restart` 16, `encounters` 25, `leak`, `enemy-frozen`, the scope ledger, the build.
- Fail, and fail the same on `570c798`: `integration-r0` 42 of 47 (section 7 against `2ab24af`, same ticks, same draws), `marksman-angle` 49 of 50 ("no stop-go", 2 over 13 episodes), `stuck-audit` 37 of 40 (its "only these files changed" claims).
- The live page (`FRIX` at `74707e9`) played by taps on an emulated phone, with and without the flag: no error. Not run: the full suite.

`tests/film-squad.mjs` films the staged scenes with path, spot and state drawn on the copy.

## Not checked

No real phone, no feel. One player. The autopilots are not people: whether the pincer is fun or too much is for the phone.

## Found on the way, not touched

The Hangar's own opening (`src/data/rooms.js`, 1300,1000) puts a Rifleman inside the W2 container at 1240,970. He walks out of it. His neighbour (1300,400) starts right against the recorded container.
