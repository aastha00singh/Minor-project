import React, { useState, useEffect } from 'react';
import MetricCard from '../components/MetricCard';
import OccupancyBadge from '../components/OccupancyBadge';
import { api } from '../services/api';
import {
  ShieldCheck,
  Bus,
  Users,
  AlertTriangle,
  FileText,
  Plus,
  XCircle,
  Trash2,
  Check,
  RefreshCw,
  BellRing,
  Building2,
  Send,
  Image as ImageIcon,
  Pin
} from 'lucide-react';

export default function AdminDashboard({ buses = [], routes = [], onRefresh }) {
  const [activeTab, setActiveTab] = useState('complaints'); // 'complaints' | 'buses' | 'alerts' | 'notices'
  const [stats, setStats] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(false);

  // Complaints Filter
  const [complaintStatusFilter, setComplaintStatusFilter] = useState('All');
  const [complaintCategoryFilter, setComplaintCategoryFilter] = useState('All');

  // Selected Complaint for Status Update Modal
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [newStatus, setNewStatus] = useState('In Progress');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [updatingComplaint, setUpdatingComplaint] = useState(false);

  // Add Bus Modal state
  const [showAddBus, setShowAddBus] = useState(false);
  const [newBusNumber, setNewBusNumber] = useState('');
  const [newRouteId, setNewRouteId] = useState('');
  const [newDriverName, setNewDriverName] = useState('');
  const [newSeating, setNewSeating] = useState(32);
  const [newStanding, setNewStanding] = useState(18);

  // Add Alert Modal state
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertType, setAlertType] = useState('Transit Delay');
  const [alertRoute, setAlertRoute] = useState('All');
  const [alertSeverity, setAlertSeverity] = useState('medium');
  const [alertMessage, setAlertMessage] = useState('');

  // Add Notice Modal state
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeCategory, setNoticeCategory] = useState('General');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticeWards, setNoticeWards] = useState('All Wards');

  useEffect(() => {
    loadAdminData();
  }, []);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, complaintsRes, alertsRes, noticesRes] = await Promise.all([
        api.getStats(),
        api.getComplaints(),
        api.getAllAlerts(),
        api.getNotices({ activeOnly: 'false' })
      ]);
      setStats(statsRes.data);
      setComplaints(complaintsRes.data || []);
      setAlerts(alertsRes.data || []);
      setNotices(noticesRes.data || []);
    } catch (e) {
      console.error('Error loading admin data:', e);
    } finally {
      setLoading(false);
    }
  };

  // Update Complaint Status
  const handleUpdateComplaint = async (e) => {
    e.preventDefault();
    if (!selectedComplaint) return;

    setUpdatingComplaint(true);
    try {
      await api.updateComplaintStatus(selectedComplaint._id, {
        status: newStatus,
        adminRemarks
      });
      setSelectedComplaint(null);
      await loadAdminData();
    } catch (err) {
      alert('Error updating complaint: ' + err.message);
    } finally {
      setUpdatingComplaint(false);
    }
  };

  // Delete Complaint
  const handleDeleteComplaint = async (id) => {
    if (!window.confirm('Delete this complaint permanently?')) return;
    try {
      await api.deleteComplaint(id);
      await loadAdminData();
    } catch (err) {
      alert('Error deleting complaint: ' + err.message);
    }
  };

  // Add New Bus
  const handleCreateBus = async (e) => {
    e.preventDefault();
    if (!newBusNumber || !newRouteId) return;

    try {
      await api.createBus({
        busNumber: newBusNumber,
        routeId: newRouteId,
        driverName: newDriverName || 'Unassigned',
        seatingCapacity: Number(newSeating),
        standingCapacity: Number(newStanding)
      });
      setShowAddBus(false);
      setNewBusNumber('');
      setNewRouteId('');
      setNewDriverName('');
      setNewSeating(32);
      setNewStanding(18);
      if (onRefresh) onRefresh();
      loadAdminData();
    } catch (err) {
      alert('Error creating bus: ' + err.message);
    }
  };

  // Delete Bus
  const handleDeleteBus = async (id) => {
    if (!window.confirm('Are you sure you want to decommission this bus?')) return;
    try {
      await api.deleteBus(id);
      if (onRefresh) onRefresh();
      await loadAdminData();
    } catch (err) {
      alert('Error removing bus: ' + err.message);
    }
  };

  // Delete Alert
  const handleDeleteAlert = async (id) => {
    if (!window.confirm('Delete this service alert?')) return;
    try {
      await api.deleteAlert(id);
      if (onRefresh) onRefresh();
      await loadAdminData();
    } catch (err) {
      alert('Error deleting alert: ' + err.message);
    }
  };

  // Delete / Pin Notice
  const handleDeleteNotice = async (id) => {
    if (!window.confirm('Delete this municipal notice?')) return;
    try {
      await api.deleteNotice(id);
      await loadAdminData();
    } catch (err) {
      alert('Error deleting notice: ' + err.message);
    }
  };

  const handleTogglePinNotice = async (notice) => {
    try {
      await api.updateNotice(notice._id, { isPinned: !notice.isPinned });
      await loadAdminData();
    } catch (err) {
      alert('Error updating notice: ' + err.message);
    }
  };

  // Add Service Alert
  const handleCreateAlert = async (e) => {
    e.preventDefault();
    if (!alertTitle || !alertMessage) return;

    try {
      await api.createAlert({
        title: alertTitle,
        type: alertType,
        routeNumber: alertRoute,
        severity: alertSeverity,
        message: alertMessage,
        createdBy: 'Admin Control Center'
      });
      setShowAlertModal(false);
      setAlertTitle('');
      setAlertMessage('');
      if (onRefresh) onRefresh();
      loadAdminData();
    } catch (err) {
      alert('Error creating alert: ' + err.message);
    }
  };

  // Toggle alert
  const handleToggleAlert = async (alert) => {
    try {
      await api.updateAlert(alert._id, { active: !alert.active });
      loadAdminData();
      if (onRefresh) onRefresh();
    } catch (e) {
      alert('Error toggling alert: ' + e.message);
    }
  };

  // Create Notice
  const handleCreateNotice = async (e) => {
    e.preventDefault();
    if (!noticeTitle || !noticeContent) return;

    try {
      await api.createNotice({
        title: noticeTitle,
        category: noticeCategory,
        content: noticeContent,
        targetWards: noticeWards,
        isPinned: false
      });
      setShowNoticeModal(false);
      setNoticeTitle('');
      setNoticeContent('');
      loadAdminData();
    } catch (err) {
      alert('Error creating notice: ' + err.message);
    }
  };

  // Filtered complaints
  const filteredComplaints = complaints.filter((c) => {
    const matchStatus = complaintStatusFilter === 'All' || c.status === complaintStatusFilter;
    const matchCat = complaintCategoryFilter === 'All' || c.category === complaintCategoryFilter;
    return matchStatus && matchCat;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Admin Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-900">Municipal Admin Command Center</h1>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Superuser View
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Manage city buses, route networks, citizen grievance redressal & public broadcasts
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            loadAdminData();
            if (onRefresh) onRefresh();
          }}
          className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition self-start md:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Sync Real-Time Data</span>
        </button>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Active Transit Fleet"
          value={`${stats?.activeBuses ?? buses.length} / ${stats?.totalBuses ?? buses.length}`}
          subtitle={`${stats?.routesCount ?? routes.length} Corridors Active`}
          icon={Bus}
          color="blue"
        />
        <MetricCard
          title="City Commuter Load"
          value={`${stats?.totalPassengers ?? 0}`}
          subtitle={`Capacity: ${stats?.totalCapacity ?? 0} (${stats?.averageOccupancyPercent ?? 0}% Full)`}
          icon={Users}
          color="emerald"
        />
        <MetricCard
          title="Open Grievances"
          value={`${stats?.openComplaints ?? 0}`}
          subtitle={`Total Logged: ${stats?.totalComplaints ?? 0}`}
          icon={FileText}
          color="amber"
        />
        <MetricCard
          title="Active Alerts & Warnings"
          value={`${stats?.activeAlerts ?? 0}`}
          subtitle={`${stats?.noticesCount ?? 0} Public Notices Live`}
          icon={AlertTriangle}
          color="rose"
        />
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: 'complaints', label: `Citizen Grievances (${complaints.length})`, icon: FileText },
            { id: 'buses', label: `Fleet Management (${buses.length})`, icon: Bus },
            { id: 'alerts', label: `Service Alerts (${alerts.length})`, icon: BellRing },
            { id: 'notices', label: `Public Notices (${notices.length})`, icon: Building2 }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab specific action buttons */}
        <div>
          {activeTab === 'buses' && (
            <button
              onClick={() => setShowAddBus(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Bus</span>
            </button>
          )}

          {activeTab === 'alerts' && (
            <button
              onClick={() => setShowAlertModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Broadcast Alert</span>
            </button>
          )}

          {activeTab === 'notices' && (
            <button
              onClick={() => setShowNoticeModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Publish Notice</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: Complaints Management */}
      {activeTab === 'complaints' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs font-semibold text-slate-500">Status:</span>
              <select
                value={complaintStatusFilter}
                onChange={(e) => setComplaintStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800"
              >
                <option value="All">All Statuses</option>
                <option value="Submitted">Submitted</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs font-semibold text-slate-500">Category:</span>
              <select
                value={complaintCategoryFilter}
                onChange={(e) => setComplaintCategoryFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800"
              >
                <option value="All">All Categories</option>
                <option value="Road Maintenance">Road Maintenance</option>
                <option value="Sanitation & Garbage">Sanitation & Garbage</option>
                <option value="Water Supply">Water Supply</option>
                <option value="Street Light">Street Light</option>
                <option value="Public Transport">Public Transport</option>
                <option value="Drainage & Sewerage">Drainage & Sewerage</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-y border-slate-200">
                <tr>
                  <th className="py-3 px-3">Tracking Code</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Issue Title & Locality</th>
                  <th className="py-3 px-3">Citizen Contact</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Admin Remarks</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredComplaints.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      No complaints matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredComplaints.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-3 font-mono font-bold text-slate-900">
                        {c.trackingCode}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[11px]">
                          {c.category}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <p className="font-bold text-slate-900">{c.title}</p>
                          {c.imageUrl && (
                            <span
                              title="Photo attached"
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold"
                            >
                              <ImageIcon className="w-3 h-3" />
                              Photo
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{c.locality}</p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-slate-800">{c.citizenName}</p>
                        <p className="text-[11px] text-slate-400">{c.citizenPhone || 'No Phone'}</p>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                            c.status === 'Resolved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : c.status === 'In Progress'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 max-w-[200px] truncate text-slate-600">
                        {c.adminRemarks || <span className="text-slate-400 italic">None</span>}
                      </td>
                      <td className="py-3 px-3 text-right space-x-2">
                        <button
                          onClick={() => {
                            setSelectedComplaint(c);
                            setNewStatus(c.status);
                            setAdminRemarks(c.adminRemarks || '');
                          }}
                          className="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg font-bold transition"
                        >
                          Review & Update
                        </button>
                        <button
                          onClick={() => handleDeleteComplaint(c._id)}
                          className="p-1 text-slate-400 hover:text-rose-600 transition"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Fleet Management (Buses) */}
      {activeTab === 'buses' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-extrabold text-slate-900 text-base">Municipal Public Transit Buses</h3>
            <span className="text-xs text-slate-500">Live Telemetry & Capacity Controls</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-y border-slate-200">
                <tr>
                  <th className="py-3 px-3">Bus Number</th>
                  <th className="py-3 px-3">Route</th>
                  <th className="py-3 px-3">Driver Name</th>
                  <th className="py-3 px-3">Capacity (Seats / Standing)</th>
                  <th className="py-3 px-3">Live Passengers</th>
                  <th className="py-3 px-3">Crowd Status</th>
                  <th className="py-3 px-3">Trip Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {buses.map((bus) => (
                  <tr key={bus._id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-3 font-extrabold text-slate-900">{bus.busNumber}</td>
                    <td className="py-3 px-3">
                      <span
                        className="px-2 py-0.5 rounded text-white text-[11px] font-bold"
                        style={{ backgroundColor: bus.route?.color || '#2563eb' }}
                      >
                        Route {bus.routeNumber}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-700">{bus.driverName}</td>
                    <td className="py-3 px-3 text-slate-600">
                      {bus.seatingCapacity} seats + {bus.standingCapacity} standing
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-900">{bus.passengerCount}</td>
                    <td className="py-3 px-3">
                      <OccupancyBadge status={bus.crowdStatus} crowdLevel={bus.crowdLevel} />
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-700">{bus.tripStatus}</td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => handleDeleteBus(bus._id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                        title="Decommission Bus"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Alerts Management */}
      {activeTab === 'alerts' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-extrabold text-slate-900 text-base">Active Alerts & Advisories</h3>
            <span className="text-xs text-slate-500">Immediate commuter notifications</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {alerts.map((alert) => (
              <div
                key={alert._id}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                      {alert.type}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleToggleAlert(alert)}
                        className={`text-xs font-bold px-2 py-0.5 rounded-full transition ${
                          alert.active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {alert.active ? 'Active' : 'Dismissed'}
                      </button>
                      <button
                        onClick={() => handleDeleteAlert(alert._id)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition"
                        title="Delete Alert"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm">{alert.title}</h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{alert.message}</p>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-200 text-[11px] text-slate-400 flex items-center justify-between">
                  <span>Author: {alert.createdBy}</span>
                  <span>Route: {alert.routeNumber}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Public Notices */}
      {activeTab === 'notices' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-extrabold text-slate-900 text-base">Public Municipal Notices</h3>
            <span className="text-xs text-slate-500">Official citizen advisories</span>
          </div>

          <div className="space-y-3">
            {notices.map((n) => (
              <div key={n._id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                      {n.category}
                    </span>
                    <h4 className="font-bold text-slate-900 text-sm">{n.title}</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400">
                      {new Date(n.createdAt).toLocaleDateString()}
                    </span>
                    <button
                      onClick={() => handleTogglePinNotice(n)}
                      className={`p-1 rounded transition ${
                        n.isPinned ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400 hover:text-indigo-600'
                      }`}
                      title={n.isPinned ? 'Unpin Notice' : 'Pin Notice'}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteNotice(n._id)}
                      className="p-1 text-slate-400 hover:text-rose-600 transition"
                      title="Delete Notice"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-600 mt-2">{n.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: Review & Update Complaint Status */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-mono font-bold text-slate-400">
                  {selectedComplaint.trackingCode}
                </span>
                <h3 className="font-extrabold text-slate-900 text-base">
                  Update Grievance Status
                </h3>
              </div>
              <button
                onClick={() => setSelectedComplaint(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-800"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateComplaint} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Issue Title & Details:
                </label>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                  <p className="text-xs font-bold text-slate-900">{selectedComplaint.title}</p>
                  <p className="text-[11px] text-slate-600">{selectedComplaint.description}</p>
                </div>
              </div>

              {selectedComplaint.imageUrl && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Citizen Photo Attachment:
                  </label>
                  <a
                    href={selectedComplaint.imageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-xl overflow-hidden border border-slate-200 bg-slate-50 hover:opacity-95 transition"
                  >
                    <img
                      src={selectedComplaint.imageUrl}
                      alt="Citizen grievance attachment"
                      className="w-full max-h-48 object-cover"
                    />
                  </a>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Grievance Redressal Status *
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                >
                  <option value="Submitted">Submitted (Under Review)</option>
                  <option value="In Progress">In Progress (Inspection & Work Assigned)</option>
                  <option value="Resolved">Resolved (Repairs Verified Complete)</option>
                  <option value="Rejected">Rejected (Out of Municipal Jurisdiction)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Official Municipal Action Remarks *
                </label>
                <textarea
                  required
                  rows={3}
                  value={adminRemarks}
                  onChange={(e) => setAdminRemarks(e.target.value)}
                  placeholder="e.g. Zonal maintenance unit #4 patched the pothole with rapid bitumen on Oct 14."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500"
                ></textarea>
                <p className="text-[11px] text-slate-400 mt-1">
                  These remarks will appear directly in the citizen's tracking portal.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedComplaint(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingComplaint}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{updatingComplaint ? 'Saving...' : 'Save & Publish Update'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Add New Bus */}
      {showAddBus && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-slate-900 text-base">Commission New Bus</h3>
              <button
                onClick={() => setShowAddBus(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBus} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Bus Registration # *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. DL-04-D-9901"
                  value={newBusNumber}
                  onChange={(e) => setNewBusNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold uppercase"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assigned Route *</label>
                <select
                  required
                  value={newRouteId}
                  onChange={(e) => setNewRouteId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                >
                  <option value="">Select Route Corridor</option>
                  {routes.map((r) => (
                    <option key={r._id} value={r._id}>
                      Route {r.routeNumber}: {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assigned Driver</label>
                <input
                  type="text"
                  placeholder="e.g. Mohan Lal"
                  value={newDriverName}
                  onChange={(e) => setNewDriverName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Seating Capacity</label>
                  <input
                    type="number"
                    min="10"
                    max="60"
                    value={newSeating}
                    onChange={(e) => setNewSeating(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Standing Capacity</label>
                  <input
                    type="number"
                    min="0"
                    max="40"
                    value={newStanding}
                    onChange={(e) => setNewStanding(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddBus(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs"
                >
                  Commission Bus
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Broadcast Service Alert */}
      {showAlertModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-slate-900 text-base">Broadcast Service Alert</h3>
              <button
                onClick={() => setShowAlertModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAlert} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Alert Headline *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Route 101: 20-min delay due to road diversion"
                  value={alertTitle}
                  onChange={(e) => setAlertTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Alert Type</label>
                  <select
                    value={alertType}
                    onChange={(e) => setAlertType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="Transit Delay">Transit Delay</option>
                    <option value="Route Diversion">Route Diversion</option>
                    <option value="Civic Emergency">Civic Emergency</option>
                    <option value="Weather Advisory">Weather Advisory</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Severity</label>
                  <select
                    value={alertSeverity}
                    onChange={(e) => setAlertSeverity(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Route</label>
                <select
                  value={alertRoute}
                  onChange={(e) => setAlertRoute(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="All">All Routes</option>
                  {routes.map((r) => (
                    <option key={r._id} value={r.routeNumber}>
                      Route {r.routeNumber} ({r.name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Detailed Message *</label>
                <textarea
                  required
                  rows={3}
                  value={alertMessage}
                  onChange={(e) => setAlertMessage(e.target.value)}
                  placeholder="Explain the disruption, affected stops, and advice for commuters..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                ></textarea>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAlertModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-xs flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Broadcast Now</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Publish Notice */}
      {showNoticeModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-slate-900 text-base">Publish Municipal Notice</h3>
              <button
                onClick={() => setShowNoticeModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNotice} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notice Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Monsoon stormwater drain clearing completed"
                  value={noticeTitle}
                  onChange={(e) => setNoticeTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={noticeCategory}
                    onChange={(e) => setNoticeCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="General">General</option>
                    <option value="Water">Water</option>
                    <option value="Sanitation">Sanitation</option>
                    <option value="Traffic">Traffic</option>
                    <option value="Emergency">Emergency</option>
                    <option value="Health">Health</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Wards</label>
                  <input
                    type="text"
                    value={noticeWards}
                    onChange={(e) => setNoticeWards(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    placeholder="All Wards or Ward 4"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notice Body *</label>
                <textarea
                  required
                  rows={3}
                  value={noticeContent}
                  onChange={(e) => setNoticeContent(e.target.value)}
                  placeholder="Full text of the municipal advisory..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                ></textarea>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNoticeModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs"
                >
                  Publish Notice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
