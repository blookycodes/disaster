# Architecture

```text
Browser (React 19, SWR)
   |
   |  GET /api/tn/overview, /agents, /detections
   |  POST /api/tn/analyse, /plan
   v
Next.js route handlers (app/api/tn/*)
   |
   v
lib/tamilnadu.ts   incident, zones, metrics, agent trace (synthetic)
```

## Frontend

`app/page.tsx` renders `components/skysave/app.tsx`, which holds the shared state (active tab, buildings, rescue units, detections, plan) and fetches overview, agents and detections with SWR. Views live in `components/skysave/components/`:

- `OverviewMapView`: imagery, damage layers, road status
- `DroneTrackingView`: simulated UAV feed and detection events
- `AiWorkflowView`: agent inputs, outputs and provenance
- `EvacuationPlanView`: plan from `POST /api/tn/plan`
- `AccuracyEvaluationView`: accuracy and model metrics
- `UploadDataView`: browser-only file preview, no backend upload
- `DispatchModal`: assign a unit to a target

Static fixtures for the map and units are in `components/skysave/data/disasterData.ts`. Export helpers are in `components/skysave/utils/exportReports.ts`.

`components/tn-dashboard.tsx` is an earlier dashboard shell. It is no longer rendered, but the Playwright test still targets it.

## Backend

Route handlers validate input, compute deterministic scores from the zone table and return JSON. Risk scores combine damage score, people exposed, road access and a frequency factor clamped to 0.8 to 1.25. There is no database and no external service.

## Planned architecture

Detection and damage models, a georeferencing engine (pixel rays from GNSS, orientation and camera intrinsics intersected with the ground), a road graph, and an LLM-backed agent orchestrator would sit behind the same API, with the current deterministic logic kept as the offline fallback.
