import { handleLocalRequest } from '@/lib/tn-service'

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
  // Runs locally in the browser (no server needed) so the app can be hosted statically.
  const result = handleLocalRequest(url, init?.method ?? 'GET', init?.body)
  if (result.status >= 400) {
    throw new Error(result.body?.error || `Request failed (${result.status}).`)
  }
  return result.body as T
}

export const jsonFetcher = <T>(url: string) => requestJson<T>(url)
