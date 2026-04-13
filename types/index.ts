export interface TornadoAlert {
  id: string;
  event: 'Tornado Warning' | 'Tornado Watch' | 'Tornado Emergency';
  headline: string;
  description: string;
  severity: string;
  urgency: string;
  onset: string;
  expires: string;
  areaDesc: string;
  geometry: GeoJsonGeometry | null;
  center: [number, number] | null;
  efScale?: string;
  tornadoDetection?: string;
  damageThreat?: string;
  tornadoWidth?: string;
}

export interface TornadoReport {
  id: string;
  time: string;
  efScale: string;
  injuries: number;
  fatalities: number;
  location: string;
  county: string;
  state: string;
  lat: number;
  lon: number;
  comments: string;
}

export interface GeoJsonGeometry {
  type: string;
  coordinates: number[][] | number[][][] | number[][][][];
}

export interface AlertsResponse {
  alerts: TornadoAlert[];
  fetchedAt: string;
}

export interface ReportsResponse {
  reports: TornadoReport[];
  fetchedAt: string;
}
