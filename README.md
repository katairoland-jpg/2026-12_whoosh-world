# Ergye

**Ergye, fedezd fel a világot!**

The real globe in the browser: real streets, buildings, rivers and hills, streamed live while you fly.

**Play:** https://katairoland-jpg.github.io/ergye/

**How it is made:** [DEVELOPERS.md](DEVELOPERS.md). **Join in:** [CONTRIBUTING.md](CONTRIBUTING.md), for players, teachers, local experts and developers.

Education is the goal, the game is what you earn.

- **Learn and play:** tests, games and stars in a bright cartoon world.
- **Discover the world:** fly anywhere. What you have earned looks real, the rest stays a cartoon.

## Earn the world
The world is cut into about 3,500 areas: counties, provinces, states (`src/areas.js`, `data/areas.json`, built by `tools/areas.mjs` from Natural Earth). Each area has four badges: geography, nature, famous places, geology. A badge is a test of 5 questions about that area, 4 must be right.
- two badges: the real look opens there. Before that the area looks like a comic (`src/comic.js`) and a card says how to unlock it
- all four: driving opens there
- the home area of a player is open from the start

Rules for the questions (`src/quiz.js`): every question is about the area of the test, a wrong answer is really wrong there, and in Hungarian only names with a Hungarian form are used. Where they come from:
- geography: neighbours, outlines, towns, rivers, lakes, landscapes, sizes from `data/areas.json`. Hungary is written by hand in `data/hungary.json`, its county borders come from OpenStreetMap (`data/hungary-counties.json`)
- nature: real sightings from iNaturalist inside the area, parks and reserves, the Sun over the area by its latitude, `src/learn-data.js`
- famous places: `docs/quiz/sights.json`, about 15,500 sights from Wikidata, each one checked by its position and its own entry, plus `src/places.js`
- geology: rock maps from Macrostrat (CC BY 4.0) where two maps agree, tectonic plates (Bird 2003), mountains, caves, waterfalls and volcanoes
- Hungarian counties: own list of places, nature and rocks in `src/bank.js`

Without the live servers every test still has its questions. An area inside another one (Budapest in Pest, Berlin in Brandenburg, 60 more) is an area of its own, and the outer one has a hole there.

Check after every change: `node tools/quiz-check.mjs` asks for the tests of every area in both languages and at all levels and looks for faults. `LIVE=1 KINDS=1 node tools/quiz-check.mjs 1 KEN` does it with the live sources for a few areas.

The facts behind it: `tools/facts.mjs` compares names, heights, sizes, rivers and sights with Wikidata, Wikipedia, GBIF and OpenStreetMap. It runs on GitHub ("Check the facts"), only when somebody pushes `data/check/in.json` to the branch `facts`. `tools/facts-apply.mjs` and `tools/facts-sights.mjs` turn the answers into `data/names.json`, `data/rivers-ok.json` and `docs/quiz/sights.json`, then `tools/areas.mjs` builds `data/areas.json`. What is not confirmed is never asked.

## Players and saving
Several players can share a device, each with a nickname, a picture, a home area, a level and own settings. Points, badges, visited areas, finds, stars and records belong to the player. Everything is in the browser (`src/store.js`). Only a report that a player sends leaves the device, see [Problem or idea](#problem-or-idea).

Ready for an online login: a player is one plain object with a version and a time, `merge()` joins two copies without losing anything, and `CLOUD` in `src/store.js` is the one place to connect a server (`pull`, `push`). Before that: only nicknames, no e-mail or birthday for children, and consent of a parent where the law asks for it (GDPR). Badges are checked in the browser, so a server must check them again if they ever count for more than fun.

## Hosting
The game is a static page: the folder `docs` on any host, no backend. It runs on GitHub Pages (branch `main`, folder `docs`). `vercel.json` prepares Vercel: only `main` is published, `npm run build` runs, map files are cached for a year (their address carries a version).

Saved players belong to one web address. To change the address, set `MOVE_TO` in `src/store.js`. The old page then offers a link that carries the players in the part after the `#`, which is never sent to a server, and the new address asks before it takes them in. While `MOVE_TO` is empty the button is hidden.

## Run it
- **Computer:** double-click `docs/index.html`. Needs internet.
- **Phone, or to share:** put `docs/index.html` on any static host (Netlify Drop, GitHub Pages, your own server). It is one file, no backend, no API key.

## Sky and weather
The day goes by on its own (a full day takes about 12 minutes) and the weather changes. The settings, or T and Y, pick a fixed time or weather. "Real" uses the true sun and live weather from Open-Meteo for the place you fly over. Trees follow a season you pick, or the real one: it depends on the date and flips south of the equator.

With "Real" (or the running day) the sky is the true one for the place and the minute: sun, moon with its phase, 5,000 stars and the constellations with their names (`src/stars.js`, `data/stars.json`). The place shows its own local time. From high up one side of the globe is in the night.

The sea has a tide: Open-Meteo Marine gives the level for every hour of the day. Mud flats that the map draws inside the sea fall dry, and soft shores get a strip of wet sand (`shore` in `src/worker.js`, `tidal` in `src/main.js`). The size of the strip is a guess from the range, the map does not know how steep the beach is.

## Games
- **Find the place:** a photo, a country, a river or a mountain. Fly there or tap it on the map.
- **Find the species:** 33 animals and plants. Fly to where one lives, then spot it among four pictures. Found ones go into My finds.
- **Races:** over towns, cities or countries, best times are kept.
- **How big is it?:** countries, distances, heights. After the guess, drag one country over the other at true scale.

Levels: easy (6 and up), medium (10 and up), expert. Up to 3 stars for each topic and level, kept in this browser.

72 challenges sit on the map of the real-looking world. Accept one and the world turns into a cartoon. Afterwards the trip goes on where it stopped.

Code: `src/play.js` games, hub, challenges. `src/learn-data.js` what there is to learn. `tools/courses.mjs` finds the river courses on the world map and writes `data/courses.json`. Country sizes are computed from the outlines (Natural Earth), so they differ a little from official numbers.

## Flower meadows
In the real look, meadows bloom: 16 real species, by region (Central Europe, Mediterranean, high mountains, North America, Asia, Australia). Stop next to them and they become cards to guess. Code: `src/flowers.js`. All flowers are one draw call of 6 triangles each (65,000 on a computer, 13,000 on a phone). The grid walks with you and every flower comes from a hash of its place, so nothing is stored. Far away they are fewer but bigger. A small picture of the ground from above says how high it is and where it is green. None in winter, few in autumn.

## Leaves and flowers are cut to shape

A leaf or flower is a picture on a flat card, and the empty part of the card costs drawing time too. `src/fit.js` reads each picture once and cuts its card close to the outline: eight corners for a spray of leaves, a leaning four-cornered card for fir, palm and the plants of meadows and fields. New pictures are fitted by themselves. Counted card pixels in the same view: broad-leaved trees -24 %, firs and palms -38 %, meadow and crops -11 to -13 %. The price is more triangles (a leaf card has 6, not 2).

## Close nature and wild animals

Computers show much more close up, phones stay as light as before.

- **Trees** (`src/real.js`): within 46 m a tree is drawn by its rich twin: same trunk, branches and outline, but each card of leaves becomes five small twigs, with real branches inside. 11 shapes in place of 8 (oak, beech, birch and pine are new), each still bent by its own numbers. Trunks have roots, moss and bark made in the shader (oak, beech, birch, pine, palm).
- **Woods**: bushes, young trees, fallen trunks and stumps between the trees (`under` in `src/drive.js`), never on a road, a fallen trunk only where the ground is even. Ferns, ivy, old leaves and in spring wild garlic cover the floor (`src/flowers.js`).
- **Meadows**: a denser grid, and real bent grass blades within 9 m.
- **Animals** (`src/wild.js`, also on phones, fewer): 20 kinds, each from a few measures. `here()` says who lives where. Groups graze, look up, walk and run away together. They keep off roads, houses and water, and only come where the land is open all around (over 75 % of 460 m without streets, houses and yards), so none in a town. Stop, and their card opens.
- **Dry open land** (savanna, steppe, outback) is told from fields by the colour of its climate (`src/climate.js`): dry grass there, not grain.
- **Slow computers**: `pace.js` takes the extra detail away first (`RICH` 2, 1, 0), and on a 120 Hz screen also when the rate falls below 72 %.

## Far trees
Beyond about 140 m (80 m on a phone) every tree in the real look is one flat card with pictures of the full leafy tree, taken from 36 directions (25 on a phone), from the side up to straight above. The three nearest pictures are mixed, so trees stay right when you fly over them. Card: eight corners that hug the tree. Light, shadow and season are worked out live. Code: `makeFarTrees` in `src/real.js`, baked at the start, one kind of tree per frame. When a tree changes between card and full tree, the two melt over in a quarter of a second (`TREE_FADE`), by time and not by distance, so no tree is drawn twice for longer than that.

No two near trees are alike, from only seven models. Every corner of a model knows its branch (`bp` in `growTree`), and the shader (`grow1` in `src/real.js`) turns, lowers, stretches or leaves out each branch and bends the trunk, from the tree's own numbers. Those come from its place on the map, so a tree looks the same on every visit and nothing is stored. Shadows run the same lines. Beyond the card distance all trees of a kind share the pictures of the plain model.

## The real world
`src/sat.js` lays satellite and air photos on the ground of the realistic look, `src/photo-sources.js` lists them. `src/shapes.js` holds the roof forms and the typical house colours of each region, `src/worker.js` builds the houses from Overture Maps and takes roof colours and tree places from the pictures. `src/photos.js` is the "Real photos" panel. `src/flowers.js` also sows the crops. `tools/collect.mjs` prepares places as small files in `docs/world` (start it with the "Collect the world" action or by changing `data/collect.json`), `src/over.js` reads and packs them. Sources, ratings and next steps: [DATA-PLAN.md](DATA-PLAN.md). Test options: `&nosat` (no pictures), `&ov=` (simple houses).

## Houses the map knows only as an outline
In the centres of the 220 collected places only 21 % of the houses have a height and 4 % a roof form. The rest is worked out:

- **Roof** (`src/roofs.js`): `plan()` looks at the house, its neighbours and the region. Walls shared with a neighbour stay upright, so a row of houses gets one ridge along the street, narrow Dutch houses turn their gable to it, Paris gets its steep grey roofs, Athens, Delhi and Cairo stay flat. `skel()` then builds the roof over any outline, also with corners and courtyards (a straight skeleton, own code). It proves itself: the pieces must cover the outline exactly once, otherwise a simpler roof is used. Flat roofs are gravel or concrete, not roof tiles, and on computers they have a rim and a room for the stairs. What a region usually builds is our own knowledge, not map data. Phones get fewer roof pieces.
- **Height**: from the map, else measured for this very house (`docs/tall`: 1.86 million houses in Europe from EUBUCCO, `tools/eubucco.mjs`, and 1.35 million in Africa, South Asia and Latin America from Google, `tools/tall.mjs`), else what the nearest houses of the same size have, trusted only as far as the map knows heights there, else the usual height of the area.

The European heights in `docs/tall` come from EUBUCCO v0.2 and stay under its licence, ODbL 1.0. Prague and Abruzzo are left out, because their data has other licences. Two thirds of these heights are estimates of its authors and are lowered, because next to heights in the map they are too high. Official heights also replace 193,000 that the map only works out from the floors. Every source is first compared with houses whose floors are known: Berlin and Brussels fail and are not used. To fetch them again: Actions, Collect the world, with `only` set to `europe`. `RAW=file node tools/eubucco.mjs` keeps what was read, so the rules can change without another download.

Roofs and heights that the map knows always win. `&notall` leaves the measured heights out.

## Driving
Parked cars stand beside real roads all over the world (red marks on the map, "Car 200 m" labels near you). Fly to one and press Drive. Or press "Start driving" in the menu (E on a keyboard) and a car stands under you right there: on the street if one is near, otherwise on the spot, over water on the closest street (`start()` in `src/drive.js`). One stick or W A S D. No other traffic. Code: `src/drive.js` movement, camera, sound, `src/car.js` the coupe, `src/cabin.js` its inside, `src/real.js` light, shadows, road surface, leafy trees, `roads()` in `src/worker.js` road ribbons, markings, guard rails and parking spots.

Lane arrows come from the `turn:lanes` tags of OpenStreetMap, for the collected places only: `tools/arrows.mjs` writes `docs/arrows` ("Collect lane arrows" on GitHub, or change `data/arrows.json`). In snow the car leaves tracks, they stay when you get out.

## Curved roads
The map knows a road only as straight lines from point to point. `src/curve.js` turns each corner into a small arc as soon as a square is read (`curved` in `src/worker.js`), so the ground picture, the road to drive on, bridges, trees and cars all get the same curve. Straight parts stay exactly where they are, and the middle of a bend moves by 2.5 m at most, 1.2 m where other roads join. Crossings keep one common point, and nothing changes on the edge of a square, so neighbours still meet. More pieces in an arc: make `STEP` smaller. Check after a change: `node tools/curve-check.mjs`.

## Bridges and the roadside
Hand-built bridges (`['Name',[from],[to]...` in `src/landmarks.js`) have one height line for everything on them. `src/spans.js` takes it from the real roads there, `bend()` in `src/main.js` bends the model to it, and road, tram and path lie on the same line. The two ends must lie on the middle of the real road. `CLEAR` holds the real clearance above the water.

`src/bare.js` takes the hills of towers out of the ground of cities without a laser scan. Check it with `node tools/bare-check.mjs`.

`src/wires.js` plans the power lines the same way: a wire always runs from the tip of one pylon or pole to the tip of the next. Where the map has a bend or an end of a line but no pylon, it adds one, at substations a low gantry. A wire that can't be held at both ends is not drawn. `node tools/wires-check.mjs` plans all collected squares and looks for wires that end in the air.

`src/spans.js` plans every bridge, and every map square finds the same heights by itself, so the pieces always meet:
1. It follows a bridge from square to square until its real ends, up to 22 squares (Koroshegy, Millau, Oresund, Pontchartrain).
2. The deck runs from end to end in one line. Where only bridges meet, high above the ground, their heights are balanced.
3. A road, a railway or a lower bridge below gets 5.7 to 6.6 m of room. The map layer says which bridge is on top. The lift fades out along the roads, which gives the ramps.
4. Larger networks (elevated roads through a whole city) ride at a fixed height for each layer.
5. Two decks above each other (a motorway with the railway below it, as on the Oresund) keep that room all along, and posts on both sides carry the upper one.
6. The land never comes up through a deck or a ramp. `carve()` in `src/main.js` measures every piece of land on screen against the decks and lowers its corners just as far as needed.
7. The earth of a ramp is one bank along the whole road: cross sections every 6 m, shared by the pieces on both sides, so nothing opens in a bend or a fork. The grass slope runs out freely. Where it would cover a lower road it gets steeper, and then a wall holds the earth. The ends under a bridge are closed. In the realistic look the slope takes the colour of the ground there.
8. A lane or a path that passes within 40 m (a main road within 25 m) of the shore end of a long bridge does not lift the bridge head with its streets. It gets just room for a car, or crosses on the level (Pont d'Iena, Paris).
9. Two roadways side by side on one level are one bridge: same height, one surface. `wings()` in `src/worker.js` widens every roadway up to the outline of the real bridge where the map has one, over the pavements, and halfway to the other roadway. Pavements are not painted on the water any more.
10. The car stands on the whole deck, not only on the roadway (`rideOn`, `plate` in `src/drive.js`), and the parapet stops it (`held`). Where roads cross at different heights it stays on the one at its own height that runs its way (`way` in `roadAt`).

Pillars are spread evenly and step aside for what runs below. Deck, ramp, road surface and pillars all ask this plan.

The map draws the towers of a bridge as filled outlines, which would become houses in the middle of the road. `src/gates.js` opens everything a deck runs through: a tower becomes a gate with a leg on each side and beams above, an anchorage ends below the deck, a house gets a passage, a small roof is lifted. Large buildings with their own roads inside (car parks, stations) stay as they are. Check after a change: `node tools/gates-check.mjs` goes through all collected squares.

The houses come from Overture Maps, but Overture loses some that OpenStreetMap has: mostly outlines drawn only as `building:part` with no building around them, and houses drawn in the last weeks. `missed` in `src/over.js` looks for them in the live map and adds those with a height of two floors or more. The live map does not say what lies under the ground, so lost houses with no height stay out: many of them are underground garages. Check after a change: `node tools/missed-check.mjs`.

## Level roads on sloping ground
A road never tilts sideways with the hillside. `src/level.js` cuts it into the land: level from edge to edge as far as the shoulder, the bank above cut away, the side below filled up, both at the slope of a bank of earth until they meet the real ground. Along its length a road still climbs with the land. Where roads meet, the larger one keeps its level, of two equal ones the one that goes straight on, and the other one joins it.

It is done in the heights themselves (`roaded` in `src/worker.js`), so land, road surface, houses, trees, guard rails, bridges and the car all agree, and every map square finds the same answer by itself. It starts at zoom 17. Close to you the land has cells of 1.6 m (`Nz` in `src/main.js`), otherwise the cut would be lost between two corners. Check after a change: `node tools/level-check.mjs`.

The car stands on the land you see: `groundAt` in `src/main.js` takes the height from the piece of land that is drawn, never from a finer or coarser one that is only loaded, and no wheel goes below it (`LIFT` in `src/drive.js`). Check: `node tools/sink-check.mjs` drives beside a cut road in the three picture steps of a phone.

The rule for the roadside: nothing stands on a road. Trees, lamps, signs, benches, fences and small houses move to the side or go (`offRoad`, `placed` in `src/worker.js`). A small house at a bus stop becomes an open shelter.

## Tunnels
The map only says that a road is a tunnel. `src/tunnels.js` plans every road tunnel on the globe, and like the bridges every map square finds the same answer by itself:
1. It follows a tunnel from square to square until its real ends, up to 60 squares (Mont Blanc, Laerdal). A road on the ground or a bridge goes on there.
2. The roadway runs from end to end in one line. It goes deeper where there is less than 7.4 m of land above it: flat towns, rivers, the sea.
3. Where an end lies lower than the land, the road outside goes down to it in an open cutting with walls, 9 % steep and at most 200 m long. Side streets in reach go down with it. Right behind a bridge there is no cutting: the end keeps the height of the bridge (Yerba Buena Island).
4. Two roadways side by side share one height, and there is no wall between them where they touch.
5. There is one plain form: level roadway, upright walls, flat ceiling 5.6 m up with slanted corners, yellow stripe, lamps, a concrete frame at the entrance. No snow and no rain inside.
6. The land is not bent. Its shader leaves out the ground inside a tunnel or a cutting (`holes`, `dig()` in `src/main.js`), at most 16 pieces for one piece of land, 10 on phones.
7. A short lane (service, minor, track, under 60 m; larger roads under 30 m) without a lower map layer is a way through a house. It stays on the ground. Houses over it, over a cutting or over a tube with little land above it are opened like those on bridges (`src/gates.js`).

The road list for driving marks each road: 1 bridge, 2 cutting or way through a house, 3 tunnel. On 2 and 3 the walls hold the car, and the camera stays between them. Railway tunnels are not built. `node tools/tunnel-check.mjs` tests the plan on made-up hills, streets, a sea, a bridge, a fork and a 17 km tunnel, without map servers.

## Handling
Rally style, fun first. Steer and tap the brake (or Space) to drift, straighten the stick to end it. The car cannot spin round. Loose parts bounce and stay on the road. Without a wheel it pulls to that side. At full damage it falls apart and stops until "Repair" (R). Houses, parked cars and tree trunks are solid, bushes are soft. Rough ground and jumps do no harm, the suspension takes them (`HARD` in `src/drive.js`): only a fall from about 30 m bends something. "Sit inside" (C) is the driver's seat. Speed blur is off for people who ask their device for less motion.

- **Cabin** (`src/cabin.js`): dashboard, wheel, doors, seats, console and roof are made from a few measures, no model files. The sun falls in only through the windows. The screen in the middle shows the small map of the game, the right dial shows which side of the car was hit
- **Blur and mirrors** (`pre`, `rear`, `post` in `src/drive.js`): the car is left out of the picture that gets blurred and is drawn sharp afterwards, its mirrors too. On computers the mirrors show the real world behind the car: a small second picture, at most 30 times a second and only from the seat inside. Phones and slow computers get sky and ground in them
- **Ground**: plants grow right up to the car and lean away from it. Only under its floor there are none (`car` in `src/flowers.js`)
- **Plate**: Hungarian, as issued since July 2022. Number 000 belongs to no real car

- **Damage in layers** (`hurt`, `loosen`, `flap`, `lose` in `src/drive.js`, `reg` and `MORE` in `src/car.js`): a touch scratches the paint, a hit bends the metal (12 dents at once), then a part comes loose and hangs on its last hinge, then it is gone. 31 parts: bumpers, lip, diffuser, exhausts, bonnet, boot, doors, wings, sills, mirrors, lamps, all glass, wheels. The wind lifts a loose bonnet until it blocks the view and tears off, doors swing in bends, bumpers drag with sparks. Bent wheels lean, wobble and pull. Broken headlamps give less light. Each side of the car counts its own damage (`FALL`). Parked cars get dents too. At full damage the car falls apart

## Memory on phones
A phone closes a page that uses too much memory: white screen, the page loads again, no error. `src/memory.js` has three steps for phones and tablets: 0 full picture, 1 light, 2 very light. Computers have none, but their graphics chip can start again too (sleep, a driver update): then the page starts again at the same place, at most three times in a row. The numbers are in `G` in `src/main.js`, `keepLess` in `src/worker.js` and `MAX` in `src/sat.js`. Test with `&q=low&mem=0`, `1` or `2`.
- every phone starts at step 1. Two clean visits with 5 minutes of flight each earn step 0. Old phones (iOS 16 or older, Android with up to 3 GB) stay at step 1
- after a crash the phone is one step lower. Clean visits with 5 minutes of flight earn each step back: two after the first crash, four after a second within 30 days, eight after a third. After 30 days without a crash it starts at step 1 again. The game says that it crashed, and "Discover the world" goes on at the same place
- the step is chosen at the start of a visit and never changes in flight. It wins over the picture setting
- a crash is a guess: a note says "still running" every 2 seconds and is taken away when the player leaves. A note less than a minute old at the start means a crash. No crash: a reload, another app or window in front, an almost empty battery, a second page that still runs
- all of it is kept in this browser. If the browser deletes it, the phone starts at step 1 again
- the limits hold: when too many pieces of ground or satellite pictures are in use, all of them get a little coarser (`room`, `bias`)
- the ground behind you is coarser
- weak phones (`weak()` in `src/main.js`: old ones, those that had a crash, and those locked to 30) get road surfaces and parked cars only within 350 m and below 250 m. Driving and "Start driving" look as far as on every device
- houses and pictures that are on the graphics chip are not kept in the page a second time. So after a lost graphics context the page starts again. Since 2027-01-01 this is so for satellite pictures on computers too

## The cartoon look
`src/look.js`, chosen by Roland on 2026-12-30: clearly drawn. Roofs in one clean colour, windows as a light rhythm, two steps of light, calm water without a mirrored shore, few benches and lamps, no fences. Landmarks and churches keep every detail, so they stand out. A small mistake of the map then reads as style, and there is about half as much to draw. The realistic look, which players earn, is not touched by it. `?look=old` shows the cartoon look from before.

## Picture setting
Settings, "Picture": Auto (the start value), Smooth, Balanced, Beautiful. It belongs to the device, not to the player, and works at once. Smooth holds an even 30 pictures a second on phones and tablets, computers never get a limit. `src/quality.js` keeps the choice and writes the small line under it (`picLine`): what Auto does now and why, for example after a crash. `src/pace.js` does the work. A phone is held at 30 only after it has shown that it can not hold 46 with the least sharp of the cheap steps. The memory steps above still win over Beautiful. Try one without saving it: `?pic=smooth`.

## Stop and look around
Stop anywhere, in the air, on foot or in the car, and marks appear on what you see: peaks, rivers, lakes, towns, sights, animals, plants. A mark opens a card with a guess, a number you can feel, a short story and links to Wikipedia, Street View and Google Maps. Finds are kept in this browser only. Code: `src/discover.js`. Sources: map tiles, Wikipedia (CC BY-SA), Wikidata, iNaturalist (only photos with a CC licence, credited on the card). Each may fail without breaking the rest.

**On a computer** one click switches between flying and looking. While the mouse steers, no mark is shown. A click frees the mouse, the flight stops, and up to 18 small clues appear, each with a line to its place. A click on a clue opens its card, a click on the view flies on. `I` or Esc also free the mouse. A free mouse always means clues, also in the realistic look. On a phone they wait behind "?" there. Code: `lookFree` and `cue` in `src/main.js`.

## Controls
| Key | What it does |
|---|---|
| W, mouse | Fly where you look |
| Click | Free mouse and clues. Click the view to fly on |
| A D | Turn |
| Space, C | Up, down. C at the ground lands |
| Shift | Boost, or run |
| 1 to 4, wheel | The four steps of the speed lever |
| E | Into a car, wherever you are, and out, where you have all four badges. W gas, S brake, A D steer, Shift fast, Space handbrake |
| F, J | Go to a place, challenges |
| L, M, H | Names, sound, help |

**Phone:** upright or sideways, two sticks like a drone remote. Left: climb, land, turn. Right: forward, back, sideways. Drag to look up or down.

**Speed lever:** between the sticks, on computers at the bottom centre. Four steps, it stays where you leave it and sets the top speed, the small number above it says how fast that is: 10 km/h, 300 km/h, 9,000 km/h and 222 km/s (once around the planet in 3 minutes). Above 1 km the first three get faster with the height. The fourth is a speed like the others, no own height and no own screen: it flies level and only rises for mountains in the way. Hidden in races, which set their own speed, and in the car. On a phone, pushing the right stick far past its edge is a boost in races only. Code: `STEPV`, `stepV` and `lever` in `src/main.js`, `#thr` in `src/index.html`.

**Sound:** all made in code, no files. Everything goes through one soft end (`au.out` in `startSound`): new sounds connect there, never straight to the speaker.

## Problem or idea
"Problem or idea?" is in the main menu, the flight menu, the games and (as "!") in every test. A player writes a few words. The game adds a picture of the world with the small map, the place, the direction, the settings, the type of device and the last faults of the page. Buttons and panels are not on the picture. The picture can be left out. No nickname is sent, and the form asks not to write personal data.

Code: `src/report.js`. Reports go into one Supabase table, `tools/feedback.sql` creates it. The key in the code is a public one: it can add a report and nothing else, not even read. At most 60 reports an hour and 300 a day for all players together, and each is deleted after 90 days.

## Check before publishing
`node tools/check.mjs` opens the built game as a computer, an upright and a sideways phone, in both languages, and tries menus, a test and the report form. Pictures land in `/tmp/whoosh-check`. It also tries the smallest phones, a lost graphics chip and a browser without 3D graphics, where a card with help has to show instead of the menu. It needs no map servers, so it cannot see faults of the real map.

## Useful URL options
`?q=low` lighter graphics, `?q=high` full graphics on a phone, `?tilejson=` and `?elev=` your own map servers.

**Measuring** (`src/perf.js`, does nothing without `?perf`):
- `?unlocked` opens the whole world for testing: realistic look and driving everywhere, as long as the page is open. No badge is given and nothing of it is saved. Works together with the others, for example `?unlocked&perf`
- `?perf` shows a small panel: frames per second and the lowest second of the last 10, the target of the game (none = no limit), time of our own code per frame, draw calls and triangles per frame, resolution, ladder step, memory step, shapes and textures in memory, map pieces still due, minutes running. The - button makes it small.
- `?perf=tour` adds a test flight of about 5 minutes, always the same: low over Budapest, Balaton in the evening, New York at night in rain, low along a road, then Budapest again. Nothing has to be unlocked, and nothing is saved: time, weather, trip and progress are as before when it ends. The result can be copied as text. The first and the last part are the same flight, so a lower rate at the end points to heat. If the phone closes the game on the way, the next start says where. It is a flight, not a drive: it shows the road, its trees and shadows, but not the car and the speed blur.
- `?perf=drive` is the same for the car: about 3 minutes on a street in Budapest, a country road and again in Budapest at night in rain. The car steers itself along the road at up to 70 km/h. The result also says what the search for the road costs.
- "Graphics, ms" is the time of the graphics chip, in the result split into picture, shadows and mirror. Chrome and Edge can give it, where the browser does not the panel shows "-". The final full-screen copies of the night are not in it.
- `&short` flies each part for a tenth of the time, to try it out.
- Slow frames are those over 25 ms, or over 42 ms while the game holds a steady 30. On an iPhone switch Low Power Mode off, it limits every page to 30.

## Change things
`npm install`, edit `src/`, `npm run build`.
- `src/landmarks.js` hand-built landmarks. `src/places.js` places of the photo game.
- `src/worker.js` turns map tiles into ground, houses, bridges and trees. Colours are at the top of each section.
- `src/main.js` streaming, flight, camera, game. Speeds and detail levels are at the top.
- `build.mjs` stores the lines of `data/world.json` as steps from point to point, which makes the packed page 0.28 MB smaller. The build stops if they do not come back exactly.
- `data/make.mjs` rebuilds the far-away globe outline from Natural Earth. It needs the 50m GeoJSON files from the natural-earth-vector repo saved in `data/`.

## Hockey rinks (switched off)
All hockey rinks are out of the game since 2026-12-30, the code is still here. To bring them back set `RINKS` to `true` in `src/features.js` and run `npm run build`.

Then the game asks OpenStreetMap (Overpass) for all ice rinks, region by region, and keeps them in the browser for 60 days (`src/rinks.js`). Hungarian rinks are built in (`data/hungary-rinks.json`) and become ice halls you can enter, sized and turned like the real building (`src/arenas.js`). Keys: R opens the list, N flies to the next one. Visited rinks stay saved in the browser. With many players the public Overpass server is too small for this: collect the rinks once into a file first.

## Szentkiralyszabadja and Veszprem county
`data/szentkiralyszabadja.json` holds building outlines traced from the municipality's own regulation plan (SZT belterulet, M=1:3000, September 2023, szentkiralyszabadja.hu), lined up with OpenStreetMap. `data/szentkiralyszabadja-plots.json` holds the plot boundaries from the same plan, used for fences and gardens. Garden details, doors, chimneys and colours are invented. Newer houses come from OpenStreetMap. The plan has no heights, so heights are estimated from size.

## Data and credits
Map data (c) OpenStreetMap contributors (ODbL), served by OpenFreeMap in the OpenMapTiles schema. Heights: Terrain Tiles on AWS (Mapzen and others). Address search: Photon by Komoot. Outlines: Natural Earth. Keep the credit line in the game visible. The public servers are free and come with no guarantee, so host your own tiles if this gets popular.

## Languages

English and Hungarian. The switch is in the main menu and in the settings. The first visit follows the browser language, `?lang=hu` or `?lang=en` in the address wins over everything. All texts live in `src/i18n.js`. In Hungarian the map names, the cards and the articles are Hungarian too, with English as fallback.

## Rock, rivers, waterfalls, mirror

- Rock: steep ground and rocky areas get layers, cracks and moss, computed in the ground shader.
- Rivers: the worker makes a small direction picture per tile from the map's river lines (drawn from spring to mouth), the shader moves ripples and foam along it.
- Waterfalls: `src/falls.js`, 13 famous ones. The map has none, so they are listed there with place, height and width. Each one looks for the real edge in the height data.
- Banks: `src/shore.js` works out the bank of every river, stream, canal and lake from the map's own lines and outlines, so the whole world has them. Near you the water lies 0.6 to 1.3 m lower than the field (`dip`), and squares with a bank get finer corners. Next to a road the ground stays level, so a small bridge or a culvert never sinks. The painter draws the bank in small colour steps from field to water, the ground shader reads them again (`bankT`) and makes grass, earth, wet mud and pebbles of them. Reed and sedge grow there (`src/flowers.js`). In the middle of a town the edge is stone. The sea has its tide and no bank.
- Mirror: `src/mirror.js` draws the shore with its trees a second time, small, from below the water. Low over water, also over a stream, which shows only its own shore (400 m, on phones 180 m). Every second picture on phones and not at night there, and off when the game steps its quality down. Each pixel of water looks along its mirrored ray, so a river that falls shows the right place too.

## Licence
The code is under the [MIT licence](LICENSE). This does not cover the data, the pictures and the font: map data, height data, satellite and air photos, articles and photos keep the licences of their owners. EOxCloudless pictures and the free Open-Meteo service are for non-commercial use only. The font Nunito is under the SIL Open Font License (`docs/fonts/LICENSE`). The village plan data in `data/szentkiralyszabadja*.json` is not under the MIT licence.
