# Kitefall Coast

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![make.fun rank](https://make.fun/badge/best-open-world-game-20261224-0000/lanche1234/makefun-lanche-5/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![make.fun reward](https://make.fun/badge/best-open-world-game-20261224-0000/lanche1234/makefun-lanche-5/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

**Kitefall Coast** is an original top-down open-world game for desktop Chrome. It is one
golden-hour evening on a hand-drawn coastal island: a harbor market, a windmill farm, a
stone bridge over the Kitefall River, a clifftop lighthouse and a ring of standing stones.
You walk, ride a bicycle, deliver the postmistress's letter, light three festival lanterns
and ring the bell as dusk falls.

Everything is plain static files under `game/` (one HTML page, ES modules, no build step,
no libraries, no network requests) and every pixel is drawn at runtime with the canvas 2D
API. The island, its trees, roads, props and ambient life are generated deterministically
from the seed in the URL.

## How to play

| Control | Action |
| --- | --- |
| `WASD` / arrow keys | walk and steer |
| `F` | mount or leave the bicycle (faster, and the camera pulls out) |
| `E` | talk, light a lantern, advance dialogue |
| `M` | open the island atlas |
| `Esc` | pause |

The evening:

1. **The Postmistress's Round** — talk to Wren at Kitefall Market.
2. **A Letter for Amberwind** — ride the mill road to Bram at Amberwind Farm.
3. **Three Lanterns** — light the bridge lantern, the shrine brazier and the great lamp at
   Kitefall Light. The gold chevrons on the road always point the way; the atlas and the
   minimap show the route and the next marker.
4. **Ring the Festival Bell** — return to Wren and ring the bell. The festival screen shows
   your evening, distance ridden, lanterns and landmarks found.

There are nine named landmarks to discover (the market, the pier, the farm, the bridge, the
lighthouse, the shrine, the Kite Tree, Wayfarer's Camp and the shipwreck). The clock runs
from golden hour into dusk and night; the village lamps and the three festival lamps light
up, fireflies come out over the meadows and the lighthouse beam sweeps the bay.

## Running it locally

Serve `game/` with any static file server and open it in desktop Chrome (for example
`npx serve game` or the kit's `serve.ts` pointed at this `game/` folder). The game reads two optional query parameters:
`?seed=N` fixes the island, and `?shot=village|atlas|bridge|lighthouse|complete` stages a
reproducible gameplay scene for the screenshots (the autopilot plays the real game from a
fresh start, it does not paint a static image).

## Handing it in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to
`MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json` with `buildDossier` from
`vendor/makefun-game.ts`, under the same caps as the kit's starter.

```
$env:MAKEFUN_OUTPUT_DIR="out"; node main.ts
```

## Screenshots

| File | Scene |
| --- | --- |
| `screenshots/1-cover.jpg` | the cover: the market at golden hour, quest accepted, bicycle, route and windmill |
| `screenshots/2-atlas.jpg` | the island atlas with the route to the bridge lantern |
| `screenshots/3-bridge.jpg` | crossing the Old Stone Bridge on the bicycle, shrine route ahead |
| `screenshots/4-lighthouse.jpg` | the great lamp lit at dusk, with the narration and the festival task |

## Layout

```
main.ts                 hand-in program (Node 22, standard library only)
vendor/makefun-game.ts  the kit's dossier library, unchanged
game/index.html         the page (a canvas and the module entry)
game/src/config.js      tuning numbers, palette, world and clock constants
game/src/rng.js         seeded randomness and value noise
game/src/geo.js         land field, river, bridge, pier and walkability
game/src/route.js       road network, route-finding and route trimming
game/src/world.js       island generation: terrain, landmarks, props, ambient lists
game/src/art.js         static hand-drawn props (trees, houses, windmill, lighthouse, shrine)
game/src/player.js      movement, walk cycle and bicycle sprites
game/src/quests.js      cast, lanterns, tasks and all dialogue
game/src/game.js        game state, clock, camera, interaction, discovery, particles
game/src/effects.js     sea, clouds, birds, fireflies, beam, lamps, route chevrons, marker
game/src/render.js      frame composition: world, tint, labels, clouds, UI
game/src/ui.js          task card, minimap, atlas, dialogue, title, pause, festival screen
game/src/input.js       keyboard and pointer input
game/src/shots.js       screenshot scenes driven by an autopilot
game/src/main.js        boot, loop and screen transitions
```

## License

MIT, 2026. See `LICENSE`.
