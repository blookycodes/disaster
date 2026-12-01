# API reference

Base path: `/api/tn`. All responses are JSON unless noted. Data is synthetic and deterministic. Errors return `{ "error": "message" }` with status 400 (malformed JSON) or 422 (invalid values).

## GET /overview
Returns `incident`, `metrics`, `zones`, `agents`, `scope` and `dataLabel`.

## GET /agents
Returns `{ orchestrator, mode, agents[] }`. Each agent has `name`, `detail`, `status` and `confidence` (0 to 1).

## POST /analyse
Body: `{ "eventFrequencyHz": 2.5 }` (default 2.5, allowed 0.01 to 100).
Returns `incidentId`, `region`, `eventFrequencyHz`, `summary` (zones assessed, people exposed, buildings affected, highest impact zone), `zones[]` sorted by `impactScore` with `impactLevel` (Severe, Elevated, Moderate), plus `method` and `synthetic: true`.

## GET /detections
Returns `detections[]`, `count`, `classes`, `sources`, `peopleDetectionNote`, `dataLabel` and `synthetic: true`. Each detection has `id`, `zoneId`, `class` (building, person, vehicle, flooded_road), `confidence`, `source` (uav-demo, satellite-demo), `timestamp`, `location { lat, lon }` and `boundingBox` (normalised 0 to 1).

## POST /plan
Body (all optional):

| Field | Type | Rules |
|---|---|---|
| `teams` | integer | 1 to 20, default 3 |
| `eventFrequencyHz` | number | 0.01 to 100, default 2.5 |
| `closedRoads` | string[] | zone ids whose access is treated as blocked |
| `lat`, `lon` | number | must be inside Tamil Nadu bounds |

Returns `region`, `teamsAvailable`, `eventFrequencyHz`, `assignments[]` sorted by `riskScore`, and `synthetic: true`. Each assignment has `zoneId`, `zone`, `district`, `riskScore`, `priority` (Immediate, Urgent, Monitor), `assignedTeams`, `route`, `etaMinutes`, `rationale` and `location`.

## GET /export.geojson
`application/geo+json` FeatureCollection of zones as points in `[longitude, latitude]` order. Properties include `source: "synthetic-demo"`.

## GET /export.csv
`text/csv` with columns `id, zone, district, latitude, longitude, severity, people_exposed, buildings_affected, road_access, source`.
