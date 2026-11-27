import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  Bus,
  Gauge,
  Building2,
  ShieldCheck,
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  AlertCircle,
  MapPin,
  Clock,
  CheckCircle2,
  Radio,
  BellRing,
  ArrowUpRight
} from 'lucide-react';

const PLATFORM_PILLARS = [
  {
    id: 'transit',
    badge: 'Live GIS Transit',
    title: 'Real-Time Bus Tracking & Crowd Telemetry',
    desc: 'Monitor active city corridors on an interactive Leaflet map with live ETAs, seat availability, and Low / Medium / Full crowd indicators.',
    icon: Bus,
    accent: 'from-blue-600 to-indigo-600'
  },
  {
    id: 'driver',
    badge: 'Driver Console',
    title: 'Instant On-Board Crowd & Delay Broadcasts',
    desc: 'Drivers update passenger load with a single tap and broadcast real-time delay alerts directly to commuters along their corridor.',
    icon: Gauge,
    accent: 'from-amber-500 to-orange-600'
  },
  {
    id: 'citizen',
    badge: 'Citizen Redressal',
    title: 'Photo-Backed Grievances & Ward Schedules',
    desc: 'Check water and sanitation timings, attach photo evidence to civic complaints, and track municipal resolution stages live.',
    icon: Building2,
    accent: 'from-indigo-600 to-violet-600'
  },
  {
    id: 'admin',
    badge: 'Municipal Command',
    title: 'Unified Fleet, Alert & Grievance Control',
    desc: 'Municipal officers review photo complaints, publish pinned public notices, commission fleet buses, and dispatch citywide advisories.',
    icon: ShieldCheck,
    accent: 'from-emerald-600 to-teal-600'
  }
];

const getGreetingInfo = (date) => {
  const hour = date.getHours();
  if (hour < 12) return { greeting: 'Good morning', shift: 'Morning Commute Window' };
  if (hour < 17) return { greeting: 'Good afternoon', shift: 'Midday City Operations' };
  return { greeting: 'Good evening', shift: 'Evening Peak Transit' };
};

const getPasswordStrength = (pwd) => {
  if (!pwd) return { score: 0, label: '', color: 'bg-slate-200' };
  let score = 0;
  if (pwd.length >= 6) score += 1;
  if (pwd.length >= 8 && /[A-Z]/.test(pwd)) score += 1;
  if (/[0-9]/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score += 1;
  if (score <= 1) return { score: 1, label: 'Fair', color: 'bg-amber-500' };
  if (score === 2) return { score: 2, label: 'Good', color: 'bg-blue-500' };
  return { score: 3, label: 'Strong', color: 'bg-emerald-500' };
};

export default function LoginPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('commuter');
  const [assignedBusNumber, setAssignedBusNumber] = useState('UK-07-PA-4210');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Dynamic live clock & city pulse state
  const [now, setNow] = useState(() => new Date());
  const [activePillarIdx, setActivePillarIdx] = useState(0);
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    const clockTimer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(clockTimer);
  }, []);

  useEffect(() => {
    const slideTimer = setInterval(() => {
      setActivePillarIdx((prev) => (prev + 1) % PLATFORM_PILLARS.length);
    }, 5000);
    return () => clearInterval(slideTimer);
  }, []);

  useEffect(() => {
    let mounted = true;
    api
      .getPublicOverview()
      .then((res) => {
        if (mounted && res?.data) setOverview(res.data);
      })
      .catch(() => {
        // Silent fallback if backend is warming up
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({
          name,
          email,
          password,
          phone,
          role,
          assignedBusNumber: role === 'driver' ? assignedBusNumber : ''
        });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const { greeting, shift } = getGreetingInfo(now);
  const pwdStrength = getPasswordStrength(password);
  const activePillar = PLATFORM_PILLARS[activePillarIdx];
  const PillarIcon = activePillar.icon;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between">
      {/* Top Brand Header */}
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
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
                  City Portal
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Integrated Public Transit & Municipal Civic Services
              </p>
            </div>
          </div>

          {/* Dynamic Live Clock & City Status Pill */}
          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-[11px] font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{shift}</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200/80 text-slate-700 text-xs font-mono font-semibold tabular-nums">
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              <span>
                {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full items-stretch">
          {/* Left Column: Auth Form Card */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm flex flex-col justify-between animate-fade-up">
            <div>
              <div className="mb-6">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-100 mb-2">
                  <MapPin className="w-3 h-3" />
                  <span>{greeting} • SmartSehar Network</span>
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {mode === 'login' ? 'Sign in to your portal' : 'Create your account'}
                </h1>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  {mode === 'login'
                    ? 'Enter your credentials to access your role-verified SmartSehar workspace.'
                    : 'Register as a Commuter, Citizen, or Transit Driver to get started.'}
                </p>
              </div>

              {/* Login / Register Switcher */}
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className={`py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                    mode === 'login'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className={`py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                    mode === 'register'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Register</span>
                </button>
              </div>

              {error && (
                <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Full Name *
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. Priya Rawat"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Account Role *
                        </label>
                        <select
                          value={role}
                          onChange={(e) => setRole(e.target.value)}
                          className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                        >
                          <option value="commuter">Commuter</option>
                          <option value="citizen">Citizen</option>
                          <option value="driver">Bus Driver</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Phone Number
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            placeholder="e.g. 9897012345"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    {role === 'driver' && (
                      <div className="animate-fade-up">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Assigned Vehicle Registration
                        </label>
                        <select
                          value={assignedBusNumber}
                          onChange={(e) => setAssignedBusNumber(e.target.value)}
                          className="w-full px-3 py-2.5 bg-amber-50/70 border border-amber-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                        >
                          <option value="UK-07-PA-4210">UK-07-PA-4210 (Route 101)</option>
                          <option value="UK-07-PA-4211">UK-07-PA-4211 (Route 101)</option>
                          <option value="UK-07-PB-5501">UK-07-PB-5501 (Route 204)</option>
                          <option value="UK-07-PC-8890">UK-07-PC-8890 (Route 204)</option>
                          <option value="UK-07-PC-8895">UK-07-PC-8895 (Route 305)</option>
                        </select>
                      </div>
                    )}
                  </>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      placeholder="name@domain.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      placeholder="Minimum 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {mode === 'register' && password.length > 0 && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex-1 grid grid-cols-3 gap-1">
                        {[1, 2, 3].map((step) => (
                          <span
                            key={step}
                            className={`h-1.5 rounded-full transition-all ${
                              pwdStrength.score >= step ? pwdStrength.color : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[10px] font-bold text-slate-500">
                        {pwdStrength.label}
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-sm hover:shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {mode === 'login' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                  <span>
                    {submitting
                      ? mode === 'login'
                        ? 'Signing in...'
                        : 'Creating account...'
                      : mode === 'login'
                      ? 'Sign In to Dashboard'
                      : 'Create Account & Continue'}
                  </span>
                </button>
              </form>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Encrypted JWT Session</span>
              </span>
              <span>Role-Based Access Control</span>
            </div>
          </div>

          {/* Right Column: Dynamic Live City Pulse & Interactive Platform Showcase */}
          <div className="lg:col-span-7 flex flex-col gap-4 animate-fade-up">
            {/* Hero Dynamic Card */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 text-white rounded-3xl p-6 sm:p-7 shadow-md relative overflow-hidden flex-1 flex flex-col justify-between">
              <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-blue-500/15 blur-2xl pointer-events-none" />
              <div className="absolute -left-10 -bottom-14 w-48 h-48 rounded-full bg-indigo-500/15 blur-2xl pointer-events-none" />

              <div className="relative z-10 space-y-5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/10 text-blue-200 border border-white/15">
                    <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                    <span>Live City Operations Pulse</span>
                  </span>
                  <span className="text-[11px] text-slate-300 font-medium">
                    Dehradun Western Corridor
                  </span>
                </div>

                {/* Live Metrics from /api/public/overview */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/10">
                    <span className="text-[11px] text-slate-300 font-medium block">Active Buses</span>
                    <span className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-0.5 block tabular-nums">
                      {overview ? overview.activeBusesCount : '—'}
                    </span>
                    <span className="text-[10px] text-emerald-300 font-semibold">Online Telemetry</span>
                  </div>

                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/10">
                    <span className="text-[11px] text-slate-300 font-medium block">Transit Lines</span>
                    <span className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-0.5 block tabular-nums">
                      {overview ? overview.routesCount : '—'}
                    </span>
                    <span className="text-[10px] text-blue-300 font-semibold">Scheduled Stops</span>
                  </div>

                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/10">
                    <span className="text-[11px] text-slate-300 font-medium block">Resolved Cases</span>
                    <span className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-0.5 block tabular-nums">
                      {overview ? overview.resolvedComplaintsCount : '—'}
                    </span>
                    <span className="text-[10px] text-indigo-300 font-semibold">Civic Redressal</span>
                  </div>
                </div>

                {/* Interactive Auto-Rotating Pillar Highlight */}
                <div
                  key={activePillar.id}
                  className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/15 animate-fade-up"
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${activePillar.accent} flex items-center justify-center shrink-0 shadow-md`}
                    >
                      <PillarIcon className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-blue-200">
                        {activePillar.badge}
                      </span>
                      <h2 className="text-base sm:text-lg font-bold text-white mt-0.5">
                        {activePillar.title}
                      </h2>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        {activePillar.desc}
                      </p>
                    </div>
                  </div>

                  {/* Interactive Pillar Switcher Dots */}
                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-white/10 flex-wrap">
                    {PLATFORM_PILLARS.map((pillar, idx) => (
                      <button
                        key={pillar.id}
                        type="button"
                        onClick={() => setActivePillarIdx(idx)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                          idx === activePillarIdx
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'bg-white/10 text-slate-300 hover:bg-white/20'
                        }`}
                      >
                        {pillar.badge}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Latest Public Notice Ticker */}
              <div className="relative z-10 mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <BellRing className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-slate-300 truncate">
                    {overview?.latestNotice
                      ? `Notice: ${overview.latestNotice.title}`
                      : 'Sign in to inspect live transit corridors, water schedules & municipal notices.'}
                  </span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
              </div>
            </div>

            {/* Live Active Corridors Strip */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Active Municipal Transit Corridors
                </h3>
                <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>All Lines Operational</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(overview?.routes?.length
                  ? overview.routes
                  : [
                      { routeNumber: '101', name: 'Blue Line: Clock Tower ⇄ Manduwala', color: '#2563eb', frequencyMinutes: 12 },
                      { routeNumber: '204', name: 'Green Line: Suddhowala ⇄ Bhauwala', color: '#059669', frequencyMinutes: 15 },
                      { routeNumber: '305', name: 'Orange Line: ISBT ⇄ Bhauwala Express', color: '#d97706', frequencyMinutes: 20 }
                    ]
                ).map((r) => (
                  <div
                    key={r.routeNumber}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-blue-300 transition"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className="px-2 py-0.5 rounded text-white text-[10px] font-mono font-bold"
                        style={{ backgroundColor: r.color || '#2563eb' }}
                      >
                        Route {r.routeNumber}
                      </span>
                      <span className="text-[10px] font-mono font-semibold text-slate-500">
                        Every {r.frequencyMinutes}m
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-800 line-clamp-1">{r.name}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        SmartSehar Municipal Transit & Civic Platform • Secured by JWT & Role-Based Access Control
      </footer>
    </div>
  );
}
