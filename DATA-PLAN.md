# Real world data plan

Goal: a world you recognise. The game stays a game, the map stays true. The data builds the world itself: you should recognise a place by looking at it. Links, photos and name cards are not the goal of the realistic view, they wait behind one "?" button. Every source was asked from the live page on 2026-12-29.

## The collector

`tools/collect.mjs` runs on GitHub (Actions, "Collect the world") and only when somebody starts it: press "Run workflow", or push a change of `data/collect.json`. For each place in that list it asks OpenStreetMap (streets with width, lanes and surface, tram and railway tracks, platforms, crossings, traffic lights) and Overture Maps (buildings, parts, trees and small things). It writes one small file for each map square into `docs/world`. The game loads only the squares around the player and uses the live sources everywhere else.

First full run on 2026-12-29: 70 places, 1,061 squares, 102 MB in 11 minutes. The second run (430 more places) hit GitHub's time limit in the night and saved nothing. Since 2026-12-30 the collector saves every 25 places, skips servers that do not answer and continues where the last run stopped. On 2026-12-30 the 150 most visited places came in (`only` in the json), so 220 places are collected: 2,263 squares, the game is 264 MB. The other 280 wait in the list: with all of them one version would be about 450 MB. Everywhere else the game builds the same things live: usual street widths by type, crossings, traffic lights and platforms from Overture. GitHub Pages holds 1 GB at most, so the list can grow to about twice this size. New place: add a line `["Name", latitude, longitude, radius in km]`.

Decision on photos: map data for shapes. Since the evening of 2026-12-29 public pictures (Wikimedia Commons) may correct the colours of famous buildings. No picture is copied into the game, no webcam pictures.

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

## Second round: more ideas, rated and tested (2026-12-29)

Value = how much more you recognise the place. Cost = work and loading time. "Tested" means asked from the live game page or measured, not guessed.

| Idea | What it corrects | Tested result | Value | Cost | State |
|---|---|---|---|---|---|
| Mapterhorn, national laser scans in one map | shape of hills, cliffs, castle rocks | 1,023,353 map squares covered. Arthur's Seat 225 to 250 m (true 251), Matterhorn 4354 to 4477 m (true 4478) | 5 | 2 | in |
| Global Human Settlement Layer, building height | height of houses the map gives none for (94 % in central Nairobi, 86 % in Veszprem) | median error Budapest 6.1 to 3.7 m, Tokyo 20 to 9, Cairo 12.6 to 7.7, Paris 13.7 to 8.4. Worse in Sao Paulo and slightly in Mumbai | 5 | 2 | in, whole world, 36 MB |
| Public pictures (Wikimedia Commons) of famous buildings | wall colours in city centres | 1,104 buildings (`tools/colours.mjs`). The 210 most famous were checked by eye, 135 of them corrected (`data/colour-fixes.json`). The other 969 are by computer only, expect some wrong ones. Only the colour is used, no picture is copied | 4 | 3 | in |
| Wind (Open-Meteo) | clouds drift, trees and grass move with the real wind | answers in 0.4 s, 6 km/h in Szigliget | 3 | 1 | in, with "Real weather there" |
| Waves, sea temperature, currents (Open-Meteo Marine) | swell height and direction on the sea | answers in 0.4 s | 3 | 1 | in, waves and temperature. Currents next |
| Sun, moon and stars (d3-celestial, own calculation) | the true sky of the place and minute | sunrise Budapest, new and full moon of December 2026 and the eclipse of 2026-08-12 come out right | 4 | 2 | in |
| Tide (Open-Meteo Marine, sea level) | flats fall dry, beaches get wider | Mont Saint-Michel -5.1 to 4.3 m, Venice under 1 m, nothing at lakes | 4 | 2 | in. The width of the strip is a guess |
| Lane arrows (OpenStreetMap `turn:lanes`) | arrows on the asphalt | right and left hand traffic checked | 3 | 2 | in, through a collector of its own, collected places only |
| Real cloud cover | how many clouds stand in the sky | same answer as the wind | 3 | 1 | in |
| Weather stations: NOAA works, METAR blocked for web pages | same as Open-Meteo, only at stations | no gain over Open-Meteo | 1 | 2 | not needed |
| Two satellite surveys compared, houses taken out (`src/bare.js`): AWS (2000) and Copernicus GLO-30 (2011 to 2015, comes with Mapterhorn) | false hills under towers, in 101 of the 220 collected places and three quarters of the high-rise areas, wherever no laser scan exists | against laser scans of 22 cities: false slopes on flat streets 7.8 to 1.8 %, height error 5.8 to 4.7 m. Dubai Marina 23 to 5 m. A little worse in Nagasaki and Hiroshima | 5 | 2 | in, whole world |
| Copernicus GLO-30 alone instead of AWS | the same | no better: it sees the towers as well | 1 | 1 | no |
| GEDTM30 v1.2 (CC BY 4.0), world ground model of 30 m with houses and trees taken out | the same, and woods | not tested, server blocked in the workspace. Its authors give 2.8 to 3 m error in built-up land | 4 | 4 | next, would need a layer of our own |
| FABDEM | the same | licence is non-commercial, share alike | 3 | 4 | no |
| Mountain tops with their true height (OpenStreetMap `ele`) | summits that are too low where no laser scan exists: Sugarloaf 304 of 396 m, Huayna Picchu 2584 of 2693 m | measured | 4 | 2 | next |
| Roof worked out from the outline and the neighbours (`src/roofs.js`) | 96 % of the houses have no roof form in the map | 13,457 of 13,460 outlines solved (Amsterdam, Budapest, Paris). Building the map takes about 2 % more work over Budapest and 5 % over Paris. Triangles of the houses: computers +6 to +8 % (Amsterdam, Istanbul) and about +30 % in central Paris, phones -2 % (Budapest) to +10 % (Paris). Frames on real devices not measured | 5 | 2 | in, whole world |
| Height of the neighbours | 79 % of the houses have no height in the map | 57,000 known heights hidden and guessed: median error 4.8 to 2.5 m. Real gaps are less even, so trust falls where few heights are known | 5 | 1 | in, whole world |
| Google Open Buildings 2.5D (CC BY 4.0) | height of single houses in Africa, South and South-East Asia, Latin America | 5,900 houses with a known height: median error 5.0 to 3.4 m. Poor for towers | 4 | 2 | in for 214 squares, 1.35 million houses, 0.9 MB |
| EUBUCCO v0.2 (ODbL 1.0, without Prague and Abruzzo) | height of single houses in Europe, a third from official data, the rest estimated | compared with 862,676 houses that have a height in the map: median difference 2.2 m, EUBUCCO higher by 1.3 m. The map's own number is often only floors times 3.15 m, so it is not the truth either (Vienna: 6.6 m higher, tall old floors). Estimates of large houses are too high, every one in Eger about 30 m, so they are softened | 4 | 3 | in for the collected places of Europe, 1.77 million houses, 1.4 MB. Next: use it also where the map knows only the floors |
| National 3D city models: 3DBAG Netherlands, swissBUILDINGS3D, German LoD2, PLATEAU Japan | true roof of every house | not tested, servers not reachable from the workspace. PLATEAU may be used like CC BY 4.0 | 4 | 5 | after EUBUCCO, one country first |
| OSM2World, Streets GL, Blosm for Blender | building generators | read, not run. They draw the same map data, so the missing roofs stay missing. Streets GL (MIT) is the closest relative | 2 | 4 | no |
| Overture places | shops, schools, hotels: right kind of house and sign | data set is there, not tested | 3 | 2 | next |
| Tree height maps (Meta, ETH) and ESA WorldCover | height of forests, fields where the map is empty | blocked for web pages, would need the collector | 3 | 4 | later |
| Crop maps (EUCROPMAP, USDA) | which crop stands in which field | not tested | 3 | 3 | later |
| GBIF sightings | right animals and plants for a place, also for quizzes | works, 21,570 sightings around Veszprem | 3 | 2 | later |
| NASA Black Marble | city lights at night | works | 3 | 2 | later |
| NASA snow cover, true colour of yesterday | snow line | the dates tried were missing | 2 | 2 | snow depth of Open-Meteo is used |
| Rain radar (RainViewer) | where it rains now | works | 2 | 2 | later |
| Volcanoes, storms, fires, earthquakes (NASA EONET, USGS) | live events as learning cards | work | 3 | 2 | later |
| Live planes (OpenSky, adsb.lol) | real planes in the sky | blocked for web pages | 2 | 4 | no |
| Sea floor heights (GEBCO) | coast and shallow water colour | not tested | 2 | 2 | later |
| Number of pictures and page views per place | which places people visit, so what to collect first | not tested | 3 | 1 | next |
| GlobalBuildingAtlas | height of single houses | licence is non-commercial, very large files | 3 | 5 | no |

The free Open-Meteo service is also for non-commercial use only, like EOxCloudless.

The world layers are made by `tools/layers.mjs` (Actions, "Make the world layers"), and like the collector only when somebody starts it.

## Next steps

1. Keep checking on the real map. Seen so far on a Mac: Paris, Lyon, Budapest, Hallstatt, Cuzco, Kyoto, Philadelphia, Nairobi, Iowa City.
2. More places for the collector, and a new run a few times a year.
3. Colours of important buildings where the map has none: set by hand in a small list.
4. Landmarks without 3D parts: Potala, Himeji, Golden Temple, Borobudur, Karnak, Machu Picchu, Temple of Heaven, Djenne, Petra. Build by hand.
5. Night and live world: city lights, earthquakes, space station as learning cards.
6. Hungary first: more detail where the home county is. No open air photo of Hungary found yet.

## Rules

- Nothing floats, no tree stands on a road, no house without a base.
- Load only near the player and only what is seen. If a source fails, the simpler world stays.
- Name every source under "Map data".
- EOxCloudless and the free Open-Meteo service are non-commercial. If the game earns money: buy a licence or change the source.
