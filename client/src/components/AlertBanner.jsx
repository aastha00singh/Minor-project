import React, { useState } from 'react';
import { AlertTriangle, AlertCircle, X, ChevronRight, BellRing } from 'lucide-react';

export default function AlertBanner({ alerts = [], onDismiss }) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!alerts || alerts.length === 0) return null;

  const topAlert = alerts[0];
  const remainingCount = alerts.length - 1;

  const getSeverityStyle = (sev) => {
    switch (sev) {
      case 'critical':
      case 'high':
        return 'bg-rose-50 border-rose-200 text-rose-900';
      case 'medium':
        return 'bg-amber-50 border-amber-200 text-amber-900';
      default:
        return 'bg-blue-50 border-blue-200 text-blue-900';
    }
  };

  return (
    <div className="w-full mb-4">
      <div
        className={`rounded-xl border p-3 shadow-sm transition-all duration-200 ${getSeverityStyle(
          topAlert.severity
        )}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 flex-1">
            <span className="p-1 rounded-lg bg-white/70 shadow-xs mt-0.5">
              <BellRing className="w-4 h-4 text-amber-600 animate-bounce" />
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/80 border border-black/5">
                  {topAlert.type}
                </span>
                {topAlert.routeNumber && topAlert.routeNumber !== 'All' && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                    Route {topAlert.routeNumber}
                  </span>
                )}
                <h4 className="text-sm font-bold">{topAlert.title}</h4>
              </div>
              <p className="text-xs mt-1 text-slate-700 leading-relaxed">{topAlert.message}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {remainingCount > 0 && (
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white text-slate-700 border border-slate-200 transition"
              >
                {isExpanded ? 'Show Less' : `+${remainingCount} more`}
              </button>
            )}
            {onDismiss && (
              <button
                onClick={() => onDismiss(topAlert._id)}
                className="p-1 rounded-md hover:bg-black/5 text-slate-500 hover:text-slate-800"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Expanded alerts list */}
        {isExpanded && remainingCount > 0 && (
          <div className="mt-3 pt-3 border-t border-black/10 space-y-2">
            {alerts.slice(1).map((alert) => (
              <div key={alert._id} className="flex items-start justify-between gap-2 p-2 rounded-lg bg-white/60">
                <div className="text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold">{alert.type}:</span>
                    <span className="font-semibold">{alert.title}</span>
                  </div>
                  <p className="text-slate-600 mt-0.5">{alert.message}</p>
                </div>
                {onDismiss && (
                  <button
                    onClick={() => onDismiss(alert._id)}
                    className="p-1 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
