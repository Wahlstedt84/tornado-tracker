'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  Marker,
  Popup,
  ZoomControl,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import { TornadoAlert, TornadoReport } from '@/types';
import { getAlertColor, getEFColor, efDescription } from '@/lib/helpers';
import { formatDistanceToNow, parseISO } from 'date-fns';
import WindLayer, { WindPoint } from './WindLayer';

// Suppress default icon URL resolution issues
// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl;

interface Props {
  alerts: TornadoAlert[];
  reports: TornadoReport[];
  flyTo: [number, number] | null;
  onFlyComplete: () => void;
  showRain: boolean;
  showWind: boolean;
}

function FlyToHandler({ flyTo, onFlyComplete }: { flyTo: [number, number] | null; onFlyComplete: () => void }) {
  const map = useMap();
  useEffect(() => {
    if (flyTo) {
      map.flyTo(flyTo, 8, { duration: 1.5 });
      onFlyComplete();
    }
  }, [flyTo, map, onFlyComplete]);
  return null;
}

function createAlertIcon(event: string) {
  const isEmergency = event.includes('Emergency');
  const isWarning = event.includes('Warning');
  const type = isEmergency ? 'emergency' : isWarning ? 'warning' : 'watch';
  const labels = { emergency: '⚡ EMRG', warning: '⚠ WARN', watch: '👁 WTCH' };
  const sizes = { emergency: 56, warning: 44, watch: 40 };
  const innerSizes = { emergency: 46, warning: 34, watch: 30 };
  const size = sizes[type];
  const inner = innerSizes[type];

  return L.divIcon({
    className: '',
    html: `
      <div class="tornado-marker-${type}" style="width:${size}px;height:${size}px;position:relative;display:flex;align-items:center;justify-content:center;">
        <div class="tornado-pulse tornado-pulse-${type}" style="position:absolute;width:100%;height:100%;border-radius:50%;"></div>
        <div class="tornado-inner tornado-inner-${type}" style="width:${inner}px;height:${inner}px;font-size:${type === 'emergency' ? 9 : 8}px;">
          ${labels[type]}
        </div>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 4)],
  });
}

function createReportIcon(ef: string) {
  const color = getEFColor(ef);
  const isHighEnd = ['EF3', 'EF4', 'EF5'].includes(ef.toUpperCase());
  const size = isHighEnd ? 36 : 28;
  const inner = isHighEnd ? 28 : 22;

  return L.divIcon({
    className: '',
    html: `
      <div class="tornado-marker-report" style="width:${size}px;height:${size}px;position:relative;display:flex;align-items:center;justify-content:center;">
        <div class="tornado-pulse tornado-pulse-report" style="position:absolute;width:100%;height:100%;border-radius:50%;background:${color}33;"></div>
        <div class="tornado-inner tornado-inner-report" style="width:${inner}px;height:${inner}px;font-size:9px;background:${color};border-color:${color}88;">
          ${ef || '?'}
        </div>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 4)],
  });
}


function createWindLabelIcon(kmh: number): L.DivIcon {
  return L.divIcon({
    className: '',
    html: `
      <div style="
        background: rgba(2,18,32,0.88);
        border: 1px solid rgba(80,210,255,0.55);
        border-radius: 6px;
        padding: 3px 8px;
        font-size: 11px;
        font-weight: 700;
        color: #50d2ff;
        white-space: nowrap;
        font-family: system-ui, sans-serif;
        letter-spacing: 0.02em;
        box-shadow: 0 0 8px rgba(80,210,255,0.2);
      ">💨 ~${kmh} km/h</div>
    `,
    iconAnchor: [0, 0],
  });
}

export default function MapInner({ alerts, reports, flyTo, onFlyComplete, showRain, showWind }: Props) {
  const geoJsonKey = alerts.map((a) => a.id).join(',');

  // Fetch latest RainViewer radar tile URL when rain layer is toggled on
  const [rainTileUrl, setRainTileUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!showRain) return;
    fetch('https://api.rainviewer.com/public/weather-maps.json')
      .then((r) => r.json())
      .then((data) => {
        const host: string = data?.host ?? 'https://tilecache.rainviewer.com';
        const past: { time: number; path: string }[] = data?.radar?.past ?? [];
        if (past.length) {
          const { path } = past[past.length - 1];
          setRainTileUrl(`${host}${path}/256/{z}/{x}/{y}/2/1_1.png`);
        }
      })
      .catch(() => {});
  }, [showRain]);

  // Fetch Open-Meteo wind grid (once, reuse while toggled on)
  const [windPoints, setWindPoints] = useState<WindPoint[]>([]);
  const windFetched = useRef(false);
  useEffect(() => {
    if (!showWind || windFetched.current) return;
    windFetched.current = true;
    fetch('/api/wind')
      .then((r) => r.json())
      .then((d) => setWindPoints(d.points ?? []))
      .catch(() => { windFetched.current = false; });
  }, [showWind]);

  const styleFeature = useCallback((feature: GeoJSON.Feature | undefined) => {
    if (!feature) return {};
    const alert = alerts.find((a) => a.id === feature.properties?.alertId);
    const color = alert ? getAlertColor(alert.event) : '#ff9500';
    const isEmergency = alert?.event.includes('Emergency');
    return {
      color,
      weight: isEmergency ? 3 : 2,
      opacity: 0.9,
      fillColor: color,
      fillOpacity: isEmergency ? 0.25 : 0.15,
      dashArray: alert?.event.includes('Watch') ? '6 4' : undefined,
    };
  }, [alerts]);

  // Build GeoJSON FeatureCollection from alerts that have geometry
  const alertFeatures: GeoJSON.Feature[] = alerts
    .filter((a) => a.geometry)
    .map((a) => ({
      type: 'Feature',
      properties: { alertId: a.id, event: a.event },
      geometry: a.geometry as GeoJSON.Geometry,
    }));

  const alertsGeoJSON: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: alertFeatures,
  };

  return (
    <MapContainer
      center={[39.5, -98.35]}
      zoom={5}
      zoomControl={false}
      className="w-full h-full"
      style={{ background: '#030710' }}
    >
      {/* Dark basemap */}
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        subdomains="abcd"
        maxZoom={20}
      />

      {/* Rain / radar overlay (RainViewer) */}
      {showRain && rainTileUrl && (
        <TileLayer
          url={rainTileUrl}
          tileSize={256}
          opacity={0.6}
          zIndex={2}
        />
      )}

      {/* Animated wind particle layer (Open-Meteo) */}
      {showWind && windPoints.length > 0 && (
        <WindLayer points={windPoints} />
      )}

      {/* Wind speed labels at each Open-Meteo grid point */}
      {showWind && windPoints.map((wp, i) => {
        const kmh = Math.round(wp.speed * 1.60934);
        return (
          <Marker
            key={`wind-label-${i}`}
            position={[wp.lat, wp.lon]}
            icon={createWindLabelIcon(kmh)}
            zIndexOffset={50}
            interactive={false}
          />
        );
      })}

      <ZoomControl position="bottomright" />

      <FlyToHandler flyTo={flyTo} onFlyComplete={onFlyComplete} />

      {/* Warning/Watch polygon areas */}
      {alertFeatures.length > 0 && (
        <GeoJSON
          key={geoJsonKey}
          data={alertsGeoJSON}
          style={styleFeature}
        />
      )}

      {/* Alert markers (centroid or fallback for no-geometry alerts) */}
      {alerts.map((alert) => {
        if (!alert.center) return null;
        return (
          <Marker
            key={`marker-${alert.id}`}
            position={alert.center}
            icon={createAlertIcon(alert.event)}
            zIndexOffset={alert.event.includes('Emergency') ? 2000 : alert.event.includes('Warning') ? 1000 : 500}
          >
            <Popup minWidth={280} maxWidth={320}>
              <AlertPopupContent alert={alert} />
            </Popup>
          </Marker>
        );
      })}

      {/* SPC confirmed tornado reports */}
      {reports.map((report) => (
        <Marker
          key={report.id}
          position={[report.lat, report.lon]}
          icon={createReportIcon(report.efScale)}
          zIndexOffset={200}
        >
          <Popup minWidth={240} maxWidth={300}>
            <ReportPopupContent report={report} />
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

function AlertPopupContent({ alert }: { alert: TornadoAlert }) {
  let expiresIn = 'Unknown';
  try {
    expiresIn = formatDistanceToNow(parseISO(alert.expires), { addSuffix: true });
  } catch { /* noop */ }

  const color = getAlertColor(alert.event);
  const eventLabel = alert.event.replace('Tornado ', '');

  return (
    <div className="p-4 text-white min-w-0" style={{ fontFamily: 'system-ui, sans-serif' }}>
      {/* Type badge */}
      <div className="flex items-center gap-2 mb-3">
        <span
          className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full"
          style={{ background: color, color: '#fff' }}
        >
          🌪 Tornado {eventLabel}
        </span>
        {alert.efScale && (
          <span
            className="text-[10px] font-bold px-2 py-1 rounded-full"
            style={{
              background: getEFColor(alert.efScale) + '33',
              color: getEFColor(alert.efScale),
              border: `1px solid ${getEFColor(alert.efScale)}66`,
            }}
          >
            {alert.efScale}
          </span>
        )}
      </div>

      {/* Headline */}
      <p className="font-bold text-sm leading-snug mb-2">{alert.headline}</p>
      <p className="text-xs mb-3" style={{ color: '#8898aa' }}>{alert.areaDesc}</p>

      {/* Details grid */}
      <div className="space-y-1.5 text-xs border-t pt-3" style={{ borderColor: '#1a2744' }}>
        {alert.efScale && (
          <PopupRow label="Intensity" value={`${alert.efScale} — ${efDescription(alert.efScale)}`} color={getEFColor(alert.efScale)} />
        )}
        {alert.tornadoWidth && (
          <PopupRow label="Width" value={alert.tornadoWidth} />
        )}
        {alert.tornadoDetection && (
          <PopupRow label="Detection" value={alert.tornadoDetection} />
        )}
        {alert.damageThreat && (
          <PopupRow label="Damage Threat" value={alert.damageThreat} />
        )}
        <PopupRow label="Expires" value={expiresIn} />
        <PopupRow label="Severity" value={alert.severity} />
      </div>

      {/* Description snippet */}
      {alert.description && (
        <p className="text-[11px] mt-3 leading-relaxed line-clamp-4" style={{ color: '#6b7a99' }}>
          {alert.description.substring(0, 300)}{alert.description.length > 300 ? '…' : ''}
        </p>
      )}
    </div>
  );
}

function ReportPopupContent({ report }: { report: TornadoReport }) {
  const color = getEFColor(report.efScale);
  return (
    <div className="p-4 text-white" style={{ fontFamily: 'system-ui, sans-serif' }}>
      <div className="flex items-center gap-2 mb-3">
        <span
          className="text-[10px] font-bold px-2 py-1 rounded-full"
          style={{ background: color, color: '#000' }}
        >
          {report.efScale}
        </span>
        <span className="text-xs" style={{ color: '#8898aa' }}>SPC Confirmed</span>
      </div>

      <p className="font-bold text-sm mb-1">{report.location}</p>
      <p className="text-xs mb-3" style={{ color: '#8898aa' }}>{report.county} County, {report.state}</p>

      <div className="space-y-1.5 text-xs border-t pt-3" style={{ borderColor: '#1a2744' }}>
        <PopupRow label="Time" value={`${report.time} UTC`} />
        <PopupRow label="EF Scale" value={`${report.efScale} — ${efDescription(report.efScale)}`} color={color} />
        {report.injuries > 0 && <PopupRow label="Injuries" value={String(report.injuries)} />}
        {report.fatalities > 0 && <PopupRow label="Fatalities" value={String(report.fatalities)} color="#ff3b30" />}
        <PopupRow label="Coords" value={`${report.lat.toFixed(3)}, ${report.lon.toFixed(3)}`} />
      </div>

      {report.comments && (
        <p className="text-[11px] mt-3 leading-relaxed" style={{ color: '#6b7a99' }}>
          {report.comments}
        </p>
      )}
    </div>
  );
}

function PopupRow({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex gap-2 items-start">
      <span className="flex-shrink-0" style={{ color: '#8898aa', minWidth: 90 }}>{label}</span>
      <span className="font-medium" style={{ color: color ?? '#ffffff' }}>{value}</span>
    </div>
  );
}
