import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Building2,
  Droplet,
  Trash2,
  PhoneCall,
  FileText,
  Search,
  CheckCircle2,
  AlertCircle,
  Send,
  Copy,
  Check,
  Filter,
  Calendar,
  ImagePlus,
  X,
  ClipboardList
} from 'lucide-react';

// Compress uploaded images client-side so MongoDB/Vercel payloads stay compact
const compressImageFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxDim = 1024;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

export default function CitizenPortal() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('schedules'); // 'schedules' | 'submit' | 'my' | 'track' | 'helplines' | 'notices'
  const [schedules, setSchedules] = useState([]);
  const [scheduleType, setScheduleType] = useState('Water Supply');
  const [selectedWard, setSelectedWard] = useState('All');
  const [notices, setNotices] = useState([]);
  const [emergencyContacts, setEmergencyContacts] = useState([]);
  const [myComplaints, setMyComplaints] = useState([]);
  const [loading, setLoading] = useState(false);

  // Submit Complaint State
  const [category, setCategory] = useState('Road Maintenance');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [locality, setLocality] = useState('');
  const [landmark, setLandmark] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [citizenName, setCitizenName] = useState(user?.name || '');
  const [citizenPhone, setCitizenPhone] = useState(user?.phone || '');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedCode, setSubmittedCode] = useState(null);
  const [copied, setCopied] = useState(false);

  // Track Complaint State
  const [trackInput, setTrackInput] = useState('');
  const [trackedComplaint, setTrackedComplaint] = useState(null);
  const [trackError, setTrackError] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);

  useEffect(() => {
    loadCivicData();
  }, [scheduleType]);

  useEffect(() => {
    loadMyComplaints();
  }, []);

  const loadCivicData = async () => {
    setLoading(true);
    try {
      const [schedRes, noticesRes, contactRes] = await Promise.all([
        api.getSchedules({ type: scheduleType }),
        api.getNotices(),
        api.getEmergencyContacts()
      ]);
      setSchedules(schedRes.data || []);
      setNotices(noticesRes.data || []);
      setEmergencyContacts(contactRes.data || []);
    } catch (err) {
      console.error('Error fetching civic data:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadMyComplaints = async () => {
    try {
      const res = await api.getMyComplaints();
      setMyComplaints(res.data || []);
    } catch {
      // Ignore if unavailable
    }
  };

  const handleImageFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubmitError('');
    if (!file.type.startsWith('image/')) {
      setSubmitError('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }
    try {
      const dataUrl = await compressImageFile(file);
      setImageUrl(dataUrl);
    } catch (err) {
      setSubmitError(err.message || 'Could not process image attachment.');
    }
  };

  // Submit complaint handler
  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    if (!title || !description || !locality || !citizenName) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await api.submitComplaint({
        category,
        title,
        description,
        locality,
        landmark,
        imageUrl,
        citizenName,
        citizenPhone
      });
      setSubmittedCode(res.trackingCode);
      setTitle('');
      setDescription('');
      setLocality('');
      setLandmark('');
      setImageUrl('');
      loadMyComplaints();
    } catch (err) {
      setSubmitError(err.message || 'Failed to submit complaint');
    } finally {
      setSubmitting(false);
    }
  };

  // Fetch complaint by explicit code (avoids stale state bugs)
  const fetchComplaintByCode = async (code) => {
    const cleanCode = (code || '').trim();
    if (!cleanCode) return;

    setTrackingLoading(true);
    setTrackError('');
    setTrackedComplaint(null);
    try {
      const res = await api.trackComplaint(cleanCode);
      setTrackedComplaint(res.data);
    } catch (err) {
      setTrackError(err.message || 'Complaint not found. Please check tracking code.');
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleTrackSearch = async (e) => {
    if (e) e.preventDefault();
    await fetchComplaintByCode(trackInput);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const wardOptions = ['All', ...new Set(schedules.map((s) => s.ward))];
  const filteredSchedules = schedules.filter(
    (s) => selectedWard === 'All' || s.ward === selectedWard
  );

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Banner & Tab Navigation */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900">
                Citizen Civic Services & Grievance Cell
              </h1>
              <p className="text-xs text-slate-500">
                Official municipal portal for water supply schedules, waste management & complaint redressal
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              setActiveTab('submit');
              setSubmittedCode(null);
              setSubmitError('');
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-xs self-start md:self-auto"
          >
            <FileText className="w-4 h-4" />
            <span>File Civic Complaint</span>
          </button>
        </div>

        {/* Sub-tabs navigation */}
        <div className="flex items-center gap-2 pt-4 overflow-x-auto">
          {[
            { id: 'schedules', label: 'Civic Schedules', icon: Calendar },
            { id: 'submit', label: 'Submit Complaint', icon: FileText },
            { id: 'my', label: `My Grievances (${myComplaints.length})`, icon: ClipboardList },
            { id: 'track', label: 'Track Grievance', icon: Search },
            { id: 'helplines', label: 'Emergency Helplines', icon: PhoneCall },
            { id: 'notices', label: 'Public Notices', icon: AlertCircle }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Civic Schedules */}
      {activeTab === 'schedules' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl w-full sm:w-auto">
              <button
                onClick={() => setScheduleType('Water Supply')}
                className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  scheduleType === 'Water Supply'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Droplet className="w-3.5 h-3.5" />
                <span>Water Supply</span>
              </button>
              <button
                onClick={() => setScheduleType('Waste Collection')}
                className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  scheduleType === 'Waste Collection'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Waste Collection</span>
              </button>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs font-semibold text-slate-600">Filter Ward:</span>
              <select
                value={selectedWard}
                onChange={(e) => setSelectedWard(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800"
              >
                {wardOptions.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-xs font-semibold text-slate-500">
              Loading civic schedules...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredSchedules.map((item) => (
                <div
                  key={item._id}
                  className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {item.ward}
                      </span>
                      <h3 className="font-extrabold text-slate-900 text-base">{item.locality}</h3>
                    </div>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        item.status === 'Normal'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : item.status === 'Low Pressure'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Supply / Pickup Window:</span>
                      <span className="font-bold text-slate-900">{item.timing}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Schedule Days:</span>
                      <span className="font-semibold text-slate-800">{item.days}</span>
                    </div>
                  </div>

                  {item.notes && (
                    <p className="text-xs text-slate-600 bg-amber-50/50 p-2.5 rounded-xl border border-amber-100">
                      {item.notes}
                    </p>
                  )}

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Supervisor: {item.inChargeName}</span>
                    <a
                      href={`tel:${item.helpline}`}
                      className="font-bold text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <PhoneCall className="w-3 h-3" />
                      {item.helpline}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Submit Complaint (with Photo Attachment) */}
      {activeTab === 'submit' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs max-w-3xl mx-auto">
          {submittedCode ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900">Grievance Registered Successfully!</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  Your complaint has been logged into the Smart Sehar central civic registry and
                  dispatched to the respective zonal municipal team.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 max-w-sm mx-auto flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Your Tracking Code
                  </span>
                  <span className="text-xl font-mono font-black text-slate-900 tracking-wider">
                    {submittedCode}
                  </span>
                </div>
                <button
                  onClick={() => copyToClipboard(submittedCode)}
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-bold text-slate-700 flex items-center gap-1.5 transition"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div className="flex items-center justify-center gap-3 pt-4">
                <button
                  onClick={() => {
                    setTrackInput(submittedCode);
                    setActiveTab('track');
                    fetchComplaintByCode(submittedCode);
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-xs"
                >
                  Track Live Status
                </button>
                <button
                  onClick={() => setSubmittedCode(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  Submit Another
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitComplaint} className="space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-base font-extrabold text-slate-900">
                  File a New Municipal Complaint
                </h3>
                <p className="text-xs text-slate-500">
                  Report road potholes, broken streetlights, water supply faults, garbage issues, or public transport delays.
                </p>
              </div>

              {submitError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Grievance Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                  >
                    <option value="Road Maintenance">Road Maintenance (Potholes, resurfacing)</option>
                    <option value="Sanitation & Garbage">Sanitation & Garbage (Overflowing bins, collection)</option>
                    <option value="Water Supply">Water Supply (Pipeline burst, low pressure)</option>
                    <option value="Street Light">Street Light (Dark lamps, electrical hazard)</option>
                    <option value="Public Transport">Public Transport (Bus skips, shelter repairs)</option>
                    <option value="Drainage & Sewerage">Drainage & Sewerage (Clogged storm drain)</option>
                    <option value="Other">Other Civic Grievance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Short Issue Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Deep pothole causing hazard near gate"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Detailed Description *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe the issue, how long it has persisted, and exact specifics..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500"
                ></textarea>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Locality / Ward / Sector *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ward 4, Suddhowala Sector 3"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Landmark (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Opposite Post Office, Pole #24"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                  />
                </div>
              </div>

              {/* Photo / Image Attachment Section */}
              <div className="bg-slate-50/90 rounded-2xl p-4 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <ImagePlus className="w-4 h-4 text-blue-600" />
                    <span>Photo Evidence (Optional URL or Upload)</span>
                  </label>
                  <label className="cursor-pointer px-3 py-1.5 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 rounded-xl text-[11px] font-bold transition">
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileSelect}
                      className="hidden"
                    />
                  </label>
                </div>

                <input
                  type="text"
                  placeholder="Or paste an image URL (https://...)"
                  value={imageUrl.startsWith('data:') ? '' : imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500"
                />

                {imageUrl && (
                  <div className="relative inline-block">
                    <img
                      src={imageUrl}
                      alt="Grievance attachment preview"
                      className="h-32 w-auto rounded-xl border border-slate-200 object-cover shadow-2xs"
                    />
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-md hover:bg-rose-600 transition"
                      title="Remove attachment"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Your Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={citizenName}
                    onChange={(e) => setCitizenName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contact Phone (For verification updates)
                  </label>
                  <input
                    type="tel"
                    placeholder="e.g. 9829012345"
                    value={citizenPhone}
                    onChange={(e) => setCitizenPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Registering Grievance...' : 'Submit Grievance'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB: My Submitted Grievances */}
      {activeTab === 'my' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">My Submitted Grievances</h3>
              <p className="text-xs text-slate-500">
                All complaints filed under your account with live municipal status
              </p>
            </div>
          </div>

          {myComplaints.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              You have not filed any grievances yet. Click &ldquo;File Civic Complaint&rdquo; to submit one.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myComplaints.map((c) => (
                <div
                  key={c._id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-xs font-extrabold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                        {c.trackingCode}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          c.status === 'Resolved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : c.status === 'In Progress'
                            ? 'bg-blue-100 text-blue-800'
                            : c.status === 'Rejected'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-sm">{c.title}</h4>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{c.description}</p>
                    {c.adminRemarks && (
                      <p className="mt-2 text-[11px] bg-blue-50 text-blue-900 p-2 rounded-lg border border-blue-100">
                        <span className="font-bold">Admin Remarks:</span> {c.adminRemarks}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 text-[11px]">
                    <span className="text-slate-500">{c.locality}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setTrackInput(c.trackingCode);
                        setActiveTab('track');
                        fetchComplaintByCode(c.trackingCode);
                      }}
                      className="font-bold text-blue-600 hover:underline"
                    >
                      View Timeline →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Track Complaint */}
      {activeTab === 'track' && (
        <div className="space-y-4 max-w-3xl mx-auto">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
            <h3 className="font-bold text-sm text-slate-900 mb-2">Track Grievance Status</h3>
            <form onSubmit={handleTrackSearch} className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="Enter Tracking Code (e.g. SS-2026-1011)"
                  value={trackInput}
                  onChange={(e) => setTrackInput(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold uppercase focus:bg-white focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                type="submit"
                disabled={trackingLoading}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-xs disabled:opacity-50"
              >
                {trackingLoading ? 'Searching...' : 'Track'}
              </button>
            </form>

            <div className="mt-2.5 text-[11px] text-slate-500 flex items-center gap-1.5 flex-wrap">
              <span>Try sample seeded codes:</span>
              {['SS-2026-1011', 'SS-2026-1012', 'SS-2026-1013'].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    setTrackInput(code);
                    fetchComplaintByCode(code);
                  }}
                  className="font-mono text-blue-600 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded border border-blue-200 font-semibold"
                >
                  {code}
                </button>
              ))}
            </div>
          </div>

          {trackError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{trackError}</span>
            </div>
          )}

          {trackedComplaint && (
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-extrabold text-xs px-2.5 py-1 rounded-md bg-slate-100 text-slate-800">
                      {trackedComplaint.trackingCode}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                      {trackedComplaint.category}
                    </span>
                  </div>
                  <h3 className="font-black text-slate-900 text-lg mt-2">
                    {trackedComplaint.title}
                  </h3>
                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider self-start sm:self-auto ${
                    trackedComplaint.status === 'Resolved'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : trackedComplaint.status === 'In Progress'
                      ? 'bg-blue-100 text-blue-800 border border-blue-200'
                      : trackedComplaint.status === 'Rejected'
                      ? 'bg-rose-100 text-rose-800 border border-rose-200'
                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                  }`}
                >
                  Status: {trackedComplaint.status}
                </span>
              </div>

              {trackedComplaint.status === 'Rejected' ? (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-900">
                  <span className="font-bold block mb-1">Grievance Closed / Rejected</span>
                  <p>
                    This complaint was marked as Rejected by the municipal authority. Please review the official remarks below.
                  </p>
                </div>
              ) : (
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-4">
                    Redressal Workflow Stage
                  </span>
                  <div className="grid grid-cols-3 gap-2 relative">
                    {[
                      { key: 'Submitted', label: '1. Registered', desc: 'Dispatched to Zonal Dept' },
                      { key: 'In Progress', label: '2. Inspection', desc: 'Work Order Dispatched' },
                      { key: 'Resolved', label: '3. Redressed', desc: 'Repairs Completed' }
                    ].map((stage, sIdx) => {
                      const isDone =
                        trackedComplaint.status === 'Resolved' ||
                        (trackedComplaint.status === 'In Progress' && sIdx <= 1) ||
                        (trackedComplaint.status === 'Submitted' && sIdx === 0);

                      return (
                        <div
                          key={stage.key}
                          className={`p-3 rounded-2xl border transition-all ${
                            isDone
                              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                              : 'bg-slate-50 border-slate-200 text-slate-400'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                                isDone ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-600'
                              }`}
                            >
                              {isDone ? '✓' : sIdx + 1}
                            </span>
                            <span className="font-bold text-xs">{stage.label}</span>
                          </div>
                          <p className="text-[11px] text-slate-500 pl-7">{stage.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-3 text-xs">
                <div>
                  <span className="font-semibold text-slate-500">Citizen Description:</span>
                  <p className="text-slate-800 mt-1 leading-relaxed">
                    {trackedComplaint.description}
                  </p>
                </div>

                {trackedComplaint.imageUrl && (
                  <div className="pt-2 border-t border-slate-200/60">
                    <span className="font-semibold text-slate-500 block mb-1.5">Attached Photo Evidence:</span>
                    <img
                      src={trackedComplaint.imageUrl}
                      alt="Submitted grievance evidence"
                      className="max-h-56 rounded-xl border border-slate-200 object-cover"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60">
                  <div>
                    <span className="text-slate-500">Locality:</span>
                    <p className="font-bold text-slate-800 mt-0.5">{trackedComplaint.locality}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Landmark:</span>
                    <p className="font-bold text-slate-800 mt-0.5">
                      {trackedComplaint.landmark || 'Not specified'}
                    </p>
                  </div>
                </div>

                {trackedComplaint.adminRemarks && (
                  <div className="pt-2 bg-blue-50/80 p-3 rounded-xl border border-blue-200">
                    <span className="font-bold text-blue-900 block mb-0.5">
                      Official Municipal Action Remarks:
                    </span>
                    <p className="text-blue-800">{trackedComplaint.adminRemarks}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Emergency Helplines */}
      {activeTab === 'helplines' && (
        <div className="space-y-4">
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center gap-3">
            <PhoneCall className="w-5 h-5 text-rose-600 shrink-0" />
            <p className="text-xs text-rose-900">
              <span className="font-bold">24/7 Citizen Emergency Directory:</span> All lines are
              toll-free emergency helplines for immediate civil, medical, fire, or police assistance.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {emergencyContacts.map((contact) => (
              <div
                key={contact.id}
                className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {contact.category}
                  </span>
                  <h4 className="font-extrabold text-slate-900 text-sm mt-0.5">{contact.name}</h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{contact.desc}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-lg font-black text-rose-600 font-mono tracking-wider">
                    {contact.number}
                  </span>
                  <a
                    href={`tel:${contact.number}`}
                    className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl transition flex items-center gap-1 border border-rose-200"
                  >
                    <PhoneCall className="w-3 h-3" />
                    <span>Call</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: Public Notices */}
      {activeTab === 'notices' && (
        <div className="space-y-4 max-w-4xl mx-auto">
          {notices.map((notice) => (
            <div
              key={notice._id}
              className={`bg-white rounded-2xl p-5 border transition-all ${
                notice.isPinned
                  ? 'border-indigo-300 ring-2 ring-indigo-500/10 shadow-sm'
                  : 'border-slate-200/80 shadow-2xs'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  {notice.isPinned && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700">
                      Pinned Notice
                    </span>
                  )}
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                    {notice.category}
                  </span>
                  <span className="text-xs text-slate-400">Target: {notice.targetWards}</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {new Date(notice.createdAt).toLocaleDateString()}
                </span>
              </div>

              <h3 className="font-extrabold text-slate-900 text-base mb-1">{notice.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{notice.content}</p>

              <div className="mt-3 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
                Issued by: <span className="font-semibold text-slate-700">{notice.author}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
