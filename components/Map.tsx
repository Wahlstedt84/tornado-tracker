'use client';

import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { TornadoAlert, TornadoReport } from '@/types';

// MapInner must be loaded dynamically to avoid SSR issues with Leaflet
const MapInner = dynamic(() => import('./MapInner'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-background flex items-center justify-center">
      <div className="w-10 h-10 border-2 border-warning border-t-transparent rounded-full animate-spin" />
    </div>
  ),
});

interface Props {
  alerts: TornadoAlert[];
  reports: TornadoReport[];
  flyTo: [number, number] | null;
  onFlyComplete: () => void;
  showRain: boolean;
  showWind: boolean;
}

export default function Map(props: Props) {
  return (
    <div className="w-full h-full">
      <MapInner {...props} />
    </div>
  );
}
