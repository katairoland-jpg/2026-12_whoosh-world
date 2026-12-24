# Whoosh World

Fly, land and run anywhere on a bright cartoon Earth. Real streets, buildings, rivers and hills, streamed live while you fly.

## Run it
- **Computer:** double-click `docs/index.html`. Needs internet.
- **Phone, or to share:** put `docs/index.html` on any static host (Netlify Drop, GitHub Pages, your own server). It is one file, no backend, no API key.

## Controls
| Key | What it does |
|---|---|
| W, mouse | Fly where you look |
| A D | Turn |
| Space, C | Up, down. C at the ground lands |
| Shift | Boost, or run |
| 1 to 4, wheel | Stroll, Cruise, Jet, Rocket |
| G | Globe speed, one lap in 3 minutes |
| F, L, M, H | Go to, names, sound, help |

## Useful URL options
`?q=low` lighter graphics, `?q=high` full graphics on a phone, `?tilejson=` and `?elev=` your own map servers.

## Change things
`npm install`, edit `src/`, `npm run build`.
- `src/landmarks.js` hand-built landmarks. `src/places.js` rounds for the photo game.
- `src/worker.js` turns map tiles into ground, houses, bridges and trees. Colours are at the top of each section.
- `src/main.js` streaming, flight, camera, game. Speeds and detail levels are at the top.
- `data/make.mjs` rebuilds the far-away globe outline from Natural Earth. It needs the 50m GeoJSON files from the natural-earth-vector repo saved in `data/`.

## Data and credits
Map data (c) OpenStreetMap contributors (ODbL), served by OpenFreeMap in the OpenMapTiles schema. Heights: Terrain Tiles on AWS (Mapzen and others). Address search: Photon by Komoot. Outlines: Natural Earth. Keep the credit line in the game visible. The public servers are free and come with no guarantee, so host your own tiles if this gets popular.
