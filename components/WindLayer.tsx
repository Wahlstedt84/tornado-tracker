'use client';

import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';

export interface WindPoint {
  lat: number;
  lon: number;
  speed: number;
  u: number;
  v: number;
}

interface Props {
  points: WindPoint[];
}

// ─── Tuning ──────────────────────────────────────────────────────────────────
const PARTICLE_COUNT = 2000;
const MAX_AGE        = 50;
const FADE_ALPHA     = 0.18;
const SPEED_SCALE    = 0.3;
const VEL_W          = 120;
const VEL_H          = 72;

// .leaflet-tile-pane = 200, .leaflet-overlay-pane = 400 → sit between them
const PANE_Z = 300;

const SPEED_BUCKETS: { max: number; color: string; width: number }[] = [
  { max:  5, color: 'rgba( 50, 140, 255, 0.85)', width: 1   },
  { max: 12, color: 'rgba( 80, 210, 255, 0.85)', width: 1   },
  { max: 20, color: 'rgba(180, 255, 180, 0.85)', width: 1   },
  { max: 30, color: 'rgba(255, 230,  60, 0.90)', width: 1.5 },
  { max: 42, color: 'rgba(255, 130,  30, 0.90)', width: 1.5 },
  { max: Infinity, color: 'rgba(255, 55, 55, 0.95)', width: 2 },
];

function bucketIndex(speed: number): number {
  for (let i = 0; i < SPEED_BUCKETS.length; i++) {
    if (speed <= SPEED_BUCKETS[i].max) return i;
  }
  return SPEED_BUCKETS.length - 1;
}

function idwWind(
  points: WindPoint[],
  lat: number,
  lon: number,
): { u: number; v: number } {
  let wSum = 0, u = 0, v = 0;
  for (const p of points) {
    const d2 = (p.lat - lat) ** 2 + (p.lon - lon) ** 2;
    if (d2 < 1e-8) return { u: p.u, v: p.v };
    const w = 1 / d2;
    wSum += w;
    u += w * p.u;
    v += w * p.v;
  }
  return wSum > 0 ? { u: u / wSum, v: v / wSum } : { u: 0, v: 0 };
}

export default function WindLayer({ points }: Props) {
  const map = useMap();
  const velGrid   = useRef<Float32Array>(new Float32Array(0));
  const particles = useRef<{ x: number; y: number; age: number }[]>([]);
  const frameId   = useRef<number>(0);
  const running   = useRef(false);

  useEffect(() => {
    if (!points.length) return;

    // ── Custom pane inside .leaflet-map-pane at z-index 300 ───────────────
    // tile-pane = 200, overlay-pane = 400 → wind sits between them.
    // The pane (and everything inside it) moves with the map-pane transform,
    // so we counter-translate the canvas on every move to keep it screen-fixed.
    if (!map.getPane('wind')) {
      map.createPane('wind');
    }
    const pane = map.getPane('wind') as HTMLElement;
    pane.style.zIndex        = String(PANE_Z);
    pane.style.pointerEvents = 'none';

    const canvas  = document.createElement('canvas');
    canvas.style.position      = 'absolute';
    canvas.style.pointerEvents = 'none';
    pane.appendChild(canvas);
    const ctx = canvas.getContext('2d')!;

    // ── Size + counter-translate so canvas covers the full viewport ───────
    // The pane is inside .leaflet-map-pane whose transform shifts the origin.
    // containerPointToLayerPoint([0,0]) gives us the offset to add to the
    // canvas so it lines up with the container's top-left corner.
    const syncCanvas = () => {
      const size    = map.getSize();
      canvas.width  = size.x;
      canvas.height = size.y;
      const origin  = map.containerPointToLayerPoint(L.point(0, 0));
      L.DomUtil.setPosition(canvas, origin);
    };

    // ── Velocity grid (screen-space lookup table) ─────────────────────────
    const buildGrid = () => {
      const W = canvas.width, H = canvas.height;
      const grid = new Float32Array(VEL_W * VEL_H * 2);
      for (let gx = 0; gx < VEL_W; gx++) {
        for (let gy = 0; gy < VEL_H; gy++) {
          const px = (gx + 0.5) * W / VEL_W;
          const py = (gy + 0.5) * H / VEL_H;
          const ll = map.containerPointToLatLng(L.point(px, py));
          const w  = idwWind(points, ll.lat, ll.lng);
          const idx = (gy * VEL_W + gx) * 2;
          grid[idx]     = w.u;
          grid[idx + 1] = w.v;
        }
      }
      velGrid.current = grid;
    };

    const spawnParticles = () => {
      const W = canvas.width, H = canvas.height;
      particles.current = Array.from({ length: PARTICLE_COUNT }, () => ({
        x:   Math.random() * W,
        y:   Math.random() * H,
        age: Math.floor(Math.random() * MAX_AGE),
      }));
    };

    const lookupWind = (x: number, y: number) => {
      const W = canvas.width, H = canvas.height;
      const gx = Math.floor((x / W) * VEL_W);
      const gy = Math.floor((y / H) * VEL_H);
      if (gx < 0 || gx >= VEL_W || gy < 0 || gy >= VEL_H) return null;
      const idx = (gy * VEL_W + gx) * 2;
      const g = velGrid.current;
      return { u: g[idx], v: g[idx + 1] };
    };

    syncCanvas();
    buildGrid();
    spawnParticles();

    // ── Animation loop ────────────────────────────────────────────────────
    const animate = () => {
      frameId.current = requestAnimationFrame(animate);
      if (!running.current) return;

      const W = canvas.width, H = canvas.height;

      // Fade trails toward transparent (destination-out erases alpha, not paints black)
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = `rgba(0,0,0,${FADE_ALPHA})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';

      const batches: [number, number, number, number][][] =
        SPEED_BUCKETS.map(() => []);

      for (const p of particles.current) {
        const wind = lookupWind(p.x, p.y);
        if (!wind) {
          p.x = Math.random() * W; p.y = Math.random() * H; p.age = 0;
          continue;
        }
        const dx = wind.u * SPEED_SCALE;
        const dy = -wind.v * SPEED_SCALE;
        const nx = p.x + dx, ny = p.y + dy;
        p.age++;

        if (p.age >= MAX_AGE || nx < 0 || nx > W || ny < 0 || ny > H) {
          p.x = Math.random() * W; p.y = Math.random() * H; p.age = 0;
          continue;
        }

        const speed = Math.sqrt(wind.u ** 2 + wind.v ** 2);
        batches[bucketIndex(speed)].push([p.x, p.y, nx, ny]);
        p.x = nx; p.y = ny;
      }

      for (let i = 0; i < SPEED_BUCKETS.length; i++) {
        const segs = batches[i];
        if (!segs.length) continue;
        ctx.strokeStyle = SPEED_BUCKETS[i].color;
        ctx.lineWidth   = SPEED_BUCKETS[i].width;
        ctx.beginPath();
        for (const [x1, y1, x2, y2] of segs) {
          ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
        }
        ctx.stroke();
      }
    };

    // ── Map events ────────────────────────────────────────────────────────
    const onMoveStart = () => {
      running.current = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    const onMoveEnd = () => {
      syncCanvas();
      buildGrid();
      spawnParticles();
      running.current = true;
    };

    map.on('movestart', onMoveStart);
    map.on('zoomstart', onMoveStart);
    map.on('moveend',   onMoveEnd);
    map.on('zoomend',   onMoveEnd);
    window.addEventListener('resize', onMoveEnd);

    running.current = true;
    animate();

    return () => {
      running.current = false;
      cancelAnimationFrame(frameId.current);
      map.off('movestart', onMoveStart);
      map.off('zoomstart', onMoveStart);
      map.off('moveend',   onMoveEnd);
      map.off('zoomend',   onMoveEnd);
      window.removeEventListener('resize', onMoveEnd);
      canvas.remove();
    };
  }, [map, points]);

  return null;
}
