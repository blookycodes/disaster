import { zones } from '@/lib/tamilnadu'

const classes = ['building', 'person', 'vehicle', 'flooded_road'] as const
const sources = ['uav-demo', 'satellite-demo'] as const

const detections = zones.flatMap((zone, zoneIndex) => {
  const className = classes[zoneIndex % classes.length]
  const source = sources[zoneIndex % sources.length]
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

export async function GET() {
  return Response.json({
    detections,
    count: detections.length,
    classes,
    sources,
    peopleDetectionNote: 'Illustrative synthetic records only; no people detector or imagery inference is running.',
    dataLabel: 'Synthetic demonstration data — not verified observations',
    synthetic: true,
  })
}
