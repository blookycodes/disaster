export type ApiZone = {
  id: string
  name: string
  district: string
  lat: number
  lon: number
  severity: 'Critical' | 'High' | 'Moderate'
  peopleExposed: number
  buildingsAffected: number
  roadAccess: 'Restricted' | 'Open'
}

export type OverviewPayload = {
  incident: { id: string; title: string; region: string; status: string; synthetic: true }
  metrics: {
    peopleExposed: number
    buildingsAffected: number
    blockedRoads: number
    affectedAreaKm2: number
    positionalMeanErrorM: number
    targetErrorM: number
    detectionPrecision: number
    detectionRecall: number
    damageF1: number
  }
  zones: ApiZone[]
  dataLabel: string
}

export type AgentsPayload = {
  mode: string
  agents: Array<{ name: string; detail: string; status: string; confidence: number }>
}

export type DetectionRecord = {
  id: string
  zoneId: string
  class: 'building' | 'person' | 'vehicle' | 'flooded_road'
  confidence: number
  source: 'uav-demo' | 'satellite-demo'
  timestamp: string
  location: { lat: number; lon: number }
  synthetic: true
}

export type DetectionsPayload = {
  detections: DetectionRecord[]
  count: number
  peopleDetectionNote: string
  dataLabel: string
  synthetic: true
}

export type AnalysisPayload = {
  eventFrequencyHz: number
  summary: {
    zonesAssessed: number
    peopleExposed: number
    buildingsAffected: number
    highestImpactZoneId: string | null
  }
  zones: Array<{
    zoneId: string
    name: string
    district: string
    impactScore: number
    impactLevel: string
    peopleExposed: number
    buildingsAffected: number
  }>
  method: string
  synthetic: true
}

export type PlanAssignment = {
  zoneId: string
  zone: string
  district: string
  riskScore: number
  priority: string
  assignedTeams: number
  route: string
  etaMinutes: number
  rationale: string
}

export type PlanPayload = {
  teamsAvailable: number
  eventFrequencyHz: number
  assignments: PlanAssignment[]
  synthetic: true
}

export async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, init)
  } catch {
    throw new Error('SkySave could not reach its backend. Check that the local service is available and retry.')
  }

  const payload = await response.json().catch(() => ({})) as T & { error?: string }
  if (!response.ok) {
    throw new Error(payload.error || `Backend request failed (${response.status}).`)
  }
  return payload
}

export const jsonFetcher = <T>(url: string) => requestJson<T>(url)
