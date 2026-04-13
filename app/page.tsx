'use client';

import { useEffect, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { AlertsResponse, ReportsResponse, TornadoAlert, TornadoReport } from '@/types';
import Sidebar from '@/components/Sidebar';
import StatsBar from '@/components/StatsBar';
import { RefreshCw, Wind, FlaskConical } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { TEST_ALERTS, TEST_REPORTS } from '@/lib/testData';

const Map = dynamic(() => import('@/components/Map'), { ssr: false, loading: () => <MapSkeleton /> });

function MapSkeleton() {
  return (
    <div className="flex-1 bg-background flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 border-2 border-warning border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-muted text-sm">Initializing map...</p>
      </div>
    </div>
  );
}

export default function Home() {
  const [alerts, setAlerts] = useState<TornadoAlert[]>([]);
  const [reports, setReports] = useState<TornadoReport[]>([]);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<TornadoAlert | null>(null);
  const [flyTo, setFlyTo] = useState<[number, number] | null>(null);
  const [showRain, setShowRain] = useState(false);
  const [showWind, setShowWind] = useState(false);
  const [showTestData, setShowTestData] = useState(false);

  const fetchData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [alertsRes, reportsRes] = await Promise.all([
        fetch('/api/alerts'),
        fetch('/api/reports'),
      ]);
      const alertsData: AlertsResponse = await alertsRes.json();
      const reportsData: ReportsResponse = await reportsRes.json();
      setAlerts(alertsData.alerts);
      setReports(reportsData.reports);
      setFetchedAt(alertsData.fetchedAt);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => fetchData(true), 60_000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleAlertSelect = (alert: TornadoAlert) => {
    setSelectedAlert(alert);
    if (alert.center) setFlyTo(alert.center);
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* Header */}
      <header className="flex-shrink-0 bg-surface border-b border-border px-4 py-3 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Wind className="w-7 h-7 text-warning" />
            {alerts.some((a) => a.event.includes('Emergency')) && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-emergency rounded-full animate-ping" />
            )}
          </div>
          <div>
            <h1 className="font-bold text-lg leading-none tracking-tight">
              Tornado Tracker
            </h1>
            <p className="text-muted text-xs mt-0.5">Live NOAA &amp; SPC storm data</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {fetchedAt && (
            <span className="text-muted text-xs hidden sm:block">
              Updated {formatDistanceToNow(new Date(fetchedAt), { addSuffix: true })}
            </span>
          )}
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="flex items-center gap-1.5 text-xs text-muted hover:text-white transition-colors px-3 py-1.5 rounded-md border border-border hover:border-white/20"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </header>

      {/* Stats bar */}
      <StatsBar alerts={showTestData ? [...alerts, ...TEST_ALERTS] : alerts} reports={showTestData ? [...reports, ...TEST_REPORTS] : reports} loading={loading} />

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <Sidebar
          alerts={showTestData ? [...alerts, ...TEST_ALERTS] : alerts}
          reports={showTestData ? [...reports, ...TEST_REPORTS] : reports}
          loading={loading}
          selectedAlert={selectedAlert}
          onAlertSelect={handleAlertSelect}
        />

        {/* Map */}
        <div className="flex-1 relative">
          {!loading && (
            <Map
              alerts={showTestData ? [...alerts, ...TEST_ALERTS] : alerts}
              reports={showTestData ? [...reports, ...TEST_REPORTS] : reports}
              flyTo={flyTo}
              onFlyComplete={() => setFlyTo(null)}
              showRain={showRain}
              showWind={showWind}
            />
          )}
          {loading && <MapSkeleton />}

          {/* Weather layer toggles */}
          {!loading && (
            <div className="absolute top-4 left-4 z-[400] flex gap-2">
              <button
                onClick={() => setShowRain((v) => !v)}
                title="Toggle radar / precipitation overlay"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border backdrop-blur transition-all ${
                  showRain
                    ? 'bg-blue-500/25 border-blue-400/70 text-blue-300'
                    : 'bg-surface/80 border-border text-muted hover:text-white hover:border-white/20'
                }`}
              >
                🌧 Rain
              </button>
              <button
                onClick={() => setShowWind((v) => !v)}
                title="Toggle animated wind overlay (Open-Meteo)"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border backdrop-blur transition-all ${
                  showWind
                    ? 'bg-teal-500/25 border-teal-400/70 text-teal-300'
                    : 'bg-surface/80 border-border text-muted hover:text-white hover:border-white/20'
                }`}
              >
                💨 Wind
              </button>
              <button
                onClick={() => setShowTestData((v) => !v)}
                title="Toggle test tornado data (Texas)"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border backdrop-blur transition-all ${
                  showTestData
                    ? 'bg-yellow-500/25 border-yellow-400/70 text-yellow-300'
                    : 'bg-surface/80 border-border text-muted hover:text-white hover:border-white/20'
                }`}
              >
                <FlaskConical className="w-3 h-3" /> Test
              </button>
            </div>
          )}

          {/* Legend */}
          <div className="absolute bottom-8 right-4 z-[400] bg-surface/95 backdrop-blur border border-border rounded-xl p-3 text-xs space-y-2">
            <p className="text-muted font-semibold uppercase tracking-widest text-[10px] mb-2">Legend</p>
            <LegendItem color="#ff2d55" label="Tornado Emergency" />
            <LegendItem color="#ff3b30" label="Tornado Warning" />
            <LegendItem color="#ff9500" label="Tornado Watch" />
            <LegendItem color="#bf5af2" label="Confirmed Report (SPC)" dot />
            <div className="border-t border-border mt-2 pt-2">
              <p className="text-muted text-[10px]">Data: NOAA NWS &amp; SPC</p>
              <p className="text-muted text-[10px]">US coverage only</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LegendItem({ color, label, dot }: { color: string; label: string; dot?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      {dot ? (
        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: color }} />
      ) : (
        <div className="w-6 h-3 rounded flex-shrink-0 opacity-70" style={{ background: color }} />
      )}
      <span className="text-white/80">{label}</span>
    </div>
  );
}
