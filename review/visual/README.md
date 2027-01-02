# Ergye visual audit • pilot and implementation plan

**Start here.** The first version runs standalone. It needs no game code change and does not depend on merging PR #5. [Open the workflow](../../.github/workflows/visual-audit.yml) or [inspect the case inventory](scenarios.json). The inventory describes desired end coverage, and its status fields say partial where a runner exists. Current implementation coverage is listed here and in the run artifact.

### Run locally

From the repository root with Node 22 or newer and a clean checkout, install the locked game and audit dependencies. Skip the build command to test the checked-in Pages file. Use a fresh output directory for each run.

~~~sh
npm ci
npm run build
npm ci --prefix tools/visual --ignore-scripts
tools/visual/node_modules/.bin/playwright install chromium
OUT=visual-results node tools/visual/run.mjs
~~~

Extract the GitHub Actions **visual-audit** artifact and open **index.html**. The report links to full PNGs and includes the build hash, case outcomes, findings and diagnostic measurements in results.json. CI retains artifacts for 14 days. Use separate, immutable baseline folders. To compare two reviewed runs, keep browser, OS, fonts, quality and fixture versions equal. Never reuse the same directory for input and output.

~~~sh
CASES=TN01,RD01 OUT=reference node tools/visual/run.mjs
# After changing the candidate, repeat with the same browser and approved reference.
CASES=TN01,RD01 BASELINE=reference OUT=candidate node tools/visual/run.mjs
CASES=WORLD OUT=worker-check node tools/visual/run.mjs
~~~

Exit 0 means the implemented checks passed. Exit 1 requests human review. Exit 2 means incomplete or missing evidence. The workflow treats findings as warnings and incomplete cases as failures. Capture-only is the default until reference images are approved. With BASELINE, the runner uses pixelmatch and saves the reference and difference for flagged frames. Review all individual changes before attributing them to the product. For an existing Chromium install, CHROMIUM_PATH overrides the executable.

### Implemented coverage

| Case | What runs today | What is still missing |
|---|---|---|
| UI01 | Real game HTML, EN/HU × four viewport sizes, menu bounds and centre hit tests, Escape, warning position, unchecked attachment and mocked payload. The notice must match what is sent (#6), a picture that was left out stays out on reopening (#26), and the keyboard stays in the form and returns to its button (#27). | Broader translation semantics, sending with the picture, safe-area tests |
| UI02 | WebGL disabled in EN/HU × two sizes. Checks fallback language, launch visibility, help return, picture and coordinates. The expected renderer initialization error is recorded separately. | Actual device restarts and preservation of an existing profile |
| TN01 | Production planTunnels and buildTunnels on generated hill geometry. Three.js diagnostic views, 14 approach samples in both directions, six wall probes and one deliberately hidden mesh control. | Production material and terrain interaction throughout motion, camera collision, physics and exit playback |
| RD01 | Production planSpans and a diagnostic strip sampled at 2 m intervals on a straight crossing. Checks centre clearance, largest height step and underside coverage. | Curved crossing, driving through tile boundaries and wheel contact |
| UI03 | Made-up player, EN/HU × three viewport sizes, without internet. A failed test gives no badge, one badge keeps the cartoon, two bring the real look, the next area stays closed, a reload keeps the badges. Question, answer and result fit and are reachable. | Nature and geology tests with live data, the spoken and drawn hints, the other games |
| TN02, TN03, TN04, RD02, RD03 | Nightly and manual. The real game drives on open map data: Mont Blanc (French side, 25 km/h), the eastbound deck of the Bay Bridge through Yerba Buena, Buda Castle, the IJ tunnel, Budapest by day and on a rainy night, road 73 at Szentkirályszabadja. Checks damage, height jumps, changes between road levels, wheels on the road, leaving the road, and that the tunnel or bridge was really driven. Pictures from behind and from the cabin. | The other direction, higher speeds, light gaps in the walls, mirrors and shadows (look at the pictures) |
| FL01, FL02, FL04 | Nightly and manual. Stops over Budapest, along the shore at Balatonfüred in the evening and over Szentkirályszabadja. Checks that the map arrives, no square fails to build, height above the ground, and that the first place looks the same on the way back (FL01, FL04). | Motion between the stops, reflections, roofs and fences (look at the pictures) |
| RC01 | Nightly and manual. Streets, houses and fine ground are cut off over Szentkirályszabadja, the player turns round, then everything comes back. The place has to look like an undisturbed visit. | Slow answers, parts of a square missing |
| WORLD | Extra nightly and manual smoke case. Generated vector tile and elevation PNGs, real game worker and one rendered approach. Queries the driving road database at seven positions, explicitly requesting a deck in the tunnel. | Automatic deck selection by a moving car, visual certification and real geography |

[Runner and viewer](../../tools/visual/run.mjs) · [diagnostic geometry](../../tools/visual/geometry.mjs) · [worker fixture](../../tools/visual/world.mjs) · [real places](../../tools/visual/real.mjs) · [map data for them](../../tools/visual/tiles.mjs) · [learning](../../tools/visual/learn.mjs)

The default job runs UI01, UI02, TN01 and RD01 on PRs and main pushes. Workflow dispatch and nightly run everything in the table. FL03, RC02 and DV01 have no runner yet, the last two need real phones.

Real places use the newest Overture release (OpenStreetMap streets, houses, water) and the heights of AWS Terrain Tiles and Mapterhorn. These are open data read from public buckets, and the release is written into results.json. They are close to, but not the same as, the map servers of the live game, so a picture can change when a new release comes out. If a square can't be read and a finding follows, the case counts as incomplete. `TILE_CACHE=folder` keeps the squares between local runs. WORLD skips renderer submissions during queue warm-up, then restores normal rendering for the approach. Its screenshot can vary with streamed arrivals. Use it for inspection, not timing. The geometry probe uses a deliberately bright background and double-sided unlit material. The hidden mesh is clearly labelled and must show the diagnostic background. It verifies detector operation, not a real wall defect.

### Pilot evidence on f0371a8

Local software Chromium 158, checked-in build, isolated synthetic data. UI01 and UI02 reproduced [#6](https://github.com/katairoland-jpg/ergye/issues/6) in both languages. TN01 passed six wall probes, including a separate negative control. RD01 measured 5.7 m centre clearance with a largest sampled step of 0.1423 m. WORLD found tunnel marker 3 inside the 240 m fixture and ordinary road marker 0 outside. A repeated UI02/TN01/RD01 comparison produced 31 unchanged images. Deliberately substituting a wrong reference for the bridge overview flagged 12.74% changed pixels and generated a difference image. These results do not certify any real tunnel.

---

## Full implementation plan

**Decision proposed for 2 January 2027** · [Source f0371a8](https://github.com/katairoland-jpg/ergye/tree/f0371a8c0310a65047d5de4c31bad5c224df22f3) · [Machine-readable scenario inventory](scenarios.json)

Start with a small repeatable journey through a tunnel. Prove that a deliberately broken scene fails and a correct one passes repeatedly. Then expand to the full world. Keep the suite advisory until its false alarms and blind spots are understood.

The sections below specify the target system. Use the coverage table above to distinguish implemented checks from future work. No reference set is approved yet.

## What counts as a good result

A player should understand what to do, see a convincing world and be able to move through it without visual surprises. Compare against three independent references.

| Question | Evidence | Judge |
|---|---|---|
| Did a change break an approved view? | Same input, renderer, assets and camera, paired frames and image differences | Automated comparison and reviewer |
| Is the view itself believable and playable? | Reference geometry, permitted reference photos, normal-speed clips, collision and camera traces | Independent reviewer |
| Does it hold up on a phone? | Real Safari and Chrome sessions with identical routes, frame intervals, quality and recovery logs | Device tester |

A stable screenshot can preserve an old bug. A visually pleasing frame can hide a one-frame hole. A smooth desktop replay says little about an iPhone after ten minutes.

## Existing foundations

- Keep [the current workflow](../../.github/workflows/check.yml) and its bare terrain, curve, gate, level, tunnel, browser and quiz checks. [tunnel-check.mjs](../../tools/tunnel-check.mjs) already tests synthetic plans. Feed equivalent cases through the real worker, terrain shader and driving camera.
- Reuse [tools/check.mjs](../../tools/check.mjs) for locale, fresh profiles, network interception and form handling. Integrate the [independent review runner in PR #5](https://github.com/katairoland-jpg/ergye/pull/5) when available. Start without it using a separate runner and unique artifact names. Share case IDs with #5 instead of filing duplicate issues.
- [main.js](../../src/main.js) exposes window.W in manual/debug mode. Use W.setPlace, W.setMode, W.frame, W.cam, W.DR, W.SKY, W.want, W.det1, W.jobs, W.inbox and W.dinbox. Inspect actual signatures at implementation time. Limit new instrumentation to test builds.
- [perf.js](../../src/perf.js) already defines Budapest, country-road and Balaton routes and a driving pilot. Reuse coordinates and weather presets. Keep real-time benchmark runs separate from fixed-step visual replay. [drive.js](../../src/drive.js) exposes roadAt and camera behaviour. [tunnels.js](../../src/tunnels.js) provides the planning logic.
- Test both the built PR candidate and deployed Pages. Record their hashes separately. If they differ, identify which build was tested. Never mark a production defect fixed solely from a branch run.

## Pilot • why the tunnel entrance looks wrong

[PR #19](https://github.com/katairoland-jpg/ergye/pull/19) reports small see-through gaps and a Mont Blanc scrape at 25 km/h and crash at 66 km/h. These are reports to reproduce. A collision on a sharp turn alone does not establish a geometry fault.

1. Extract a minimal generated hill, approach, cutting and tube from the existing synthetic tests. Include a control with a completely unobstructed road. Freeze the expected centreline and wall envelope independently of the candidate code.
2. Locate both Mont Blanc portals in the approved map data. Store the source version, entry road IDs, width, approach direction, sampled centreline, elevation, expected deck and signed distance to the portal. Independently inspect overhead and lateral views. Reject the fixture if it clips a wall or relies on an impossible turn. Do not guess coordinates.
3. **Camera pass.** Move a fixed camera along the verified route without physics. Capture at −50, −20, −5, −1, 0, +1, +5, +20 and +50 m relative to each entrance and exit. Reverse where permitted. Include cabin, chase and a diagnostic side view. Inspect both low and high quality, particularly where terrain hole limits differ.
4. **Driving pass.** Run simulated steering at fixed time steps at 25 km/h, then repeat at 66 km/h as a stress case. Keep throttle, brake, steering, position, speed, selected road/deck, lateral deviation, camera pose, contact and damage per tick. Run one manual attempt if the pilot alone fails.
5. **Isolation.** If the rail camera sees daylight through an opaque wall, inspect the portal mesh, depth and terrain cut. If only the chase camera crosses it, inspect camera constraints. If the car is inside validated clearance yet hits, inspect collision shapes. If the pilot departs the lane first, investigate steering. If the fixture cannot be validated, label the result inconclusive.
6. **Proof.** Introduce test-only mutations in a temporary build. Remove a wall patch, offset the camera through a wall, pick the wrong deck, then delay a tile. Require separate detections, a passing clean control and clear evidence for each. Never publish fault injections. Repeat on the bridge approach at Yerba Buena before generalizing.

## Build the harness

Proposed files are relative to the repository root. Implementation agents should open small PRs in the sequence below.

| File | Contract |
|---|---|
| `review/visual/scenarios.json` | Supplied planning inventory. Expand language and viewport combinations into case IDs. Split TN04 into two fixtures. Validate unique IDs, expected checks, route files and fixture hashes. Reject enabled cases without evidence requirements. |
| `review/visual/fixtures/<id>/manifest.json` | Camera path, approved inputs, provider and rights, coordinate system, hashes, expected objects, test regions and intended exceptions. Generate synthetic data where redistribution is prohibited. |
| `tools/visual/run.mjs` | CLI orchestration, temporary local server bound to localhost, isolated browser contexts, per-case timeouts and artifact index. Support --tier, --case, --build, --out, --repeat and --baseline. |
| `tools/visual/replay.mjs` | Scenario setup, deterministic time, input timeline, camera path, readiness checks, rendering and trace capture. |
| `tools/visual/assert.mjs` | DOM geometry and hit tests, expected deck, camera clearance, collision, visible coverage and progress checks. |
| `tools/visual/compare.mjs` | Paired images using pngjs and pixelmatch or equivalent, region statistics, overlays, clip contact sheets and failure clusters. |
| `tools/visual/report.mjs` | Emit results.json, a static local HTML evidence viewer and Markdown summary. Escape untrusted values. No upload to an external screenshot service. |
| `.github/workflows/visual-audit.yml` | Read-only PR, nightly and manual execution. Separate artifacts from the existing review workflow. |

### Replay contract

1. Pin Node, Playwright, Chromium, fonts, OS image and renderer. Lock test dependencies independently of the shipped game. Record browser revision, graphics backend, DPR, viewport, touch mode, locale, timezone, quality and build SHA. Use a fresh context and synthetic save for each case.
2. Serve the built HTML under /ergye/. Block service workers and intercept all external requests, including worker traffic. Serve only allowlisted test resources. Fail on unexpected requests and mock feedback. Store no real player data. Run a small read-only live-provider smoke check separately, respecting provider terms. Keep third-party imagery out of public artifacts unless cleared.
3. For world cases begin with `?manual&unlocked&lang=en&q=low`. For learning and profile tests omit unlocked. Set the date, weather, season, seed, camera and quality explicitly. Control simulation clocks in both main and worker contexts. Do not freeze the harness watchdog. Disable unrelated random traffic only in the geometry suite. Exercise seeded traffic in a separate replay.
4. Use a fixed 1/60 s simulation step, yielding to the browser between batches. Wait for requested terrain and expected objects in view, loaded fonts, drained relevant queues and stable camera matrices for ten frames. Use a 30 s wall-clock ceiling per scene load. Record missing tiles and pending jobs. A timeout is incomplete coverage, never a pass. Do not wait away the deliberate streaming and first-load tests.
5. Capture the composed page, including UI, immediately after drawing. Preserve lossless keyframes. For short critical motion windows keep every simulated frame, preferably via a rolling buffer around a detected failure. Encode a 30 fps viewing copy from the sequence. Never estimate real FPS from offline video or screenshot cadence.
6. Run two passes. Fixed quality isolates visual changes. Normal adaptive settings expose real-world quality drops and recovery. Replay a previous approved build with the same environment when the renderer, worker or fixture changes. Detect drift before comparing across versions.

### What gets compared

- **UI.** Test bounding rectangles, rendered text clipping, overlap and actual hit targets with elementFromPoint. Verify focus, Escape, orientation, keyboard and safe-area behaviour. Include long Hungarian text, a maximum-length nickname and the feedback form with picture on/off. A privacy or control failure takes priority over an attractive screenshot.
- **World.** Use paired colour frames plus an optional diagnostic ID/depth pass for road, terrain, water, sky, camera and tunnel lining. Match the production camera, clipping, shader discards and depth rules. Keep diagnostic rendering outside timed runs. Check independent reference regions where sky or water is impossible. Do not classify all bright pixels as sky.
- **Moving camera.** Match runs by distance and pose. Use consecutive-frame telemetry for unexpected deck changes, camera wall crossings, damage, missing sections, large projected edge jumps and objects disappearing for one frame. Inspect normal speed first, then 0.25× and frame stepping. Preserve the seconds before the failure.
- **Image comparison.** Start with pixelmatch threshold 0.1 and flag more than 0.5% changed pixels in static UI or 1% in stable world regions. Treat these as triage values. Calibrate per case over ten repeats of a known build. Independently flag small safety-critical regions even when the global score passes. Keep any masks narrow, versioned and justified. Never mask a known defect, all water, all trees or the entire HUD.
- **Art direction.** Review six paired clips in randomized order with build labels hidden. Score place recognition, scale, lighting, motion continuity, readability and comfort from 1 to 5. Anchor 1 at distracting or unusable, 3 at playable with obvious artifacts and 5 at convincing throughout. Record preference, ties and timestamps. Require two independent ratings for a claimed visual improvement. With one reviewer, label it a single opinion. Preserve the intentional illustrated style of locked areas.

## Scenario catalogue

The inventory is a planned minimum. Each row expands into variants, not a single assertion. PR cases use local deterministic fixtures. Nightly adds geography and motion. Device cases require real hardware.

| ID | Tier | Scene | Main acceptance check |
|---|---|---|---|
| UI01 | pr | Welcome and feedback | All controls reachable, credit clear, warning above input, disclosure matches mocked payload |
| UI02 | pr | No WebGL | Correct language, no inert menu, no image or game coordinates, synthetic save retained |
| UI03 | nightly | Learning and unlock | Answers fit, map credit unobstructed, earned state and illustrated/real transition correct. Run without unlocked mode |
| TN01 | pr | Synthetic portal | No visible sky through solid walls, camera clipping, deck loss or impact on validated centreline |
| TN02 | nightly | Mont Blanc | Separate camera, collision mesh and driver error. No damage on independently verified slow centreline |
| TN03 | nightly | Yerba Buena Island | No deck switch, camera jump, light leak or floating road |
| TN04 | nightly | Buda Castle and IJ tunnel | No missing ground above, water in cabin or daylight flash under cover |
| RD01 | pr | Stacked roads | Stay on intended deck, matched lane edges and no collision with clear opening |
| RD02 | nightly | Budapest drive | Readable markings, stable mirrors, wheels grounded, rain reflections track road |
| RD03 | nightly | Country road | No hovering wheels, skewed surface, wire gaps or detached shadows |
| FL01 | nightly | Budapest flyover | Inspect roof alignment, towers, false hills, late geometry and drift on repeat |
| FL02 | nightly | Balaton evening | Tree reflections align, banks meet water, no horizon seam or exposed tile edges |
| FL03 | nightly | Forest transition | Stable silhouette, shadows and density, no abrupt mass swap or repeated flicker |
| FL04 | nightly | Szentkirályszabadja | Plots, houses, fences and gates align. No first-use freeze or duplicated details |
| RC01 | nightly | Streaming recovery | Readable fallback, no stuck holes or stale replacement after recovery |
| RC02 | device | Resume and rotate | No lost profile, dead controls, broken safe areas or repeated reloads |
| DV01 | device | Sustained play | Report frame pacing, quality changes, thermal symptoms, memory and context loss separately |
## Delivery sequence and duties

| Stage | Owner | Deliverable and exit test |
|---|---|---|
| First PR | Review engineer | Executable UI and synthetic geometry checks, evidence viewer, comparison mode and read-only workflow. Download artifact and inspect the negative control. |
| Days 1–2 after pilot | Rendering engineer | Add a camera rail, depth or object ID pass and test-only event trace. Validate full terrain and tunnel integration. Mutate one wall and one camera pose. Demonstrate both detections. |
| Days 3–4 | World data and driving engineer | Version route fixtures, implement fixed-step control playback, paired cameras, bridge and portal sweeps, automatic clearance checks and failure clips. Test Mont Blanc and Yerba Buena. |
| Days 5–6 | UI and world engineer | Add badge journey, keyboard and orientation changes, forest transitions, village first-use, streaming interruption and wet/night scenes. Review stable regions and baseline images. |
| Days 7–8 | Independent reviewer and device tester | Run the regression matrix, two blind clip reviews, ten clean repeats and all injected controls. Report missed faults and false alerts. |
| Ongoing | Reviewer | Triage artifacts, retest open defects and recommend whether individual checks are reliable enough to block merging. |

These are effort estimates for one engineer, subject to fixture rights, device access and initial measurements. The author of a visual change should supply evidence. A different reviewer accepts a new reference. Retain the old reference with its revision and explanation. Never automatically replace expected images after a failure.

## Device and benchmark procedure

Use native Safari on an iPhone, Chrome on a midrange Android phone, and an integrated-GPU laptop. Record OS, model, browser, viewport, DPR, plugged-in state, quality, network and test order. Use only a synthetic profile. On mobile include landscape, address-bar collapse, keyboard focus, a background/return cycle and a low-power session. Run five cold starts and five warm starts per candidate with the same network conditions. Run three alternating full `?perf=tour` and `?perf=drive` trials per build with cool-downs. Repeat one 15-minute mixed session for thermal behaviour.

Measure responsive menu, first usable input, first controllable frame, visible terrain wait, p50/p95/p99 frame intervals, stalls over 100 ms, quality changes, actual GPU counters if supported and context loss. Compare matched device and quality tiers. Record unavailable counters as missing. Investigate >5% worse median p95 frame time, >10% slower first playable frame, recurring stalls or any crash. Confirm with another paired run before assigning cause. Do not mix 30 FPS capped and uncapped samples. Capture clips in a separate run so recording overhead does not pollute timings.

## Workflow, evidence and review policy

1. PR and main runs start with a short offline matrix. Nightly and manual runs can expand as each fixture is approved. Target <10 minutes per PR. Split jobs by UI and world if necessary. Retain failure evidence even if another check fails.
2. Keep the results of each case distinct. **Pass** means its implemented assertions passed. **Review** means a finding needs judgment. **Incomplete** means the runner could not establish the result. **Planned** means uncovered. Do not turn missing data into a green visual verdict.
3. For each new or changed finding search existing [review issues](https://github.com/katairoland-jpg/ergye/issues) first. Use a stable key built from scenario, object and failure type. Attach a sanitized run link, build and reference hashes, device, exact inputs, first failing timestamp/distance, expected vs actual, frequency, impact, likely subsystem and a retest. Never post credentials or player traces. Keep sensitive security evidence private.
4. Escalate P0 for data loss or immediate harm, P1 for blocked journeys, privacy controls or reproducible impassable terrain, P2 for distracting visible defects and P3 for optional polish. Record aesthetic preferences separately. Reproduce in a clean run and verify the same case plus a nearby control on the fixed candidate and published build.
5. Keep new visual judgements advisory until ten clean reruns produce no unexpected alerts and the negative controls consistently fail. An incomplete harness is a CI error. Promote only repeatable correctness checks. Keep raw image changes advisory. A green build by itself is insufficient release evidence.
6. The read-only workflow generates artifacts. The independent reviewer owns issue triage. The owner decides on release and accepts any unresolved high-impact risk. Do not auto-merge fixes, write untrusted PR output into issues or expose publication credentials.

### Definition of done for the full audit

All 17 scenarios have approved inputs and repeatable evidence or a documented reason they remain pending. Only call the full matrix complete when every required scenario has executed, both languages and target devices are covered, negative controls worked, before/after differences were reviewed and every P0/P1 has a verified resolution or named release decision. A synthetic pass does not clear a real-world portal defect.
