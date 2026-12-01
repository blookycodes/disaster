import { zones } from '@/lib/tamilnadu'

export async function GET() {
  const header = 'id,zone,district,latitude,longitude,severity,people_exposed,buildings_affected,road_access,source'
  const rows = zones.map((zone) => [zone.id, zone.name, zone.district, zone.lat, zone.lon, zone.severity, zone.peopleExposed, zone.buildingsAffected, zone.roadAccess, 'synthetic-demo'].map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','))
  return new Response([header, ...rows].join('\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="tamil-nadu-assessment.csv"' } })
}
