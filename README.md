# Embervale — The Sun-Seed Road

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/xiaolinnxiaolinnb/embervale-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/xiaolinnxiaolinnb/embervale-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An original open-world game in one valley, built for the
[make.fun best open world game bounty](https://make.fun/bounty/best-open-world-game-20261224-0000).
It runs offline in a desktop browser from static files — no build step, no
network requests, no libraries.

Walk or drive the Sun-Seed Road through Embervale: a meadow village, a turning
windmill, a lighthouse over Lake Lumen, a pine observatory, desert ruins and a
snowy sky shrine. Plant a sun-seed at all five landmarks, talk with the valley
folk, startle deer, gather fireflies after dusk, and use the map and compass
to choose your own route between stops.

## Play

Serve the `game/` folder with any static HTTP server, for example:

```sh
node serve.ts
```

then open the local address it prints. Controls: WASD move, mouse drag to
look, Shift run, F drive the seed cart, E talk / plant, M map, T wait,
N sound on/off, mouse wheel camera distance.

## Layout

- `game/index.html` — the page; everything it loads lives under `game/`
- `game/src/world-data.js` — geography, road, landmarks, scenery generation
- `game/src/render-world.js` — sky, terrain mesh, landmarks and dressing
- `game/src/render-actors.js` — traveller, cart, villagers and animals
- `game/src/hud.js` — quest card, compass, minimap and valley map
- `game/src/main.js` — game loop, movement, quest and day cycle
- `main.ts` — hand-in program that writes the dossier with `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game, cover first

MIT licensed; see `LICENSE`.
