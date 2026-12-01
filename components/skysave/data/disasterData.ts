export type NavTabId =
  | 'overview'
  | 'drone'
  | 'workflow'
  | 'evacuation'
  | 'accuracy'
  | 'upload';

export type DamageSeverity = 'destroyed' | 'severe' | 'minor' | 'intact';

export interface BuildingRecord {
  id: string;
  code: string;
  severity: DamageSeverity;
  statusLabel: string;
  confidence: number;
  coordinates: string;
  lat: number;
  lon: number;
  accuracyMeters: number;
  peopleAtRisk: number;
  buildingType: string;
  polygonPoints: string;
  center: { x: number; y: number };
  bbox: { x: number; y: number; width: number; height: number };
  verified: boolean;
  rescueDispatched: boolean;
  assignedUnit?: string;
}

export interface ShelterRecord {
  id: string;
  name: string;
  type: 'clinic' | 'shelter';
  coordinates: string;
  mapPos: { x: number; y: number };
  capacity: number;
  occupied: number;
  status: 'Operational' | 'Near Capacity';
  powerBackup: string;
  waterSupply: string;
}

export interface DetectionEvent {
  id: string;
  timestamp: string;
  category: string;
  severity: 'critical' | 'warning' | 'hazard' | 'info';
  message: string;
  targetBuildingId?: string;
  targetRoadId?: string;
}

export interface RescueUnit {
  id: string;
  callsign: string;
  agency: 'NDRF-Arakkonam' | 'TN-SDRF' | 'TNFRS' | 'Coast Guard' | 'TN-108 Med';
  personnel: number;
  boats: number;
  sector: string;
  status: 'Dispatched' | 'En Route' | 'On Site' | 'Standby';
  assignedTarget?: string;
  etaMinutes: number;
}

export interface AgentPipelineStage {
  id: string;
  step: number;
  name: string;
  model: string;
  inputSource: string;
  outputSummary: string;
  latencyMs?: number;
  confidence: number;
  status: 'Completed' | 'Running' | 'Queued';
  metrics: { label: string; value: string }[];
}

export interface DroneWaypoint {
  id: string;
  seq: number;
  label: string;
  coords: string;
  altitudeM: number;
  speedKmh: number;
  gimbalPitch: number;
  headingDeg: number;
  findings: string;
  timestamp: string;
}

export const SAT_POST_FLOOD_IMG = '/skysave/images/sat_post_flood.jpg';
export const SAT_PRE_FLOOD_IMG = '/skysave/images/sat_pre_flood.jpg';
export const UAV_DRONE_FEED_IMG = '/skysave/images/uav_drone_feed.jpg';

export const INITIAL_BUILDINGS: BuildingRecord[] = [
  {
    id: 'BLD-8821',
    code: '#8821',
    severity: 'destroyed',
    statusLabel: 'Destroyed / Collapsed',
    confidence: 94,
    coordinates: '11.7514° N, 79.7712° E',
    lat: 11.7514,
    lon: 79.7712,
    accuracyMeters: 3.8,
    peopleAtRisk: 14,
    buildingType: 'Residential (2-Storey)',
    polygonPoints: '550,380 625,385 615,445 540,440',
    center: { x: 582, y: 412 },
    bbox: { x: 535, y: 375, width: 95, height: 75 },
    verified: false,
    rescueDispatched: false,
  },
  {
    id: 'BLD-8820',
    code: '#8820',
    severity: 'severe',
    statusLabel: 'Severe Roof & Wall Damage',
    confidence: 91,
    coordinates: '11.7528° N, 79.7694° E',
    lat: 11.7528,
    lon: 79.7694,
    accuracyMeters: 4.1,
    peopleAtRisk: 9,
    buildingType: 'Mixed Commercial (2-Storey)',
    polygonPoints: '460,330 520,335 515,380 455,375',
    center: { x: 487, y: 355 },
    bbox: { x: 450, y: 325, width: 75, height: 60 },
    verified: true,
    rescueDispatched: true,
    assignedUnit: 'NDRF-TN04',
  },
  {
    id: 'BLD-8819',
    code: '#8819',
    severity: 'minor',
    statusLabel: 'Minor Flood Infiltration',
    confidence: 88,
    coordinates: '11.7524° N, 79.7675° E',
    lat: 11.7524,
    lon: 79.7675,
    accuracyMeters: 3.5,
    peopleAtRisk: 4,
    buildingType: 'Residential (1-Storey)',
    polygonPoints: '380,340 430,345 425,385 375,380',
    center: { x: 402, y: 362 },
    bbox: { x: 370, y: 335, width: 65, height: 55 },
    verified: true,
    rescueDispatched: false,
  },
  {
    id: 'BLD-8822',
    code: '#8822',
    severity: 'intact',
    statusLabel: 'Intact / Dry Plinth',
    confidence: 96,
    coordinates: '11.7506° N, 79.7661° E',
    lat: 11.7506,
    lon: 79.7661,
    accuracyMeters: 3.2,
    peopleAtRisk: 0,
    buildingType: 'Panchayat Hall (Reinforced)',
    polygonPoints: '320,410 365,415 360,455 315,450',
    center: { x: 340, y: 432 },
    bbox: { x: 310, y: 405, width: 60, height: 55 },
    verified: true,
    rescueDispatched: false,
  },
  {
    id: 'BLD-8823',
    code: '#8823',
    severity: 'destroyed',
    statusLabel: 'Destroyed / Submerged Ground',
    confidence: 92,
    coordinates: '11.7495° N, 79.7738° E',
    lat: 11.7495,
    lon: 79.7738,
    accuracyMeters: 4.0,
    peopleAtRisk: 18,
    buildingType: 'Devanampattinam Tenement Block',
    polygonPoints: '720,405 785,412 775,468 710,460',
    center: { x: 747, y: 436 },
    bbox: { x: 705, y: 400, width: 85, height: 73 },
    verified: false,
    rescueDispatched: false,
  },
  {
    id: 'BLD-8824',
    code: '#8824',
    severity: 'severe',
    statusLabel: 'Severe Structural Breach',
    confidence: 89,
    coordinates: '11.7539° N, 79.7726° E',
    lat: 11.7539,
    lon: 79.7726,
    accuracyMeters: 3.9,
    peopleAtRisk: 11,
    buildingType: 'Fisheries Cooperative Depot',
    polygonPoints: '650,315 705,322 698,365 643,358',
    center: { x: 674, y: 340 },
    bbox: { x: 638, y: 310, width: 72, height: 60 },
    verified: false,
    rescueDispatched: false,
  },
];

export const INITIAL_SHELTERS: ShelterRecord[] = [
  {
    id: 'SHL-01',
    name: 'Cuddalore Govt General Hospital',
    type: 'clinic',
    coordinates: '11.7562° N, 79.7618° E',
    mapPos: { x: 245, y: 175 },
    capacity: 240,
    occupied: 168,
    status: 'Operational',
    powerBackup: 'DG Set 84% Fuel',
    waterSupply: '4,200L Potable',
  },
  {
    id: 'SHL-02',
    name: 'St. Joseph Cyclone Relief Center',
    type: 'shelter',
    coordinates: '11.7574° N, 79.7684° E',
    mapPos: { x: 465, y: 135 },
    capacity: 600,
    occupied: 512,
    status: 'Near Capacity',
    powerBackup: 'Solar + Battery 92%',
    waterSupply: '9,800L Potable',
  },
  {
    id: 'SHL-03',
    name: 'NH-32 Northern Relief Staging',
    type: 'shelter',
    coordinates: '11.7591° N, 79.7580° E',
    mapPos: { x: 140, y: 115 },
    capacity: 450,
    occupied: 274,
    status: 'Operational',
    powerBackup: 'TNEB + DG Active',
    waterSupply: '7,500L Potable',
  },
  {
    id: 'SHL-04',
    name: 'Devanampattinam Medical Post',
    type: 'clinic',
    coordinates: '11.7478° N, 79.7642° E',
    mapPos: { x: 295, y: 475 },
    capacity: 150,
    occupied: 94,
    status: 'Operational',
    powerBackup: 'DG Set 71% Fuel',
    waterSupply: '3,100L Potable',
  },
];

export const INITIAL_DETECTIONS: DetectionEvent[] = [
  {
    id: 'DET-101',
    timestamp: '05:42:18',
    category: 'Destroyed Structure',
    severity: 'critical',
    message: 'Destroyed residential structure detected (#8821, Confidence: 94%)',
    targetBuildingId: 'BLD-8821',
  },
  {
    id: 'DET-102',
    timestamp: '05:42:17',
    category: 'Severe Damage',
    severity: 'warning',
    message: 'Severe structural damage on Silver Beach coastal road (#8820)',
    targetBuildingId: 'BLD-8820',
  },
  {
    id: 'DET-103',
    timestamp: '05:42:17',
    category: 'Road Impassable',
    severity: 'hazard',
    message: 'NH-32 / ECR Highway cut off by flood water (410m breach, 1.8m depth)',
    targetRoadId: 'NH32-BREACH',
  },
  {
    id: 'DET-104',
    timestamp: '05:42:16',
    category: 'Clinic Open',
    severity: 'info',
    message: 'Cuddalore Govt General Hospital verified accessible via northern spur',
  },
  {
    id: 'DET-105',
    timestamp: '05:41:59',
    category: 'Destroyed Structure',
    severity: 'critical',
    message: 'Devanampattinam Tenement (#8823) ground floor submerged (18 at risk)',
    targetBuildingId: 'BLD-8823',
  },
  {
    id: 'DET-106',
    timestamp: '05:41:44',
    category: 'Severe Damage',
    severity: 'warning',
    message: 'Fisheries Cooperative Depot (#8824) roof shear detected by UAV Alpha-1',
    targetBuildingId: 'BLD-8824',
  },
];

export const INITIAL_RESCUE_UNITS: RescueUnit[] = [
  { id: 'U-01', callsign: 'NDRF-TN01', agency: 'NDRF-Arakkonam', personnel: 18, boats: 3, sector: 'Sector 1 · Silver Beach', status: 'On Site', assignedTarget: 'BLD-8818 Cluster', etaMinutes: 0 },
  { id: 'U-02', callsign: 'TNFRS-CUD2', agency: 'TNFRS', personnel: 16, boats: 2, sector: 'Sector 2 · Devanampattinam', status: 'On Site', assignedTarget: 'Coastal Road Evacuation', etaMinutes: 0 },
  { id: 'U-03', callsign: 'NDRF-TN04', agency: 'NDRF-Arakkonam', personnel: 20, boats: 3, sector: 'Sector 3 · Cuddalore OT', status: 'On Site', assignedTarget: 'BLD-8820', etaMinutes: 0 },
  { id: 'U-04', callsign: 'SDRF-TN03', agency: 'TN-SDRF', personnel: 14, boats: 2, sector: 'Sector 4 · NH-32 Breach', status: 'Dispatched', assignedTarget: 'Highway Stranded Vehicles', etaMinutes: 6 },
  { id: 'U-05', callsign: 'SDRF-TN07', agency: 'TN-SDRF', personnel: 14, boats: 2, sector: 'Sector 5 · Gadilam Basin', status: 'En Route', assignedTarget: 'Low-lying Settlement Corridor', etaMinutes: 9 },
  { id: 'U-06', callsign: 'MED-108-A', agency: 'TN-108 Med', personnel: 10, boats: 1, sector: 'Sector 1 · Govt Hospital', status: 'On Site', assignedTarget: 'SHL-01 Triage Support', etaMinutes: 0 },
  { id: 'U-07', callsign: 'ICG-KAR-02', agency: 'Coast Guard', personnel: 12, boats: 2, sector: 'Sector 6 · Pichavaram Edge', status: 'On Site', assignedTarget: 'Fishermen Hamlet', etaMinutes: 0 },
  { id: 'U-08', callsign: 'NDRF-TN08', agency: 'NDRF-Arakkonam', personnel: 18, boats: 3, sector: 'Sector 3 · Cuddalore OT', status: 'Standby', etaMinutes: 4 },
  { id: 'U-09', callsign: 'SDRF-TN11', agency: 'TN-SDRF', personnel: 14, boats: 2, sector: 'Staging · NH-32 North', status: 'Standby', etaMinutes: 7 },
  { id: 'U-10', callsign: 'MED-108-B', agency: 'TN-108 Med', personnel: 8, boats: 1, sector: 'Staging · St. Joseph Center', status: 'Standby', etaMinutes: 5 },
  { id: 'U-11', callsign: 'TNFRS-ECR5', agency: 'TNFRS', personnel: 16, boats: 2, sector: 'Staging · Pondy-ECR Junction', status: 'Standby', etaMinutes: 11 },
];

export const INITIAL_AGENT_PIPELINE: AgentPipelineStage[] = [
  {
    id: 'agent-sar',
    step: 1,
    name: 'SAR Water Segmentation Agent',
    model: 'RISAT-2B Dual-Pol U-Net++',
    inputSource: 'EOS-04 C-Band SAR Pass #14 (Cuddalore–ECR 30cm)',
    outputSummary: 'Extracted 142.8 sq km flood extent polygon across 8 Tamil Nadu coastal sectors; suppressed urban radar layover.',
    latencyMs: 340,
    confidence: 96.2,
    status: 'Completed',
    metrics: [
      { label: 'Water IoU', value: '0.914' },
      { label: 'False Alarm Rate', value: '1.8%' },
      { label: 'Polygons Generated', value: '48' },
    ],
  },
  {
    id: 'agent-xbd',
    step: 2,
    name: 'xBD Structural Damage Classifier',
    model: 'Siam-Swin-xBD v2 (Pre/Post Siamese)',
    inputSource: 'Cartosat-3 Pre/Post Orthorectified Chips (TN Coast)',
    outputSummary: 'Classified 1,386 damaged structures (184 Destroyed, 412 Severe, 790 Minor) with footprint alignment.',
    latencyMs: 620,
    confidence: 94.0,
    status: 'Completed',
    metrics: [
      { label: 'Macro F1 Score', value: '0.887' },
      { label: 'Destroyed Recall', value: '94.3%' },
      { label: 'Structures Tagged', value: '1,386' },
    ],
  },
  {
    id: 'agent-road',
    step: 3,
    name: 'Road Obstruction & Depth Estimator',
    model: 'DEM-HydroGraph + Optical Debris Net',
    inputSource: 'TN Highways Vector Graph + SAR Mask + UAV Gimbal',
    outputSummary: 'Flagged 27 impassable road sections (14.2 km), isolating 410m NH-32 / ECR breach at 1.8m estimated surge depth.',
    latencyMs: 285,
    confidence: 92.6,
    status: 'Completed',
    metrics: [
      { label: 'Blocked Segments', value: '27' },
      { label: 'Depth RMSE', value: '0.19m' },
      { label: 'Graph Nodes', value: '2,410' },
    ],
  },
  {
    id: 'agent-evac',
    step: 4,
    name: 'Evacuation & Dispatch Optimizer',
    model: 'Multi-Agent VRP + TNSDMA Shelter Solver',
    inputSource: 'Census Density + 12 TN Shelters + 18 Rescue Teams',
    outputSummary: 'Computed cyan reroute vector bypassing NH-32 breach; prioritized 312 urgent rescue individuals across 8 zones.',
    latencyMs: 190,
    confidence: 95.1,
    status: 'Completed',
    metrics: [
      { label: 'Safe Corridors', value: '4 Active' },
      { label: 'Avg Dispatch ETA', value: '6.4 min' },
      { label: 'Shelter Load', value: '72.8%' },
    ],
  },
];

export const DRONE_WAYPOINTS: DroneWaypoint[] = [
  {
    id: 'WP-01',
    seq: 1,
    label: 'NH-32 Northern Staging',
    coords: '11.7585° N, 79.7591° E',
    altitudeM: 125,
    speedKmh: 52,
    gimbalPitch: -42,
    headingDeg: 138,
    findings: 'Staging highway intact; 2 NDRF Arakkonam convoys clearing junction',
    timestamp: '05:38:10 UTC',
  },
  {
    id: 'WP-02',
    seq: 2,
    label: 'NH-32 / ECR Flood Breach (410m)',
    coords: '11.7546° N, 79.7662° E',
    altitudeM: 120,
    speedKmh: 46,
    gimbalPitch: -45,
    headingDeg: 134,
    findings: '1.8m water over carriageway near Gadilam bridge; impassable to wheeled vehicles',
    timestamp: '05:40:04 UTC',
  },
  {
    id: 'WP-03',
    seq: 3,
    label: 'BLD-8821 Target Sector',
    coords: '11.7514° N, 79.7712° E',
    altitudeM: 120,
    speedKmh: 48,
    gimbalPitch: -45,
    headingDeg: 132,
    findings: 'Roof collapse confirmed; 14 residents flagged for boat extraction',
    timestamp: '05:42:18 UTC',
  },
  {
    id: 'WP-04',
    seq: 4,
    label: 'Devanampattinam Tenement (#8823)',
    coords: '11.7495° N, 79.7738° E',
    altitudeM: 115,
    speedKmh: 44,
    gimbalPitch: -48,
    headingDeg: 128,
    findings: 'Surge depth rising; Coast Guard Karaikal hovercraft requested',
    timestamp: '05:43:05 UTC',
  },
];

export const CONFUSION_MATRIX = [
  { actual: 'Destroyed', predDestroyed: 173, predSevere: 9, predMinor: 2, predIntact: 0 },
  { actual: 'Severe', predDestroyed: 14, predSevere: 374, predMinor: 21, predIntact: 3 },
  { actual: 'Minor', predDestroyed: 2, predSevere: 26, predMinor: 728, predIntact: 34 },
  { actual: 'Intact', predDestroyed: 0, predSevere: 4, predMinor: 31, predIntact: 1845 },
];
