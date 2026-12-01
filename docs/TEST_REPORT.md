# Tamil Nadu Disaster Response App — QA Test Plan and Results

## Test plan and folder structure

The test plan follows the requested priority sequence. Tests are deterministic where the demo allows, run locally against the existing preview, and clearly separate current demo behavior from absent model/data pipelines. The latest API run passed all 16 checks, and TypeScript validation passed. Earlier Playwright results were 3/4 projects passed; WebKit could not launch because the sandbox lacks host libraries.

```text
tests/
└── api/
    └── tn-api.test.mjs     # Node's built-in test runner; API and web-shell checks
TEST_REPORT.md              # Test plan, results, evidence and limitations
```

Run the automated API suite with `pnpm test:qa` while the Next.js app is running at `http://localhost:3000` (or set `QA_BASE_URL`). `pnpm qa:report` runs the suite and writes a machine-readable result to `test-results/qa-run.json`. UI interaction and viewport checks use the workspace's Chromium browser. No separate model, geospatial, Playwright, Docker, or Python test toolchain is present in this repository.

**Result vocabulary:** PASS = exercised and matched expected result; PARTIAL = only part of the requested criterion exists or ran; FAIL = required capability is absent or a check failed; SKIPPED = could not execute because the capability/tool/data is not present. Synthetic demo figures are not validated measurements.

## 1. Web application

| ID | Criterion | Expected | Actual | Result / evidence |
|---|---|---|---|---|
| W1 | Cold start / container startup | Clean checkout starts frontend and backend via Docker Compose | No Docker Compose, documented bootstrap, or separate backend service exists. Existing Next dev service was already running; clean-start test not performed. | SKIPPED — no clean-checkout cold start |
| W2 | Core flow in browser | Choose demo, run analysis, inspect map and plan | Dashboard rendered; response-plan button called API and displayed the generated result. There is no demo-selection flow, analysis action, or map. | FAIL — partial shell only; Chromium interaction verified |
| W3 | Chromium, Firefox, WebKit | Same flow in all engines, no console errors/layout breaks | Playwright dashboard/plan/download flow passed in Chromium and Firefox; no console/page errors. WebKit launch was attempted but its host libraries are absent. | PARTIAL — WebKit blocked by missing OS libraries, not an app assertion |
| W4 | Responsive 375/768/1440 px | No overflow, controls usable | Playwright checked horizontal overflow and saved screenshots at all three widths in Chromium, Firefox and mobile Chromium. | PASS for tested projects; WebKit blocked before page launch |
| W5 | API contract: upload, analyse, detections, plan, exports, evaluation | Every endpoint responds with validated schema | Overview, agents, plan, analysis, detections, GeoJSON and CSV endpoints tested. Analysis and detection routes return validated synthetic demo records. Upload and evaluation still return 404; no Pydantic/OpenAPI contract exists. | PARTIAL — analysis/detection APIs added; upload/evaluation and formal schema remain absent |
| W6 | Invalid file, format, empty input, missing key, network drop | Helpful errors and no crash | Malformed JSON returns a readable 400; invalid frequency/team/coordinate values return readable 422. Upload/network/API-key error flows do not exist. | PARTIAL — API validation tested; remaining error flows absent |
| W7 | Offline demo | Demo completes with external network blocked | Agent fallback is labelled deterministic/offline, and local API calls work. External network blocking was not applied; no analysis pipeline exists. | SKIPPED — offline isolation not verified |
| W8 | Performance | Page <3 s; measure complete demo analysis | Browser on localhost:3000 in Next.js development mode: response start 57 ms, FCP 144 ms, document load 167 ms. Latest API suite duration 951 ms. No end-to-end analysis exists to time; dev timings are not production benchmarks. | PARTIAL — initial shell is under 3 s; analysis unavailable |
| W9 | Accessibility/security basics | Keyboard usable; no client secrets; upload caps | Playwright confirms first-tab keyboard focus on the home link in Chromium, Firefox and mobile Chromium; SSR checked for common API-key patterns. Upload size/type enforcement cannot be tested because upload is absent. | PARTIAL — keyboard and secret checks pass; upload limits absent |

## 2. Remote sensing and deep-learning models

| ID | Criterion | Expected | Actual | Result / evidence |
|---|---|---|---|---|
| M1 | Detector held-out metrics and PR curves | Precision/recall/mAP per class with curve | No detector, held-out dataset, or PR-curve output. Displayed snapshot numbers are static synthetic figures. | SKIPPED — model/data absent |
| M2 | Damage metrics and confusion matrix | Per-class and macro F1, confusion matrix | No damage model or evaluation route; displayed F1 is static synthetic demo content. | SKIPPED — model/data absent |
| M3 | Intact/destroyed samples | Correct known sample labels | No image samples or inference code. | SKIPPED |
| M4 | GeoTIFF/SAR I/O | CRS/affine/bands/nodata/round-trip verified | No rasterio/GDAL processing or GeoTIFF fixtures. | SKIPPED |
| M5 | Robustness | Accuracy drop for blur/light/noise/haze/scale | No inference model or benchmark data. | SKIPPED |
| M6 | Determinism | Fixed seed yields same inference | Deterministic plan API response tested (F1 test); no model inference exists. | SKIPPED for model; API determinism PASS |
| M7 | ONNX/TensorRT benchmark | CPU/GPU output agreement and resources | No edge pipeline, model exports, or hardware benchmark scripts. | SKIPPED — not implemented; Jetson/TensorRT not present |
| M8 | Synthetic honesty | UI/exports label synthetic data | UI shell, overview, agents, GeoJSON and CSV identify synthetic demo data. Metrics are static synthetic values, not model measurements. | PASS for source labels; metric provenance remains a static demo caveat |

## 3. Frequency input, agent analysis and aftermath display

| ID | Criterion | Expected | Actual | Result / evidence |
|---|---|---|---|---|
| F1 | Valid frequency range, monotonic and deterministic | Increasing Hz gives monotonic severity; repeated results match | API accepts 0.01–100 Hz. Low/typical/high risk monotonicity and identical assignment outputs pass. This is a deterministic formula, not an AI-agent analysis. | PASS — automated API tests |
| F2 | Frequency boundaries/invalid values | Zero, negative, >100, NaN, empty and nonnumeric rejected | API invalid values (0, -1, 101, empty string, nonnumeric, `NaN` string) return 422 with `eventFrequencyHz` message. No corresponding frequency control exists in UI. | PARTIAL — API pass, UI absent |
| F3 | Satellite/geo aftermath map and overlays | Aligned imagery layers and matching legend | No map, imagery, before/after swipe or overlays. | FAIL — not implemented |
| F4 | Agent trace inputs/outputs matching dashboard | Full trace with inputs and outputs linked to metrics | Agents endpoint gives name, static detail and confidence only; no input/output objects or streaming trace. | FAIL — trace is static/incomplete |
| F5 | LLM-disabled fallback | Complete analysis generated offline | Agent endpoint states deterministic offline demo. No model-based analysis/LLM path exists to compare. | PARTIAL — demo endpoint only |
| F6 | Aftermath map snapshot | Reproducible map screenshot | No aftermath map to snapshot. | SKIPPED — map absent |

## 4. Multi-time, multi-source object detection

| ID | Criterion | Expected | Actual | Result / evidence |
|---|---|---|---|---|
| D1 | Per-class precision/recall and people difficulty note | Metrics by people/vehicles/buildings plus caveat | The new detections endpoint returns fixed-seed illustrative records by class and explicitly notes that no people detector is running. It does not calculate precision/recall or establish detector performance. | PARTIAL — synthetic API contract only; model/data metrics absent |
| D2 | Pre/post change detection | Changed structures found, stable structures unaffected | No temporal imagery pipeline or inputs. | SKIPPED |
| D3 | UAV/satellite fusion | Deduplicated detections within tolerance | Demo records carry source labels, but no real multi-source fusion service or source reconciliation exists. | SKIPPED |
| D4 | Video tracking | Stable IDs and ID-switch/count analysis | The detections API exposes static synthetic records, but there is no UAV video or tracker. | SKIPPED |
| D5 | Hard cases | Recall for small/occluded/shadow/crowded cases | No dataset or model. | SKIPPED |
| D6 | Annotated video | Correct frames, timestamps and overlays | No annotated video generation or download. | SKIPPED |

## 5. Georeferencing

| ID | Criterion | Expected | Actual | Result / evidence |
|---|---|---|---|---|
| G1 | Nadir test | Image center maps below UAV within 0.01 m | No camera model or telemetry georeferencing implementation. | SKIPPED |
| G2 | Known geometry/angle convention | Hand-calculated yaw/pitch/roll tests | No projection code or convention documented. | SKIPPED |
| G3 | Intrinsics/distortion | Correct footprint and distortion handling | No camera intrinsics implementation. | SKIPPED |
| G4 | Ground-truth round trip | Error with/without noise | No synthetic camera projection or control points. | SKIPPED |
| G5 | Error stats and 10 m target | Mean/median/RMSE/P90, histogram/map and pass badge | UI has a static synthetic mean 7.8 m / target 10 m badge, but no computed stats, histogram, map or evaluation API. | FAIL — display is not a measured evaluation |
| G6 | Sensitivity analysis | Rank pose/intrinsic error effects | No georeferencing engine. | SKIPPED |
| G7 | Telemetry sync | Correct frame interpolation | No telemetry or video handling. | SKIPPED |
| G8 | Rays/horizon and plausible output properties | Invalid rays error; coordinates bounded | Only simple Tamil Nadu boundary validation is tested; no ray implementation or property-based suite. | PARTIAL — coordinate API boundary tested |
| G9 | GeoJSON/CSV record validity | Detection records with coordinates/error metadata | GeoJSON FeatureCollection parses and uses [lon,lat]; CSV header/row count checked. They contain zone summaries, not detections, bounding boxes, timestamps, or error radii. | PARTIAL — zone export valid; detection export absent |
| G10 | Real control points | Separate real-data comparison | No real control points or data sources. | SKIPPED — no real data |

## 6. Damage and affected-area analysis

| ID | Criterion | Expected | Actual | Result / evidence |
|---|---|---|---|---|
| A1 | Damage and road class metrics | F1 per class | No classifier or evaluation dataset. | SKIPPED |
| A2 | Affected area accuracy | Area error within stated tolerance | 18.6 km² is a static synthetic display value; no polygon calculation or truth area. | SKIPPED — no computed area test |
| A3 | Population exposure | Grid intersection matches expected count | Exposure totals are hard-coded synthetic zone values; no population grid. | SKIPPED |
| A4 | Damage monotonicity | More input damage never lowers totals | No input damage or damage calculation endpoint. | SKIPPED |
| A5 | No/mixed/total damage edge cases | Non-crashing correct results | No damage-analysis pipeline. | SKIPPED |

## 7. Agentic prioritisation and response planning

| ID | Criterion | Expected | Actual | Result / evidence |
|---|---|---|---|---|
| P1 | Obvious-priority scenarios | Four clear ranking scenarios | One static zone set is sorted with deterministic risk values; no hospital/road scenario fixtures. | PARTIAL — single synthetic scenario |
| P2 | Score-matched plain-language reasons | Explain each factor/weight in score | Reasons mention exposure, structures and access, but weights and component score values are not returned. | PARTIAL — text is present, score audit absent |
| P3 | Resource constraints | Never allocate more teams/supplies than available | API limits team count to 1–20; one-team aggregate assignment constraint passes. Equipment/supply inventory is absent. | PARTIAL — team count only |
| P4 | Road graph route and ETA | Graph path avoids blocked links, plausible ETA | A supplied closed zone changes text route to an alternate facility; no road graph or route geometry, ETA is fixed-distance formula. | PARTIAL — deterministic text reroute only |
| P5 | What-if changes | Teams/road/weights change plan sensibly | Team control and road-closure API tested; no UI closure input or risk-weight controls. | PARTIAL |
| P6 | Schema chaining/fault injection | Typed agent I/O and clean recovery | No typed agent graph, inter-agent contracts, or failure injection. | SKIPPED |
| P7 | JSON and printable briefing export | Valid plan JSON and printable report | Plan returns JSON; no plan export route or printable briefing. | PARTIAL — JSON response only |

## End-to-end

| ID | Criterion | Expected | Actual | Result / evidence |
|---|---|---|---|---|
| E2E-1 | Complete demo → analysis → detections → map → plan → video and all downloads | Full Playwright flow, validated files, saved trace | Analysis and detections APIs now return synthetic deterministic results, but the dashboard does not connect them and there is no map or video pipeline. Earlier browser runs covered dashboard, plan action, exports and responsive shell; WebKit could not launch due missing host libraries. | FAIL — API routes exist, but complete browser workflow remains absent |

## Automated API results and performance

- Final API suite after adding analysis and detection contracts: **16 passed, 0 failed, 0 skipped** (`pnpm test:qa`; 514 ms). TypeScript check: `pnpm exec tsc --noEmit` passed.
- Full suite: **17 total: 16 passed, 1 failed** (`pnpm qa:report`). In that earlier run, 13 API checks and Chromium, Firefox, and mobile Chromium E2E runs passed. The WebKit case failed before page launch because the host image lacks required shared libraries; dependency installation was attempted but this image has no `apt-get`.
- TypeScript: `pnpm exec tsc --noEmit` passed. The consolidated run data is in `test-results/qa-run.json`.
- Browser at `http://localhost:3000` in Next.js development mode: response start **57 ms**, FCP **144 ms**, document load **167 ms**. Browser Web Vitals run reported CLS **0.0** (FCP 64 ms in that separate sample). These are local lab observations only, not production timings.
- End-to-end disaster analysis duration: **not measurable**; no analysis pipeline is implemented.
- Static demo metrics (synthetic, not inference results): detection precision **91%**, recall **84%**, mAP@0.5 **not provided**; damage F1 **86%**, per-class F1/confusion matrix **not provided**; displayed positional mean error **7.8 m** against a **10 m** target, but median/RMSE/P90/histogram/error map and underlying control points are **not provided**.

| Metric group | Reported value | Provenance / status |
|---|---|---|
| Detection | Precision 0.91; recall 0.84; mAP@0.5 unavailable | Static synthetic UI constants; no detector run |
| Damage | F1 0.86; class metrics/confusion matrix unavailable | Static synthetic UI constant; no classifier run |
| Georeferencing | Mean 7.8 m; 10 m badge; median/RMSE/P90 unavailable | Static synthetic UI values; not measured in this suite |
| Performance | Response start 57 ms; FCP 144 ms; load 167 ms; CLS 0.0 | Browser measurements in local development mode; repeated samples differ |
| Test runner | 16 API pass in the latest run; previously recorded browser runs: 3 pass, 1 WebKit launch failure | Latest API and TypeScript checks; browser evidence from earlier QA run; WebKit environment blocker |
| Evaluation charts | PR curve, confusion matrix, positional error histogram/map unavailable | No model outputs or control-point evaluation data to chart |

API assertions use Node's built-in `node:test` against the local Next development server. `pnpm qa:report` runs the suite and writes the detailed machine-readable result to `test-results/qa-run.json`.

## Browser evidence

Screenshots are generated outside the repository to avoid committing artifacts. Agent-browser screenshots: [375 px](/tmp/v0-workspace/browser/screenshots/tn-qa-375.png), [1440 px](/tmp/v0-workspace/browser/screenshots/tn-qa-1440.png), [plan interaction](/tmp/v0-workspace/browser/screenshots/tn-qa-plan.png). Playwright screenshots, videos and traces for each run are under `/tmp/v0-workspace/playwright-results/`; successful run projects are Chromium, Firefox and mobile Chromium. WebKit emitted an error-context trace but could not start. No console/page errors were recorded in passing browser runs.

## Defects, fixes and known limitations

- Added repeatable Node integration coverage for overview, agents, plan, analysis, detections, exports and the web shell. Analysis now validates frequency input and returns reproducible synthetic impact scoring; detections returns deterministic, synthetic records with class, confidence, source, timestamp, location and bounding box.
- Fixed a synthetic-data disclosure gap found during QA: CSV exports now include a `source` column set to `synthetic-demo`, and the test asserts every row carries it.
- The added analysis and detections routes are synthetic demonstration APIs, not imagery processing or trained-model inference. Remaining requested gaps include file upload and evaluation endpoints, a remote sensing/model pipeline, georeferencing, measured damage analysis, road graph, annotated video, Docker setup, and full agent orchestration.
- Displayed metrics and zone data are synthetic constants. They must not be presented as actual disaster observations or measured model accuracy; the current UI already labels the demo as synthetic, but its numeric evaluation badge is not calculated.
- Firefox, Chromium, and mobile Chromium Playwright runs saved screenshots, videos, and traces under `/tmp/v0-workspace/playwright-results/`. WebKit was attempted but blocked by missing host libraries; the sandbox image has no `apt-get`, so its test remains an infrastructure failure. Full offline isolation, upload error cases, actual model benchmarks, generated evaluation charts, and real-data checks remain unexecuted or impossible with the current implementation.
