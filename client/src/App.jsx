import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import AlertBanner from './components/AlertBanner';
import LoginPage from './pages/LoginPage';
import CommuterDashboard from './pages/CommuterDashboard';
import DriverConsole from './pages/DriverConsole';
import CitizenPortal from './pages/CitizenPortal';
import AdminDashboard from './pages/AdminDashboard';
import { api } from './services/api';

function MainApp() {
  const { user, role, authLoading } = useAuth();
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [simulationRunning, setSimulationRunning] = useState(true);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.getNotifications();
      setNotifications(res.data || []);
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // Ignore transient poll errors
    }
  }, [user]);

  const fetchData = useCallback(async () => {
    if (!user) return;
    try {
      const [busesRes, routesRes, alertsRes, simRes, notifRes] = await Promise.all([
        api.getBuses(),
        api.getRoutes(),
        api.getActiveAlerts(),
        api.getSimulationStatus(),
        api.getNotifications()
      ]);
      setBuses(busesRes.data || []);
      setRoutes(routesRes.data || []);
      setAlerts(alertsRes.data || []);
      setSimulationRunning(simRes.isRunning);
      setNotifications(notifRes.data || []);
      setUnreadCount(notifRes.unreadCount || 0);
    } catch (err) {
      console.error('Error fetching telemetry:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setBuses([]);
      setRoutes([]);
      setAlerts([]);
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchData();

    const interval = setInterval(() => {
      api.getBuses().then((res) => {
        if (res.data) setBuses(res.data);
      }).catch(() => {});

      api.getActiveAlerts().then((res) => {
        if (res.data) setAlerts(res.data);
      }).catch(() => {});

      fetchNotifications();
    }, 5000);

    return () => clearInterval(interval);
  }, [user, fetchData, fetchNotifications]);

  const handleToggleSimulation = async () => {
    try {
      const res = await api.toggleSimulation();
      setSimulationRunning(res.isRunning);
    } catch (e) {
      console.error('Error toggling simulation:', e.message);
    }
  };

  const handleDismissAlert = (alertId) => {
    setAlerts((prev) => prev.filter((a) => a._id !== alertId));
  };

  const handleMarkNotificationRead = async (id) => {
    try {
      await api.markNotificationRead(id);
      await fetchNotifications();
    } catch {
      // Ignore
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      await api.markAllNotificationsRead();
      await fetchNotifications();
    } catch {
      // Ignore
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl px-6 py-4 border border-slate-200 shadow-xs flex items-center gap-3 text-xs font-bold text-slate-700">
          <span className="w-4 h-4 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
          <span>Verifying SmartSehar session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col selection:bg-blue-600 selection:text-white">
      <Navbar
        simulationRunning={simulationRunning}
        onToggleSimulation={handleToggleSimulation}
        onResetData={fetchData}
        notifications={notifications}
        unreadCount={unreadCount}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <AlertBanner alerts={alerts} onDismiss={handleDismissAlert} />

        {role === 'commuter' && (
          <CommuterDashboard
            buses={buses}
            routes={routes}
            onRefresh={fetchData}
            loading={loading}
          />
        )}

        {role === 'driver' && (
          <DriverConsole
            buses={buses}
            routes={routes}
            onRefresh={fetchData}
          />
        )}

        {role === 'citizen' && (
          <CitizenPortal />
        )}

        {role === 'admin' && (
          <AdminDashboard
            buses={buses}
            routes={routes}
            onRefresh={fetchData}
          />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 mt-12 py-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-slate-800">Smart Sehar Platform</span>
            <span>•</span>
            <span>Public Transit & Municipal Civic Portal</span>
          </div>

          <div className="flex items-center gap-3 text-slate-600 flex-wrap justify-center font-medium">
            <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px]">React + Vite</span>
            <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px]">Node.js + Express</span>
            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px] font-bold">
              MongoDB Atlas
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px]">Leaflet GIS</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
