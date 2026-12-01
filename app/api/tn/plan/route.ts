import { isTamilNaduCoordinate, zones } from '@/lib/tamilnadu'

export async function POST(request: Request) {
  let body: { teams?: unknown; eventFrequencyHz?: unknown; closedRoads?: unknown; lat?: unknown; lon?: unknown }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Request body must be valid JSON.' }, { status: 400 })
  }

  const teams = Number(body.teams ?? 3)
  const eventFrequencyHz = Number(body.eventFrequencyHz ?? 2.5)
  if (!Number.isInteger(teams) || teams < 1 || teams > 20) {
    return Response.json({ error: 'teams must be an integer from 1 to 20.' }, { status: 422 })
  }
  if (!Number.isFinite(eventFrequencyHz) || eventFrequencyHz < 0.01 || eventFrequencyHz > 100) {
    return Response.json({ error: 'eventFrequencyHz must be between 0.01 and 100.' }, { status: 422 })
  }
  if (body.lat !== undefined || body.lon !== undefined) {
    const lat = Number(body.lat)
    const lon = Number(body.lon)
    if (!isTamilNaduCoordinate(lat, lon)) {
      return Response.json({ error: 'Coordinates must fall within Tamil Nadu bounds.' }, { status: 422 })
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

  return Response.json({ region: 'Tamil Nadu', teamsAvailable: teams, eventFrequencyHz, assignments, generatedAt: new Date().toISOString(), synthetic: true })
}
