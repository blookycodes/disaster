import { BuildingRecord, ShelterRecord } from '../data/disasterData';
import { buildCsv, buildGeoJson } from '@/lib/tn-service';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadGeoJsonReport(
  _buildings?: BuildingRecord[],
  _shelters?: ShelterRecord[],
  _incidentName?: string
) {
  triggerDownload('tamil-nadu-assessment.geojson', buildGeoJson(), 'application/geo+json');
}

export function downloadCsvSummary(_buildings?: BuildingRecord[]) {
  triggerDownload('tamil-nadu-assessment.csv', buildCsv(), 'text/csv;charset=utf-8');
}

export function downloadMapSnapshotJson(payload: Record<string, unknown>) {
  triggerDownload(
    'skysave_map_snapshot_state.json',
    JSON.stringify(
      {
        capturedAt: new Date().toISOString(),
        solution: 'SkySave',
        operation: 'Tamil Nadu Coastal Flood & Infrastructure Assessment',
        ...payload,
      },
      null,
      2
    ),
    'application/json'
  );
}
