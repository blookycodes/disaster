import React, { useRef, useState } from 'react';
import { downloadCsvSummary, downloadGeoJsonReport } from '../utils/exportReports';

interface UploadDataViewProps {
  incidentTitle: string;
  onChangeIncident: (title: string) => void;
  onNotify: (msg: string) => void;
  onOpenMap: () => void;
}

interface ParsedFileInfo {
  name: string;
  sizeKb: string;
  type: string;
  recordSummary: string;
}

const PRESET_DATASETS = [
  {
    id: 'tamil-nadu-synthetic',
    title: 'Coastal Flood Watch',
    location: 'Tamil Nadu, India · backend demonstration scenario',
    sensor: 'Synthetic values only · no uploaded imagery or telemetry is processed',
    area: '18.6 km² reference',
  },
];

export const UploadDataView: React.FC<UploadDataViewProps> = ({
  incidentTitle,
  onChangeIncident,
  onNotify,
  onOpenMap,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<ParsedFileInfo[]>([]);
  const [uploadError, setUploadError] = useState('');

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError('');
    const newEntries: ParsedFileInfo[] = [];
    const issues: string[] = [];
    const maxFileBytes = 5 * 1024 * 1024;

    for (const file of Array.from(files)) {
      const extension = file.name.toLowerCase().split('.').pop();
      if (file.size > maxFileBytes) {
        issues.push(`${file.name} exceeds the 5 MB local-preview limit.`);
        continue;
      }
      if (!extension || !['geojson', 'json', 'csv'].includes(extension)) {
        issues.push(`${file.name} is unsupported. Choose GeoJSON, JSON, or CSV.`);
        continue;
      }

      try {
        const text = await file.text();
        if (!text.trim()) throw new Error('The file is empty.');
        let summary = 'Valid JSON parsed in this browser';
        if (extension === 'geojson') {
          const parsed = JSON.parse(text);
          if (parsed?.type !== 'FeatureCollection' || !Array.isArray(parsed.features)) {
            throw new Error('GeoJSON must be a FeatureCollection with a features array.');
          }
          summary = `Parsed ${parsed.features.length} GeoJSON feature(s) locally`;
        } else if (extension === 'json') {
          JSON.parse(text);
        } else {
          const lines = text.trim().split(/\r?\n/);
          if (lines.length < 1 || !lines[0].trim()) throw new Error('CSV needs a header row.');
          summary = `Parsed ${Math.max(0, lines.length - 1)} CSV row(s) locally`;
        }

        newEntries.push({
          name: file.name,
          sizeKb: `${Math.max(1, Math.round(file.size / 1024)).toLocaleString()} KB`,
          type: file.type || `${extension.toUpperCase()} file`,
          recordSummary: summary,
        });
      } catch (error) {
        issues.push(`${file.name}: ${error instanceof Error ? error.message : 'Could not parse file.'}`);
      }
    }

    if (newEntries.length > 0) {
      setUploadedFiles((previous) => [...newEntries, ...previous]);
      onNotify(`Previewed ${newEntries.length} file(s) locally. Files were not uploaded or analyzed by the backend.`);
    }
    setUploadError(issues.join(' '));
  };

  return (
    <div className="flex flex-col w-full h-[calc(100vh-5.5rem)] overflow-y-auto tactical-scroll bg-surface-container-lowest">
      <div className="flex flex-wrap items-center justify-between px-4 py-2 bg-surface-container-lowest border-b border-surface-container-highest shrink-0 gap-2">
        <div className="flex items-center gap-3 font-mono text-[10px]">
          <span className="text-primary font-bold uppercase">
            Local File Preview &amp; Backend Exports
          </span>
          <span className="text-surface-container-highest">|</span>
          <span className="text-secondary">Active Dataset: {incidentTitle}</span>
        </div>
        <button
          type="button"
          onClick={onOpenMap}
          className="px-3 py-1 bg-primary-container text-on-primary-container font-mono text-[10px] font-bold uppercase hover:bg-primary cursor-pointer"
        >
          Return to Incident Map
        </button>
      </div>

      <div className="p-4 grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Upload Zone & Active Manifest */}
        <div className="xl:col-span-2 space-y-4">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleFilesSelected(e.dataTransfer.files);
            }}
            className="p-6 bg-surface-container border border-dashed border-outline text-center space-y-3"
          >
            <span className="material-symbols-outlined text-[32px] text-primary">
              cloud_upload
            </span>
            <div>
              <div className="text-[14px] font-semibold text-on-surface">
                Preview GeoJSON, JSON, or CSV Files in This Browser
              </div>
              <div className="font-mono text-[10px] text-on-surface-variant mt-1">
                5 MB per file · Browser-only validation; this frontend does not upload or analyze files
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".geojson,.json,.csv"
              aria-label="Choose GeoJSON, JSON, or CSV files for local preview"
              onChange={(e) => void handleFilesSelected(e.target.files)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 bg-primary-container text-on-primary-container font-mono text-[10px] font-bold uppercase hover:bg-primary cursor-pointer"
            >
              Browse Local Mission Files
            </button>
          </div>

          <div className="bg-surface-container border border-surface-container-highest">
            <div className="p-2.5 bg-surface-container-low border-b border-surface-container-highest flex items-center justify-between font-mono text-[10px]">
              <span className="uppercase tracking-wider text-on-surface font-bold">
                Temporary browser previews · not uploaded
              </span>
              <span className="text-secondary">{uploadedFiles.length} files</span>
            </div>
            {uploadError && <p role="alert" className="border-b border-error/50 p-2 text-xs text-error">{uploadError}</p>}
            {uploadedFiles.length === 0 && <p className="p-3 font-mono text-[10px] text-on-surface-variant">No files selected. The backend currently accepts JSON analysis inputs only, not file uploads.</p>}
            <div className="divide-y divide-surface-container-highest font-mono text-[10.5px]">
              {uploadedFiles.map((f) => (
                <div
                  key={f.name}
                  className="p-3 flex flex-wrap items-center justify-between gap-2 hover:bg-surface-container-high/40"
                >
                  <div>
                    <div className="text-on-surface font-bold">{f.name}</div>
                    <div className="text-on-surface-variant text-[10px]">{f.recordSummary}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-secondary">{f.type}</div>
                    <div className="text-on-surface-variant text-[10px]">{f.sizeKb}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Scenario Presets & Exports */}
        <div className="space-y-4">
          <div className="bg-surface-container border border-surface-container-highest">
            <div className="p-2.5 bg-surface-container-low border-b border-surface-container-highest font-mono text-[10px] uppercase tracking-wider text-on-surface font-bold">
              Offline Demo Scenario Presets
            </div>
            <div className="p-2.5 space-y-2 font-mono text-[10px]">
              {PRESET_DATASETS.map((preset) => {
                const active = preset.title === incidentTitle;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onChangeIncident(preset.title);
                      onNotify(`Switched active incident context to ${preset.title}.`);
                    }}
                    className={`w-full text-left p-2.5 border cursor-pointer transition-colors ${
                      active
                        ? 'bg-surface-container-high border-primary'
                        : 'bg-surface-container-lowest border-surface-container-highest hover:border-outline'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-on-surface">{preset.title}</span>
                      <span className="text-primary">{preset.area}</span>
                    </div>
                    <div className="text-on-surface-variant">{preset.location}</div>
                    <div className="text-secondary text-[9.5px] mt-1">{preset.sensor}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-surface-container border border-surface-container-highest p-3 space-y-2 font-mono text-[10px]">
            <div className="uppercase tracking-wider text-on-surface font-bold border-b border-surface-container-highest pb-1.5">
              Export Tactical Deliverables
            </div>
            <button
              type="button"
              onClick={() => {
                downloadGeoJsonReport();
                onNotify('Downloading synthetic zone GeoJSON from the backend.');
              }}
              className="w-full py-2 bg-surface-container-lowest hover:bg-surface-container-high border border-surface-container-highest text-on-surface uppercase font-bold cursor-pointer"
            >
              Download backend zone GeoJSON
            </button>
            <button
              type="button"
              onClick={() => {
                downloadCsvSummary();
                onNotify('Downloading synthetic zone CSV from the backend.');
              }}
              className="w-full py-2 bg-surface-container-lowest hover:bg-surface-container-high border border-surface-container-highest text-on-surface uppercase font-bold cursor-pointer"
            >
              Download backend zone CSV
            </button>

          </div>
        </div>
      </div>
    </div>
  );
};
