import React, { useState } from 'react';
import { RescueUnit, ShelterRecord } from '../data/disasterData';
import type { PlanAssignment } from '../api';

interface EvacuationPlanViewProps {
  units: RescueUnit[];
  shelters: ShelterRecord[];
  rerouteActive: boolean;
  assignments: PlanAssignment[];
  planBusy: boolean;
  planError: string;
  onRecalculateRoutes: () => void;
  onQuickDispatchStandby: (unitId: string) => void;
}

export const EvacuationPlanView: React.FC<EvacuationPlanViewProps> = ({
  units,
  shelters,
  rerouteActive,
  assignments,
  planBusy,
  planError,
  onRecalculateRoutes,
  onQuickDispatchStandby,
}) => {
  const [unitFilter, setUnitFilter] = useState<'ALL' | 'Dispatched' | 'Standby'>('ALL');

  const filteredUnits = units.filter((u) => {
    if (unitFilter === 'ALL') return true;
    if (unitFilter === 'Standby') return u.status === 'Standby';
    return u.status !== 'Standby';
  });

  return (
    <div className="flex flex-col w-full h-[calc(100vh-5.5rem)] overflow-y-auto tactical-scroll bg-surface-container-lowest">
      <div className="flex flex-wrap items-center justify-between px-4 py-2 bg-surface-container-lowest border-b border-surface-container-highest shrink-0 gap-2">
        <div className="flex items-center gap-3 font-mono text-[10px]">
          <span className="text-primary font-bold uppercase">
            Synthetic response planning · Tamil Nadu
          </span>
          <span className="text-surface-container-highest">|</span>
          <span className="text-secondary">
            {rerouteActive
              ? 'Synthetic road-closure what-if active'
              : 'Default synthetic scenario'}
          </span>
        </div>
        <button
          type="button"
          onClick={onRecalculateRoutes}
          disabled={planBusy}
          className="px-3 py-1 bg-primary-container text-on-primary-container font-mono text-[10px] font-bold uppercase hover:bg-primary disabled:opacity-60 cursor-pointer"
        >
          {planBusy ? 'Generating plan…' : rerouteActive ? 'Generate standard plan' : 'Recalculate with road closure'}
        </button>
      </div>

      <section aria-label="Backend response plan" className="mx-4 mt-3 border border-surface-container-highest bg-surface-container p-3 font-mono text-[10px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold uppercase tracking-wider text-primary">Backend zone assignments · synthetic, not live dispatch</h2>
          <span className="text-on-surface-variant">POST /api/tn/plan</span>
        </div>
        {planError && <p role="alert" className="mt-2 text-error">{planError}</p>}
        {assignments.length > 0 ? (
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {assignments.map((assignment) => (
              <article key={assignment.zoneId} className="border border-surface-container-highest bg-surface-container-lowest p-2">
                <div className="flex items-center justify-between gap-2 text-on-surface"><strong>{assignment.zone}</strong><span className="text-primary">{assignment.priority} · {assignment.riskScore}/100</span></div>
                <p className="mt-1 text-on-surface-variant">{assignment.route} · ETA {assignment.etaMinutes} min · {assignment.assignedTeams} team assigned</p>
                <p className="mt-1 text-on-surface-variant">{assignment.rationale}</p>
              </article>
            ))}
          </div>
        ) : <p className="mt-2 text-on-surface-variant">Generate a plan to load deterministic zone-level recommendations from the backend.</p>}
      </section>

      <div className="p-4 grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Rescue Units Roster (2 cols) */}
        <div className="xl:col-span-2 bg-surface-container border border-surface-container-highest flex flex-col">
          <div className="p-2.5 bg-surface-container-low border-b border-surface-container-highest flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-on-surface font-bold">
              Illustrative response units ({units.length} sample records)
            </span>
            <div className="flex gap-1 font-mono text-[10px]">
              {(['ALL', 'Dispatched', 'Standby'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setUnitFilter(f)}
                  className={`px-2 py-0.5 border uppercase cursor-pointer ${
                    unitFilter === f
                      ? 'bg-surface-container-highest border-primary text-primary font-bold'
                      : 'bg-surface-container border-surface-container-highest text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-[11px]">
              <thead>
                <tr className="border-b border-surface-container-highest bg-surface-container-lowest text-[10px] text-on-surface-variant uppercase">
                  <th className="py-2 px-3">Callsign</th>
                  <th className="py-2 px-3">Agency</th>
                  <th className="py-2 px-3">Assigned Sector</th>
                  <th className="py-2 px-3 text-right">Pax / Boats</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUnits.map((u) => {
                  const statusColor =
                    u.status === 'On Site'
                      ? 'text-secondary'
                      : u.status === 'Dispatched' || u.status === 'En Route'
                      ? 'text-primary'
                      : 'text-on-surface-variant';
                  return (
                    <tr
                      key={u.id}
                      className="border-b border-surface-container-highest hover:bg-surface-container-high/50"
                    >
                      <td className="py-2 px-3 font-bold text-on-surface">{u.callsign}</td>
                      <td className="py-2 px-3 text-on-surface-variant">{u.agency}</td>
                      <td className="py-2 px-3 text-on-surface">
                        <div>{u.sector}</div>
                        {u.assignedTarget && (
                          <div className="text-[9.5px] text-on-surface-variant">
                            Target: {u.assignedTarget}
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-3 text-right text-on-surface">
                        {u.personnel} / {u.boats}
                      </td>
                      <td className={`py-2 px-3 font-bold uppercase ${statusColor}`}>
                        {u.status}
                        {u.etaMinutes > 0 ? ` (${u.etaMinutes}m)` : ''}
                      </td>
                      <td className="py-2 px-3 text-right">
                        {u.status === 'Standby' ? (
                          <button
                            type="button"
                            onClick={() => onQuickDispatchStandby(u.id)}
                            className="px-2 py-0.5 bg-primary text-on-primary text-[10px] font-bold uppercase hover:bg-primary-fixed-dim cursor-pointer"
                          >
                            Simulate
                          </button>
                        ) : (
                          <span className="text-[10px] text-on-surface-variant">Active</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Shelters & Road Directives */}
        <div className="space-y-4">
          <div className="bg-surface-container border border-surface-container-highest">
            <div className="p-2.5 bg-surface-container-low border-b border-surface-container-highest flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-on-surface font-bold">
                Operational Shelters &amp; Clinics
              </span>
              <span className="font-mono text-[10px] text-secondary">{shelters.length} sample locations</span>
            </div>
            <div className="p-2.5 space-y-2">
              {shelters.map((sh) => {
                const pct = Math.round((sh.occupied / sh.capacity) * 100);
                return (
                  <div
                    key={sh.id}
                    className="p-2 bg-surface-container-lowest border border-surface-container-highest font-mono text-[10px] space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-on-surface">{sh.name}</span>
                      <span
                        className={
                          sh.status === 'Near Capacity'
                            ? 'text-primary font-bold'
                            : 'text-secondary font-bold'
                        }
                      >
                        {pct}% Full
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-container-highest">
                      <div
                        className={sh.status === 'Near Capacity' ? 'h-1.5 bg-primary' : 'h-1.5 bg-secondary'}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-on-surface-variant text-[9.5px]">
                      <span>
                        {sh.occupied} / {sh.capacity} evacuees
                      </span>
                      <span>{sh.powerBackup}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-surface-container border border-surface-container-highest p-2.5 font-mono text-[10px] space-y-2">
            <div className="text-primary font-bold uppercase border-b border-surface-container-highest pb-1.5">
              Highway &amp; Corridor Directives
            </div>
            <div className="p-2 bg-surface-container-lowest border border-error/50 space-y-0.5">
              <div className="text-error font-bold">NH-32 / ECR KM 42.4 — CLOSED</div>
              <div className="text-on-surface-variant">
                410m flood breach near Gadilam bridge (1.8m depth). Wheeled ambulances prohibited; boat extraction only.
              </div>
            </div>
            <div className="p-2 bg-surface-container-lowest border border-secondary/50 space-y-0.5">
              <div className="text-secondary font-bold">NORTHERN SPUR CORRIDOR — OPEN</div>
              <div className="text-on-surface-variant">
                Passable for heavy trucks &amp; 108 medical buses linking Cuddalore Govt Hospital &amp; NH-32 staging.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
