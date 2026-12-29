# Real world data plan

Goal: a world you recognise. The game stays a game, the map stays true. Every source was asked from the live page (docs/sources.html, sources2.html, sources3.html, sources4.html) on 2026-12-29.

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
| Overture base | single trees, benches, power poles, land cover | world | no | 4 | next, about 1 MB a tile |
| Windy webcams | live cameras | world | key for pictures | 3 | link only |
| NASA city lights | night view | world | no | 3 | later |
| USGS earthquakes, space station | live events to learn from | world | no | 3 | later |
| Air photos NSW, Hong Kong | ground | regions | no | 3 | answered, not in yet |
| Overpass | webcams, details | world | no | 2 | slow or refused |
| Google 3D cities | whole cities in 3D | large cities | paid, special EEA terms | 2 | not planned |

Did not answer in the check: Slovakia, Poland, North Rhine-Westphalia, Croatia, Italy, Portugal, Luxembourg air photos, ESA WorldCover, Meta tree heights. The Estonian picture came back empty.

## Work packages, one chat each

1. Check on the real map: Veszprem castle, Budapest, Paris, a US suburb, a village without data. Fix what looks wrong.
2. Street photos: Mapillary token, more photos per spot, a "which direction was this taken" game.
3. Street details: real trees, benches, lamps and power lines from Overture base, only near the player.
4. Landmarks without 3D parts: Potala, Himeji, Golden Temple, Borobudur, Karnak, Machu Picchu, Temple of Heaven, Djenne, Petra. Build by hand.
5. Night and live world: city lights, earthquakes, space station as learning cards.
6. Hungary first: more detail where the home county is. No open air photo of Hungary found yet.

## Rules

- Load only near the player and only what is seen. If a source fails, the simpler world stays.
- Name every source under "Map data".
- EOxCloudless is non-commercial. If the game earns money: buy a licence or change the source.
- One chat publishes at a time, so changes do not overwrite each other.
