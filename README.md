# Starfall Salvage

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/mikaelkarlmax/makefun-space-game/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/mikaelkarlmax/makefun-space-game/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

A complete space exploration game: fly a salvage skiff through the seeded **Ember Prime** star system, scan **10 named planets**, land to collect **Helium-3, Titanium and Xenocrystal**, trade at **Haven Station**, upgrade your tanks, scanner, engines and hull, and recover **6 Relic Cores** before **Sol 12** ends the run.

## What it does

- **Newtonian flight** — thrust, drift and inertia you can see (WASD / arrows), with an engine wake, a brake burn, and fuel as the real route decision: far planets pay more and cost more to reach.
- **Scan (E)** — an expanding pulse reveals a planet's resource, amount and hidden Relic Core. A scan changes the next move: a rich world becomes the next course.
- **Land (L) and collect** — slow down near a planet, land, and salvage its resource; relic worlds give up a Relic Core. Every landing, scan, trade and anomaly is written to the **discovery log** with its sol stamp.
- **Trade and upgrade (T at the station)** — sell cargo for credits, refuel, and buy four upgrades (Extended Tanks, Deep Scanner, Ion Thrusters, Ablative Plating).
- **A living map** — planets orbit the sun, an asteroid belt punishes careless speed, and 3 anomalies hide derelict caches. The minimap, HUD (fuel, credits, cargo, sol, hull, relics) and log are always on screen.
- **Synthesised sound** — thrust hum, scan ping, discovery chime and hull thud, all built with WebAudio. No audio files, no network calls, no assets: the whole game is vanilla canvas 2D.

## Headline numbers (from the game itself)

10 planets · 3 resources · 6 Relic Cores · 3 anomalies · 90 asteroids · 12 sols per run · 4 upgrades · 1 seeded system per seed.

## Run it

Static files, no build step, no network. Serve `game/` with any static server and open `index.html`:

```sh
node serve.ts
```

Play with keyboard and mouse: **WASD/arrows** fly, **E** scan, **L** land, **T** dock, click a planet to set a course, **R** restart, **M** mute.

## Build the bundle

`main.ts` (Node 22, stdlib only) copies `game/` + `screenshots/` to the output directory and writes `dossier.json` via the kit's `buildDossier`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Two runs produce byte-identical output.
