# Real world data plan

Goal: a world you recognise. The game stays a game, the map stays true. The data builds the world itself: you should recognise a place by looking at it. Links, photos and name cards are not the goal of the realistic view, they wait behind one "?" button. Every source was asked from the live page (docs/sources.html, sources2.html, sources3.html, sources4.html, sources5.html) on 2026-12-29.

## The collector

`tools/collect.mjs` runs on GitHub (Actions, "Collect the world") and only when somebody starts it: press "Run workflow", or push a change of `data/collect.json`. For each place in that list it asks OpenStreetMap (streets with width, lanes and surface, tram and railway tracks, platforms, crossings, traffic lights) and Overture Maps (buildings, parts, trees and small things). It writes one small file for each map square into `docs/world`. The game loads only the squares around the player and uses the live sources everywhere else.

First full run on 2026-12-29: 70 places, 1,061 squares, 102 MB in 11 minutes. Second run the same day: 430 more places (all capitals, the biggest cities, larger Hungarian towns, famous old towns). Everywhere else the game builds the same things live: usual street widths by type, crossings, traffic lights and platforms from Overture. GitHub Pages holds 1 GB at most, so the list can grow to about twice this size. New place: add a line `["Name", latitude, longitude, radius in km]`.

Decision on photos: map data only for now, no reading of street photos and no webcam pictures (copyright).

## Sources and rating

| Source | Gives | Cover | Key | Rating | State |
|---|---|---|---|---|---|
| Overture Maps buildings | roof form, height, colour, material, parts | world | no | 5 | in |
| EOxCloudless 2024 (Sentinel-2) | ground colour, about 10 m | world | no, non-commercial only | 5 | in |
| National air photos | ground, roof colours, trees | 10 countries, Bavaria, Berlin, Flanders | no | 5 | in |
| OpenFreeMap, OpenStreetMap | roads, water, land use, names | world | no | 5 | in |
| AWS terrain tiles | heights | world | no | 5 | in |
| Wikimedia Commons | photos with a place | world, best in towns | no | 4 | in |
| Wikipedia, Wikidata | stories and numbers | world | no | 4 | in |
| Panoramax | street photos | best in France, some in Hungary | no | 3 | in |
| Mapillary | street photos | world | free token | 4 | next |
| Overture base | single trees, tree rows, hedges, walls, fences, power lines, wind turbines, water towers, masts, lamps, benches, pitches | world | no | 5 | in, small files for the collected places |
| Windy webcams | live cameras | world | key for pictures | 3 | link only |
| NASA city lights | night view | world | no | 3 | later |
| USGS earthquakes, space station | live events to learn from | world | no | 3 | later |
| Air photos NSW, Hong Kong | ground | regions | no | 3 | answered, not in yet |
| Overpass (OpenStreetMap) | width, lanes and surface of streets, tracks, crossings, lights | world | no | 5 for the collector, 2 live | in, through the collector |
| Google 3D cities | whole cities in 3D | large cities | paid, special EEA terms | 2 | not planned |

Did not answer in the check: Slovakia, Poland, North Rhine-Westphalia, Croatia, Italy, Portugal, Luxembourg air photos, ESA WorldCover, Meta tree heights. The Estonian picture came back empty.

## Work packages, one chat each

1. Keep checking on the real map. Seen so far on a Mac: Paris, Lyon, Budapest, Hallstatt, Cuzco, Kyoto, Philadelphia, Nairobi, Iowa City.
2. More places for the collector, and a new run a few times a year.
3. Colours of important buildings where the map has none: set by hand in a small list.
4. Landmarks without 3D parts: Potala, Himeji, Golden Temple, Borobudur, Karnak, Machu Picchu, Temple of Heaven, Djenne, Petra. Build by hand.
5. Night and live world: city lights, earthquakes, space station as learning cards.
6. Hungary first: more detail where the home county is. No open air photo of Hungary found yet.

## Rules

- Load only near the player and only what is seen. If a source fails, the simpler world stays.
- Name every source under "Map data".
- EOxCloudless is non-commercial. If the game earns money: buy a licence or change the source.
- One chat publishes at a time, so changes do not overwrite each other.
