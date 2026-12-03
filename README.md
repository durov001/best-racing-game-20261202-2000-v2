# BRINEBREAK — Saltworks Grand Prix

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/durov001/best-racing-game-20261202-2000-v2/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/durov001/best-racing-game-20261202-2000-v2/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

Built for the [make.fun "Make the best racing game" bounty](https://make.fun/bounty/best-racing-game-20261202-2000).

A top-down-to-chase arcade racer for the make.fun `best-racing-game-20261202-2000`
bounty (V2 resubmit rebuild). Pick a circuit, pick a car in the SOLSTICE GP
garage, and race 5 rivals through the salt flats. Every corner calls its apex
speed in the Pilot Book — brake to it and you bank **APEX NAILED +250** plus a
small boost; overshoot it and you lose 0.8 s.

## How to play

Open `index.html` in a desktop browser (static files, no network needed).

- **Circuit select:** arrow keys move the selection, Enter goes to the garage.
  Click a card to select it (double-click to enter the garage).
- **Garage:** left/right arrows change the car (up/down jumps a row). Every car
  has its own top speed, acceleration, handling and nitro — the performance
  panel and the race change with it. Enter or **DRIVE THIS CAR** starts the race.
- **Race:** Up / W accelerates, Down / S brakes, Left / Right (A / D) steers.
  2–3 laps depending on the circuit. Esc returns to the garage.
- **Finish:** Enter goes to the next track, R races again, G returns to the garage.

## The signature mechanic — Pilot Book Apex

Each circuit has named corners with a called apex speed (e.g. Sluice Hook,
LEFT, 90 km/h). The Pilot Book panel shows the next corner, its direction and
its apex speed, plus the distance to turn-in. Cross the apex at or below the
called speed and you score **APEX NAILED +250** with a speed boost; cross it
too hot and you take **APEX MISSED −0.8s**. The gold banner at the top of the
race screen always names the next apex and its number.

## Content

- 6 circuits (Lighthouse Loop, Harbour Hook, Viaduct Eight, Saltpan Comb,
  Tidewater Causeway, Kilnstone Quarry) + Flood Circuit + Azure Viaduct
- 12 cars (Lamborghini, McLaren, Ferrari — classes C/B/A/S) with distinct stats
- 5 named rivals (Sora Takahashi, Marco Velli, Yuki Ren, Elena Vos, Dax Kowalski)
- Deterministic simulation: fixed 60 Hz step, seeded visuals, no randomness
  in race outcomes

## Files

- `index.html` — shell + boot
- `js/data.js` — palette, circuits, cars, rivals, finish-run targets
- `js/track.js` — closed-loop Catmull-Rom track math, corners, minimaps
- `js/sim.js` — race simulation (physics, AI, laps, positions, apex)
- `js/art.js` — code-drawn art: bezier cars, scenes, textures
- `js/render.js` — circuit-select + garage screens
- `js/render2.js` — race + finish screens
- `js/main.js` — state machine, input, staging hooks, autotest

## Staging hooks (screenshots)

- `index.html?stage=circuits` — circuit select (R3 Viaduct Eight selected)
- `index.html?stage=garage` — garage with the Ferrari LaFerrari selected
- `index.html?stage=race` — frozen Flood Circuit race frame (lap 2/2, P4, 111 km/h)
- `index.html?stage=finish` — Azure Viaduct results after a real deterministic
  autopilot drive (two-pass rival pacing; see `../work/builder/CALIBRATION.md`)
- `index.html?autotest=1` — runs the headless checks, writes JSON into
  `#autotest` and sets the document title to `AUTOTEST PASS` / `FAIL`

All art is drawn fresh in code (Canvas 2D, bezier silhouettes, gradients).
No external assets, no network, no copied code.

## License

MIT — see `LICENSE`.
