'use client'

import { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { AiWorkflowView } from './components/AiWorkflowView';
import { AccuracyEvaluationView } from './components/AccuracyEvaluationView';
import { DispatchModal } from './components/DispatchModal';
import { DroneTrackingView } from './components/DroneTrackingView';
import { EvacuationPlanView } from './components/EvacuationPlanView';
import { GlobalSidebar } from './components/GlobalSidebar';
import { OverviewMapView } from './components/OverviewMapView';
import { TopHeader } from './components/TopHeader';
import { UploadDataView } from './components/UploadDataView';
import { INITIAL_BUILDINGS, INITIAL_RESCUE_UNITS, INITIAL_SHELTERS } from './data/disasterData';
import type { AgentPipelineStage, BuildingRecord, DetectionEvent, NavTabId, RescueUnit } from './data/disasterData';
import { jsonFetcher, requestJson } from './api';
import type { AgentsPayload, DetectionsPayload, OverviewPayload, PlanPayload } from './api';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTabId>('overview');
  const [incidentTitleOverride, setIncidentTitleOverride] = useState<string | null>(null);
  const [buildings, setBuildings] = useState<BuildingRecord[]>(INITIAL_BUILDINGS);
  const [units, setUnits] = useState<RescueUnit[]>(INITIAL_RESCUE_UNITS);
  const [detections, setDetections] = useState<DetectionEvent[]>([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>('BLD-8821');
  const [dispatchModalOpen, setDispatchModalOpen] = useState<boolean>(false);
  const [dispatchTargetBuildingId, setDispatchTargetBuildingId] = useState<string | null>(null);
  const [rerouteActive, setRerouteActive] = useState<boolean>(false);
  const [plan, setPlan] = useState<PlanPayload | null>(null);
  const [planBusy, setPlanBusy] = useState(false);
  const [planError, setPlanError] = useState('');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [utcSeconds, setUtcSeconds] = useState<number>(5 * 3600 + 42 * 60 + 18);
  const { data: overview, error: overviewError } = useSWR<OverviewPayload>('/api/tn/overview', jsonFetcher);
  const { data: agentPayload } = useSWR<AgentsPayload>('/api/tn/agents', jsonFetcher);
  const { data: detectionPayload, error: detectionError } = useSWR<DetectionsPayload>('/api/tn/detections', jsonFetcher);
  const incidentTitle = incidentTitleOverride ?? overview?.incident.title ?? 'Loading incident…';
  const apiAgents = useMemo<AgentPipelineStage[]>(() => (agentPayload?.agents ?? []).map((agent, index) => ({
    id: `api-agent-${index + 1}`,
    step: index + 1,
    name: agent.name,
    model: 'Deterministic demo rules · no model inference',
    inputSource: '/api/tn/agents',
    outputSummary: agent.detail,
    confidence: Math.round(agent.confidence * 100),
    status: agent.status === 'Ready' ? 'Queued' : 'Completed',
    metrics: [],
  })), [agentPayload]);
  const apiDetectionEvents = useMemo<DetectionEvent[]>(() => (detectionPayload?.detections ?? []).map((detection) => ({
    id: detection.id,
    timestamp: new Date(detection.timestamp).toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    category: `${detection.class.replace('_', ' ')} · ${detection.source}`,
    severity: detection.class === 'flooded_road' ? 'hazard' : detection.class === 'person' ? 'critical' : detection.class === 'building' ? 'warning' : 'info',
    message: `Synthetic ${detection.class.replace('_', ' ')} record near ${detection.zoneId} · ${Math.round(detection.confidence * 100)}% illustrative confidence`,
  })), [detectionPayload]);
  const combinedDetections = useMemo(() => [...detections, ...apiDetectionEvents], [detections, apiDetectionEvents]);

  // Subtle ticking UTC mission clock anchored at 05:42 UTC
  useEffect(() => {
    const id = window.setInterval(() => {
      setUtcSeconds((s) => (s + 1) % 86400);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const hours = String(Math.floor(utcSeconds / 3600)).padStart(2, '0');
  const mins = String(Math.floor((utcSeconds % 3600) / 60)).padStart(2, '0');
  const utcClockShort = `${hours}:${mins}`;
  const secs = String(utcSeconds % 60).padStart(2, '0');
  const utcTimestampFull = `${hours}:${mins}:${secs}`;

  const notify = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const dispatchedCount = units.filter((unit) => unit.status !== 'Standby').length;
  const totalTeams = units.length;

  const handleVerifyBuilding = (id: string) => {
    setBuildings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, verified: !b.verified } : b))
    );
    const target = buildings.find((b) => b.id === id);
    if (target) {
      notify(
        target.verified
          ? `${id} local sample flag cleared.`
          : `${id} flagged locally for demo review; no ground-truth verification occurred.`
      );
    }
  };

  const handleDispatchUnit = (unitId: string, targetLabel: string, buildingId?: string) => {
    const chosenUnit = units.find((u) => u.id === unitId);
    if (!chosenUnit) return;

    setUnits((prev) =>
      prev.map((u) =>
        u.id === unitId
          ? {
              ...u,
              status: 'Dispatched',
              assignedTarget: targetLabel,
              etaMinutes: u.etaMinutes || 5,
            }
          : u
      )
    );

    if (buildingId) {
      setBuildings((prev) =>
        prev.map((b) =>
          b.id === buildingId
            ? { ...b, rescueDispatched: true, assignedUnit: chosenUnit.callsign }
            : b
        )
      );
    }

    setDetections((prev) => [
      {
        id: `DET-${Date.now()}`,
        timestamp: utcTimestampFull,
        category: 'Unit Dispatched',
        severity: 'info',
        message: `${chosenUnit.callsign} (${chosenUnit.agency}) dispatched to ${targetLabel}`,
        targetBuildingId: buildingId,
      },
      ...prev,
    ]);

    notify(`Demo dispatch recorded for ${chosenUnit.callsign} → ${targetLabel}; no field unit was contacted.`);
  };

  const handleQuickDispatchStandby = (unitId: string) => {
    const standbyBuilding =
      buildings.find((b) => !b.rescueDispatched && b.severity === 'destroyed') ?? buildings[0];
    handleDispatchUnit(unitId, standbyBuilding.id, standbyBuilding.id);
  };

  const handleRecalculateRoutes = async () => {
    const nextReroute = !rerouteActive;
    const teamsAvailable = Math.max(1, units.filter((unit) => unit.status === 'Standby').length);
    setPlanBusy(true);
    setPlanError('');
    try {
      const result = await requestJson<PlanPayload>('/api/tn/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teams: teamsAvailable, eventFrequencyHz: 2.5, closedRoads: nextReroute ? ['CHE-03'] : [] }),
      });
      setPlan(result);
      setRerouteActive(nextReroute);
      setDetections((previous) => [{
        id: `PLAN-${Date.now()}`,
        timestamp: utcTimestampFull,
        category: 'Synthetic plan generated',
        severity: 'info',
        message: `${result.assignments.length} zone assignments generated for ${result.teamsAvailable} available teams.`,
      }, ...previous]);
      notify('Backend response plan generated from the synthetic demo scenario.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not generate the response plan.';
      setPlanError(message);
      notify(message);
    } finally {
      setPlanBusy(false);
    }
  };

  return (
    <div className="bg-surface text-on-surface min-h-screen select-none">
      <TopHeader
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenDispatch={() => {
          setDispatchTargetBuildingId(selectedBuildingId);
          setDispatchModalOpen(true);
        }}
        utcClock={utcClockShort}
        incidentTitle={incidentTitle}
        dispatchedCount={dispatchedCount}
        totalTeams={totalTeams}
        onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)}
      />

      <GlobalSidebar
        dispatchedCount={dispatchedCount}
        floodedSqKm={overview ? overview.metrics.affectedAreaKm2.toFixed(1) : '—'}
        sheltersOpen={INITIAL_SHELTERS.length}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onQuickJump={(tab) => {
          setActiveTab(tab);
          setMobileSidebarOpen(false);
        }}
      />

      <div className="lg:pl-64">
        <main className="w-full pt-[5.5rem] bg-background min-h-screen">
          {activeTab === 'overview' && (
            <>
              {overview ? (
                <section aria-label="Synthetic backend summary" className="mx-3 mt-3 grid grid-cols-2 gap-2 border border-surface-container-highest bg-surface-container-low p-3 text-on-surface sm:grid-cols-4">
                  <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 sm:col-span-4">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-primary">SkySave backend · {overview.dataLabel}</span>
                    <span className="font-mono text-[10px] text-secondary">{overview.zones.length} API zones · /api/tn/overview</span>
                  </div>
                  <div><span className="block text-[10px] text-on-surface-variant">People exposed</span><strong>{overview.metrics.peopleExposed.toLocaleString()}</strong></div>
                  <div><span className="block text-[10px] text-on-surface-variant">Buildings affected</span><strong>{overview.metrics.buildingsAffected.toLocaleString()}</strong></div>
                  <div><span className="block text-[10px] text-on-surface-variant">Restricted roads</span><strong>{overview.metrics.blockedRoads}</strong></div>
                  <div><span className="block text-[10px] text-on-surface-variant">Affected area</span><strong>{overview.metrics.affectedAreaKm2.toFixed(1)} km²</strong></div>
                </section>
              ) : (
                <p role="status" className="mx-3 mt-3 border border-surface-container-highest bg-surface-container p-3 font-mono text-xs text-on-surface-variant">{overviewError ? 'Backend overview is unavailable.' : 'Loading synthetic backend summary…'}</p>
              )}
              {(overviewError || detectionError) && <p role="alert" className="mx-3 mt-2 text-xs text-error">{overviewError?.message ?? detectionError?.message}</p>}
              <OverviewMapView
              buildings={buildings}
              shelters={INITIAL_SHELTERS}
              detections={combinedDetections}
              apiMetrics={overview?.metrics ?? null}
              apiZoneCount={overview?.zones.length ?? 0}
              dispatchedCount={dispatchedCount}
              totalTeams={totalTeams}
              selectedBuildingId={selectedBuildingId}
              onSelectBuilding={setSelectedBuildingId}
              onVerifyBuilding={handleVerifyBuilding}
              onRequestDispatchForBuilding={(id) => {
                setDispatchTargetBuildingId(id);
                setDispatchModalOpen(true);
              }}
              onRecalculateRoutes={handleRecalculateRoutes}
              rerouteActive={rerouteActive}
              onNotify={notify}
              onOpenDroneTab={() => setActiveTab('drone')}
              />
            </>
          )}

          {activeTab === 'drone' && (
            <DroneTrackingView
              onFocusMapTarget={() => {
                setSelectedBuildingId('BLD-8821');
                setActiveTab('overview');
              }}
              onNotify={notify}
            />
          )}

          {activeTab === 'workflow' && (
            <AiWorkflowView
              stages={apiAgents}
              onNotify={notify}
              onOpenMap={() => setActiveTab('overview')}
            />
          )}

          {activeTab === 'evacuation' && (
            <EvacuationPlanView
              units={units}
              shelters={INITIAL_SHELTERS}
              rerouteActive={rerouteActive}
              assignments={plan?.assignments ?? []}
              planBusy={planBusy}
              planError={planError}
              onRecalculateRoutes={handleRecalculateRoutes}
              onQuickDispatchStandby={handleQuickDispatchStandby}
            />
          )}

          {activeTab === 'accuracy' && (
            <AccuracyEvaluationView
              buildings={buildings}
              metrics={overview?.metrics ?? null}
              onVerifyBuilding={handleVerifyBuilding}
              onInspectOnMap={(id) => {
                setSelectedBuildingId(id);
                setActiveTab('overview');
              }}
            />
          )}

          {activeTab === 'upload' && (
            <UploadDataView
              incidentTitle={incidentTitle}
              onChangeIncident={setIncidentTitleOverride}
              onNotify={notify}
              onOpenMap={() => setActiveTab('overview')}
            />
          )}
        </main>
      </div>

      <DispatchModal
        open={dispatchModalOpen}
        onClose={() => setDispatchModalOpen(false)}
        units={units}
        buildings={buildings}
        preselectedBuildingId={dispatchTargetBuildingId}
        onDispatchUnit={handleDispatchUnit}
      />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-[80] bg-surface-container-lowest border border-primary px-3.5 py-2 font-mono text-[11px] text-on-surface flex items-center gap-2"
        >
          <span className="w-2 h-2 bg-primary" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
