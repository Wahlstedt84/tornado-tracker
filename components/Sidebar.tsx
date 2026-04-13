'use client';

import { useState } from 'react';
import { TornadoAlert, TornadoReport } from '@/types';
import { getAlertBgClass, getAlertBadgeClass, getEFColor, efDescription } from '@/lib/helpers';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { ChevronLeft, ChevronRight, MapPin, Clock, Ruler, Radar, AlertTriangle } from 'lucide-react';

interface Props {
  alerts: TornadoAlert[];
  reports: TornadoReport[];
  loading: boolean;
  selectedAlert: TornadoAlert | null;
  onAlertSelect: (alert: TornadoAlert) => void;
}

type Tab = 'alerts' | 'reports';

export default function Sidebar({ alerts, reports, loading, selectedAlert, onAlertSelect }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [tab, setTab] = useState<Tab>('alerts');

  return (
    <div
      className={`flex-shrink-0 flex flex-col bg-surface border-r border-border transition-all duration-300 relative ${
        collapsed ? 'w-0 overflow-hidden' : 'w-80'
      }`}
    >
      {/* Toggle button */}
      <button
        onClick={() => setCollapsed((c) => !c)}
        className="absolute -right-8 top-1/2 -translate-y-1/2 z-[401] bg-surface border border-border rounded-r-lg px-1.5 py-3 text-muted hover:text-white transition-colors"
        title={collapsed ? 'Show panel' : 'Hide panel'}
      >
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>

      <div className={`flex flex-col h-full ${collapsed ? 'invisible' : 'visible'}`}>
        {/* Tabs */}
        <div className="flex border-b border-border">
          <TabButton active={tab === 'alerts'} onClick={() => setTab('alerts')} count={alerts.length}>
            Alerts
          </TabButton>
          <TabButton active={tab === 'reports'} onClick={() => setTab('reports')} count={reports.length}>
            SPC Reports
          </TabButton>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <LoadingSkeleton />
          ) : tab === 'alerts' ? (
            <AlertsList alerts={alerts} selectedAlert={selectedAlert} onSelect={onAlertSelect} />
          ) : (
            <ReportsList reports={reports} />
          )}
        </div>
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  count,
  children,
}: {
  active: boolean;
  onClick: () => void;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-3 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
        active
          ? 'text-white border-b-2 border-warning'
          : 'text-muted hover:text-white border-b-2 border-transparent'
      }`}
    >
      {children}
      {count > 0 && (
        <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${active ? 'bg-warning text-white' : 'bg-border text-muted'}`}>
          {count}
        </span>
      )}
    </button>
  );
}

function AlertsList({
  alerts,
  selectedAlert,
  onSelect,
}: {
  alerts: TornadoAlert[];
  selectedAlert: TornadoAlert | null;
  onSelect: (a: TornadoAlert) => void;
}) {
  if (alerts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-6 py-12">
        <div className="w-16 h-16 rounded-full bg-green-950/60 border border-green-700/40 flex items-center justify-center mb-4">
          <span className="text-2xl">✓</span>
        </div>
        <p className="font-semibold text-green-400">No Active Alerts</p>
        <p className="text-muted text-sm mt-1">No tornado warnings or watches at this time.</p>
      </div>
    );
  }

  return (
    <div className="p-2 space-y-2">
      {alerts.map((alert) => (
        <AlertCard
          key={alert.id}
          alert={alert}
          selected={selectedAlert?.id === alert.id}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}

function AlertCard({
  alert,
  selected,
  onSelect,
}: {
  alert: TornadoAlert;
  selected: boolean;
  onSelect: (a: TornadoAlert) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const bgClass = getAlertBgClass(alert.event);
  const badgeClass = getAlertBadgeClass(alert.event);

  let expiresIn = '';
  try {
    expiresIn = formatDistanceToNow(parseISO(alert.expires), { addSuffix: true });
  } catch {
    expiresIn = 'Unknown';
  }

  return (
    <div
      className={`rounded-xl border p-3 cursor-pointer transition-all ${bgClass} ${
        selected ? 'ring-2 ring-white/30' : ''
      }`}
      onClick={() => {
        onSelect(alert);
        setExpanded((e) => !e);
      }}
    >
      {/* Header row */}
      <div className="flex items-start gap-2 mb-2">
        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full flex-shrink-0 ${badgeClass}`}>
          {alert.event.replace('Tornado ', '')}
        </span>
        {alert.efScale && (
          <span
            className="text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0"
            style={{ background: getEFColor(alert.efScale) + '33', color: getEFColor(alert.efScale), border: `1px solid ${getEFColor(alert.efScale)}66` }}
          >
            {alert.efScale}
          </span>
        )}
      </div>

      <p className="text-sm font-semibold leading-tight mb-1 line-clamp-2">{alert.headline}</p>
      <p className="text-muted text-xs line-clamp-1">{alert.areaDesc}</p>

      {/* Meta row */}
      <div className="flex flex-wrap gap-3 mt-2">
        <MetaItem icon={<Clock className="w-3 h-3" />} text={`Expires ${expiresIn}`} />
        {alert.center && <MetaItem icon={<MapPin className="w-3 h-3" />} text="On map" />}
        {alert.tornadoDetection && (
          <MetaItem icon={<Radar className="w-3 h-3" />} text={alert.tornadoDetection} />
        )}
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="mt-3 pt-3 border-t border-white/10 space-y-2 text-xs">
          {alert.efScale && (
            <InfoRow label="Intensity" value={`${alert.efScale} — ${efDescription(alert.efScale)}`} />
          )}
          {alert.tornadoWidth && (
            <InfoRow label="Width" value={alert.tornadoWidth} icon={<Ruler className="w-3 h-3 text-muted" />} />
          )}
          {alert.damageThreat && (
            <InfoRow label="Damage Threat" value={alert.damageThreat} icon={<AlertTriangle className="w-3 h-3 text-muted" />} />
          )}
          {alert.severity && <InfoRow label="Severity" value={alert.severity} />}
          {alert.description && (
            <p className="text-muted text-[11px] leading-relaxed line-clamp-6 mt-2">
              {alert.description}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function MetaItem({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <span className="flex items-center gap-1 text-muted text-[11px]">
      {icon}
      {text}
    </span>
  );
}

function InfoRow({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      {icon}
      <span className="text-muted flex-shrink-0">{label}:</span>
      <span className="text-white">{value}</span>
    </div>
  );
}

function ReportsList({ reports }: { reports: TornadoReport[] }) {
  if (reports.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-6 py-12">
        <div className="w-16 h-16 rounded-full bg-purple-950/60 border border-purple-700/40 flex items-center justify-center mb-4">
          <span className="text-2xl">🌪️</span>
        </div>
        <p className="font-semibold text-purple-400">No Reports Today</p>
        <p className="text-muted text-sm mt-1">No confirmed tornado reports from SPC yet.</p>
      </div>
    );
  }

  return (
    <div className="p-2 space-y-1.5">
      {reports.map((report) => (
        <div key={report.id} className="bg-purple-950/30 border border-purple-700/30 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <span
              className="text-[10px] font-bold px-2 py-0.5 rounded-full"
              style={{
                background: getEFColor(report.efScale) + '33',
                color: getEFColor(report.efScale),
                border: `1px solid ${getEFColor(report.efScale)}66`,
              }}
            >
              {report.efScale}
            </span>
            <span className="text-muted text-[11px]">{report.time} UTC</span>
            {report.fatalities > 0 && (
              <span className="text-[10px] bg-red-900 text-red-200 px-1.5 py-0.5 rounded-full">
                {report.fatalities} fatal
              </span>
            )}
            {report.injuries > 0 && (
              <span className="text-[10px] bg-orange-900 text-orange-200 px-1.5 py-0.5 rounded-full">
                {report.injuries} inj.
              </span>
            )}
          </div>
          <p className="text-sm font-medium">{report.location}</p>
          <p className="text-muted text-xs">{report.county} Co., {report.state}</p>
          {report.comments && (
            <p className="text-muted text-[11px] mt-1 line-clamp-2">{report.comments}</p>
          )}
        </div>
      ))}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="p-2 space-y-2">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="bg-border/30 rounded-xl h-24 animate-pulse" />
      ))}
    </div>
  );
}
