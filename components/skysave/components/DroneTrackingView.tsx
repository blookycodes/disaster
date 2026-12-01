import React, { useEffect, useState } from 'react';
import { DRONE_WAYPOINTS, DroneWaypoint, UAV_DRONE_FEED_IMG } from '../data/disasterData';

interface DroneTrackingViewProps {
  onFocusMapTarget: () => void;
  onNotify: (msg: string) => void;
}

export const DroneTrackingView: React.FC<DroneTrackingViewProps> = ({
  onFocusMapTarget,
  onNotify,
}) => {
  const [selectedWp, setSelectedWp] = useState<DroneWaypoint>(DRONE_WAYPOINTS[2]);
  const [sensorMode, setSensorMode] = useState<'optical' | 'thermal' | 'edge'>('optical');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [gimbalPitch, setGimbalPitch] = useState<number>(-45);
  const [timelineIdx, setTimelineIdx] = useState<number>(2);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setTimelineIdx((prev) => {
        const next = (prev + 1) % DRONE_WAYPOINTS.length;
        setSelectedWp(DRONE_WAYPOINTS[next]);
        setGimbalPitch(DRONE_WAYPOINTS[next].gimbalPitch);
        return next;
      });
    }, 4500);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const filterStyle =
    sensorMode === 'thermal'
      ? 'contrast(1.35) sepia(0.7) hue-rotate(-30deg) saturate(1.8)'
      : sensorMode === 'edge'
      ? 'grayscale(1) contrast(1.6) brightness(0.9)'
      : 'none';

  return (
    <div className="flex flex-col w-full h-[calc(100vh-5.5rem)] overflow-hidden bg-surface-container-lowest">
      {/* Command Strip */}
      <div className="flex flex-wrap items-center justify-between px-3 py-1.5 bg-surface-container-lowest border-b border-surface-container-highest shrink-0 gap-2">
        <div className="flex items-center gap-3 font-mono text-[10px]">
          <span className="text-primary font-bold uppercase">Simulated UAV telemetry &amp; gimbal preview</span>
          <span className="text-surface-container-highest">|</span>
          <span className="text-secondary font-semibold">UAV Alpha-1 · synthetic sample track</span>
          <span className="text-on-surface-variant hidden md:inline">
            Synthetic telemetry · no live downlink
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onNotify(`Demo frame selected at ${selectedWp.coords}; no UAV capture occurred.`);
            }}
            className="px-2.5 py-1 bg-surface-container border border-surface-container-highest hover:border-secondary text-on-surface font-mono text-[10px] uppercase cursor-pointer"
          >
              Select Demo Frame
          </button>
          <button
            type="button"
            onClick={onFocusMapTarget}
            className="px-2.5 py-1 bg-primary-container text-on-primary-container font-mono text-[10px] font-bold uppercase hover:bg-primary cursor-pointer"
          >
            Sync View to Incident Map
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Main Optical / Thermal Feed */}
        <div className="flex-1 flex flex-col min-w-0 border-r border-surface-container-highest">
          <div className="relative flex-1 bg-black overflow-hidden">
            <img
              src={UAV_DRONE_FEED_IMG}
              alt="UAV Alpha-1 aerial coastal flood reconnaissance feed"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-all duration-300"
              style={{ filter: filterStyle }}
            />

            {/* Tactical HUD Reticle Overlay */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 1000 560"
              preserveAspectRatio="none"
            >
              {/* Center Crosshair */}
              <line x1="470" y1="280" x2="490" y2="280" stroke="#ffc174" strokeWidth="1.5" />
              <line x1="510" y1="280" x2="530" y2="280" stroke="#ffc174" strokeWidth="1.5" />
              <line x1="500" y1="255" x2="500" y2="270" stroke="#ffc174" strokeWidth="1.5" />
              <line x1="500" y1="290" x2="500" y2="305" stroke="#ffc174" strokeWidth="1.5" />
              <circle cx="500" cy="280" r="32" fill="none" stroke="#ffc174" strokeDasharray="3,3" strokeWidth="1" />

              {/* AI Detection Bounding Boxes on Drone Frame */}
              <rect
                x="620"
                y="310"
                width="145"
                height="90"
                fill="rgba(239,68,68,0.14)"
                stroke="#ef4444"
                strokeWidth="2"
              />
              <rect x="620" y="294" width="145" height="16" fill="#090f15" />
              <text x="625" y="305" fill="#ffb4ab" className="font-mono text-[10px] font-bold">
                COLLAPSED ROOF · 94%
              </text>

              <rect
                x="390"
                y="235"
                width="180"
                height="85"
                fill="rgba(49,152,220,0.12)"
                stroke="#93ccff"
                strokeDasharray="4,2"
                strokeWidth="1.5"
              />
              <rect x="390" y="219" width="165" height="16" fill="#090f15" />
              <text x="395" y="230" fill="#93ccff" className="font-mono text-[10px] font-bold">
                JUNCTION SURGE · 1.8m
              </text>
            </svg>

            {/* Top-left Gimbal HUD */}
            <div className="absolute top-3 left-3 bg-surface-container-lowest/90 border border-surface-container-highest px-2.5 py-1.5 font-mono text-[10px] space-y-0.5">
              <div className="text-primary font-bold">
                SAMPLE · {selectedWp.id} ({selectedWp.label})
              </div>
              <div className="text-on-surface">
                LAT/LON: <span className="text-secondary">{selectedWp.coords}</span>
              </div>
              <div className="text-on-surface-variant">
                AGL: {selectedWp.altitudeM}m · SPD: {selectedWp.speedKmh} km/h · HDG:{' '}
                {selectedWp.headingDeg}°
              </div>
            </div>

            {/* Top-right Sensor Mode Switch */}
            <div className="absolute top-3 right-3 flex bg-surface-container-lowest/90 border border-surface-container-highest font-mono text-[10px]">
              {(
                [
                  { id: 'optical', label: 'EO Optical' },
                  { id: 'thermal', label: 'LWIR Thermal' },
                  { id: 'edge', label: 'SAR Edge' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setSensorMode(mode.id)}
                  className={`px-2.5 py-1 uppercase cursor-pointer border-r last:border-r-0 border-surface-container-highest ${
                    sensorMode === mode.id
                      ? 'bg-primary-container text-on-primary-container font-bold'
                      : 'text-on-surface hover:bg-surface-container'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {/* Patrol Playback & Gimbal Controls */}
          <div className="p-2.5 bg-surface-container-low border-t border-surface-container-highest flex flex-wrap items-center justify-between gap-4 font-mono text-[10px]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="px-3 py-1 bg-surface-container border border-surface-container-highest hover:border-primary text-on-surface uppercase font-bold flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">
                  {isPlaying ? 'pause' : 'play_arrow'}
                </span>
                <span>{isPlaying ? 'Pause Patrol' : 'Resume Patrol'}</span>
              </button>
              <span className="text-on-surface-variant">
                Waypoint {timelineIdx + 1} / {DRONE_WAYPOINTS.length}
              </span>
            </div>

            <div className="flex items-center gap-3 flex-1 max-w-sm">
              <span className="text-on-surface-variant whitespace-nowrap">Gimbal Pitch:</span>
              <input
                type="range"
                min={-90}
                max={-15}
                value={gimbalPitch}
                onChange={(e) => setGimbalPitch(Number(e.target.value))}
                className="flex-1 h-1 bg-surface-container-highest accent-primary cursor-pointer"
              />
              <span className="text-primary font-bold w-10 text-right">{gimbalPitch}°</span>
            </div>
          </div>
        </div>

        {/* Right Waypoints & Ray-Intersection Telemetry */}
        <aside className="w-full lg:w-96 shrink-0 bg-surface-container-lowest flex flex-col overflow-y-auto tactical-scroll">
          <div className="p-2.5 border-b border-surface-container-highest bg-surface-container-low flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-on-surface font-bold">
              Patrol Waypoint Track
            </span>
              <span className="font-mono text-[10px] text-secondary">4 sample waypoints</span>
          </div>

          <div className="p-2 space-y-1.5 border-b border-surface-container-highest">
            {DRONE_WAYPOINTS.map((wp, idx) => {
              const active = wp.id === selectedWp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setSelectedWp(wp);
                    setTimelineIdx(idx);
                    setGimbalPitch(wp.gimbalPitch);
                  }}
                  className={`w-full text-left p-2 border font-mono text-[10px] cursor-pointer transition-colors ${
                    active
                      ? 'bg-surface-container-high border-primary'
                      : 'bg-surface-container border-surface-container-highest hover:border-outline'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-primary">
                      {wp.id} · {wp.label}
                    </span>
                    <span className="text-on-surface-variant">{wp.timestamp}</span>
                  </div>
                  <div className="text-on-surface mb-1">{wp.findings}</div>
                  <div className="flex justify-between text-on-surface-variant text-[9.5px]">
                    <span>{wp.coords}</span>
                    <span className="text-secondary">
                      {wp.altitudeM}m AGL · {wp.speedKmh} km/h
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-2.5 border-b border-surface-container-highest bg-surface-container-low">
            <span className="font-mono text-[10px] uppercase tracking-wider text-on-surface font-bold">
              Illustrative geometry · synthetic sample values
            </span>
          </div>
          <div className="p-2.5 font-mono text-[10px] space-y-1.5">
            <div className="flex justify-between bg-surface-container p-1.5 border border-surface-container-highest">
              <span className="text-on-surface-variant">Slant Range to Target:</span>
              <span className="text-on-surface font-bold">169.7 meters</span>
            </div>
            <div className="flex justify-between bg-surface-container p-1.5 border border-surface-container-highest">
              <span className="text-on-surface-variant">Footprint Swath Width:</span>
              <span className="text-secondary font-bold">138m × 112m</span>
            </div>
            <div className="flex justify-between bg-surface-container p-1.5 border border-surface-container-highest">
              <span className="text-on-surface-variant">Geo-Lock Accuracy:</span>
              <span className="text-primary font-bold">3.8m RMSE (RTK)</span>
            </div>
            <div className="flex justify-between bg-surface-container p-1.5 border border-surface-container-highest">
              <span className="text-on-surface-variant">Battery Reserve:</span>
              <span className="text-on-surface font-bold">68% (34 mins flight)</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
