# How Ergye is made

[Ergye](https://katairoland-jpg.github.io/ergye/) is the whole Earth in a browser tab. You fly over real streets, rivers and mountains, pass tests about a place, and earn the right to see it realistic and drive through it. No app, no account, no game engine.

This page is for developers and for anyone who wonders what is behind it. How to use and change each part is in the [README](README.md). How to join in is in [CONTRIBUTING](CONTRIBUTING.md).

## In numbers
Measured on 2027-01-01.

| | |
|---|---|
| World | the full globe at true size, radius 6,371 km |
| Areas to earn | 3,504, each with four tests |
| Sights used in questions | 15,527, out of 22,152 that were checked |
| Questions in one check run | about 280,000, in two languages |
| Landmarks and bridges built by hand | 99 |
| Places collected in detail | 220, in 2,263 map squares |
| Own source code | 45 modules, about 965 kB |
| Libraries inside the game | 7 small ones, no game engine |
| What a player downloads to start | one page, about 2 MB compressed, plus fonts and a few pictures |
| First commit | 2026-12-24 |

## From map data to a street you can drive on
```mermaid
flowchart LR
  A[Map tiles<br>OpenStreetMap] --> W
  B[Buildings<br>Overture Maps] --> W
  C[Heights<br>terrain tiles, laser scans] --> W
  D[Our own collected files] --> W
  W[Web Workers<br>build ground, houses,<br>roads, bridges, trees] --> M[Main thread<br>chooses what is near]
  S[Satellite and air photos] --> M
  M --> G[Graphics chip<br>own shaders: light, sky,<br>water, wind, seasons]
  G --> P[Your screen]
```
Nobody modelled this world by hand, apart from the landmarks. It is built on your device while you fly, a few map squares at a time, and thrown away behind you.

## The hard parts
**A planet and a kerb in the same picture.** From space you see whole continents, on the ground you see lane markings. The land is a quadtree: pieces split as you come closer and join again as you leave. Each piece has a skirt at its edge, so no gap shows between coarse and fine. Code: `src/main.js`.

**Bridges that meet.** Map data says that a road is a bridge. It does not say how high. And the map comes in squares that know nothing of each other. So every square follows each bridge through up to 22 squares to its real ends, and calculates the same heights as its neighbours. Roads, railways and lower decks get room below, ramps get earth banks, and the land is cut back where it would poke through. Code: `src/spans.js`.

**Tunnels everywhere.** For a tunnel the map knows even less, so the same idea is used again: every square follows the tunnel to its real ends, draws one line between them, goes deeper under streets and the sea, and digs an open cutting where the entrance lies lower than the land.

**Cities without false hills.** Where no laser scan exists, heights come from satellites, and these saw roofs, not streets. A group of towers becomes a hill. So the game compares two surveys, takes the lower one, and cuts away what is narrower than a house block. Real hillsides, parks and mountains stay. Code: `src/bare.js`.

**A forest on a phone.** Near trees have branches and leaves. Beyond about 140 m every tree is one flat card, baked from 36 directions, with the three nearest pictures mixed (octahedral impostors). You can fly over them and they still look right. Seven tree models are enough, because the shader bends, turns and drops branches by the tree's place on the map. The same tree looks the same on every visit, and nothing is stored. Code: `src/real.js`.

**65,000 flowers in one draw call.** Meadows bloom with 16 real species, each in its own part of the world. Every flower comes from a hash of its position. Code: `src/flowers.js`.

**The true sky.** Sun, moon phase, 5,000 stars and the constellations stand where they really are for the place and the minute. We checked sunrise in Budapest, the new and full moon of December 2026 and the eclipse of 2026-08-12. Code: `src/stars.js`, `src/sky.js`.

**Old phones.** A phone closes a page that takes too much memory, without any error. The game notices that afterwards, says so honestly and starts lighter. While you play, a quality ladder tries one step at a time and takes it back if it did not help. Strong computers get no limit. Code: `src/memory.js`, `src/pace.js`.

**Sound without sound files.** Wind, rain, thunder and the engine are all calculated while you play. Code: `src/main.js`, `src/drive.js`.

**Questions that are right.** This is a learning game, so a wrong fact is worse than an ugly house. Names, heights, rivers and sights were compared with Wikidata, Wikipedia, GBIF and OpenStreetMap. 2,302 of 2,616 rivers were confirmed, the rest is never asked. On the way we found county borders from before 1979 and provinces with swapped names in the source data. Code: `src/quiz.js`, `tools/facts.mjs`.

## Technology
| Part | What we use |
|---|---|
| Language | plain JavaScript modules, no framework |
| 3D | three.js on WebGL, with our own GLSL shaders for almost everything you see |
| Map reading | `@mapbox/vector-tile`, `pbf`, `pmtiles`, `topojson-client`, `world-atlas` |
| Shapes | `earcut` for outlines, nearly everything else is our own geometry |
| Parallel work | Web Workers, as many as the processor allows, up to a limit |
| Sound | Web Audio |
| Saving | the browser's own storage, no account |
| Build | esbuild, one command, one HTML file |
| Hosting | GitHub Pages, no server of our own |
| Collecting data | GitHub Actions, started only by hand |
| Player reports | one Supabase table: players can add a report, nobody can read with the public key |
| Tests | Playwright with a real browser, and our own question checker |

## Data
The world stands on open data. Thank you to everyone who maps, measures and shares.

| Data | From |
|---|---|
| Streets, water, land use, names | OpenStreetMap, served by OpenFreeMap |
| Buildings, roofs, single trees | Overture Maps |
| Heights | Terrain Tiles on AWS, Mapterhorn (with Copernicus DEM GLO-30) |
| House heights where the map has none | Neighbouring houses, EUBUCCO v0.2 (ODbL 1.0), Google Open Buildings 2.5D (CC BY 4.0), Global Human Settlement Layer |
| Ground pictures | EOxCloudless (Sentinel-2) and national air photos |
| Borders and outlines | Natural Earth, OpenStreetMap for Hungary |
| Facts and photos | Wikidata, Wikipedia, Wikimedia Commons, iNaturalist, GBIF, Macrostrat, Panoramax |
| Weather, waves, tide | Open-Meteo |
| Stars | d3-celestial |

Sources are tested and rated before they go in. The ratings, and what we left out, are in [DATA-PLAN.md](DATA-PLAN.md).

## Is this slop?
Judge by the work, not by our word for it. All of it is open.

- **One person decides.** Roland sets the direction, tries the game himself and chooses what stays. Claude, an AI by Anthropic, writes most of the code.
- **Problems get a cause, not a patch.** A fault at one place is a hint that it happens in others too, so we fix the rule. One set of rules plans the bridges of the whole Earth.
- **Claims come with numbers.** On a phone we do not say "faster" without a measurement before and after. In the realistic street view on a computer, the triangles for each picture went from 3.67 to 1.81 million. Anyone can measure: add `?perf=tour` to the address.
- **Checks run before publishing.** One opens the built game as a computer and as a phone, in both languages, and uses it. Another makes the tests of all 3,504 areas and looks for faults.
- **Ideas get thrown out.** Hockey rinks from all over the world were finished and then switched off again. With many players they would have overloaded a public map server.

## What is not good enough yet
- The checks cannot see faults of the real map. Those are found by playing.
- Heights are stretched by 1.35, so that hills read as hills from the air. Numbers in the questions are the real ones.
- Where the map knows nothing about a house, its colour and roof are a guess from the region.
- In our last test an old iPhone ran at 57 to 60 pictures a second for about four minutes, then fell to about 25 to 28.
- Borders outside Hungary come from Natural Earth and are a little coarse.
- The public servers we use are free and give no guarantee.

## Start in five minutes
You need Node 22 and about 300 MB of space, most of it map files.
```
git clone --depth 1 https://github.com/katairoland-jpg/ergye
cd ergye
npm install
npm run build
npm start
```
Change something in `src/`, build again, reload. The [README](README.md) says which file does what and lists test options like `?q=low` and `?perf`.

Before you send a change:
```
npm install -g playwright && npx playwright install chromium
node tools/check.mjs
node tools/tunnel-check.mjs
node tools/quiz-check.mjs
```

## House rules for code
- Recognisable comes before realistic. Learning comes before both.
- Nothing floats, and nothing stands on a road.
- Fix the rule for the whole world, not only the place where you saw the fault.
- If a source does not answer, the simpler world stays. The game never waits for it.
- Load only what is near and seen.
- No new library without a good reason.
- Every text in English and Hungarian (`src/i18n.js`).
- No personal data, neither in the code nor in the game.

## Licence
The code is under the [MIT licence](LICENSE). Data, pictures and the font keep their own licences, see the [README](README.md#licence). Some sources are for non-commercial use only, so check them before you build a business on a copy.
