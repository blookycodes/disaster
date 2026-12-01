import { BuildingRecord, ShelterRecord } from '../data/disasterData';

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

function triggerEndpointDownload(path: string) {
  const link = document.createElement('a');
  link.href = path;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function downloadGeoJsonReport(
  _buildings?: BuildingRecord[],
  _shelters?: ShelterRecord[],
  _incidentName?: string
) {
  triggerEndpointDownload('/api/tn/export.geojson');
}

export function downloadCsvSummary(_buildings?: BuildingRecord[]) {
  triggerEndpointDownload('/api/tn/export.csv');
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
