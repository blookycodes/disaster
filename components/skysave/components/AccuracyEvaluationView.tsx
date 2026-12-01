import React from 'react';
import { BuildingRecord, CONFUSION_MATRIX } from '../data/disasterData';
import type { OverviewPayload } from '../api';

interface AccuracyEvaluationViewProps {
  buildings: BuildingRecord[];
  metrics: OverviewPayload['metrics'] | null;
  onVerifyBuilding: (id: string) => void;
  onInspectOnMap: (id: string) => void;
}

export const AccuracyEvaluationView: React.FC<AccuracyEvaluationViewProps> = ({
  buildings,
  metrics,
  onVerifyBuilding,
  onInspectOnMap,
}) => {
  const verifiedCount = buildings.filter((b) => b.verified).length;
  const meanError = metrics ? metrics.positionalMeanErrorM.toFixed(1) : '—';

  return (
    <div className="flex flex-col w-full h-[calc(100vh-5.5rem)] overflow-y-auto tactical-scroll bg-surface-container-lowest">
      <div className="flex flex-wrap items-center justify-between px-4 py-2 bg-surface-container-lowest border-b border-surface-container-highest shrink-0 gap-2">
        <div className="flex items-center gap-3 font-mono text-[10px]">
          <span className="text-primary font-bold uppercase">
            Synthetic evaluation reference
          </span>
          <span className="text-surface-container-highest">|</span>
          <span className="text-secondary font-semibold">
            Backend snapshot · no model evaluation has run
          </span>
        </div>
        <div className="font-mono text-[10px] text-on-surface-variant">
          Local sample flags (not persisted): {verifiedCount} / {buildings.length}
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Synthetic API metrics, not a model evaluation run. */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono">
          <div className="p-3 bg-surface-container border border-surface-container-highest">
            <div className="text-[10px] text-on-surface-variant uppercase">Reference mean location error</div>
            <div className="text-[22px] font-bold text-primary mt-1">{meanError} m</div>
            <div className="text-[10px] text-secondary mt-0.5">Synthetic API reference · target {metrics?.targetErrorM ?? '—'} m</div>
          </div>
          <div className="p-3 bg-surface-container border border-surface-container-highest">
            <div className="text-[10px] text-on-surface-variant uppercase">Detection precision</div>
            <div className="text-[22px] font-bold text-on-surface mt-1">{metrics ? `${Math.round(metrics.detectionPrecision * 100)}%` : '—'}</div>
            <div className="text-[10px] text-on-surface-variant mt-0.5">Static synthetic reference</div>
          </div>
          <div className="p-3 bg-surface-container border border-surface-container-highest">
            <div className="text-[10px] text-on-surface-variant uppercase">Detection recall</div>
            <div className="text-[22px] font-bold text-secondary mt-1">{metrics ? `${Math.round(metrics.detectionRecall * 100)}%` : '—'}</div>
            <div className="text-[10px] text-on-surface-variant mt-0.5">Static synthetic reference</div>
          </div>
          <div className="p-3 bg-surface-container border border-surface-container-highest">
            <div className="text-[10px] text-on-surface-variant uppercase">Damage F1</div>
            <div className="text-[22px] font-bold text-on-surface mt-1">{metrics ? `${Math.round(metrics.damageF1 * 100)}%` : '—'}</div>
            <div className="text-[10px] text-primary mt-0.5">Not evaluated on uploaded imagery</div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* Confusion Matrix */}
          <div className="bg-surface-container border border-surface-container-highest">
            <div className="p-2.5 bg-surface-container-low border-b border-surface-container-highest flex items-center justify-between font-mono text-[10px]">
              <span className="uppercase tracking-wider text-on-surface font-bold">
                Illustrative confusion matrix · local fixture only
              </span>
              <span className="text-on-surface-variant">Static sample values · not backend output</span>
            </div>
            <div className="p-3 overflow-x-auto">
              <table className="w-full text-center font-mono text-[11px] border-collapse">
                <thead>
                  <tr className="border-b border-surface-container-highest text-[10px] text-on-surface-variant uppercase">
                    <th className="py-2 px-2 text-left">Actual \ Pred</th>
                    <th className="py-2 px-2">Destroyed</th>
                    <th className="py-2 px-2">Severe</th>
                    <th className="py-2 px-2">Minor</th>
                    <th className="py-2 px-2">Intact</th>
                  </tr>
                </thead>
                <tbody>
                  {CONFUSION_MATRIX.map((row) => (
                    <tr key={row.actual} className="border-b border-surface-container-highest">
                      <td className="py-2.5 px-2 text-left font-bold text-on-surface">
                        {row.actual}
                      </td>
                      <td
                        className={`py-2.5 px-2 ${
                          row.actual === 'Destroyed'
                            ? 'bg-primary-container/25 text-primary font-bold'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        {row.predDestroyed}
                      </td>
                      <td
                        className={`py-2.5 px-2 ${
                          row.actual === 'Severe'
                            ? 'bg-primary-container/25 text-primary font-bold'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        {row.predSevere}
                      </td>
                      <td
                        className={`py-2.5 px-2 ${
                          row.actual === 'Minor'
                            ? 'bg-primary-container/25 text-primary font-bold'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        {row.predMinor}
                      </td>
                      <td
                        className={`py-2.5 px-2 ${
                          row.actual === 'Intact'
                            ? 'bg-secondary-container/25 text-secondary font-bold'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        {row.predIntact}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Ground Truth Verification Log */}
          <div className="bg-surface-container border border-surface-container-highest">
            <div className="p-2.5 bg-surface-container-low border-b border-surface-container-highest flex items-center justify-between font-mono text-[10px]">
              <span className="uppercase tracking-wider text-on-surface font-bold">
                Local sample review flags
              </span>
              <span className="text-secondary">{verifiedCount} locally flagged</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-[10.5px] border-collapse">
                <thead>
                  <tr className="border-b border-surface-container-highest bg-surface-container-lowest text-[9.5px] text-on-surface-variant uppercase">
                    <th className="py-2 px-3">ID</th>
                    <th className="py-2 px-3">Class</th>
                    <th className="py-2 px-3 text-right">Reference error (m)</th>
                    <th className="py-2 px-3 text-right">Sample confidence</th>
                    <th className="py-2 px-3 text-right">Audit</th>
                  </tr>
                </thead>
                <tbody>
                  {buildings.map((b) => (
                    <tr
                      key={b.id}
                      className="border-b border-surface-container-highest hover:bg-surface-container-high/40"
                    >
                      <td className="py-2 px-3">
                        <button
                          type="button"
                          onClick={() => onInspectOnMap(b.id)}
                          className="text-primary font-bold hover:underline cursor-pointer"
                        >
                          {b.id}
                        </button>
                      </td>
                      <td className="py-2 px-3 text-on-surface">{b.statusLabel}</td>
                      <td className="py-2 px-3 text-right text-secondary">
                        ±{b.accuracyMeters.toFixed(1)}m
                      </td>
                      <td className="py-2 px-3 text-right text-on-surface">{b.confidence}%</td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => onVerifyBuilding(b.id)}
                          className={`px-2 py-0.5 border text-[9.5px] uppercase font-bold cursor-pointer ${
                            b.verified
                              ? 'bg-secondary-container/25 border-secondary text-secondary'
                              : 'bg-surface-container-lowest border-surface-container-highest text-on-surface-variant hover:text-on-surface'
                          }`}
                        >
                          {b.verified ? 'Sample flagged' : 'Flag sample'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
