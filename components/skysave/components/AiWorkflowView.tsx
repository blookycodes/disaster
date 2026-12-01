import React, { useState } from 'react';
import { AgentPipelineStage } from '../data/disasterData';
import { AnalysisPayload, requestJson } from '../api';

interface AiWorkflowViewProps {
  stages: AgentPipelineStage[];
  onNotify: (msg: string) => void;
  onOpenMap: () => void;
}

export const AiWorkflowView: React.FC<AiWorkflowViewProps> = ({ stages, onNotify, onOpenMap }) => {
  const [selectedId, setSelectedId] = useState<string>('');
  const [runningAll, setRunningAll] = useState<boolean>(false);
  const [eventFrequencyHz, setEventFrequencyHz] = useState('2.5');
  const [analysis, setAnalysis] = useState<AnalysisPayload | null>(null);
  const [analysisError, setAnalysisError] = useState('');

  const selectedStage = stages.find((stage) => stage.id === selectedId) ?? stages[0] ?? {
    id: 'agent-trace-pending',
    step: 0,
    name: 'Backend agent trace unavailable',
    model: 'No model inference',
    inputSource: '/api/tn/agents',
    outputSummary: 'No backend trace has been returned yet.',
    confidence: 0,
    status: 'Queued' as const,
    metrics: [],
  };

  const handleRerunPipeline = async () => {
    if (runningAll) return;
    setRunningAll(true);
    setAnalysisError('');
    try {
      const result = await requestJson<AnalysisPayload>('/api/tn/analyse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventFrequencyHz }),
      });
      setAnalysis(result);
      onNotify(`Synthetic backend analysis completed for ${result.summary.zonesAssessed} zones.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Backend analysis failed.';
      setAnalysisError(message);
    } finally {
      setRunningAll(false);
    }
  };

  return (
    <div className="flex flex-col w-full h-[calc(100vh-5.5rem)] overflow-y-auto tactical-scroll bg-surface-container-lowest">
      {/* Top Strip */}
      <div className="flex flex-wrap items-center justify-between px-4 py-2 bg-surface-container-lowest border-b border-surface-container-highest shrink-0 gap-2">
        <div className="flex items-center gap-3 font-mono text-[10px]">
          <span className="text-primary font-bold uppercase">
            SkySave deterministic backend analysis
          </span>
          <span className="text-surface-container-highest">|</span>
          <span className="text-secondary">Synthetic rules · no imagery/model inference</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="analysis-frequency" className="font-mono text-[10px] text-on-surface-variant">Event frequency (Hz)</label>
          <input id="analysis-frequency" type="number" min="0.01" max="100" step="0.1" value={eventFrequencyHz} onChange={(event) => setEventFrequencyHz(event.target.value)} className="w-20 border border-surface-container-highest bg-surface-container px-2 py-1 font-mono text-xs text-on-surface" />
          <button
            type="button"
            onClick={handleRerunPipeline}
            disabled={runningAll}
            className="px-3 py-1 bg-primary-container text-on-primary-container font-mono text-[10px] font-bold uppercase hover:bg-primary disabled:opacity-60 cursor-pointer"
          >
            {runningAll ? 'Running analysis…' : 'Run backend analysis'}
          </button>
          <button
            type="button"
            onClick={onOpenMap}
            className="px-3 py-1 bg-surface-container border border-surface-container-highest hover:border-secondary text-on-surface font-mono text-[10px] uppercase cursor-pointer"
          >
            Inspect Layers on Map
          </button>
        </div>
      </div>

      {(analysisError || analysis) && (
        <section aria-live="polite" className="mx-4 mt-3 border border-surface-container-highest bg-surface-container p-3 font-mono text-[10px]">
          {analysisError ? <p role="alert" className="text-error">{analysisError}</p> : analysis && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-primary font-bold uppercase">
                <span>Analysis result · {analysis.eventFrequencyHz} Hz · synthetic</span>
                <span>{analysis.summary.zonesAssessed} zones assessed</span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <span>People exposed: <b>{analysis.summary.peopleExposed.toLocaleString()}</b></span>
                <span>Buildings affected: <b>{analysis.summary.buildingsAffected.toLocaleString()}</b></span>
                <span>Highest-impact zone: <b>{analysis.summary.highestImpactZoneId ?? '—'}</b></span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">{analysis.zones.slice(0, 4).map((zone) => <span key={zone.zoneId} className="border border-surface-container-highest px-2 py-1 text-on-surface">{zone.name}: {zone.impactLevel} · {zone.impactScore}/100</span>)}</div>
              <p className="mt-2 text-on-surface-variant">{analysis.method}</p>
            </>
          )}
        </section>
      )}

      <div className="p-4 grid grid-cols-1 xl:grid-cols-3 gap-4 flex-1">
        {/* Pipeline Stage Cards */}
        <div className="xl:col-span-2 space-y-2.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-on-surface-variant font-bold">
            Backend agent trace · synthetic demonstration steps
          </div>
          {stages.map((stage) => {
            const active = stage.id === selectedStage.id;
            const statusColor =
              stage.status === 'Completed'
                ? 'text-secondary border-secondary/40 bg-secondary-container/15'
                : stage.status === 'Running'
                ? 'text-primary border-primary bg-primary-container/20'
                : 'text-on-surface-variant border-surface-container-highest bg-surface-container';

            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setSelectedId(stage.id)}
                className={`w-full text-left p-3 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-surface-container-high border-primary'
                    : 'bg-surface-container border-surface-container-highest hover:border-outline'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 bg-surface-container-lowest border border-surface-container-highest font-mono text-[11px] font-bold text-primary flex items-center justify-center">
                      0{stage.step}
                    </span>
                    <div>
                      <div className="text-[13px] font-semibold text-on-surface">{stage.name}</div>
                      <div className="font-mono text-[10px] text-on-surface-variant">
                        Model: {stage.model}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[10px]">
                    <span className="text-on-surface-variant">{stage.latencyMs == null ? 'Not measured' : `${stage.latencyMs} ms`}</span>
                    <span className={`px-2 py-0.5 border font-bold uppercase ${statusColor}`}>
                      {stage.status}
                    </span>
                  </div>
                </div>

                <p className="text-[12px] text-on-surface-variant mb-2.5">{stage.outputSummary}</p>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-surface-container-highest font-mono text-[10px]">
                  {stage.metrics.map((m) => (
                    <div key={m.label} className="bg-surface-container-lowest p-1.5 border border-surface-container-highest">
                      <div className="text-on-surface-variant text-[9px] uppercase">{m.label}</div>
                      <div className="text-on-surface font-bold text-[12px]">{m.value}</div>
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Agent Inspector */}
        <div className="bg-surface-container border border-surface-container-highest p-3 flex flex-col justify-between h-fit">
          <div className="space-y-3">
            <div className="pb-2 border-b border-surface-container-highest flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-primary font-bold">
                Agent Stage Inspector
              </span>
              <span className="font-mono text-[10px] text-secondary">
                {selectedStage.confidence > 0 ? `${selectedStage.confidence}% synthetic confidence` : 'No confidence available'}
              </span>
            </div>

            <div>
              <div className="text-[15px] font-semibold text-on-surface mb-1">
                {selectedStage.name}
              </div>
              <div className="font-mono text-[10px] text-on-surface-variant">
                Engine: {selectedStage.model}
              </div>
            </div>

            <div className="p-2 bg-surface-container-lowest border border-surface-container-highest font-mono text-[10px] space-y-1">
              <div className="text-on-surface-variant uppercase">Primary Input Tensor</div>
              <div className="text-on-surface">{selectedStage.inputSource}</div>
            </div>

            <div className="p-2 bg-surface-container-lowest border border-surface-container-highest font-mono text-[10px] space-y-1">
              <div className="text-on-surface-variant uppercase">Structured Output Artifact</div>
              <div className="text-secondary">{selectedStage.outputSummary}</div>
            </div>

            <div className="p-2 bg-surface-container-lowest border border-surface-container-highest font-mono text-[10px] space-y-1.5">
              <div className="text-on-surface-variant uppercase">Execution provenance</div>
              <div className="flex justify-between gap-2">
                <span className="text-on-surface-variant">Data source:</span>
                <span className="text-on-surface">Deterministic synthetic API</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-on-surface-variant">Model inference:</span>
                <span className="text-on-surface">Not performed</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-on-surface-variant">Measured latency:</span>
                <span className="text-on-surface">Not available</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenMap}
            className="mt-4 w-full py-2 bg-primary-container text-on-primary-container font-mono text-[10px] font-bold uppercase hover:bg-primary cursor-pointer"
          >
            View Output Layer on Map
          </button>
        </div>
      </div>
    </div>
  );
};
