import { NextResponse } from 'next/server';
import { TornadoAlert } from '@/types';
import {
  parseEFScale,
  parseTornadoWidth,
  centroidFromGeometry,
} from '@/lib/helpers';

const EVENTS = [
  'Tornado%20Warning',
  'Tornado%20Watch',
  'Tornado%20Emergency',
];

export const revalidate = 60; // cache 60 seconds

export async function GET() {
  try {
    const responses = await Promise.allSettled(
      EVENTS.map((event) =>
        fetch(`https://api.weather.gov/alerts/active?event=${event}`, {
          headers: { Accept: 'application/geo+json', 'User-Agent': 'TornadoTracker/1.0' },
          next: { revalidate: 60 },
        })
      )
    );

    const alerts: TornadoAlert[] = [];

    for (const res of responses) {
      if (res.status !== 'fulfilled' || !res.value.ok) continue;
      const data = await res.value.json();

      for (const feature of data.features ?? []) {
        const p = feature.properties;
        const geometry = feature.geometry ?? null;
        const description = p.description ?? '';
        const headline = p.headline ?? '';

        const alert: TornadoAlert = {
          id: feature.id ?? p.id,
          event: p.event,
          headline,
          description,
          severity: p.severity ?? '',
          urgency: p.urgency ?? '',
          onset: p.onset ?? p.sent ?? '',
          expires: p.expires ?? '',
          areaDesc: p.areaDesc ?? '',
          geometry,
          center: centroidFromGeometry(geometry),
          efScale: parseEFScale(headline) ?? parseEFScale(description),
          tornadoDetection: p.parameters?.tornadoDetection?.[0],
          damageThreat: p.parameters?.tornadoDamageThreat?.[0],
          tornadoWidth: parseTornadoWidth(description),
        };

        alerts.push(alert);
      }
    }

    // Sort: Emergency first, then Warning, then Watch
    alerts.sort((a, b) => {
      const priority = (e: string) =>
        e.includes('Emergency') ? 0 : e.includes('Warning') ? 1 : 2;
      return priority(a.event) - priority(b.event);
    });

    return NextResponse.json({ alerts, fetchedAt: new Date().toISOString() });
  } catch (err) {
    console.error('Failed to fetch NOAA alerts:', err);
    return NextResponse.json({ alerts: [], fetchedAt: new Date().toISOString() });
  }
}
