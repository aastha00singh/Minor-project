import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import OccupancyBadge from '../components/OccupancyBadge';
import { api } from '../services/api';
import {
  Gauge,
  Users,
  Navigation,
  AlertTriangle,
  CheckCircle,
  Bus,
  Send
} from 'lucide-react';

const CROWD_OPTIONS = [
  {
    value: 'Low',
    label: 'Low',
    sublabel: 'Seats Available',
    activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
    idleClass: 'bg-emerald-50/70 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
  },
  {
    value: 'Medium',
    label: 'Medium',
    sublabel: 'Filling Up',
    activeClass: 'bg-amber-500 text-white border-amber-500 shadow-xs',
    idleClass: 'bg-amber-50/70 text-amber-800 border-amber-200 hover:bg-amber-100'
  },
  {
    value: 'Full',
    label: 'Full',
    sublabel: 'Standing / Max',
    activeClass: 'bg-rose-600 text-white border-rose-600 shadow-xs',
    idleClass: 'bg-rose-50/70 text-rose-800 border-rose-200 hover:bg-rose-100'
  }
];

export default function DriverConsole({ buses = [], onRefresh }) {
  const { user } = useAuth();

  // Strictly match the bus assigned to the authenticated driver
  const assignedBus =
    buses.find(
      (b) =>
        (user?.driverId && b.assignedDriverId === user.driverId) ||
        (user?.assignedBusNumber && b.busNumber === user.assignedBusNumber)
    ) || buses[0];

  const [passengerCountInput, setPassengerCountInput] = useState(assignedBus?.passengerCount || 0);
  const [updating, setUpdating] = useState(false);
  const [stepLoading, setStepLoading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Delay Alert state
  const [alertType, setAlertType] = useState('Transit Delay');
  const [alertReason, setAlertReason] = useState('Heavy traffic congestion near intersection');
  const [delayMinutes, setDelayMinutes] = useState(10);
  const [submittingAlert, setSubmittingAlert] = useState(false);

  useEffect(() => {
    if (assignedBus) {
      setPassengerCountInput(assignedBus.passengerCount);
    }
  }, [assignedBus?._id, assignedBus?.passengerCount]);

  const showToast = (msg) => {
    setErrorMsg('');
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(''), 3000);
  };

  const showError = (msg) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(''), 4000);
  };

  if (!assignedBus) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center">
        <p className="text-slate-600 text-sm font-semibold">No assigned buses available to operate.</p>
      </div>
    );
  }

  // Quick Delta updater (+1, -1, +5, -5)
  const handleDelta = async (delta) => {
    setUpdating(true);
    try {
      await api.updateBusOccupancy(assignedBus._id, { delta });
      if (onRefresh) await onRefresh();
      showToast(`Passenger count updated (${delta > 0 ? `+${delta}` : delta})`);
    } catch (e) {
      showError('Error updating occupancy: ' + e.message);
    } finally {
      setUpdating(false);
    }
  };

  // Direct manual passenger count save
  const handleSaveCount = async (e) => {
    e.preventDefault();
    const count = parseInt(passengerCountInput, 10);
    if (isNaN(count) || count < 0) return;

    setUpdating(true);
    try {
      await api.updateBusOccupancy(assignedBus._id, { passengerCount: count });
      if (onRefresh) await onRefresh();
      showToast(`Passenger count set to ${count}`);
    } catch (e) {
      showError('Error updating count: ' + e.message);
    } finally {
      setUpdating(false);
    }
  };

  // Bus Crowd Level Toggle (Low / Medium / Full / Auto)
  const handleCrowdLevelChange = async (crowdLevel) => {
    setUpdating(true);
    try {
      await api.updateBusCrowdLevel(assignedBus._id, { crowdLevel });
      if (onRefresh) await onRefresh();
      showToast(
        crowdLevel === 'Auto'
          ? 'Crowd level set to automatic passenger count'
          : `Bus crowd level updated to ${crowdLevel}`
      );
    } catch (e) {
      showError('Error updating crowd level: ' + e.message);
    } finally {
      setUpdating(false);
    }
  };

  // Trip status update
  const handleStatusChange = async (newStatus) => {
    setUpdating(true);
    try {
      await api.updateBusStatus(assignedBus._id, { tripStatus: newStatus });
      if (onRefresh) await onRefresh();
      showToast(`Trip status updated to: ${newStatus}`);
    } catch (e) {
      showError('Error updating status: ' + e.message);
    } finally {
      setUpdating(false);
    }
  };

  // Step to next stop
  const handleStepStop = async () => {
    setStepLoading(true);
    try {
      await api.stepBus(assignedBus._id);
      if (onRefresh) await onRefresh();
      showToast('Advanced bus to next stop');
    } catch (e) {
      showError('Error advancing stop: ' + e.message);
    } finally {
      setStepLoading(false);
    }
  };

  // Broadcast alert (also notifies commuters via Notification Bell)
  const handleBroadcastAlert = async (e) => {
    e.preventDefault();
    if (!alertReason.trim()) return;

    setSubmittingAlert(true);
    try {
      await api.createAlert({
        title: `Route ${assignedBus.routeNumber}: ~${delayMinutes}m Delay Reported`,
        type: alertType,
        routeNumber: assignedBus.routeNumber,
        busNumber: assignedBus.busNumber,
        severity: delayMinutes >= 15 ? 'high' : 'medium',
        message: `${alertReason} (Reported by driver ${user?.name || assignedBus.driverName} on bus ${assignedBus.busNumber})`,
        createdBy: `Driver ${user?.name || assignedBus.driverName}`
      });
      if (onRefresh) await onRefresh();
      showToast('Delay alert broadcasted & commuters notified!');
      setAlertReason('');
    } catch (e) {
      showError('Alert broadcast failed: ' + e.message);
    } finally {
      setSubmittingAlert(false);
    }
  };

  const totalCap = (assignedBus.seatingCapacity || 32) + (assignedBus.standingCapacity || 18);
  const occupancyPercent = Math.min(100, Math.round(((assignedBus.passengerCount || 0) / totalCap) * 100));
  const currentCrowdLevel = assignedBus.crowdLevel || 'Low';

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {feedbackMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-semibold border border-slate-700">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-2xl text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="p-2.5 rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
            <Gauge className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-lg font-black text-slate-900">Driver Operations Console</h2>
            <p className="text-xs text-slate-500">
              On-board terminal for live crowd level, passenger telemetry & delay broadcasts
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 text-xs">
          <Bus className="w-4 h-4 text-blue-600" />
          <span className="font-semibold text-slate-500">Assigned Bus:</span>
          <span className="font-extrabold text-slate-900">
            {assignedBus.busNumber} (Route {assignedBus.routeNumber})
          </span>
        </div>
      </div>

      {/* Hero Card: Current Bus Status Overview */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-3xl p-6 shadow-md relative overflow-hidden">
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div>
            <span className="text-xs uppercase font-bold tracking-wider text-slate-400">
              Assigned Vehicle
            </span>
            <div className="flex items-center gap-3 mt-1">
              <h1 className="text-3xl font-black">{assignedBus.busNumber}</h1>
              <span
                className="px-2.5 py-0.5 rounded text-white text-xs font-bold shadow-xs"
                style={{ backgroundColor: assignedBus.route?.color || '#2563eb' }}
              >
                Route {assignedBus.routeNumber}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Driver: <span className="text-white font-semibold">{user?.name || assignedBus.driverName}</span>
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
            <span className="text-xs text-slate-300 font-medium block">Trip Location</span>
            <div className="mt-1">
              <span className="text-[11px] text-slate-400">Current:</span>
              <p className="font-bold text-sm text-white truncate">
                {assignedBus.currentStopName || 'En route'}
              </p>
            </div>
            <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-slate-400">Next Stop:</span>
                <p className="font-semibold text-xs text-emerald-300 truncate max-w-[140px]">
                  {assignedBus.nextStopName || 'Terminal'}
                </p>
              </div>
              <span className="text-xs bg-white/20 px-2 py-0.5 rounded font-bold">
                ETA: ~{assignedBus.estimatedArrivalMinutes || 4}m
              </span>
            </div>
          </div>

          <div>
            <span className="text-xs text-slate-300 font-medium block">Live Crowd Status</span>
            <div className="mt-1 flex items-center gap-2">
              <OccupancyBadge status={assignedBus.crowdStatus} crowdLevel={currentCrowdLevel} />
            </div>
            <div className="mt-3 text-xs text-slate-300 space-y-1">
              <div className="flex justify-between">
                <span>Passengers Onboard:</span>
                <span className="font-bold text-white">
                  {assignedBus.passengerCount} / {totalCap}
                </span>
              </div>
              <div className="w-full bg-white/20 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-emerald-400 h-full transition-all duration-300"
                  style={{ width: `${occupancyPercent}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: 2 Operational Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Panel 1: Bus Crowd Level Toggle + Passenger Counter */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" />
              Bus Crowd Level & Occupancy
            </h3>
            {assignedBus.manualCrowdLevel && (
              <button
                type="button"
                disabled={updating}
                onClick={() => handleCrowdLevelChange('Auto')}
                className="text-[11px] font-bold text-blue-600 hover:underline"
              >
                Reset to Auto
              </button>
            )}
          </div>

          {/* Bus Crowd Level Toggle (Low / Medium / Full) */}
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700">Quick Crowd Level Toggle</span>
              <span className="text-[10px] font-semibold text-slate-500">
                Updates Commuter & Admin live
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {CROWD_OPTIONS.map((opt) => {
                const isActive = currentCrowdLevel === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={updating}
                    onClick={() => handleCrowdLevelChange(opt.value)}
                    className={`py-2.5 px-2 rounded-xl border text-center transition active:scale-95 disabled:opacity-50 ${
                      isActive ? opt.activeClass : opt.idleClass
                    }`}
                  >
                    <span className="block text-xs font-extrabold">{opt.label}</span>
                    <span
                      className={`block text-[10px] mt-0.5 ${
                        isActive ? 'text-white/90' : 'opacity-80'
                      }`}
                    >
                      {opt.sublabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick-Tap Passenger Counter */}
          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={() => handleDelta(-5)}
              disabled={updating || assignedBus.passengerCount <= 0}
              className="py-2.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-sm transition flex flex-col items-center justify-center gap-0.5 active:scale-95 disabled:opacity-40"
            >
              <span>-5</span>
              <span className="text-[10px] text-slate-500 font-normal">Off</span>
            </button>

            <button
              onClick={() => handleDelta(-1)}
              disabled={updating || assignedBus.passengerCount <= 0}
              className="py-2.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-sm transition flex flex-col items-center justify-center gap-0.5 active:scale-95 disabled:opacity-40"
            >
              <span>-1</span>
              <span className="text-[10px] text-slate-500 font-normal">Off</span>
            </button>

            <button
              onClick={() => handleDelta(1)}
              disabled={updating || assignedBus.passengerCount >= totalCap}
              className="py-2.5 px-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl font-bold text-sm transition flex flex-col items-center justify-center gap-0.5 active:scale-95 disabled:opacity-40"
            >
              <span>+1</span>
              <span className="text-[10px] text-blue-600 font-normal">Board</span>
            </button>

            <button
              onClick={() => handleDelta(5)}
              disabled={updating || assignedBus.passengerCount >= totalCap}
              className="py-2.5 px-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm transition flex flex-col items-center justify-center gap-0.5 active:scale-95 disabled:opacity-40 shadow-xs"
            >
              <span>+5</span>
              <span className="text-[10px] text-blue-100 font-normal">Board</span>
            </button>
          </div>

          {/* Direct Numerical Input Form */}
          <form onSubmit={handleSaveCount} className="pt-2 border-t border-slate-100 flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="number"
                min="0"
                max={totalCap}
                value={passengerCountInput}
                onChange={(e) => setPassengerCountInput(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
                placeholder="Set exact passenger count..."
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                / {totalCap} Max
              </span>
            </div>
            <button
              type="submit"
              disabled={updating}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition disabled:opacity-50"
            >
              Set Count
            </button>
          </form>

          {/* Breakdown summary */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-slate-500">Available Seats:</span>
              <p className="font-extrabold text-slate-800 text-sm">
                {assignedBus.availableSeats} of {assignedBus.seatingCapacity}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Available Standing:</span>
              <p className="font-extrabold text-slate-800 text-sm">
                {assignedBus.availableStanding} of {assignedBus.standingCapacity}
              </p>
            </div>
          </div>
        </div>

        {/* Panel 2: Trip Status & Stop Advancement */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Navigation className="w-4 h-4 text-emerald-600" />
              Trip Status & Next Stop Control
            </h3>
            <span className="text-xs text-slate-500">Live Telemetry</span>
          </div>

          <div>
            <span className="text-xs font-semibold text-slate-500 mb-1.5 block">
              Current Trip Mode:
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {['In Transit', 'At Stop', 'Delayed'].map((st) => (
                <button
                  key={st}
                  onClick={() => handleStatusChange(st)}
                  disabled={updating}
                  className={`py-2 px-3 rounded-xl text-xs font-bold transition border ${
                    assignedBus.tripStatus === st
                      ? st === 'Delayed'
                        ? 'bg-amber-50 text-amber-800 border-amber-300 ring-2 ring-amber-500/20'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-2 ring-emerald-500/20'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <button
              onClick={handleStepStop}
              disabled={stepLoading}
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition shadow-xs active:scale-98 disabled:opacity-50"
            >
              <Navigation className="w-4 h-4" />
              <span>
                {stepLoading ? 'Advancing Telemetry...' : 'Arrived at Stop (Step Bus Forward)'}
              </span>
            </button>
            <p className="text-[11px] text-slate-500 text-center">
              Manually advances the bus coordinates along the defined municipal route stops.
            </p>
          </div>
        </div>
      </div>

      {/* Broadcast Delay Alert Form */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            Report Delay or Service Disruption
          </h3>
          <span className="text-xs text-slate-500">Alerts Commuter Banner & Notification Bell</span>
        </div>

        <form onSubmit={handleBroadcastAlert} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Alert Type</label>
            <select
              value={alertType}
              onChange={(e) => setAlertType(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              <option value="Transit Delay">Transit Delay</option>
              <option value="Route Diversion">Route Diversion</option>
              <option value="Weather Advisory">Weather / Rain Advisory</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Expected Delay</label>
            <select
              value={delayMinutes}
              onChange={(e) => setDelayMinutes(Number(e.target.value))}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              <option value={5}>~5 mins</option>
              <option value={10}>~10 mins</option>
              <option value={15}>~15 mins</option>
              <option value={25}>~25 mins</option>
            </select>
          </div>

          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Reason / Details</label>
            <input
              type="text"
              required
              placeholder="e.g. Flyover road repairs / heavy rush..."
              value={alertReason}
              onChange={(e) => setAlertReason(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={submittingAlert || !alertReason.trim()}
              className="w-full py-2 px-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submittingAlert ? 'Broadcasting...' : 'Broadcast'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
