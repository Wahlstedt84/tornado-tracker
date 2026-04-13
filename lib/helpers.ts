import { TornadoAlert } from '@/types';

export function parseEFScale(text: string): string | undefined {
  const match = text.match(/\bEF[0-5]\b/i);
  return match ? match[0].toUpperCase() : undefined;
}

export function parseTornadoWidth(text: string): string | undefined {
  const yardMatch = text.match(/(\d+(?:\.\d+)?)\s*yards?\s*wide/i);
  if (yardMatch) return `${yardMatch[1]} yds wide`;

  const mileMatch = text.match(/(\d+(?:\.\d+)?)\s*miles?\s*wide/i);
  if (mileMatch) return `${mileMatch[1]} mi wide`;

  const quarterMatch = text.match(/quarter[\s-]?mile[\s-]?wide/i);
  if (quarterMatch) return '¼ mi wide';

  const halfMatch = text.match(/half[\s-]?mile[\s-]?wide/i);
  if (halfMatch) return '½ mi wide';

  return undefined;
}

export function getAlertColor(event: string): string {
  if (event.includes('Emergency')) return '#ff2d55';
  if (event.includes('Warning')) return '#ff3b30';
  if (event.includes('Watch')) return '#ff9500';
  return '#ff9500';
}

export function getAlertBgClass(event: string): string {
  if (event.includes('Emergency')) return 'bg-pink-900/40 border-pink-500';
  if (event.includes('Warning')) return 'bg-red-900/40 border-red-500';
  if (event.includes('Watch')) return 'bg-orange-900/40 border-orange-500';
  return 'bg-orange-900/40 border-orange-500';
}

export function getAlertBadgeClass(event: string): string {
  if (event.includes('Emergency')) return 'bg-pink-500 text-white';
  if (event.includes('Warning')) return 'bg-red-500 text-white';
  if (event.includes('Watch')) return 'bg-orange-500 text-white';
  return 'bg-orange-500 text-white';
}

export function getEFColor(ef: string): string {
  const map: Record<string, string> = {
    EF0: '#86efac',
    EF1: '#fde68a',
    EF2: '#fb923c',
    EF3: '#f87171',
    EF4: '#c084fc',
    EF5: '#f472b6',
  };
  return map[ef.toUpperCase()] ?? '#ffffff';
}

export function efDescription(ef: string): string {
  const map: Record<string, string> = {
    EF0: '65–85 mph — Minor damage',
    EF1: '86–110 mph — Moderate damage',
    EF2: '111–135 mph — Considerable damage',
    EF3: '136–165 mph — Severe damage',
    EF4: '166–200 mph — Devastating damage',
    EF5: '200+ mph — Incredible damage',
  };
  return map[ef.toUpperCase()] ?? 'Unknown intensity';
}

export function centroidFromGeometry(
  geometry: TornadoAlert['geometry']
): [number, number] | null {
  if (!geometry) return null;

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const coords = geometry.coordinates as any;
    if (geometry.type === 'Point') {
      return [coords[1] as number, coords[0] as number];
    }
    if (geometry.type === 'Polygon') {
      const ring = coords[0] as number[][];
      const lat = ring.reduce((s: number, p: number[]) => s + p[1], 0) / ring.length;
      const lon = ring.reduce((s: number, p: number[]) => s + p[0], 0) / ring.length;
      return [lat, lon];
    }
    if (geometry.type === 'MultiPolygon') {
      const allPoints = (coords as number[][][][]).flatMap((poly) => poly[0]);
      const lat = allPoints.reduce((s, p) => s + p[1], 0) / allPoints.length;
      const lon = allPoints.reduce((s, p) => s + p[0], 0) / allPoints.length;
      return [lat, lon];
    }
  } catch {
    return null;
  }
  return null;
}
