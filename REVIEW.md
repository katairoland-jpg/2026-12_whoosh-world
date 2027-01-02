# Ergye independent review

GitHub Issues are the work queue. Search open and closed issues by stable ID before filing. The reviewer owns evidence and retests. The implementing agent owns fixes and regression tests. No automatic merges or publishing.

## Run

From the repository root with Node 22 or newer, use the checked-in docs build for release review. For a candidate use a clean checkout and run `npm ci && npm run build` first. Do not commit generated HTML.

```sh
qa=$(mktemp -d)
npm install --prefix "$qa" --ignore-scripts playwright@1.62.1
"$qa/node_modules/.bin/playwright" install chromium
NODE_PATH="$qa/node_modules" node tools/review.cjs "$qa/results"
```

Set CHROMIUM_PATH for a locally installed Chromium. The review workflow runs this on PR builds, main pushes, nightly and on demand. Download ergye-review from Actions for 14 days. The read-only workflow never files issues. A separate scheduled reviewer compares runs, checks Pages and writes findings. The existing check workflow covers normal phone sizes, gameplay and quiz integrity.

## Interpret the evidence

Read review.json and inspect matching PNGs. Each case names locale and viewport. Six complete cases are required for full coverage. RUN-01 means incomplete coverage, even if other checks passed. Treat timeouts as infrastructure until reproduced. The runner exits nonzero on any finding except IDEA. Initial failures are expected until #2 and #3 are resolved.

| ID | What to verify |
|---|---|
| SAFE-01 | Mock submission must omit an unchecked picture |
| SAFE-02 | Privacy hint fits on opening the form. Verify wording and contrast visually too |
| IDEA-01 / IDEA-02 | Picture selected by default / virtual position attached. Review whether either is needed |
| UI-01 / UI-02 | Menu bounds and overlap / Send vertically in viewport. Check attribution manually |
| TECH-01 / RUN-01 | Page errors / incomplete run. Reproduce locally to diagnose |
| PERF-01 | Investigate gzip above 2,100,000 bytes. Provisional threshold against 1,971,897 at d90bde5 |

Offline Chromium uses simulated touch and software graphics. readyMs includes five manual frames and test overhead. Never use it to claim real phone performance. For comparable performance runs use the same hardware, network and build conditions, five cold loads and the existing ?perf=tour. Compare first vs last Budapest pass, worst second, frame rate and memory. Record missing data.

## Reviewer checklist

- Check Pages separately from the commit. Try both languages, keyboard and touch, new player, a quiz, saved progress, map loading and recovery. Rotate a deeper scenario covering offline use, missing WebGL (#1), driving, zoom, reduced motion or long translations. Identify exactly which steps ran.
- Inspect rendered screens for hierarchy, occlusion, contrast and whether a child can tell what to do next. Review privacy, external links, educational accuracy, deletion safeguards and error paths. Never submit production feedback, touch real profiles or publish private data. Report sensitive security issues privately to the owner.
- Use [Review][P1][AREA-NN] Short outcome. P0 immediate harm or data loss, P1 blocked journey or material safety gap, P2 degraded experience, P3 experiment. Group related viewport failures. Include date, SHA or unknown deployment, environment, steps, actual vs expected, impact, evidence, source paths and measurable acceptance test. For ideas add hypothesis, cost and rejection criterion.
- Update the existing issue only on material changes. Link the fixing PR, include before and after results, retest the original case plus adjacent sizes. Distinguish fixed in source from verified on Pages. Reopen reproduced regressions unless intentionally declined. Never close for missing evidence.
