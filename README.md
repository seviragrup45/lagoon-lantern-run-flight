[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/seviragrup45/lagoon-lantern-run-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/seviragrup45/lagoon-lantern-run-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

# Lagoon Lantern Run — Coral Rings over the Turquoise Archipelago

Built for the make.fun bounty
[Make the best flight game](https://make.fun/bounty/best-flight-game-20261220-1200).

A chase-view seaplane flight over a midday turquoise archipelago: sand
islands with palm crowns, a striped lighthouse with a turning beam, harbour
roofs, sailboats, reef shallows and twelve coral lantern rings that shrink
as the sea breeze rises. Thread every ring — dead-centre passes score most
and build your combo — then land on the island strip, Runway 09, for the
landing and time bonuses. Kiss the lagoon gently and the floats forgive you
once, at a price.

## How to play

- **W / S** or **↑ / ↓** pitch · **A / D** bank and turn · **Q / E** rudder.
- **Mouse** steers like a stick: up-screen climbs, sideways banks.
- **Shift / Ctrl** throttle up/down · **Space** boost · **B** air brake.
- **P** pause · **R** restart · **Enter** or click to take off.
- The HUD always shows altitude, airspeed and heading big, with a compass
  tape, a direction arrow and distance to the next ring, a course strip,
  and a lit instrument dash (altimeter, airspeed, artificial horizon,
  heading, throttle).
- Too slow and the stall warning drops your nose. From ring 7 a sea breeze
  pushes you off line. Land aligned, gentle and not too fast, or the lagoon
  ends the run.

## Run it

Static files, no build step, no network, no sound — pure canvas with a small
honest 3D projector (every island, palm, ring, boat and the strip is a real
world point projected through the chase camera).

```sh
node serve.ts        # then open http://localhost:8080
```

Screenshot states are real game states: `?shot=cover`, `?shot=bank`,
`?shot=finish`, `?shot=title`.

## Layout

- `game/` — the playable game (`index.html` + ES modules under `game/src/`)
- `main.ts` — Node 22 entry that hands in `game/`, `screenshots/` and the dossier
- `vendor/makefun-game.ts` — the kit library, copied unchanged
- `screenshots/` — 1280×720 renders of the game's own code

MIT licensed. Original idea, art and names; no living creatures, no music.
