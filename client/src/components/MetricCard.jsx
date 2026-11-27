import React from 'react';

export default function MetricCard({ title, value, subtitle, icon: Icon, badge, color = 'blue' }) {
  const colorMap = {
    blue: { bg: 'bg-blue-50 text-blue-600', ring: 'ring-blue-100' },
    emerald: { bg: 'bg-emerald-50 text-emerald-600', ring: 'ring-emerald-100' },
    amber: { bg: 'bg-amber-50 text-amber-600', ring: 'ring-amber-100' },
    purple: { bg: 'bg-purple-50 text-purple-600', ring: 'ring-purple-100' },
    rose: { bg: 'bg-rose-50 text-rose-600', ring: 'ring-rose-100' }
  };

  const current = colorMap[color] || colorMap.blue;

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</p>
          <h3 className="text-2xl font-black text-slate-900 mt-1">{value}</h3>
        </div>
        {Icon && (
          <div className={`p-3 rounded-xl ${current.bg} ring-4 ${current.ring}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      {(subtitle || badge) && (
        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>{subtitle}</span>
          {badge && (
            <span className="font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
