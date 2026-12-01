import { zones } from '@/lib/tamilnadu'

export async function GET() {
  const featureCollection = {
    type: 'FeatureCollection',
    name: 'Tamil Nadu synthetic disaster assessment',
    features: zones.map((zone) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [zone.lon, zone.lat] },
      properties: { id: zone.id, zone: zone.name, district: zone.district, severity: zone.severity, people_exposed: zone.peopleExposed, buildings_affected: zone.buildingsAffected, source: 'synthetic-demo' },
    })),
  }
  return new Response(JSON.stringify(featureCollection, null, 2), { headers: { 'Content-Type': 'application/geo+json', 'Content-Disposition': 'attachment; filename="tamil-nadu-assessment.geojson"' } })
}
