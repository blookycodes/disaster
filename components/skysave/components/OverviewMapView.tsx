import React, { useEffect, useRef, useState } from 'react';
import {
  BuildingRecord,
  DamageSeverity,
  DetectionEvent,
  SAT_POST_FLOOD_IMG,
  SAT_PRE_FLOOD_IMG,
  ShelterRecord,
} from '../data/disasterData';
import {
  downloadCsvSummary,
  downloadGeoJsonReport,
  downloadMapSnapshotJson,
} from '../utils/exportReports';
import type { OverviewPayload } from '../api';

type CompareMode = 'split' | 'blink' | 'flood_only';

interface LayerVisibility {
  preFlood: boolean;
  postFlood: boolean;
  radarMask: boolean;
  damagedBuildings: boolean;
  closedRoads: boolean;
  shelters: boolean;
}

interface OverviewMapViewProps {
  buildings: BuildingRecord[];
  shelters: ShelterRecord[];
  detections: DetectionEvent[];
  apiMetrics: OverviewPayload['metrics'] | null;
  apiZoneCount: number;
  dispatchedCount: number;
  totalTeams: number;
  selectedBuildingId: string | null;
  onSelectBuilding: (id: string | null) => void;
  onVerifyBuilding: (id: string) => void;
  onRequestDispatchForBuilding: (id: string) => void;
  onRecalculateRoutes: () => void;
  rerouteActive: boolean;
  onNotify: (msg: string) => void;
  onOpenDroneTab: () => void;
}

const SEVERITY_STYLE: Record<
  DamageSeverity,
  { fill: string; stroke: string; fillOpacity: number; textColor: string; label: string }
> = {
  destroyed: {
    fill: '#dc2626',
    stroke: '#ef4444',
    fillOpacity: 0.5,
    textColor: 'text-red-400',
    label: 'Destroyed',
  },
  severe: {
    fill: '#f97316',
    stroke: '#f97316',
    fillOpacity: 0.35,
    textColor: 'text-amber-400',
    label: 'Severe Damage',
  },
  minor: {
    fill: '#facc15',
    stroke: '#facc15',
    fillOpacity: 0.3,
    textColor: 'text-yellow-300',
    label: 'Minor Damage',
  },
  intact: {
    fill: '#22c55e',
    stroke: '#22c55e',
    fillOpacity: 0.25,
    textColor: 'text-emerald-400',
    label: 'Intact',
  },
};

export const OverviewMapView: React.FC<OverviewMapViewProps> = ({
  buildings,
  shelters,
  detections,
  apiMetrics,
  apiZoneCount,
  dispatchedCount,
  totalTeams,
  selectedBuildingId,
  onSelectBuilding,
  onVerifyBuilding,
  onRequestDispatchForBuilding,
  onRecalculateRoutes,
  rerouteActive,
  onNotify,
  onOpenDroneTab,
}) => {
  const [splitPct, setSplitPct] = useState<number>(52);
  const [isDraggingSlider, setIsDraggingSlider] = useState<boolean>(false);
  const [compareMode, setCompareMode] = useState<CompareMode>('split');
  const [blinkShowPre, setBlinkShowPre] = useState<boolean>(false);
  const [radarOpacity, setRadarOpacity] = useState<number>(75);
  const [severityFilter, setSeverityFilter] = useState<DamageSeverity | null>(null);
  const [selectedShelterId, setSelectedShelterId] = useState<string | null>(null);

  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const panOriginRef = useRef<{ startX: number; startY: number; origX: number; origY: number }>({
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const [layers, setLayers] = useState<LayerVisibility>({
    preFlood: true,
    postFlood: true,
    radarMask: true,
    damagedBuildings: true,
    closedRoads: true,
    shelters: true,
  });

  // Subtle UAV telemetry fluctuation
  const [uavAlt, setUavAlt] = useState(120);
  const [uavSpeed, setUavSpeed] = useState(48);

  const mapWrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setUavAlt(119 + Math.round(Math.random() * 2));
      setUavSpeed(47 + Math.round(Math.random() * 2));
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  // Blink mode timer
  useEffect(() => {
    if (compareMode !== 'blink') return;
    const id = window.setInterval(() => {
      setBlinkShowPre((prev) => !prev);
    }, 950);
    return () => window.clearInterval(id);
  }, [compareMode]);

  // Split slider pointer handlers
  useEffect(() => {
    if (!isDraggingSlider) return;

    const updateFromClientX = (clientX: number) => {
      const el = mapWrapperRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const raw = ((clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.max(4, Math.min(96, raw)));
    };

    const handleMouseMove = (e: MouseEvent) => updateFromClientX(e.clientX);
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) updateFromClientX(e.touches[0].clientX);
    };
    const stop = () => setIsDraggingSlider(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchmove', handleTouchMove);
    window.addEventListener('mouseup', stop);
    window.addEventListener('touchend', stop);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('mouseup', stop);
      window.removeEventListener('touchend', stop);
    };
  }, [isDraggingSlider]);

  // Map pan pointer handlers
  useEffect(() => {
    if (!isPanning) return;

    const handleMouseMove = (e: MouseEvent) => {
      const dx = e.clientX - panOriginRef.current.startX;
      const dy = e.clientY - panOriginRef.current.startY;
      setPan({
        x: Math.max(-240, Math.min(240, panOriginRef.current.origX + dx)),
        y: Math.max(-160, Math.min(160, panOriginRef.current.origY + dy)),
      });
    };
    const stop = () => setIsPanning(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', stop);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stop);
    };
  }, [isPanning]);

  const toggleLayer = (key: keyof LayerVisibility) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const visibleLayerCount = Object.values(layers).filter(Boolean).length;
  const selectedBuilding = buildings.find((b) => b.id === selectedBuildingId) ?? null;
  const selectedShelter = shelters.find((s) => s.id === selectedShelterId) ?? null;
  const sampleDamageRows = (['destroyed', 'severe', 'minor', 'intact'] as DamageSeverity[]).map((severity) => {
    const count = buildings.filter((building) => building.severity === severity).length;
    const labels: Record<DamageSeverity, string> = { destroyed: 'Destroyed', severe: 'Severe damage', minor: 'Minor damage', intact: 'Intact' };
    const colors: Record<DamageSeverity, { dot: string; text: string }> = {
      destroyed: { dot: 'bg-red-600', text: 'text-red-400' },
      severe: { dot: 'bg-amber-500', text: 'text-amber-400' },
      minor: { dot: 'bg-yellow-400', text: 'text-yellow-300' },
      intact: { dot: 'bg-green-500', text: 'text-green-400' },
    };
    return {
      key: severity,
      label: labels[severity],
      count: String(count),
      pct: buildings.length ? `${Math.round((count / buildings.length) * 100)}%` : '0%',
      ...colors[severity],
    };
  });

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSplitPct(52);
    setCompareMode('split');
    setSeverityFilter(null);
    setSelectedShelterId(null);
    onSelectBuilding('BLD-8821');
    onNotify('Map viewport reset to Cuddalore Coast baseline (18x).');
  };

  const handleExportSnapshot = () => {
    downloadMapSnapshotJson({
      splitPct: Math.round(splitPct),
      zoom: Number(zoom.toFixed(2)),
      compareMode,
      radarMaskOpacityPct: radarOpacity,
      visibleLayers: layers,
      selectedBuildingId,
      rerouteActive,
    });
    onNotify('Map state snapshot exported (skysave_map_snapshot_state.json).');
  };

  const zoomMag = Math.round(18 * zoom);
  const zoomLabel =
    zoom >= 1.4
      ? `Street Inspection (${zoomMag}x)`
      : zoom <= 0.9
      ? `District Sector (${zoomMag}x)`
      : `Neighborhood View (${zoomMag}x)`;

  const preClipPath =
    compareMode === 'split'
      ? `polygon(0 0, ${splitPct}% 0, ${splitPct}% 100%, 0 100%)`
      : compareMode === 'blink'
      ? blinkShowPre
        ? 'polygon(0 0, 100% 0, 100% 100%, 0 100%)'
        : 'polygon(0 0, 0 0, 0 100%, 0 100%)'
      : 'polygon(0 0, 0 0, 0 100%, 0 100%)';

  return (
    <div className="flex flex-col w-full h-[calc(100vh-5.5rem)] overflow-hidden">
      {/* TACTICAL DOCKING HEADER / COMMAND STRIP */}
      <div className="flex flex-wrap items-center justify-between px-3 py-1.5 bg-surface-container-lowest border-b border-surface-container-highest shrink-0 gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 font-mono text-[10px] text-on-surface-variant">
            <span className="text-primary font-bold">Active Operation:</span>
            <span className="text-on-surface tracking-wider font-semibold">
              Tamil Nadu Coastal Flood &amp; Infrastructure Assessment
            </span>
          </div>
          <div className="hidden xl:block h-3 w-px bg-surface-container-highest" />
          <div className="hidden md:flex items-center gap-1.5 font-mono text-[10px] text-on-surface-variant">
            <span>Location:</span>
            <span className="text-secondary font-semibold">Cuddalore District &amp; NH-32 (ECR)</span>
          </div>
          <div className="hidden xl:flex items-center gap-1.5 font-mono text-[10px] text-on-surface-variant">
            <span>Imagery Resolution:</span>
            <span className="text-on-surface font-semibold">Bundled synthetic imagery · illustrative scale</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center bg-surface-container-low px-2 py-1 border border-surface-container-highest gap-2">
            <span className="w-1.5 h-1.5 bg-primary animate-ping" />
            <span className="font-mono text-[10px] uppercase text-on-surface">
              Static synthetic map preview
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetView}
            className="px-2.5 py-1 bg-surface-container border border-surface-container-highest hover:border-secondary text-on-surface font-mono text-[10px] uppercase tracking-wider cursor-pointer transition-colors"
          >
            Reset Map View
          </button>
          <button
            type="button"
            onClick={handleExportSnapshot}
            className="px-2.5 py-1 bg-primary-container text-on-primary-container font-mono text-[10px] font-bold uppercase tracking-wider hover:bg-primary cursor-pointer transition-colors"
          >
            Export Map Snapshot
          </button>
        </div>
      </div>

      {/* WORKSTATION THREE-PANE FLUID DOCK */}
      <div className="flex flex-1 min-h-0 w-full overflow-hidden bg-surface-container-lowest">
        {/* LEFT SIDEBAR: METRICS & LAYER STACK (320px) */}
        <aside className="hidden md:flex w-80 shrink-0 border-r border-surface-container-highest bg-surface-container-lowest flex-col h-full overflow-y-auto tactical-scroll">
          <div className="p-2 border-b border-surface-container-highest bg-surface-container-low flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[15px] text-primary">
                crisis_alert
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-on-surface font-bold">
                Disaster Impact Overview
              </span>
            </div>
            <span className="px-1.5 py-0.5 font-mono text-[9px] bg-surface-container text-secondary border border-surface-container-highest">
              Synthetic demo scenario
            </span>
          </div>

          {/* 2x2 Impact KPIs */}
          <div className="p-2 grid grid-cols-2 gap-1.5 border-b border-surface-container-highest bg-surface-container-lowest">
            <div className="p-1.5 bg-surface-container border border-surface-container-highest">
              <div className="font-mono text-[9px] text-on-surface-variant uppercase">
                Affected area reference
              </div>
              <div className="font-mono text-[20px] leading-6 text-primary font-bold">
                {apiMetrics ? apiMetrics.affectedAreaKm2.toFixed(1) : '—'} <span className="text-[10px] font-normal text-on-surface-variant">km² · synthetic</span>
              </div>
            </div>
            <div className="p-1.5 bg-surface-container border border-surface-container-highest">
              <div className="font-mono text-[9px] text-on-surface-variant uppercase">
                People in Impact Zone
              </div>
              <div className="font-mono text-[20px] leading-6 text-on-surface font-bold">
                {apiMetrics?.peopleExposed.toLocaleString() ?? '—'}
              </div>
            </div>
            <div className="p-1.5 bg-surface-container border border-surface-container-highest">
              <div className="font-mono text-[9px] text-on-surface-variant uppercase">
                Urgent rescue count
              </div>
              <div className="font-mono text-[20px] leading-6 text-error font-bold">
                N/A <span className="text-[9px] font-normal text-error/80">not in API</span>
              </div>
            </div>
            <div className="p-1.5 bg-surface-container border border-surface-container-highest">
              <div className="font-mono text-[9px] text-on-surface-variant uppercase">
                  Sample response units
              </div>
              <div className="font-mono text-[20px] leading-6 text-secondary font-bold">
                {dispatchedCount}{' '}
                <span className="text-[10px] text-on-surface-variant font-normal">
                  / {totalTeams} teams
                </span>
              </div>
            </div>
          </div>

          {/* Damaged Buildings Breakdown */}
          <div className="p-2 border-b border-surface-container-highest bg-surface-container-low">
            <div className="font-mono text-[10px] uppercase text-on-surface-variant mb-1.5 font-bold flex justify-between">
              <span>Map fixture damage mix</span>
              <span className="text-on-surface">{buildings.length} local samples</span>
            </div>
            <div className="space-y-1">
              {sampleDamageRows.map((row) => {
                const isFiltered = severityFilter === row.key;
                return (
                  <button
                    key={row.key}
                    type="button"
                    onClick={() =>
                      setSeverityFilter((prev) => (prev === row.key ? null : row.key))
                    }
                    className={`w-full flex items-center justify-between font-mono text-[10px] p-1.5 border cursor-pointer transition-colors ${
                      isFiltered
                        ? 'bg-surface-container-high border-primary'
                        : 'bg-surface-container border-surface-container-highest hover:border-outline'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2.5 h-2.5 ${row.dot}`} />
                      <span className="text-on-surface">{row.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`${row.text} text-[11px] font-bold`}>{row.count}</span>
                      <span className="text-on-surface-variant">{row.pct}</span>
                    </div>
                  </button>
                );
              })}

              <div className="flex items-center justify-between font-mono text-[10px] px-1 pt-1 text-on-surface-variant">
                <span>Blocked Roads:</span>
                <span className="text-error text-[11px] font-bold">{apiMetrics?.blockedRoads ?? '—'} synthetic links</span>
              </div>
              <div className="flex items-center justify-between font-mono text-[10px] px-1 text-on-surface-variant">
                <span>Flooded Sectors:</span>
                <span className="text-secondary text-[11px] font-bold">{apiZoneCount} API zones</span>
              </div>
            </div>
          </div>

          {/* Map Layers & Overlays */}
          <div className="p-2 border-b border-surface-container-highest bg-surface-container-low flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[15px] text-primary">layers</span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-on-surface font-bold">
                Map Layers &amp; Overlays
              </span>
            </div>
            <span className="font-mono text-[10px] text-on-surface-variant">
              {visibleLayerCount} Visible
            </span>
          </div>

          <div className="p-2 space-y-1 flex-1">
            {[
              {
                key: 'preFlood' as keyof LayerVisibility,
                label: 'Satellite Pre-flood',
                tag: 'Baseline',
                labelClass: 'text-on-surface',
                tagClass: 'text-on-surface-variant',
              },
              {
                key: 'postFlood' as keyof LayerVisibility,
                label: 'Current Satellite Flood View',
                tag: 'Demo Sat',
                labelClass: 'text-on-surface',
                tagClass: 'text-secondary',
              },
              {
                key: 'radarMask' as keyof LayerVisibility,
                label: 'Radar Flood Map',
                tag: 'Radar Mask',
                labelClass: 'text-primary',
                tagClass: 'text-primary',
              },
              {
                key: 'damagedBuildings' as keyof LayerVisibility,
                label: 'Damaged Buildings Highlight',
                tag: '1,386 tags',
                labelClass: 'text-on-surface',
                tagClass: 'text-on-surface',
              },
              {
                key: 'closedRoads' as keyof LayerVisibility,
                label: 'Closed Roads',
                tag: '27 impassable',
                labelClass: 'text-on-surface',
                tagClass: 'text-error font-semibold',
              },
              {
                key: 'shelters' as keyof LayerVisibility,
                label: 'Hospital & Shelter Locations',
                tag: 'Safe Havens',
                labelClass: 'text-secondary',
                tagClass: 'text-secondary',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between p-1.5 bg-surface-container border border-surface-container-highest cursor-pointer hover:border-outline transition-colors"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={layers[item.key]}
                    onChange={() => toggleLayer(item.key)}
                    className="accent-primary w-3.5 h-3.5 bg-surface border border-surface-container-highest shrink-0 cursor-pointer"
                  />
                  <span
                    className={`font-mono text-[10px] uppercase truncate ${item.labelClass}`}
                  >
                    {item.label}
                  </span>
                </div>
                <span className={`font-mono text-[9px] shrink-0 ml-1 ${item.tagClass}`}>
                  {item.tag}
                </span>
              </label>
            ))}
          </div>

          <div className="p-2 bg-surface-container-low border-t border-surface-container-highest font-mono text-[10px]">
            <div className="flex justify-between text-on-surface-variant mb-1">
              <span>Flood Water Highlight Strength</span>
              <span className="text-primary font-semibold">{radarOpacity}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={radarOpacity}
              onChange={(e) => setRadarOpacity(Number(e.target.value))}
              aria-label="Flood Water Highlight Strength"
              className="w-full h-1 bg-surface-container-highest accent-primary cursor-pointer"
            />
          </div>
        </aside>

        {/* CENTER VIEWPORT: DUAL SATELLITE SPLIT-VIEW */}
        <section className="flex-1 relative overflow-hidden bg-surface flex flex-col min-w-0">
          {/* Top HUD Floating Status Bar */}
          <div className="absolute top-2 left-2 right-2 z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="flex items-center gap-1 pointer-events-auto">
              <div className="px-2 py-1 bg-surface-container-lowest/90 border border-surface-container-highest text-on-surface font-mono text-[10px] flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-on-surface-variant" />
                <span>BEFORE DISASTER (Normal Baseline)</span>
              </div>
              <div className="px-2 py-1 bg-surface-container-lowest/90 border border-surface-container-highest text-primary font-mono text-[10px] flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-primary" />
                <span>CURRENT INUNDATION &amp; FLOOD DAMAGE</span>
              </div>
            </div>

            <div className="flex items-center gap-1 pointer-events-auto">
              <div className="hidden sm:block px-2 py-1 bg-surface-container-lowest/90 border border-surface-container-highest text-on-surface font-mono text-[10px]">
                Location: <span className="text-secondary">Cuddalore Coast</span> | Zoom:{' '}
                <span className="text-primary">{zoomLabel}</span>
              </div>
              <div className="flex bg-surface-container-lowest/90 border border-surface-container-highest">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(2))))}
                  aria-label="Zoom in map"
                  className="w-7 h-7 flex items-center justify-center text-on-surface hover:bg-surface-container border-r border-surface-container-highest cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">add</span>
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.2).toFixed(2))))}
                  aria-label="Zoom out map"
                  className="w-7 h-7 flex items-center justify-center text-on-surface hover:bg-surface-container border-r border-surface-container-highest cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">remove</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  aria-label="Reset map orientation"
                  className="w-7 h-7 flex items-center justify-center text-on-surface hover:bg-surface-container cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">explore</span>
                </button>
              </div>
            </div>
          </div>

          {/* MAP CONTAINER WITH SPLIT-VIEW & PAN/ZOOM */}
          <div
            ref={mapWrapperRef}
            onMouseDown={(e) => {
              if ((e.target as HTMLElement).closest('[data-no-pan="true"]')) return;
              setIsPanning(true);
              panOriginRef.current = {
                startX: e.clientX,
                startY: e.clientY,
                origX: pan.x,
                origY: pan.y,
              };
            }}
            onWheel={(e) => {
              e.preventDefault();
              const delta = e.deltaY < 0 ? 0.1 : -0.1;
              setZoom((z) => Math.max(0.85, Math.min(2.2, Number((z + delta).toFixed(2)))));
            }}
            className={`relative w-full flex-1 overflow-hidden select-none bg-surface-container-lowest ${
              isPanning ? 'cursor-grabbing' : 'cursor-crosshair'
            }`}
          >
            {/* Transformable Map Scene */}
            <div
              className="absolute inset-0 w-full h-full origin-center"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transition: isPanning ? 'none' : 'transform 150ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {/* LAYER A: POST-EVENT SATELLITE */}
              <div
                className="absolute inset-0 w-full h-full bg-cover bg-center"
                style={{
                  backgroundImage: layers.postFlood ? `url('${SAT_POST_FLOOD_IMG}')` : 'none',
                  backgroundColor: '#0c131c',
                  filter: compareMode === 'flood_only' ? 'brightness(0.28) saturate(0.4)' : 'none',
                }}
              />

              {/* Post-event SAR Flood Vector Overlay */}
              {layers.radarMask && (
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  viewBox="0 0 1000 620"
                  preserveAspectRatio="none"
                  style={{ opacity: radarOpacity / 100 }}
                >
                  <defs>
                    <pattern
                      height="8"
                      id="sarHatch"
                      patternTransform="rotate(45 0 0)"
                      patternUnits="userSpaceOnUse"
                      width="8"
                    >
                      <line
                        stroke="#3198dc"
                        strokeOpacity="0.65"
                        strokeWidth="1.5"
                        x1="0"
                        x2="0"
                        y1="0"
                        y2="8"
                      />
                    </pattern>
                  </defs>
                  <path
                    d="M 100,30 C 290,90 430,55 640,145 C 775,205 865,165 980,295 L 980,610 L 65,610 Z"
                    fill="url(#sarHatch)"
                    stroke="#93ccff"
                    strokeDasharray="3,3"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M 375,180 C 495,235 695,260 805,415 C 595,470 415,365 375,180 Z"
                    fill="#003351"
                    fillOpacity="0.45"
                    stroke="#3198dc"
                    strokeWidth="1.5"
                  />
                </svg>
              )}

              {/* LAYER B: PRE-EVENT SATELLITE (Clipped by Split Slider or Blink Compare) */}
              {layers.preFlood && (
                <div
                  className="absolute inset-0 w-full h-full bg-cover bg-center pointer-events-none"
                  style={{
                    clipPath: preClipPath,
                    backgroundImage: `url('${SAT_PRE_FLOOD_IMG}')`,
                    filter:
                      compareMode === 'flood_only' ? 'brightness(0.25) saturate(0.4)' : 'none',
                  }}
                >
                  {/* Grid Reticle Subsystem for Pre-Event */}
                  <div className="absolute inset-0 opacity-20 bg-[linear-gradient(to_right,#dee2ec_1px,transparent_1px),linear-gradient(to_bottom,#dee2ec_1px,transparent_1px)] bg-[size:48px_48px]" />
                </div>
              )}

              {/* VECTOR OVERLAYS: ROADS, BUILDINGS, SHELTERS, UAV FOOTPRINT */}
              <svg
                className="absolute inset-0 w-full h-full pointer-events-auto"
                viewBox="0 0 1000 620"
                preserveAspectRatio="none"
              >
                {/* Road Network Segments */}
                {layers.closedRoads && (
                  <g>
                    {/* Passable Highway (Green) */}
                    <polyline
                      fill="none"
                      points="35,100 235,155 350,180"
                      stroke="#22c55e"
                      strokeOpacity="0.85"
                      strokeWidth="4"
                    />
                    <text
                      className="font-mono text-[9px] font-bold"
                      fill="#22c55e"
                      x="115"
                      y="118"
                    >
                      NH-32 // PASSABLE
                    </text>

                    {/* Blocked / Flooded Highway (Red Hazard Segment) */}
                    <polyline
                      fill="none"
                      points="350,180 515,222 650,255"
                      stroke="#ef4444"
                      strokeDasharray="6,4"
                      strokeOpacity="0.95"
                      strokeWidth="4"
                    />

                    {/* Road Obstruction Marker */}
                    <circle
                      cx="515"
                      cy="222"
                      fill="#93000a"
                      r="10"
                      stroke="#ffb4ab"
                      strokeWidth="1.5"
                    />
                    <text className="font-mono text-[11px] font-bold" fill="#ffffff" x="511" y="226">
                      ✕
                    </text>
                    <rect
                      fill="#090f15"
                      height="18"
                      stroke="#ef4444"
                      strokeWidth="1"
                      width="136"
                      x="530"
                      y="210"
                    />
                    <text
                      className="font-mono text-[9px] font-bold"
                      fill="#ef4444"
                      x="536"
                      y="223"
                    >
                      SUBMERGED [1.8m DEPTH]
                    </text>

                    {/* Reroute Vector Trajectory (Cyan) */}
                    <polyline
                      fill="none"
                      points="350,180 385,112 565,130 650,255"
                      stroke="#93ccff"
                      strokeDasharray="4,3"
                      strokeWidth="2.2"
                    />
                    <text className="font-mono text-[9px] font-bold" fill="#93ccff" x="425" y="116">
                      EVAC REROUTE VECTOR
                    </text>

                    {rerouteActive && (
                      <g>
                        <polyline
                          fill="none"
                          points="235,155 290,72 620,88 750,210"
                          stroke="#ffc174"
                          strokeDasharray="5,3"
                          strokeWidth="2.5"
                        />
                        <rect
                          fill="#090f15"
                          height="16"
                          stroke="#ffc174"
                          strokeWidth="1"
                          width="132"
                          x="390"
                          y="63"
                        />
                        <text
                          className="font-mono text-[8.5px] font-bold"
                          fill="#ffc174"
                          x="396"
                          y="74"
                        >
                          ALT CORRIDOR TN-B2 [CLEAR]
                        </text>
                      </g>
                    )}
                  </g>
                )}

                {/* xBD Structural Damage Polygons */}
                {layers.damagedBuildings &&
                  buildings.map((bld) => {
                    const style = SEVERITY_STYLE[bld.severity];
                    const isSelected = bld.id === selectedBuildingId;
                    const isDimmed = severityFilter !== null && severityFilter !== bld.severity;

                    return (
                      <g
                        key={bld.id}
                        data-no-pan="true"
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedShelterId(null);
                          onSelectBuilding(bld.id);
                        }}
                        style={{ opacity: isDimmed ? 0.2 : 1 }}
                      >
                        <polygon
                          fill={style.fill}
                          fillOpacity={isSelected ? style.fillOpacity + 0.15 : style.fillOpacity}
                          points={bld.polygonPoints}
                          stroke={style.stroke}
                          strokeWidth={isSelected ? 2.5 : 1.5}
                        />
                        {isSelected && (
                          <g>
                            <rect
                              fill="none"
                              height={bld.bbox.height}
                              stroke="#ffc174"
                              strokeDasharray="2,2"
                              strokeWidth="1"
                              width={bld.bbox.width}
                              x={bld.bbox.x}
                              y={bld.bbox.y}
                            />
                            {/* Corner brackets around active target */}
                            <path
                              d={`M ${bld.bbox.x - 5},${bld.bbox.y + 10} L ${bld.bbox.x - 5},${
                                bld.bbox.y - 5
                              } L ${bld.bbox.x + 10},${bld.bbox.y - 5}`}
                              fill="none"
                              stroke="#ffc174"
                              strokeWidth="2"
                            />
                            <path
                              d={`M ${bld.bbox.x + bld.bbox.width - 10},${bld.bbox.y - 5} L ${
                                bld.bbox.x + bld.bbox.width + 5
                              },${bld.bbox.y - 5} L ${bld.bbox.x + bld.bbox.width + 5},${
                                bld.bbox.y + 10
                              }`}
                              fill="none"
                              stroke="#ffc174"
                              strokeWidth="2"
                            />
                            <path
                              d={`M ${bld.bbox.x + bld.bbox.width + 5},${
                                bld.bbox.y + bld.bbox.height - 10
                              } L ${bld.bbox.x + bld.bbox.width + 5},${
                                bld.bbox.y + bld.bbox.height + 5
                              } L ${bld.bbox.x + bld.bbox.width - 10},${
                                bld.bbox.y + bld.bbox.height + 5
                              }`}
                              fill="none"
                              stroke="#ffc174"
                              strokeWidth="2"
                            />
                            <path
                              d={`M ${bld.bbox.x + 10},${bld.bbox.y + bld.bbox.height + 5} L ${
                                bld.bbox.x - 5
                              },${bld.bbox.y + bld.bbox.height + 5} L ${bld.bbox.x - 5},${
                                bld.bbox.y + bld.bbox.height - 10
                              }`}
                              fill="none"
                              stroke="#ffc174"
                              strokeWidth="2"
                            />
                          </g>
                        )}
                      </g>
                    );
                  })}

                {/* Hospital & Shelter Pins */}
                {layers.shelters &&
                  shelters.map((shl) => (
                    <g
                      key={shl.id}
                      data-no-pan="true"
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectBuilding(null);
                        setSelectedShelterId(shl.id);
                      }}
                    >
                      <circle
                        cx={shl.mapPos.x}
                        cy={shl.mapPos.y}
                        r="8"
                        fill="#003351"
                        stroke="#93ccff"
                        strokeWidth="2"
                      />
                      <text
                        x={shl.mapPos.x - 3.5}
                        y={shl.mapPos.y + 3.5}
                        fill="#93ccff"
                        className="font-mono text-[10px] font-bold"
                      >
                        {shl.type === 'clinic' ? '+' : 'S'}
                      </text>
                      <rect
                        x={shl.mapPos.x + 11}
                        y={shl.mapPos.y - 8}
                        width="112"
                        height="16"
                        fill="#090f15"
                        fillOpacity="0.9"
                        stroke="#3198dc"
                        strokeWidth="1"
                      />
                      <text
                        x={shl.mapPos.x + 15}
                        y={shl.mapPos.y + 3}
                        fill="#93ccff"
                        className="font-mono text-[8.5px] font-semibold"
                      >
                        {shl.id} · {shl.occupied}/{shl.capacity}
                      </text>
                    </g>
                  ))}

                {/* UAV Alpha Flight Path & Ground Footprint Projection Trapezoid */}
                <g className="pointer-events-none">
                  <polygon
                    fill="#93ccff"
                    fillOpacity="0.1"
                    points="510,320 720,340 760,490 470,460"
                    stroke="#3198dc"
                    strokeDasharray="4,2"
                    strokeWidth="1.5"
                  />
                  <circle cx="615" cy="412" fill="#ffc174" r="3" />
                  <circle
                    cx="615"
                    cy="412"
                    fill="none"
                    r="14"
                    stroke="#ffc174"
                    strokeDasharray="2,2"
                    strokeWidth="1"
                  />
                  <g transform="translate(680, 260) rotate(132.4)">
                    <polygon
                      fill="#93ccff"
                      points="0,-12 9,10 0,6 -9,10"
                      stroke="#003351"
                      strokeWidth="1.5"
                    />
                  </g>
                  <text className="font-mono text-[10px] font-bold" fill="#93ccff" x="695" y="260">
                    UAV-ALPHA [{uavAlt}m AGL]
                  </text>
                  <line
                    stroke="#ffc174"
                    strokeDasharray="3,3"
                    strokeOpacity="0.8"
                    strokeWidth="1"
                    x1="680"
                    x2="615"
                    y1="260"
                    y2="412"
                  />
                </g>
              </svg>
            </div>

            {/* DUAL-VIEW SPLIT SLIDER DIVIDER (Only in split mode) */}
            {compareMode === 'split' && (
              <div
                data-no-pan="true"
                onMouseDown={(e) => {
                  e.stopPropagation();
                  setIsDraggingSlider(true);
                }}
                onTouchStart={(e) => {
                  e.stopPropagation();
                  setIsDraggingSlider(true);
                }}
                style={{ left: `${splitPct}%` }}
                className="absolute top-0 bottom-0 w-1 bg-primary cursor-ew-resize z-20 flex items-center justify-center -translate-x-1/2"
              >
                <div className="w-6 h-10 bg-primary text-surface font-mono font-bold flex flex-col items-center justify-center border border-on-primary">
                  <span className="material-symbols-outlined text-[14px] leading-none">
                    drag_indicator
                  </span>
                </div>
              </div>
            )}

            {/* ACTIVE INSPECTION POPUP OVERLAY (Building or Shelter) */}
            {selectedBuilding && (
              <div
                data-no-pan="true"
                className="absolute bottom-3 right-3 sm:top-14 sm:bottom-auto sm:right-4 z-30 w-72 bg-surface-container-lowest border border-primary"
              >
                <div className="bg-surface-container-high px-2.5 py-1.5 border-b border-surface-container-highest flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-mono text-[10px]">
                    <span
                      className={`w-2 h-2 ${
                        selectedBuilding.severity === 'destroyed'
                          ? 'bg-red-600'
                          : selectedBuilding.severity === 'severe'
                          ? 'bg-amber-500'
                          : selectedBuilding.severity === 'minor'
                          ? 'bg-yellow-400'
                          : 'bg-green-500'
                      }`}
                    />
                    <span className="text-on-surface font-bold">
                      Building {selectedBuilding.code} Inspection
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[9px] text-error font-bold bg-error-container/25 border border-error-container px-1">
                      {selectedBuilding.confidence}% synthetic sample confidence
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectBuilding(null)}
                      aria-label="Close inspection popup"
                      className="text-on-surface-variant hover:text-on-surface cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[14px]">close</span>
                    </button>
                  </div>
                </div>

                <div className="p-2.5 font-mono text-[10px] space-y-1.5">
                  <div className="flex justify-between border-b border-surface-container-highest pb-1">
                    <span className="text-on-surface-variant">Status:</span>
                    <span
                      className={`font-bold uppercase ${
                        SEVERITY_STYLE[selectedBuilding.severity].textColor
                      }`}
                    >
                      {selectedBuilding.statusLabel}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Location:</span>
                    <span className="text-on-surface font-semibold">
                      {selectedBuilding.coordinates}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Sample location error:</span>
                    <span className="text-secondary">
                      {selectedBuilding.accuracyMeters} m reference value
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">People at Risk:</span>
                    <span className="text-error font-bold">
                      {selectedBuilding.peopleAtRisk} Residents
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Building Type:</span>
                    <span className="text-on-surface font-semibold">
                      {selectedBuilding.buildingType}
                    </span>
                  </div>
                  {(selectedBuilding.verified || selectedBuilding.rescueDispatched) && (
                    <div className="flex justify-between text-[9.5px] pt-0.5 text-secondary">
                      <span>Local demo state:</span>
                      <span className="font-bold">
                        {selectedBuilding.rescueDispatched
                          ? `Demo unit ${selectedBuilding.assignedUnit ?? 'NDRF'} assigned locally`
                          : 'Sample flagged locally'}
                      </span>
                    </div>
                  )}

                  <div className="pt-1.5 mt-1 border-t border-surface-container-highest flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onRequestDispatchForBuilding(selectedBuilding.id)}
                      className="flex-1 py-1.5 bg-primary text-on-primary font-mono text-[10px] uppercase font-bold text-center hover:bg-primary-fixed-dim cursor-pointer transition-colors"
                    >
                      {selectedBuilding.rescueDispatched
                        ? 'Simulate Reassignment'
                        : 'Simulate Dispatch'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onVerifyBuilding(selectedBuilding.id)}
                      className={`flex-1 py-1.5 border font-mono text-[10px] uppercase font-bold text-center cursor-pointer transition-colors ${
                        selectedBuilding.verified
                          ? 'bg-secondary-container/25 border-secondary text-secondary'
                          : 'bg-surface-container hover:bg-surface-container-high border-surface-container-highest text-on-surface'
                      }`}
                    >
                      {selectedBuilding.verified ? 'Sample Flagged' : 'Flag Sample'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {selectedShelter && !selectedBuilding && (
              <div
                data-no-pan="true"
                className="absolute bottom-3 right-3 sm:top-14 sm:bottom-auto sm:right-4 z-30 w-72 bg-surface-container-lowest border border-secondary"
              >
                <div className="bg-surface-container-high px-2.5 py-1.5 border-b border-surface-container-highest flex items-center justify-between">
                  <span className="font-mono text-[10px] text-secondary font-bold">
                    {selectedShelter.id} · {selectedShelter.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedShelterId(null)}
                    className="text-on-surface-variant hover:text-on-surface cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[14px]">close</span>
                  </button>
                </div>
                <div className="p-2.5 font-mono text-[10px] space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Occupancy:</span>
                    <span className="text-on-surface font-bold">
                      {selectedShelter.occupied} / {selectedShelter.capacity} pax
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Coordinates:</span>
                    <span className="text-on-surface">{selectedShelter.coordinates}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Power Backup:</span>
                    <span className="text-primary">{selectedShelter.powerBackup}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Potable Water:</span>
                    <span className="text-secondary">{selectedShelter.waterSupply}</span>
                  </div>
                </div>
              </div>
            )}

            {/* MAP LEGEND (Bottom Left) */}
            <div
              data-no-pan="true"
              className="absolute bottom-3 left-3 z-20 p-2 bg-surface-container-lowest/85 border border-surface-container-highest"
            >
              <div className="flex flex-col gap-1 font-mono text-[10px]">
                <div className="flex items-center justify-between gap-4 pb-1 border-b border-surface-container-highest text-on-surface font-bold">
                  <span>MAP LEGEND</span>
                  <span className="text-on-surface-variant">SCALE 1:2500</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-red-600" />
                  <span className="text-on-surface">Destroyed Building (Critical)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-amber-500" />
                  <span className="text-on-surface">Major Structural Damage</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-1 bg-red-500" />
                  <span className="text-on-surface">Flooded / Closed Road</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-1 bg-green-500" />
                  <span className="text-on-surface">Passable Safe Route</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                  <span className="text-on-surface">Open Clinic / Shelter</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Interactive Viewport Controller Bar */}
          <div className="h-9 px-3 bg-surface-container-low border-t border-surface-container-highest flex items-center justify-between shrink-0 font-mono text-[10px] gap-2 overflow-x-auto tactical-scroll">
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-on-surface-variant uppercase font-semibold whitespace-nowrap">
                Compare Imagery:
              </span>
              <button
                type="button"
                onClick={() => setCompareMode('split')}
                className={`px-2 py-0.5 border whitespace-nowrap cursor-pointer transition-colors ${
                  compareMode === 'split'
                    ? 'bg-surface-container-highest text-primary font-bold border-primary'
                    : 'bg-surface-container hover:bg-surface-container-high text-on-surface border-surface-container-highest'
                }`}
              >
                Before Disaster vs Current Inundation
              </button>
              <button
                type="button"
                onClick={() => setCompareMode('blink')}
                className={`px-2 py-0.5 border whitespace-nowrap cursor-pointer transition-colors ${
                  compareMode === 'blink'
                    ? 'bg-surface-container-highest text-primary font-bold border-primary'
                    : 'bg-surface-container hover:bg-surface-container-high text-on-surface border-surface-container-highest'
                }`}
              >
                Blink Compare
              </button>
              <button
                type="button"
                onClick={() => setCompareMode('flood_only')}
                className={`px-2 py-0.5 border whitespace-nowrap cursor-pointer transition-colors ${
                  compareMode === 'flood_only'
                    ? 'bg-surface-container-highest text-primary font-bold border-primary'
                    : 'bg-surface-container hover:bg-surface-container-high text-on-surface border-surface-container-highest'
                }`}
              >
                Highlight Flood Water Only
              </button>
            </div>

            <div className="hidden xl:flex items-center gap-2 text-on-surface-variant shrink-0">
              <span>
                Image refresh: <span className="text-secondary">Static sample · not measured</span>
              </span>
              <span className="h-3 w-px bg-surface-container-highest" />
              <span>
                Map Quality: <span className="text-on-surface">High Definition</span>
              </span>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: TELEMETRY STREAM & ACTIONS (360px) */}
        <aside className="hidden xl:flex w-[360px] shrink-0 border-l border-surface-container-highest bg-surface-container-lowest flex-col h-full overflow-y-auto tactical-scroll">
          <div className="p-2 border-b border-surface-container-highest bg-surface-container-low flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[15px] text-secondary">flight</span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-on-surface font-bold">
                Active Drone Reconnaissance
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenDroneTab}
              className="flex items-center gap-1 hover:underline cursor-pointer"
            >
              <span className="w-2 h-2 bg-green-500" />
              <span className="font-mono text-[10px] text-secondary font-semibold">
                UAV Alpha-1
              </span>
            </button>
          </div>

          <div className="p-2 border-b border-surface-container-highest space-y-1.5 font-mono text-[10px]">
            <div className="flex justify-between items-center bg-surface-container p-1.5 border border-surface-container-highest">
              <span className="text-on-surface-variant uppercase">Flight Status:</span>
              <span className="text-secondary font-bold text-[11px] uppercase">
                Active Patrol Over Cuddalore Coast
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div className="bg-surface-container p-1.5 border border-surface-container-highest">
                <div className="text-on-surface-variant">Altitude Above Ground</div>
                <div className="text-[20px] leading-6 text-on-surface font-bold">
                  {uavAlt} <span className="text-[10px] font-normal text-on-surface-variant">meters</span>
                </div>
              </div>
              <div className="bg-surface-container p-1.5 border border-surface-container-highest">
                <div className="text-on-surface-variant">Ground Speed</div>
                <div className="text-[20px] leading-6 text-on-surface font-bold">
                  {uavSpeed} <span className="text-[10px] font-normal text-on-surface-variant">km/h</span>
                </div>
              </div>
              <div className="bg-surface-container p-1.5 border border-surface-container-highest">
                <div className="text-on-surface-variant">Camera Angle</div>
                <div className="text-[13px] text-primary font-bold">45° tilted down</div>
              </div>
              <div className="bg-surface-container p-1.5 border border-surface-container-highest">
                <div className="text-on-surface-variant">Flight Direction</div>
                <div className="text-[13px] text-primary font-bold">South-East</div>
              </div>
            </div>

            <div className="bg-surface-container p-1.5 border border-surface-container-highest space-y-1">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Reference mean error:</span>
                <span className="text-primary font-bold">{apiMetrics?.positionalMeanErrorM.toFixed(1) ?? '—'} m · synthetic</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Reference target:</span>
                <span className="text-secondary font-bold">≤ {apiMetrics?.targetErrorM ?? '—'} m · not verified</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Affected area reference:</span>
                <span className="text-on-surface">{apiMetrics?.affectedAreaKm2.toFixed(1) ?? '—'} km²</span>
              </div>
            </div>
          </div>

          <div className="p-2 border-b border-surface-container-highest flex items-center justify-between bg-surface-container-low">
            <span className="font-mono text-[10px] uppercase tracking-wider text-on-surface font-bold">
              Synthetic API detections
            </span>
            <span className="font-mono text-[9px] text-on-surface-variant">
              Rule-based demo records
            </span>
          </div>

          <div className="p-1.5 space-y-1 font-mono text-[10px] flex-1 overflow-y-auto tactical-scroll bg-surface-container-lowest">
            {detections.map((det) => {
              const catColor =
                det.severity === 'critical'
                  ? 'text-red-400'
                  : det.severity === 'warning'
                  ? 'text-amber-400'
                  : det.severity === 'hazard'
                  ? 'text-error'
                  : 'text-secondary';
              const isLinked = Boolean(det.targetBuildingId);

              return (
                <button
                  key={det.id}
                  type="button"
                  onClick={() => {
                    if (det.targetBuildingId) {
                      setSelectedShelterId(null);
                      onSelectBuilding(det.targetBuildingId);
                    } else if (det.targetRoadId) {
                      setLayers((prev) => ({ ...prev, closedRoads: true }));
                      onNotify('Focused NH-32 / ECR 410m flood breach (1.8m depth).');
                    } else {
                      setLayers((prev) => ({ ...prev, shelters: true }));
                      onSelectBuilding(null);
                      setSelectedShelterId('SHL-01');
                    }
                  }}
                  className={`w-full text-left p-1.5 bg-surface-container border flex flex-col gap-0.5 transition-colors cursor-pointer ${
                    det.targetBuildingId && det.targetBuildingId === selectedBuildingId
                      ? 'border-primary'
                      : 'border-surface-container-highest hover:border-outline'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-on-surface-variant">{det.timestamp}</span>
                    <span className={`${catColor} font-bold uppercase`}>
                      {det.category}
                      {isLinked ? ' →' : ''}
                    </span>
                  </div>
                  <div className="text-on-surface leading-snug">{det.message}</div>
                </button>
              );
            })}
          </div>

          <div className="p-2 bg-surface-container-low border-t border-surface-container-highest space-y-1.5 shrink-0">
            <div className="font-mono text-[10px] uppercase tracking-wider text-on-surface-variant font-bold">
              Quick Field Actions
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  downloadGeoJsonReport(buildings, shelters, 'Tamil Nadu Cyclone Response');
                  onNotify('Downloading synthetic zone GeoJSON from the backend.');
                }}
                className="py-1.5 px-1.5 bg-surface-container hover:bg-surface-container-high border border-surface-container-highest text-on-surface font-mono text-[9.5px] uppercase font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[14px]">download</span>
                <span>Backend Zones (GeoJSON)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadCsvSummary(buildings);
                  onNotify('Downloading synthetic zone CSV from the backend.');
                }}
                className="py-1.5 px-1.5 bg-surface-container hover:bg-surface-container-high border border-surface-container-highest text-on-surface font-mono text-[9.5px] uppercase font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[14px]">table_view</span>
                <span>Backend Zones (CSV)</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onRecalculateRoutes}
              className="w-full py-2 bg-primary-container text-on-primary-container font-mono text-[10px] uppercase font-bold border border-primary-container hover:bg-primary flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">route</span>
              <span>
                {rerouteActive ? 'Recalculate Demo Plan' : 'Generate Response Plan'}
              </span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
