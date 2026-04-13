'use client';

import { TornadoAlert, TornadoReport } from '@/types';
import { AlertTriangle, Eye, Zap, Activity } from 'lucide-react';

interface Props {
  alerts: TornadoAlert[];
  reports: TornadoReport[];
  loading: boolean;
}

export default function StatsBar({ alerts, reports, loading }: Props) {
  const warnings = alerts.filter((a) => a.event === 'Tornado Warning').length;
  const watches = alerts.filter((a) => a.event === 'Tornado Watch').length;
  const emergencies = alerts.filter((a) => a.event === 'Tornado Emergency').length;
  const totalReports = reports.length;

  const stats = [
    {
      icon: <AlertTriangle className="w-4 h-4" />,
      label: 'Warnings',
      value: warnings,
      color: 'text-warning',
      bg: 'bg-red-950/50',
      border: warnings > 0 ? 'border-warning/40' : 'border-border',
    },
    {
      icon: <Eye className="w-4 h-4" />,
      label: 'Watches',
      value: watches,
      color: 'text-watch',
      bg: 'bg-orange-950/50',
      border: watches > 0 ? 'border-watch/40' : 'border-border',
    },
    {
      icon: <Zap className="w-4 h-4" />,
      label: 'Emergencies',
      value: emergencies,
      color: 'text-emergency',
      bg: emergencies > 0 ? 'bg-pink-950/80' : 'bg-surface',
      border: emergencies > 0 ? 'border-emergency/60' : 'border-border',
    },
    {
      icon: <Activity className="w-4 h-4" />,
      label: 'SPC Reports',
      value: totalReports,
      color: 'text-report',
      bg: 'bg-purple-950/50',
      border: totalReports > 0 ? 'border-report/40' : 'border-border',
    },
  ];

  return (
    <div className="flex-shrink-0 bg-surface border-b border-border px-4 py-2 grid grid-cols-4 gap-2">
      {stats.map((s) => (
        <div
          key={s.label}
          className={`${s.bg} border ${s.border} rounded-lg px-3 py-2 flex items-center gap-2 transition-all`}
        >
          <span className={s.color}>{s.icon}</span>
          <div className="min-w-0">
            <p className="text-muted text-[10px] uppercase tracking-widest leading-none">{s.label}</p>
            <p className={`font-bold text-xl leading-tight ${loading ? 'text-muted' : s.value > 0 ? s.color : 'text-white/40'}`}>
              {loading ? '—' : s.value}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
