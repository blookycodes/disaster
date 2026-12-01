// Client-side replacement for the former Next.js /api/tn/* route handlers.
// All logic is deterministic and runs in the browser, so the app can be
// exported as static files and hosted for free (Firebase Hosting Spark plan).
import { agentTrace, incident, isTamilNaduCoordinate, metrics, zones } from './tamilnadu'

export type LocalResponse = { status: number; body: any }

const ok = (body: unknown): LocalResponse => ({ status: 200, body })
const fail = (status: number, error: string): LocalResponse => ({ status, body: { error } })

const detectionClasses = ['building', 'person', 'vehicle', 'flooded_road'] as const
const detectionSources = ['uav-demo', 'satellite-demo'] as const

function overview(): LocalResponse {
  return ok({ incident, metrics, zones, agents: agentTrace, scope: 'Tamil Nadu only', dataLabel: 'Synthetic demonstration data' })
}

function agents(): LocalResponse {
  return ok({ orchestrator: 'Tamil Nadu Incident Commander', mode: 'deterministic offline demo', agents: agentTrace })
}

function detections(): LocalResponse {
  const records = zones.flatMap((zone, zoneIndex) => {
    const className = detectionClasses[zoneIndex % detectionClasses.length]
    const source = detectionSources[zoneIndex % detectionSources.length]
    const offset = (zoneIndex + 1) * 0.0001
    return [{
      id: `SYN-${zone.id}-01`,
      zoneId: zone.id,
      class: className,
      confidence: Number((0.72 + zoneIndex * 0.05).toFixed(2)),
      source,
      timestamp: '2026-12-01T08:30:00+05:30',
      location: { lat: zone.lat + offset, lon: zone.lon + offset },
      boundingBox: { xMin: 0.18 + zoneIndex * 0.04, yMin: 0.22, xMax: 0.34 + zoneIndex * 0.04, yMax: 0.47 },
      synthetic: true,
    }]
  })
  return ok({
    detections: records,
    count: records.length,
    classes: detectionClasses,
    sources: detectionSources,
    peopleDetectionNote: 'Illustrative synthetic records only; no people detector or imagery inference is running.',
    dataLabel: 'Synthetic demonstration data — not verified observations',
    synthetic: true,
  })
}

function parseBody(body: unknown): { ok: true; value: any } | { ok: false } {
  try {
    const value = typeof body === 'string' ? JSON.parse(body) : body ?? {}
    return { ok: true, value: value ?? {} }
  } catch {
    return { ok: false }
  }
}

function analyse(rawBody: unknown): LocalResponse {
  const parsed = parseBody(rawBody)
  if (!parsed.ok) return fail(400, 'Request body must be valid JSON.')
  const body = parsed.value as { eventFrequencyHz?: unknown }

  const eventFrequencyHz = Number(body.eventFrequencyHz ?? 2.5)
  if (!Number.isFinite(eventFrequencyHz) || eventFrequencyHz < 0.01 || eventFrequencyHz > 100) {
    return fail(422, 'eventFrequencyHz must be between 0.01 and 100.')
  }

  const frequencyFactor = Math.min(1.25, Math.max(0.8, eventFrequencyHz / 2.5))
  const zoneAnalysis = zones.map((zone) => {
    const impactScore = Math.round(Math.min(100, zone.damageScore * 55 * frequencyFactor + Math.min(zone.peopleExposed / 100, 30) + (zone.roadAccess === 'Restricted' ? 15 : 5)))
    return {
      zoneId: zone.id,
      name: zone.name,
      district: zone.district,
      impactScore,
      impactLevel: impactScore >= 75 ? 'Severe' : impactScore >= 55 ? 'Elevated' : 'Moderate',
      peopleExposed: zone.peopleExposed,
      buildingsAffected: zone.buildingsAffected,
      roadAccess: zone.roadAccess,
      location: { lat: zone.lat, lon: zone.lon },
    }
  }).sort((a, b) => b.impactScore - a.impactScore)

  return ok({
    incidentId: incident.id,
    region: incident.region,
    eventFrequencyHz,
    summary: {
      zonesAssessed: zoneAnalysis.length,
      peopleExposed: zoneAnalysis.reduce((sum, zone) => sum + zone.peopleExposed, 0),
      buildingsAffected: zoneAnalysis.reduce((sum, zone) => sum + zone.buildingsAffected, 0),
      highestImpactZoneId: zoneAnalysis[0]?.zoneId ?? null,
    },
    zones: zoneAnalysis,
    method: 'deterministic synthetic demonstration rules; no imagery or model inference performed',
    synthetic: true,
    generatedAt: new Date().toISOString(),
  })
}

function plan(rawBody: unknown): LocalResponse {
  const parsed = parseBody(rawBody)
  if (!parsed.ok) return fail(400, 'Request body must be valid JSON.')
  const body = parsed.value as { teams?: unknown; eventFrequencyHz?: unknown; closedRoads?: unknown; lat?: unknown; lon?: unknown }

  const teams = Number(body.teams ?? 3)
  const eventFrequencyHz = Number(body.eventFrequencyHz ?? 2.5)
  if (!Number.isInteger(teams) || teams < 1 || teams > 20) return fail(422, 'teams must be an integer from 1 to 20.')
  if (!Number.isFinite(eventFrequencyHz) || eventFrequencyHz < 0.01 || eventFrequencyHz > 100) {
    return fail(422, 'eventFrequencyHz must be between 0.01 and 100.')
  }
  if (body.lat !== undefined || body.lon !== undefined) {
    if (!isTamilNaduCoordinate(Number(body.lat), Number(body.lon))) {
      return fail(422, 'Coordinates must fall within Tamil Nadu bounds.')
    }
  }

  const closedRoads = Array.isArray(body.closedRoads) ? body.closedRoads.filter((value): value is string => typeof value === 'string') : []
  const frequencyFactor = Math.min(1.25, Math.max(0.8, eventFrequencyHz / 2.5))
  const assignments = zones
    .map((zone, index) => {
      const accessBlocked = zone.roadAccess === 'Restricted' || closedRoads.includes(zone.id)
      const riskScore = Math.round(Math.min(100, (zone.damageScore * 48 + Math.min(zone.peopleExposed / 60, 30) + (accessBlocked ? 18 : 7)) * frequencyFactor))
      return {
        zoneId: zone.id,
        zone: zone.name,
        district: zone.district,
        riskScore,
        priority: riskScore >= 75 ? 'Immediate' : riskScore >= 55 ? 'Urgent' : 'Monitor',
        assignedTeams: index < teams ? 1 : 0,
        route: accessBlocked ? `Alternate route via ${zone.nearestFacility}` : `Direct access from ${zone.nearestFacility}`,
        etaMinutes: Math.round(zone.distanceKm * (accessBlocked ? 4.8 : 3.2)),
        rationale: `${zone.peopleExposed.toLocaleString()} people exposed; ${zone.buildingsAffected} structures affected; ${accessBlocked ? 'road access constrained' : 'road access available'}.`,
        location: { lat: zone.lat, lon: zone.lon },
      }
    })
    .sort((a, b) => b.riskScore - a.riskScore)

  return ok({ region: 'Tamil Nadu', teamsAvailable: teams, eventFrequencyHz, assignments, generatedAt: new Date().toISOString(), synthetic: true })
}

export function buildCsv(): string {
  const header = 'id,zone,district,latitude,longitude,severity,people_exposed,buildings_affected,road_access,source'
  const rows = zones.map((zone) =>
    [zone.id, zone.name, zone.district, zone.lat, zone.lon, zone.severity, zone.peopleExposed, zone.buildingsAffected, zone.roadAccess, 'synthetic-demo']
      .map((value) => `"${String(value).replaceAll('"', '""')}"`)
      .join(',')
  )
  return [header, ...rows].join('\n')
}

export function buildGeoJson(): string {
  return JSON.stringify({
    type: 'FeatureCollection',
    name: 'Tamil Nadu synthetic disaster assessment',
    features: zones.map((zone) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [zone.lon, zone.lat] },
      properties: { id: zone.id, zone: zone.name, district: zone.district, severity: zone.severity, people_exposed: zone.peopleExposed, buildings_affected: zone.buildingsAffected, source: 'synthetic-demo' },
    })),
  }, null, 2)
}

/** Dispatches a former "/api/tn/..." URL to the matching local function. */
export function handleLocalRequest(url: string, method = 'GET', body?: unknown): LocalResponse {
  const path = url.split('?')[0].replace(/\/+$/, '')
  const verb = method.toUpperCase()
  if (verb === 'GET' && path === '/api/tn/overview') return overview()
  if (verb === 'GET' && path === '/api/tn/agents') return agents()
  if (verb === 'GET' && path === '/api/tn/detections') return detections()
  if (verb === 'POST' && path === '/api/tn/analyse') return analyse(body)
  if (verb === 'POST' && path === '/api/tn/plan') return plan(body)
  return fail(404, `Unknown endpoint: ${verb} ${path}`)
}
