# SkySave

Agentic AI disaster assessment and emergency response dashboard, built for the PromptWars x TechSpark hackathon.

SkySave brings satellite imagery, UAV (drone) imagery and geographic data into one command-centre interface. It shows where damage is, which zones need help first, and how teams could be sent, with a trace of the AI agents behind each recommendation.

> **Status: working prototype on synthetic data.** The interface, API and exports run end to end, but the numbers, zones and detections are deterministic demo data for Tamil Nadu. No trained detector, damage model or georeferencing engine is wired in yet. Accuracy figures shown in the UI (for example the 7.8 m mean error and 0.91 precision) are static demo constants, not measurements. See [Current status](#current-status).

## Demo imagery

| Pre-flood satellite | Post-flood satellite | UAV feed |
|---|---|---|
| ![Pre-flood](public/skysave/images/sat_pre_flood.jpg) | ![Post-flood](public/skysave/images/sat_post_flood.jpg) | ![UAV feed](public/skysave/images/uav_drone_feed.jpg) |

## Features

- **Overview map** with pre and post event imagery, building damage classes, flooded and passable roads.
- **Drone tracking** view with a simulated UAV feed and detection events.
- **AI workflow** view showing each agent's input, output, confidence and execution provenance.
- **Evacuation plan** from the planning API: ranked zones, team assignment, routes and ETAs, with a rescue team count and road closures as what-if inputs.
- **Accuracy evaluation** view for positional error, detection and damage metrics (static demo values today).
- **Data upload** view with browser-only file preview and validation (5 MB per file). Files are not uploaded or analysed by the backend.
- **Exports** of the assessment as GeoJSON and CSV.
- Synthetic data is labelled in the UI, API responses and exports.

## Agents

Data fusion, image interpretation, georeferencing, damage analysis, spatial reasoning, prioritisation and response planning, coordinated by a Tamil Nadu "Incident Commander". Today these run as a deterministic offline trace (`GET /api/tn/agents`).

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS 4, shadcn/ui, Base UI
- SWR for data fetching
- Node test runner for API tests, Playwright for browser tests

## Quick start

Requirements: Node.js 20 or newer and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000. No environment variables or API keys are needed.

Production build:

```bash
pnpm build
pnpm start
```

## API

All routes are under `/api/tn`. Full request and response details are in [docs/API.md](docs/API.md).

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/tn/overview` | Incident, metrics, zones and agent trace |
| GET | `/api/tn/agents` | Agent trace |
| POST | `/api/tn/analyse` | Impact scores per zone from an event frequency in Hz |
| GET | `/api/tn/detections` | Synthetic detection records (class, confidence, location, bounding box, timestamp) |
| POST | `/api/tn/plan` | Ranked response plan from team count, frequency and closed roads |
| GET | `/api/tn/export.geojson` | Zone assessment as GeoJSON |
| GET | `/api/tn/export.csv` | Zone assessment as CSV |

## Project structure

```text
app/
  api/tn/            Route handlers (overview, agents, analyse, detections, plan, exports)
  layout.tsx         Root layout and metadata
  page.tsx           Renders the SkySave app
components/
  skysave/           Main UI: app shell, views, demo data, export helpers
  ui/                Shared UI primitives
lib/
  tamilnadu.ts       Incident, zones, metrics and agent trace (synthetic)
public/skysave/images/   Demo satellite and UAV imagery
tests/
  api/               HTTP contract and invariant tests
  e2e/               Playwright browser tests
scripts/qa-report.mjs    Runs all tests and writes test-results/qa-run.json
docs/                Architecture, API reference and the QA report
```

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Testing

With the app running on port 3000:

```bash
pnpm typecheck
pnpm test:qa      # API contract tests
pnpm test:e2e     # Playwright (install browsers once: pnpm exec playwright install)
pnpm qa:report    # run everything and write test-results/qa-run.json
```

Set `QA_BASE_URL` to test a different host. The latest recorded API run passed 16 of 16 checks. The Playwright suite still targets the earlier dashboard shell and needs updated selectors for the current UI, and WebKit could not launch in the original sandbox. Test-by-test results are in [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

## Current status

Working now:

- Web app, API, input validation with readable errors, and GeoJSON and CSV export.
- Deterministic, repeatable plan and analysis output.
- Synthetic data labelling.

Not implemented yet:

- Object detection and damage models (UAV and satellite).
- Georeferencing from UAV GNSS, camera orientation and intrinsics, and its evaluation against the 10 m target.
- File upload and evaluation endpoints, road graph routing, annotated video, edge (ONNX/TensorRT) pipeline.
- Docker setup and real LLM-driven agent orchestration.

## Roadmap

1. Georeferencing engine with unit tests and an error report against the 10 m mean positional error target.
2. Detection and building-damage models with measured precision, recall and F1.
3. Real road graph routing and detection-level exports with bounding boxes, timestamps and error radii.
4. Typed agent contracts and an LLM-backed orchestrator with the deterministic path as fallback.
5. Edge-optimised video pipeline for an embedded GPU.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
