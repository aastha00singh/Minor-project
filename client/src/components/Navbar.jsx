import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';
import {
  Bus,
  Gauge,
  Building2,
  ShieldCheck,
  Play,
  Pause,
  RotateCcw,
  LogOut,
  Clock
} from 'lucide-react';
import { api } from '../services/api';

const ROLE_META = {
  commuter: {
    label: 'Commuter',
    icon: Bus,
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200'
  },
  driver: {
    label: 'Driver',
    icon: Gauge,
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  citizen: {
    label: 'Citizen',
    icon: Building2,
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200'
  },
  admin: {
    label: 'Admin',
    icon: ShieldCheck,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
};

export default function Navbar({
  simulationRunning,
  onToggleSimulation,
  onResetData,
  notifications,
  unreadCount,
  onMarkNotificationRead,
  onMarkAllNotificationsRead
}) {
  const { user, logout } = useAuth();
  const [resetting, setResetting] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const roleMeta = ROLE_META[user?.role] || ROLE_META.commuter;
  const RoleIcon = roleMeta.icon;

  const handleReset = async () => {
    if (window.confirm('Reset database to clean default sample data?')) {
      setResetting(true);
      try {
        await api.resetSeedData();
        if (onResetData) onResetData();
      } catch (e) {
        alert('Reset failed: ' + e.message);
      } finally {
        setResetting(false);
      }
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Logo & Platform Tag */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-extrabold text-lg tracking-tight text-slate-900">
                  Smart<span className="text-blue-600">Sehar</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
              </p>
            </div>
          </div>

          {/* Right Side: Admin Sim Controls + Notification Bell + User Profile + Logout */}
          <div className="flex items-center gap-2.5">
            {user?.role === 'admin' && (
              <div className="hidden md:flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={onToggleSimulation}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    simulationRunning
                      ? 'bg-emerald-500 text-white shadow-xs'
                      : 'bg-white text-slate-700 hover:bg-slate-200'
                  }`}
                  title="Toggle automatic simulated bus movement"
                >
                  {simulationRunning ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Sim Moving</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 text-slate-600" />
                      <span>Sim Paused</span>
                    </>
                  )}
                </button>

                <button
                  onClick={handleReset}
                  disabled={resetting}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-white transition"
                  title="Reset all buses, routes, and civic notices to initial seed"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
                  <span className="hidden lg:inline">{resetting ? 'Resetting...' : 'Reset Data'}</span>
                </button>
              </div>
            )}

            {/* Live Clock Pill */}
            <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-700 text-[11px] font-mono font-semibold tabular-nums">
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              <span>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
            </div>

            {/* Top-Bar Notification Bell */}
            <NotificationBell
              notifications={notifications}
              unreadCount={unreadCount}
              onMarkRead={onMarkNotificationRead}
              onMarkAllRead={onMarkAllNotificationsRead}
            />

            {/* Logged-in User Info + Role Badge */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-1.5">
              <div className="hidden sm:block text-right leading-tight">
                <p className="text-xs font-bold text-slate-900 truncate max-w-[130px]">
                  {user?.name}
                </p>
                <p className="text-[10px] text-slate-500 truncate max-w-[130px]">
                  {user?.email}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold border ${roleMeta.badgeClass}`}
              >
                <RoleIcon className="w-3 h-3" />
                <span>{roleMeta.label}</span>
              </span>
            </div>

            {/* Logout Button */}
            <button
              onClick={logout}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-rose-600 text-white text-xs font-bold transition shadow-xs"
              title="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
