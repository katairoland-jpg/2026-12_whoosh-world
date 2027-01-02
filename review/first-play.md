# First play and geography quiz · #4 · 2027-01-02

**Keep the single HTML file.** Deferring the place-name table saves 71,403 gzip bytes (4.0%) initially. It costs 2,488 more bytes through the first geography quiz and breaks that quiz if the phone loses connectivity after downloading the HTML. The menu misses the required 15% improvement.

## Method

The control is b65ea51, rebuilt locally and matched to Git blob 8436f9f03609735373c1efdc6d4cb3ee7e54b1df. Run tools/first-play.cjs with that source to reproduce the experiment. No production files or network calls are needed beyond installed dependencies.

The esbuild metafile attributes 1,561,737 minified bytes to areas.json, 689,027 to world.json, 625,952 to countries.json and 506,025 to the embedded worker. The worker's largest input is the village plot table at 140,332 bytes. The game uses area geometry during startup to resolve the player's home and current region. Only areas.s, the name table used by badge questions, was moved to a separate file. Its first request is awaited inside questions(). Both builds use the existing world delta encoding.

Chromium 158.0.8127.0, SwiftShader, Node 24, 375×667 touch, Hungarian, low quality, manual frames, synthetic player, sound and tutorial off. Each navigation starts with a fresh browser context, no service workers and a shared browser process. Alternate order within five pairs. Intercept all requests and model 50 ms plus 10 Mbit/s per gzip payload, delivered as a whole after the delay. Block fonts, tiles and external services. Bytes cover the document and dictionary only.

Times in milliseconds from navigation start. Menu measures a working map credit toggle after two animation frames. Flight measures a transition to fly mode and advancement of the renderer frame counter followed by two animation frames. Quiz measures the first visible geography question and answer button after returning home from flight. These are synthetic proxies. They do not measure loaded scenery or real device latency. Host load varied during a concurrent browser review and both arms warmed up. Small differences are inconclusive. The offline failure independently disqualifies this change.

| Pair | Base menu | Split menu | Base flight | Split flight | Base quiz | Split quiz |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 6519 | 5900 | 6777 | 6550 | 7596 | 7065 |
| 2 | 5203 | 4157 | 5865 | 4554 | 5980 | 4825 |
| 3 | 3961 | 4518 | 4554 | 4959 | 4633 | 5268 |
| 4 | 3673 | 3363 | 3867 | 3745 | 3929 | 3969 |
| 5 | 3365 | 2920 | 3553 | 3076 | 3625 | 3258 |
| Median | 3961 | 4157 | 4554 | 4554 | 4633 | 4825 |

| Gate | Observed | Result |
|---|---|---|
| Menu at least 15% faster | 4.9% slower | Fail |
| Flight at most 5% slower | unchanged | Pass |
| Quiz at most 5% slower | 4.1% slower | Pass |
| Offline quiz still opens | Base 5288 ms, split unavailable | Fail |

The control used 1,770,837 bytes. The split used 1,699,434 plus 73,891 for the dictionary. One additional run per build blocked even the dictionary after HTML delivery. A future candidate should retain offline data, for example by packing repeated geometry more tightly, and prove identical reconstruction before testing performance.
