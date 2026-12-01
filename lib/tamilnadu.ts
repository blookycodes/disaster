export type Zone = {
  id: string
  name: string
  district: string
  lat: number
  lon: number
  severity: 'Critical' | 'High' | 'Moderate'
  peopleExposed: number
  buildingsAffected: number
  roadAccess: 'Restricted' | 'Open'
  nearestFacility: string
  distanceKm: number
  damageScore: number
}

export const incident = {
  id: 'TN-CY-2026-014',
  title: 'Coastal Flood Watch',
  hazard: 'Cyclone-driven flooding',
  region: 'Tamil Nadu, India',
  status: 'Active assessment',
  updatedAt: '2026-12-01T08:45:00+05:30',
  synthetic: true,
}

export const zones: Zone[] = [
  { id: 'CUD-01', name: 'Parangipettai coast', district: 'Cuddalore', lat: 11.49, lon: 79.77, severity: 'Critical', peopleExposed: 4280, buildingsAffected: 186, roadAccess: 'Restricted', nearestFacility: 'Cuddalore GH', distanceKm: 18.4, damageScore: 0.91 },
  { id: 'NAG-02', name: 'Vedaranyam lowlands', district: 'Nagapattinam', lat: 10.37, lon: 79.85, severity: 'High', peopleExposed: 3120, buildingsAffected: 124, roadAccess: 'Restricted', nearestFacility: 'Nagapattinam Medical College', distanceKm: 31.2, damageScore: 0.73 },
  { id: 'CHE-03', name: 'Ennore creek belt', district: 'Chennai', lat: 13.22, lon: 80.32, severity: 'High', peopleExposed: 2670, buildingsAffected: 98, roadAccess: 'Open', nearestFacility: 'Stanley Medical College', distanceKm: 14.1, damageScore: 0.68 },
  { id: 'THA-04', name: 'Mahabalipuram hinterland', district: 'Chengalpattu', lat: 12.63, lon: 80.19, severity: 'Moderate', peopleExposed: 1460, buildingsAffected: 56, roadAccess: 'Open', nearestFacility: 'Chengalpattu GH', distanceKm: 22.7, damageScore: 0.42 },
]

export const metrics = {
  buildingsAffected: zones.reduce((sum, zone) => sum + zone.buildingsAffected, 0),
  peopleExposed: zones.reduce((sum, zone) => sum + zone.peopleExposed, 0),
  blockedRoads: 7,
  affectedAreaKm2: 18.6,
  positionalMeanErrorM: 7.8,
  targetErrorM: 10,
  detectionPrecision: 0.91,
  detectionRecall: 0.84,
  damageF1: 0.86,
}

export const agentTrace = [
  { name: 'Data fusion', detail: 'Satellite, UAV and district layers aligned', status: 'Complete', confidence: 0.96 },
  { name: 'Image interpretation', detail: 'Flood edges and 464 affected structures mapped', status: 'Complete', confidence: 0.88 },
  { name: 'Georeferencing', detail: 'UAV detections projected with 7.8 m mean error', status: 'Complete', confidence: 0.82 },
  { name: 'Damage analysis', detail: 'Coastal building impact and road access assessed', status: 'Complete', confidence: 0.89 },
  { name: 'Spatial reasoning', detail: 'Nearest hospitals and restricted links evaluated', status: 'Complete', confidence: 0.93 },
  { name: 'Response planning', detail: 'Teams assigned to highest-risk Tamil Nadu zones', status: 'Ready', confidence: 0.9 },
]

export function isTamilNaduCoordinate(lat: number, lon: number) {
  return Number.isFinite(lat) && Number.isFinite(lon) && lat >= 8.0 && lat <= 13.6 && lon >= 76.0 && lon <= 80.5
}
