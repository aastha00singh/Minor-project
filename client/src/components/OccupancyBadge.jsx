import React from 'react';
import { Users, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';

export default function OccupancyBadge({ status, crowdLevel, availableSeats, availableStanding, showDetails = false }) {
  const getBadgeConfig = () => {
    if (crowdLevel === 'Low' || status === 'Comfortable') {
      return {
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500',
        icon: CheckCircle2,
        label: 'Low Crowd • Comfortable'
      };
    }
    if (crowdLevel === 'Medium' || status === 'Crowded') {
      return {
        bg: 'bg-amber-50 text-amber-700 border-amber-200',
        dot: 'bg-amber-500',
        icon: Users,
        label: 'Medium Crowd'
      };
    }
    if (status === 'Very Crowded') {
      return {
        bg: 'bg-orange-50 text-orange-700 border-orange-200',
        dot: 'bg-orange-500',
        icon: AlertTriangle,
        label: 'Full • Standing Only'
      };
    }
    if (crowdLevel === 'Full' || status === 'Full') {
      return {
        bg: 'bg-rose-50 text-rose-700 border-rose-200',
        dot: 'bg-rose-500',
        icon: ShieldAlert,
        label: 'Full • Max Capacity'
      };
    }
    return {
      bg: 'bg-slate-50 text-slate-700 border-slate-200',
      dot: 'bg-slate-400',
      icon: Users,
      label: status || crowdLevel || 'Unknown'
    };
  };

  const config = getBadgeConfig();
  const IconComponent = config.icon;

  return (
    <div className="inline-flex flex-col gap-1">
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${config.bg}`}
      >
        <span className={`w-2 h-2 rounded-full ${config.dot} animate-pulse`} />
        <IconComponent className="w-3.5 h-3.5" />
        <span>{config.label}</span>
      </span>

      {showDetails && (
        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
          <span>{availableSeats ?? 0} seats left</span>
          <span>•</span>
          <span>{availableStanding ?? 0} standing</span>
        </div>
      )}
    </div>
  );
}
