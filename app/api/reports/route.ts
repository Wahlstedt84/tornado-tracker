import { NextResponse } from 'next/server';
import { TornadoReport } from '@/types';

export const revalidate = 300; // cache 5 minutes

function parseCSV(text: string): TornadoReport[] {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];

  const reports: TornadoReport[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // SPC CSV: Time,F_Scale,Injuries,Fatalities,Location,County,State,Lat,Lon,Comments
    const parts = line.split(',');
    if (parts.length < 9) continue;

    const lat = parseFloat(parts[7]);
    const lon = parseFloat(parts[8]);
    if (isNaN(lat) || isNaN(lon) || lat === 0) continue;

    reports.push({
      id: `report-${i}-${parts[7]}-${parts[8]}`,
      time: parts[0]?.trim() ?? '',
      efScale: (parts[1]?.trim() ?? 'UNK').replace(/^F(\d)$/, 'EF$1'),
      injuries: parseInt(parts[2] ?? '0', 10) || 0,
      fatalities: parseInt(parts[3] ?? '0', 10) || 0,
      location: parts[4]?.trim() ?? '',
      county: parts[5]?.trim() ?? '',
      state: parts[6]?.trim() ?? '',
      lat,
      lon,
      comments: parts.slice(9).join(',').trim(),
    });
  }

  return reports;
}

export async function GET() {
  try {
    // Try today first, fall back to yesterday
    const urls = [
      'https://www.spc.noaa.gov/climo/reports/today_torn.csv',
      'https://www.spc.noaa.gov/climo/reports/yesterday_torn.csv',
    ];

    let reports: TornadoReport[] = [];

    for (const url of urls) {
      try {
        const res = await fetch(url, {
          headers: { 'User-Agent': 'TornadoTracker/1.0' },
          next: { revalidate: 300 },
        });
        if (!res.ok) continue;
        const text = await res.text();
        const parsed = parseCSV(text);
        if (parsed.length > 0) {
          reports = parsed;
          break;
        }
      } catch {
        continue;
      }
    }

    return NextResponse.json({ reports, fetchedAt: new Date().toISOString() });
  } catch (err) {
    console.error('Failed to fetch SPC reports:', err);
    return NextResponse.json({ reports: [], fetchedAt: new Date().toISOString() });
  }
}
