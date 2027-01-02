# Ergye • Performance and visual realism

Independent engineering review • 1 January 2027 • [source snapshot 25ee150](https://github.com/katairoland-jpg/ergye/tree/25ee1500b8cb362940565d9cab90b8dcc76c85be) • [startup experiment #4](https://github.com/katairoland-jpg/ergye/issues/4)

**Keep the current Three.js renderer. First shrink the world data and stop building every garden in Szentkirályszabadja when a player opens the game in New York.** Both changes can preserve the offline world. For visual work, start with the transition from distant terrain to a recognizable street. Correct building silhouettes, stable textures and believable distance haze are easier to appreciate in motion than another full-screen effect.

This is a research report with two runnable experiments. No production changes. The measured results cover build bytes and a CPU microbenchmark. All frame rate, memory and visual improvements below are hypotheses until tested on devices.

## Implementation queue

Effort estimates cover a prototype by one engineer familiar with the game. S ≈ half to two days, M ≈ three to five days, L ≈ more than a week. Gates are proposed decisions, not measurements.

| Order | Experiment | Owner | Effort | Keep if |
|---|---|---|---|---|
| 1 | PERF-A • Encode world coordinates as differences | Build/data | S | ≥12% less gzip, exact data recovery, no material startup regression |
| 2 | PERF-B • Move village preparation out of unconditional worker startup | World generation | S–M | Zero plot work outside the area, identical output, no first-entry hitch |
| 3 | PERF-C • Record CPU, GPU and tile wait separately, add driving replay | Runtime | M | All test routes produce comparable traces, profiling overhead under 2% |
| 4 | PERF-D • Bound satellite work and memory in bytes | Streaming | M | ≥20% less wasted download or peak texture allocation, no slower visible detail |
| 5 | REAL-A • Improve buildings and streets in one reference town | Maps/art | M | More accurate silhouettes with no new duplicate buildings, floating parts or blocked roads |
| 6 | REAL-B • Match haze, light and wet surfaces across distance | Rendering | M | Blind preference on ≥4 of 6 paired clips, frame and readability checks pass |
| 7 | PERF-E • Accelerate road queries only if replay shows a CPU bottleneck | Driving | M | ≥30% lower p95 query cost, identical road selection at crossings |

Start 1 and 2 independently. Capture 3 before changing rendering. Revisit the remaining tools only when a trace or specific reference scene warrants it.

## What the measurements actually show

### A • A smaller single-file build

I rebuilt with Node 24.24.0, the repository lock file and esbuild 0.28.2. The baseline matched the checked-in HTML byte for byte (Git blob `623859ca8da50cf90bfe16ce6d05c797dec458f4`). The [esbuild metafile](https://esbuild.github.io/api/#metafile) placed 3,504,280 of 5,448,062 main output bytes in three inputs. These are minified, uncompressed contributions. The worker is already embedded in the main output.

| Input | Bytes | Why it matters |
|---|---:|---|
| `data/areas.json` | 1,561,737 | Learning areas, shared arcs and names. [areas.js](src/areas.js) already decodes deltas. Preserve enclaves and quizzes. |
| `data/world.json` | 1,316,591 | Absolute coordinates for coastlines, rivers, lakes, ice and borders. Also used for the offline world. |
| `data/countries.json` | 625,952 | Already uses shared delta arcs. Needed for borders and small countries. |
| Embedded worker | 438,742 | Includes 251,629 bytes of village plots and outlines before string wrapping. |
| Three.js core + module | 592,751 | Smaller than any of the three geographical inputs individually. |

**Experiment.** At build time, keep the first coordinate in each path, then store the difference from the previous point for each axis. Decode once before existing consumers see the arrays. Skip cities, names and plot metadata. This uses the [TopoJSON delta principle](https://github.com/topojson/topojson-specification) without a new runtime dependency or rounding.

| Rebuilt HTML | Raw bytes | Node gzip bytes | Saved vs baseline |
|---|---:|---:|---:|
| Unchanged | 5,516,924 | 1,997,246 | — |
| World paths only | 4,889,374 | 1,721,558 | 275,688 (13.8%) |
| World + village footprints and plots | 4,777,123 | 1,699,299 | 297,947 (14.9%) |

The experiment checks deep equality after decoding all three changed datasets. **Ship the world-only candidate first** if device tests pass. It captures 92.5% of the measured saving without adding a village decoder to every worker. At 5 Mbit/s the combined saving represents about 0.48 seconds of payload transmission under ideal conditions. Pages compression, cache, overlap and decode costs determine real latency. Gzip savings alone do not satisfy the 15% menu-time target in #4.

Implementation in [build.mjs](build.mjs) should use an explicit input allowlist, validate coordinate pairs and keep source JSON readable. Test the minified output in a browser too. Verify cities, coastlines, international borders, holes around Budapest and Vatican City, HU/EN quizzes and the offline world. Keep one-file delivery until a split wins on cold and repeat visits. A fallback if updates frequently invalidate the whole page is a separately hashed data file with a versioned offline cache. Splitting alone saves no cold bytes when all chunks are immediately required.

### B • Village work paid by every worker

[worker.js lines 31–47](src/worker.js#L31-L47) eagerly projects 951 house shapes and prepares 782 plots. The plot loop tests every house centre against every plot (743,682 candidate pairs), then searches previously processed fence segments. [main.js](src/main.js#L308-L311) starts a worker pool. Workers run in parallel, so multiplying elapsed time by worker count would overstate the wall-clock effect.

I extracted the exact preparation block, applied a bounding-box filter before point-in-polygon and grouped fence midpoints into 60 m cells with a 3×3 neighbourhood. The original precise tests remain. Both results matched by deep equality on the current dataset, including 496 occupied plots, 286 empty plots and 3,482 fence segments.

| Node CPU experiment | Min | Median | Max |
|---|---:|---:|---:|
| Current preparation | 95.4 ms | 121.3 ms | 216.5 ms |
| Bounding boxes + grid | 34.6 ms | 53.7 ms | 102.3 ms |

One untimed equality pair followed by 12 alternating pairs in one process. Median elapsed time fell **55.7% in this block**. No browser, network, JSON parsing, GPU or driving time was included. Host scheduling was noisy. Re-run before relying on precise timings.

**Preferred production design.** Generate the tile bounds at build time. Keep a cheap bounds check in every worker. Prepare village data once on first nearby use, preferably prewarmed one tile ahead. Guard every consumer, including `official`, plots, gates, gardens, fences and masks. Preserve cross-tile features and deterministic iteration order. Test an immediate village start, arrival from outside, departure and return. If first arrival stalls, compare build-time preprocessing of the house-to-plot links against lazy calculation. Measure extra bytes before baking all geometry. The microbenchmark tests filtering only. Deferral remains unmeasured.

## Diagnose the next bottleneck

Ergye already has a quadtree, workers, transferable results, tile caches, adaptive quality, custom GLSL, two sun shadow regions, tree impostors, procedural vegetation, water reflections, terrain and building data. See [architecture](DEVELOPERS.md), [quality ladder](src/pace.js), [shadows and trees](src/real.js) and [tour](src/perf.js). Preserve these advantages. A lower frame rate can come from CPU work, shader cost, memory pressure or missing tiles. Each needs a different intervention.

| Observation | Confirm with | First controlled change |
|---|---|---|
| Menu drawn but taps stall | Mark navigation, first working interaction, first frame and first visible terrain. Use [Long Animation Frames](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongAnimationFrameTiming) where available. | Compare A and B separately. Count worker readiness and first useful response. |
| First drive stutters once | [Spector.js](https://github.com/BabylonJS/Spector.js) frame capture and browser trace, cold vs repeated transition | After menu readiness, try [compileAsync](https://threejs.org/docs/pages/WebGLRenderer.html) on the small set of materials the next mode needs. Avoid compiling the entire planet. |
| Low FPS despite low JS time | Feature-detect [WebGL2 timer queries](https://developer.mozilla.org/en-US/docs/Web/API/EXT_disjoint_timer_query). Poll later, drop disjoint samples, never block the frame. | Time shadow, reflection and world passes separately. Lower resolution for one replay to distinguish pixel pressure from submission cost. |
| Sharp turns show old or missing scenery | Record job enqueue → worker start → ready → first drawn, bytes by provider and jobs never displayed | Prioritize visible parents, then predicted travel direction. Keep the current worker locality hash unless queue skew is demonstrated. |
| Dense streets slow the car | Time [roadAt](src/drive.js#L28) and count candidates per wheel query | Compare a per-tile grid with [Flatbush](https://github.com/mourner/flatbush). Pad by road width and search distance. Preserve altitude, direction, deck and tie-breaking rules. |
| Frame time deteriorates on the second Budapest pass | Log pixel ratio, quality step, render target dimensions, texture bytes and context losses | Replay with constant quality and then adaptive quality. Thermal throttling is one explanation, not a diagnosis. |

### D • A concrete memory and streaming experiment

[sat.js](src/sat.js#L10-L30) already chooses a coarse parent, checks empty images and closes decoded bitmaps. It can assemble four 256² children into one 512² canvas. Its entry targets are 180 on desktop and 48/30/20 on mobile. Entries vary in size, and visible or loading entries may survive eviction.

Assuming RGBA8 and a full mip chain, a 512² texture costs roughly 1.33 MiB, a 256² texture 0.33 MiB. A hypothetical 180 large textures represents about 240 MiB on the GPU alone. Forty-eight would represent 64 MiB. **These are scenarios, not measured allocations or hard limits.** Canvas backing stores, staging, shadows, geometry and the rest of the map are additional. See [WebGL memory practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices).

1. Account for dimensions and mip levels per resident entry. Track pending downloads, decode and upload separately. Compare the current count limit with a byte budget derived from each device's stable baseline.
2. Keep the parent visible until a replacement is ready. Protect shared requests and abort only obsolete unreferenced fetches with [AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController). An aborted request must not mark a valid provider as missing.
3. Test a bounded upload queue on turns. If composition shows up on the main thread, move only that step to [OffscreenCanvas](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas), already used elsewhere in the worker. Verify colour, image orientation, bitmap lifetime and context restoration.
4. Compare a cold approach, a rapid U-turn and a repeated approach. Reject if a lower memory graph comes with more visible blur, retries or holes.

## Realism experiments worth running

**A • Give one town the right silhouette.** Use Szentkirályszabadja as the controlled case, Veszprém as the transfer test and Budapest for density. Compare 20 buildings per location with permitted reference material. Record footprint, roof direction, storeys, part overlap, ground contact and inferred vs observed attributes. [over.js](src/over.js#L8-L13) already uses parts, heights and floors, but its part coverage heuristic sums bounding-box areas. Intersecting parts can double count, and a courtyard can count as roof. Test a cheap footprint coverage mask for ambiguous buildings only. Compare against hand-checked outlines before increasing global detail. Preserve [Overture](https://docs.overturemaps.org/guides/buildings/) provenance and [OSM building semantics](https://wiki.openstreetmap.org/wiki/Simple_3D_Buildings). Keep invented details out of quiz facts.

**B • Make distance and weather coherent.** Fly toward the north shore of Balaton at noon, sunset and in rain. Start with a low-resolution lookup for aerial perspective indexed by distance and sun angle. Blend the same horizon colour into distant buildings, terrain and water. Keep the game's real solar position, cartoon palette and earned-area boundary. Compare with [Three.js Sky](https://threejs.org/docs/pages/Sky.html) and [Takram's geospatial renderer](https://github.com/takram-design-engineering/three-geospatial). In wet streets vary surface roughness by material and drainage, using the existing reflection path. Preserve lane and quiz marker contrast. Check for sudden colour changes as tiles switch resolution.

**C • Improve motion before adding polygons.** Record a low forest pass, then reverse direction. Check the near-tree to impostor switch, shadow crawl, disappearing fences and foliage overdraw at phone resolution. Try a short, stable world-space dither transition with hysteresis. Keep depth and shadow variants consistent. A wider crossfade can double geometry work. For a shallower shadow cost, inspect the existing near/far update schedule before testing adaptive far refresh on camera and light movement. Force refresh when new casters arrive.

**D • Driving should feel attached to the road.** Record the same input sequence over a bridge, under it, through a junction and onto a bank. Plot suspension travel, deck choice and camera vertical acceleration. Tune [drive.js](src/drive.js) with the current road model first. Add speed-dependent camera damping and surface-specific grip only as separate experiments. No false deck changes, no wheel penetration, no camera jumps after a tile reload. Keep a reduced-motion option.

## Technology shortlist and alternatives

Each link points to a source repository, specification or primary documentation. These are candidates, not an approved dependency list. Check the exact release, license, browser support, package size and Three.js peer compatibility before adding one. A library license never grants imagery or dataset rights.

| Technology | Fit for Ergye | Main cost or rejection condition |
|---|---|---|
| [Flatbush](https://github.com/mourner/flatbush) / [RBush](https://github.com/mourner/rbush) | Static tile rectangles / frequently changing objects respectively | A small uniform grid may beat either. Include index construction and disposal. |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | Accelerate repeated ray tests against dense stable landmark meshes | Poor first choice for 2D roads or meshes rebuilt every tile change. |
| [BatchedMesh](https://threejs.org/docs/pages/BatchedMesh.html) | Combine varied static geometry sharing a material within a tile | Compare draw calls and culling. Preserve custom attributes, transparency, depth twins and tile eviction. |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) / [glTF Transform](https://github.com/donmccurdy/glTF-Transform) | Offline simplification, vertex ordering and compression for selected authored models | Most geometry is procedural. Avoid a new decoder on every startup for rare assets. |
| [KTX2Loader](https://threejs.org/docs/pages/KTX2Loader.html) / [Basis Universal](https://github.com/BinomialLLC/basis_universal) | Pre-encode owned repeatable atlases or detailed landmark assets | Transcoder cost, mobile format support and alpha edges. Live canvas tiles cannot be passed straight to a KTX2 loader. |
| [MARTINI](https://github.com/mapbox/martini) / [quantized-mesh](https://github.com/CesiumGS/quantized-mesh) | Test adaptive terrain triangulation or prebuilt terrain for mountain regions | Preserve shared edges, skirts, river cuts and collision heights. Triangles alone cannot improve the source elevation data. |
| [PMTiles](https://docs.protomaps.com/pmtiles/) / [Planetiler](https://github.com/onthegomap/planetiler) | Existing archive reader plus a custom offline tile pipeline for selected regions | Verify byte ranges, CORS, update cadence, attribution and bandwidth before expanding coverage. |
| [Martin](https://github.com/maplibre/martin) / [geojson-vt](https://github.com/mapbox/geojson-vt) | Dynamic tile service if a backend becomes necessary / tiling small custom overlays locally | Static Pages is simpler today. Avoid rebuilding a global dataset on every client. |
| [Workbox](https://github.com/GoogleChrome/workbox) | Versioned app shell and permitted first-party packs for repeat visits | Handle stale HTML/worker combinations, eviction and version rollback. No bulk caching of external imagery without permission. |
| [Web Vitals](https://github.com/GoogleChrome/web-vitals) | Optional page-load and input diagnostics in test builds | A visible canvas can still be unplayable. Pair with game-specific marks. Avoid remote tracking. |
| [N8AO](https://github.com/N8python/n8ao) / [postprocessing](https://github.com/pmndrs/postprocessing) | Desktop-only half-resolution contact shading trial | Existing baked shading can become too dark. Check depth precision, moving foliage, halos and extra targets. |
| [CSM](https://threejs.org/docs/pages/CSM.html) / [Water](https://threejs.org/docs/pages/Water.html) | Reference implementations for shadows and reflections | Ergye already has custom cascades, foam, currents and reflections. A second implementation may duplicate passes. |
| [Rapier](https://github.com/dimforge/rapier) | Optional local rigid-body simulation of nearby debris | Keep global coordinates out of a small local physics scene. Cap awake bodies. Avoid a vehicle rewrite. |
| [3D Tiles Renderer](https://github.com/NASA-AMMOS/3DTilesRendererJS) / [CesiumJS](https://github.com/CesiumGS/cesium) | One permitted high-detail landmark district or compare streaming strategies | Extra coordinate, attribution, memory and collision work. Do not layer two global terrain systems. |
| [Spark](https://github.com/sparkjsdev/spark) / [GaussianSplats3D](https://github.com/mkkellogg/GaussianSplats3D) | Optional captured viewpoint of an owned, cleared location | Capture rights, people, sorting, memory, poor collision geometry and inconsistent lighting. Exclude from the main world for now. |
| [three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer) | Offline reference renders to tune sunlight and materials | Progressive lighting is a poor match for continuously changing streamed terrain. |
| [WebGPURenderer](https://threejs.org/docs/pages/WebGPURenderer.html) | Future isolated benchmark of one foliage workload | Custom GLSL and render passes need migration work. Compare output and timings on the same adapters before deciding. Preserve WebGL support. |

## Validation and handoff

- **Build.** Use a clean checkout and run `npm ci`, `npm run build`, `node tools/check.mjs` with Playwright available and `node tools/quiz-check.mjs`. Run `tools/review.cjs` from [PR #5](https://github.com/katairoland-jpg/ergye/pull/5) if absent. Keep generated HTML out of the implementation PR per [CONTRIBUTING](CONTRIBUTING.md).
- **Devices.** At minimum use an iPhone in Safari, a midrange Android in Chrome and a laptop with integrated graphics. Record model, OS, browser, viewport, DPR, quality step, weather, cache and power state. Software Chromium is for correctness. Do not report its FPS as phone performance.
- **Startup.** Run five cold and five warm starts per build and device in alternating order. Keep CORS and transfer settings identical. Measure median responsive menu, first controllable frame, first visible terrain, first quiz and bytes. Include offline and failed-provider cases. Reject any broken save, lost progress or quiz regression.
- **Motion.** Run `?perf=tour` three times per candidate with cooldowns. Compare first and last Budapest, Balaton, New York and the road segment. Add a separate 90-second drive with traffic, bridge crossings and a turn back. The normal tour does not drive. Capture raw frame intervals, p50/p95/p99, stalls over 100 ms, draw calls, triangles, upload bytes and visible tile wait. Separate 30 FPS and uncapped samples. Test fixed settings first, then adaptive.
- **Visual acceptance.** Align camera paths, sun, zoom, weather, seeded objects and resolution. Compare six anonymous clip pairs covering a coast, hillside, city street, bridge, forest and rainy night. Have three reviewers pick A, B or tie on realism and readability. Count a win only with two votes. Reject new clipping, distracting flicker, unreadable guidance, altered earned-area rules or over 5% worse p95 frame time on the target tier.
- **Report each experiment** with revision, device, route, samples, raw results, paired screenshots, limitations, decision and rollback switch. Use synthetic profiles and avoid uploading player names, precise user locations or feedback payloads. Treat missing GPU counters as unavailable. Keep data local.

## Reproduction appendix

Use a disposable checkout of 25ee150 after `npm ci`. Copy each block to the named file at the repository root and run with Node. The scripts read trusted source from this revision, generate trial code in memory and leave the game untouched. They are diagnostic scripts only. Review the extraction markers and string replacements again if the code changes.

<details>
<summary>Build size and decoded equality • node experiment.mjs</summary>

```js
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const original=fs.readFileSync('docs/index.html')
const inputs=['world','szentkiralyszabadja','szentkiralyszabadja-plots']
for(const n of [0,1,3]){
 const delta={name:'delta',setup(b){
  b.onLoad({filter:/\.json$/},({path})=>{
   const name=inputs.slice(0,n).find(k=>path.endsWith('/'+k+'.json'))
   if(!name)return
   const raw=JSON.parse(fs.readFileSync(path)), d=structuredClone(raw)
   const lines=name==='world'?Object.entries(d).filter(([k])=>k!=='cities').flatMap(([,a])=>a):null
   if(lines){
    for(const a of lines)for(let i=a.length-1;i>=2;i--)a[i]-=a[i-2]
   }else for(const item of d){
    const a=name.endsWith('plots')?item[1]:item
    for(let i=a.length-1;i>0;i--)for(let j=0;j<2;j++)a[i][j]-=a[i-1][j]
   }
   const code='const d='+JSON.stringify(d)+';'+(lines?
    'for(const [k,v] of Object.entries(d))if(k!=="cities")for(const a of v)for(let i=2;i<a.length;i++)a[i]+=a[i-2];':
    'for(const p of d){const a='+(name.endsWith('plots')?'p[1]':'p')+';for(let i=1;i<a.length;i++)for(let j=0;j<2;j++)a[i][j]+=a[i-1][j]}')
   assert.deepEqual(Function(code+';return d')(),raw)
   return {contents:code+';export default d',loader:'js'}
  })
 }}
 const opt={bundle:true,write:false,minify:true,format:'esm',target:'es2022',loader:{'.json':'json'},charset:'utf8',logLevel:'warning',metafile:true}
 const w=await build({...opt,entryPoints:['src/worker.js'],format:'iife',plugins:[delta]})
 const m=await build({...opt,entryPoints:['src/main.js'],plugins:[delta,{name:'w',setup(b){b.onResolve({filter:/^worker-src$/},()=>({path:'w',namespace:'w'}));b.onLoad({filter:/.*/,namespace:'w'},()=>({contents:w.outputFiles[0].text,loader:'text'}))}}]})
 const html=fs.readFileSync('src/index.html','utf8').replace('/*GAME*/',()=>m.outputFiles[0].text.replace(/<\/script/g,'<\\/script'))
 if(!n)assert.deepEqual(Buffer.from(html),original)
 console.log(n,Buffer.byteLength(html),gzipSync(html).length)
 if(!n)for(const x of [m,w])console.table(Object.entries(Object.values(x.metafile.outputs)[0].inputs).map(([p,v])=>[p,v.bytesInOutput]).sort((a,b)=>b[1]-a[1]).slice(0,6))
}
```

</details>

<details>
<summary>Village preparation comparison • node compare.mjs</summary>

```js
import fs from 'node:fs'
import {C,mxOf,myOf,hash} from './src/geo.js'
const read=k=>JSON.parse(fs.readFileSync('data/szentkiralyszabadja'+k+'.json'))
const v=read(''),p=read('-plots')
const s=fs.readFileSync('src/worker.js','utf8')
const block=s.slice(s.indexOf('const VIL='),s.indexOf('const inRing='))
if(!block.includes('const PLOTS='))throw Error('check source revision')
const run=Function('village','plotData','C','mxOf','myOf','hash','"use strict";'+block+';return PLOTS')
import assert from 'node:assert/strict'
const fastBlock=block.replace('const done=[],segs=[];',`
const done=[],segs=[],bins=new Map()
function close(mx,my,a,b){
 const x=Math.floor(mx*M/60),y=Math.floor(my*M/60)
 for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++){
  const bin=bins.get(i+','+j)
  if(bin&&bin.some(d=>a(d)))return true
 }
 return false
}
`).replace('done.some(d=>','close(mx,my,d=>').replace('done.push([mx,my,a[0],a[1],b[0],b[1]])',`{
 const k=Math.floor(mx*M/60)+','+Math.floor(my*M/60)
 if(!bins.has(k))bins.set(k,[])
 bins.get(k).push([mx,my,a[0],a[1],b[0],b[1]])
}`).replace('p.h=houses.filter(h=>ins(p.g,h[0],h[1]))',`{
 const xs=p.g.map(a=>a[0]),ys=p.g.map(a=>a[1])
 const l=Math.min(...xs),r=Math.max(...xs),u=Math.min(...ys),b=Math.max(...ys)
 p.h=houses.filter(h=>h[0]>=l&&h[0]<=r&&h[1]>=u&&h[1]<=b&&ins(p.g,h[0],h[1]))
}`)
const fast=Function('village','plotData','C','mxOf','myOf','hash','"use strict";'+fastBlock+';return PLOTS')
const times=[[],[]],args=[v,p,C,mxOf,myOf,hash]
assert.deepEqual(run(...args),fast(...args))
for(let i=0;i<12;i++)for(const k of i%2?[1,0]:[0,1]){
 const t=performance.now(),a=[run,fast][k](...args)
 times[k].push(performance.now()-t)
}
for(const a of times){a.sort((a,b)=>a-b);console.log(a[0],(a[5]+a[6])/2,a[11])}
```

</details>

