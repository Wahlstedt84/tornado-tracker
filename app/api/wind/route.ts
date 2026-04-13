import { NextResponse } from 'next/server';

// 6×8 grid covering CONUS (48 points)
const LATS = [27, 31, 35, 39, 43, 47];
const LONS = [-122, -114, -106, -98, -90, -82, -74, -68];

// 4×4 grid covering Sweden (16 points)
const SE_LATS = [56, 59, 63, 67];
const SE_LONS = [13, 16, 19, 22];

function toUV(speed: number, dirFrom: number): { u: number; v: number } {
  // dirFrom: meteorological direction wind blows FROM (0=N, 90=E)
  // u = eastward component, v = northward component
  const rad = (dirFrom * Math.PI) / 180;
  return {
    u: -speed * Math.sin(rad),
    v: -speed * Math.cos(rad),
  };
}

export async function GET() {
  // Build all lat/lon pairs for both regions
  const lats: number[] = [];
  const lons: number[] = [];
  for (const lat of LATS) {
    for (const lon of LONS) {
      lats.push(lat);
      lons.push(lon);
    }
  }
  for (const lat of SE_LATS) {
    for (const lon of SE_LONS) {
      lats.push(lat);
      lons.push(lon);
    }
  }

  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lats.join(',')}` +
    `&longitude=${lons.join(',')}` +
    `&current=wind_speed_10m,wind_direction_10m` +
    `&wind_speed_unit=mph` +
    `&timezone=auto`;

  const res = await fetch(url, { next: { revalidate: 600 } });
  if (!res.ok) {
    return NextResponse.json({ points: [] }, { status: 502 });
  }

  const data = await res.json();
  const items = Array.isArray(data) ? data : [data];

  const points = items.map((item: { current?: { wind_speed_10m?: number; wind_direction_10m?: number } }, i: number) => {
    const speed = item.current?.wind_speed_10m ?? 0;
    const direction = item.current?.wind_direction_10m ?? 0;
    const { u, v } = toUV(speed, direction);
    return { lat: lats[i], lon: lons[i], speed, direction, u, v };
  });

  return NextResponse.json({ points });
}
