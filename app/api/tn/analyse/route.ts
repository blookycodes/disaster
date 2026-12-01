import { incident, zones } from '@/lib/tamilnadu'

export async function POST(request: Request) {
  let body: { eventFrequencyHz?: unknown }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Request body must be valid JSON.' }, { status: 400 })
  }

  const eventFrequencyHz = Number(body.eventFrequencyHz ?? 2.5)
  if (!Number.isFinite(eventFrequencyHz) || eventFrequencyHz < 0.01 || eventFrequencyHz > 100) {
    return Response.json({ error: 'eventFrequencyHz must be between 0.01 and 100.' }, { status: 422 })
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

  return Response.json({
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
