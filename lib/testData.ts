import { TornadoAlert, TornadoReport } from '@/types';

const FUTURE = '2099-12-31T23:59:00Z';
const ONSET  = '2099-12-31T20:00:00Z';

export const TEST_ALERTS: TornadoAlert[] = [
  {
    id: 'test-emergency-dallas',
    event: 'Tornado Emergency',
    headline: 'TORNADO EMERGENCY for Irving / Dallas — CONFIRMED LARGE AND EXTREMELY DANGEROUS TORNADO',
    description:
      'A TORNADO EMERGENCY is in effect. A large, violent EF4 tornado has been confirmed on the ground near Irving moving northeast at 35 mph. This is an EXTREMELY DANGEROUS AND LIFE-THREATENING situation. TAKE COVER NOW.',
    severity: 'Extreme',
    urgency: 'Immediate',
    onset: ONSET,
    expires: FUTURE,
    areaDesc: 'Dallas County TX; Tarrant County TX',
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-97.5, 32.6],
        [-96.6, 32.6],
        [-96.5, 33.15],
        [-97.45, 33.15],
        [-97.5, 32.6],
      ]],
    },
    center: [32.88, -97.0],
    efScale: 'EF4',
    tornadoDetection: 'RADAR CONFIRMED',
    damageThreat: 'CATASTROPHIC',
    tornadoWidth: '1 MILE',
  },
  {
    id: 'test-warning-waco',
    event: 'Tornado Warning',
    headline: 'Tornado Warning issued for McLennan County until midnight',
    description:
      'A radar-indicated tornado is near Waco, moving east-northeast at 25 mph. Locations in the path include Waco, Hewitt, and Woodway. Move to an interior room on the lowest floor of a sturdy building.',
    severity: 'Extreme',
    urgency: 'Immediate',
    onset: ONSET,
    expires: FUTURE,
    areaDesc: 'McLennan County TX',
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-97.5, 31.3],
        [-96.8, 31.3],
        [-96.7, 31.8],
        [-97.4, 31.8],
        [-97.5, 31.3],
      ]],
    },
    center: [31.55, -97.1],
    efScale: 'EF2',
    tornadoDetection: 'RADAR INDICATED',
    damageThreat: 'SIGNIFICANT',
    tornadoWidth: '400 YARDS',
  },
  {
    id: 'test-warning-amarillo',
    event: 'Tornado Warning',
    headline: 'Tornado Warning issued for Potter County — tornado near Amarillo',
    description:
      'A tornado has been spotted near Amarillo, moving southeast at 20 mph. Take shelter immediately in a sturdy structure away from windows.',
    severity: 'Extreme',
    urgency: 'Immediate',
    onset: ONSET,
    expires: FUTURE,
    areaDesc: 'Potter County TX; Randall County TX',
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-102.2, 35.0],
        [-101.3, 35.0],
        [-101.2, 35.5],
        [-102.1, 35.5],
        [-102.2, 35.0],
      ]],
    },
    center: [35.25, -101.7],
    efScale: 'EF1',
    tornadoDetection: 'SPOTTER CONFIRMED',
    damageThreat: 'CONSIDERABLE',
    tornadoWidth: '150 YARDS',
  },
  {
    id: 'test-watch-north-texas',
    event: 'Tornado Watch',
    headline: 'Tornado Watch in effect until midnight for portions of North and West Texas',
    description:
      'TORNADO WATCH — Tornadoes, some strong, are possible. Persons in these areas should be on the lookout for threatening weather conditions and listen for later statements and possible warnings.',
    severity: 'Severe',
    urgency: 'Future',
    onset: ONSET,
    expires: FUTURE,
    areaDesc: 'Lubbock TX; Midland TX; Abilene TX; San Angelo TX',
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-103.0, 31.5],
        [-98.5, 31.5],
        [-98.5, 34.5],
        [-103.0, 34.5],
        [-103.0, 31.5],
      ]],
    },
    center: [33.0, -100.75],
    efScale: undefined,
    tornadoDetection: undefined,
    damageThreat: undefined,
    tornadoWidth: undefined,
  },
];

export const TEST_REPORTS: TornadoReport[] = [
  {
    id: 'test-report-1',
    time: '2000',
    efScale: 'EF3',
    injuries: 12,
    fatalities: 2,
    location: '4 SE Irving',
    county: 'Dallas',
    state: 'TX',
    lat: 32.78,
    lon: -96.98,
    comments: 'TEST DATA — Large violent tornado causing significant structural damage.',
  },
  {
    id: 'test-report-2',
    time: '1930',
    efScale: 'EF1',
    injuries: 3,
    fatalities: 0,
    location: '2 N Waco',
    county: 'McLennan',
    state: 'TX',
    lat: 31.60,
    lon: -97.12,
    comments: 'TEST DATA — Brief tornado touchdown, tree and fence damage reported.',
  },
];
