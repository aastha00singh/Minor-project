import React, { useState } from 'react';
import LeafletMap from '../components/LeafletMap';
import OccupancyBadge from '../components/OccupancyBadge';
import {
  Bus,
  Search,
  Filter,
  Navigation,
  RefreshCw,
  Info,
  Calendar,
  AlertCircle
} from 'lucide-react';

export default function CommuterDashboard({ buses = [], routes = [], onRefresh, loading }) {
  const [selectedRoute, setSelectedRoute] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBus, setSelectedBus] = useState(null);

  // Filter buses based on route and search input
  const filteredBuses = buses.filter((b) => {
    const matchesRoute = selectedRoute === 'All' || b.routeNumber === selectedRoute;
    const query = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !query ||
      b.busNumber.toLowerCase().includes(query) ||
      (b.currentStopName && b.currentStopName.toLowerCase().includes(query)) ||
      (b.nextStopName && b.nextStopName.toLowerCase().includes(query)) ||
      b.routeNumber.toLowerCase().includes(query);

    return matchesRoute && matchesQuery;
  });

  return (
    <div className="space-y-6">
      {/* Prototype Disclaimer Notice */}
      <div className="bg-blue-50/70 border border-blue-200/80 rounded-2xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-xs text-blue-900 leading-relaxed">
          <span className="font-bold">Prototype Demonstration Note:</span> Live bus movements,
          locations, passenger occupancies, and ETAs shown below are simulated in real time using
          realistic municipal city stops. No paid GPS hardware or physical passenger sensors are
          required.
        </div>
      </div>

      {/* Top Controls: Filter by Route, Search, and View Switcher */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by bus #, stop, or route..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 transition"
            />
          </div>

          {/* Route filter pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5" /> Route:
            </span>
            <button
              onClick={() => setSelectedRoute('All')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                selectedRoute === 'All'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Routes ({buses.length})
            </button>
            {routes.map((r) => (
              <button
                key={r._id}
                onClick={() => setSelectedRoute(r.routeNumber)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
                  selectedRoute === r.routeNumber
                    ? 'text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
                style={{
                  backgroundColor: selectedRoute === r.routeNumber ? r.color : undefined
                }}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{
                    backgroundColor: selectedRoute === r.routeNumber ? 'white' : r.color
                  }}
                ></span>
                Route {r.routeNumber}
              </button>
            ))}
          </div>

          {/* Refresh button */}
          <button
            onClick={onRefresh}
            disabled={loading}
            className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 transition"
            title="Refresh bus telemetry"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden md:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Interactive Map + Live Bus Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Interactive GIS Map */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between px-2 py-1 mb-2">
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-sm text-slate-800">Smart Sehar Live Route Map</h3>
              </div>
              <span className="text-xs text-slate-500">
                Click any bus marker to view live telemetry
              </span>
            </div>
            <LeafletMap
              buses={filteredBuses}
              routes={
                selectedRoute === 'All'
                  ? routes
                  : routes.filter((r) => r.routeNumber === selectedRoute)
              }
              selectedBus={selectedBus}
              onSelectBus={(bus) => setSelectedBus(bus)}
              height="530px"
            />
          </div>

          {/* Route Stop Schedules Viewer */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
            <h4 className="font-bold text-sm text-slate-800 mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600" />
              Route Timetable & Scheduled Stops
            </h4>
            <div className="space-y-4">
              {routes
                .filter((r) => selectedRoute === 'All' || r.routeNumber === selectedRoute)
                .map((r) => (
                  <div key={r._id} className="p-3 rounded-xl border border-slate-100 bg-slate-50/60">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="px-2 py-0.5 rounded text-white text-xs font-bold"
                          style={{ backgroundColor: r.color }}
                        >
                          Route {r.routeNumber}
                        </span>
                        <span className="font-bold text-xs text-slate-800">{r.name}</span>
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {r.operatingHours} • Every {r.frequencyMinutes}m
                      </span>
                    </div>

                    <div className="flex items-center gap-2 overflow-x-auto py-2">
                      {r.stops.map((stop, sIdx) => (
                        <div key={sIdx} className="flex items-center gap-2 shrink-0">
                          <div className="flex flex-col items-center">
                            <span
                              className="w-3 h-3 rounded-full border-2 border-white shadow-xs"
                              style={{ backgroundColor: r.color }}
                            ></span>
                            <span className="text-[10px] text-slate-700 font-medium max-w-[100px] text-center mt-1 truncate">
                              {stop.name}
                            </span>
                            <span className="text-[9px] text-slate-400 font-mono">
                              +{stop.estimatedMinutesFromStart}m
                            </span>
                          </div>
                          {sIdx < r.stops.length - 1 && (
                            <div className="w-6 h-0.5 bg-slate-300"></div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>

        {/* Right Column: Live Buses Card Deck */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <Bus className="w-4 h-4 text-blue-600" />
              Active Buses ({filteredBuses.length})
            </h3>
            <span className="text-xs text-slate-500">Live Telemetry</span>
          </div>

          {filteredBuses.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center">
              <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">No buses matching filter</p>
              <p className="text-xs text-slate-500 mt-1">Try selecting 'All Routes' or clearing your search.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[740px] overflow-y-auto pr-1">
              {filteredBuses.map((bus) => {
                const isSelected = selectedBus?._id === bus._id;
                const totalCap = (bus.seatingCapacity || 32) + (bus.standingCapacity || 18);
                const percent = Math.min(100, Math.round(((bus.passengerCount || 0) / totalCap) * 100));

                return (
                  <div
                    key={bus._id}
                    onClick={() => setSelectedBus(bus)}
                    className={`bg-white rounded-2xl p-4 border transition-all cursor-pointer hover:shadow-md ${
                      isSelected
                        ? 'border-blue-500 ring-2 ring-blue-500/20 shadow-md'
                        : 'border-slate-200/90 shadow-2xs'
                    }`}
                  >
                    {/* Top Row: Bus number, Route pill, Trip status */}
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="px-2 py-0.5 rounded text-white text-[11px] font-bold"
                          style={{ backgroundColor: bus.route?.color || '#2563eb' }}
                        >
                          Route {bus.routeNumber}
                        </span>
                        <h4 className="font-extrabold text-slate-900 text-sm">{bus.busNumber}</h4>
                      </div>

                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          bus.tripStatus === 'In Transit'
                            ? 'bg-blue-50 text-blue-700'
                            : bus.tripStatus === 'At Stop'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {bus.tripStatus}
                      </span>
                    </div>

                    {/* Crowd Occupancy & Available Seats / Standing */}
                    <div className="bg-slate-50/80 rounded-xl p-2.5 mb-3 border border-slate-100">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-semibold text-slate-600">Crowd Level:</span>
                        <OccupancyBadge status={bus.crowdStatus} crowdLevel={bus.crowdLevel} />
                      </div>

                      {/* Capacity progress bar */}
                      <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden mb-2">
                        <div
                          className={`h-full transition-all duration-500 ${
                            percent > 90
                              ? 'bg-rose-500'
                              : percent > 70
                              ? 'bg-orange-500'
                              : percent > 50
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${percent}%` }}
                        ></div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-700 font-medium">
                        <span className="flex items-center gap-1">
                          <span>🪑 Available Seats:</span>
                          <span className="font-bold text-slate-900">
                            {bus.availableSeats ?? (bus.seatingCapacity - (bus.passengerCount || 0))}
                          </span>
                        </span>
                        <span className="flex items-center gap-1">
                          <span>🧍 Standing:</span>
                          <span className="font-bold text-slate-900">
                            {bus.availableStanding ?? 0}
                          </span>
                        </span>
                      </div>
                    </div>

                    {/* Stops & Live ETA */}
                    <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                      <div className="bg-slate-50 p-2 rounded-lg">
                        <span className="text-[10px] text-slate-400 block font-medium">Current Stop</span>
                        <span className="font-bold text-slate-800 truncate block mt-0.5">
                          {bus.currentStopName || 'En route'}
                        </span>
                      </div>

                      <div className="bg-blue-50/60 p-2 rounded-lg border border-blue-100">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-blue-600 block font-medium">Next Stop</span>
                          <span className="text-[10px] font-bold text-blue-700 bg-white px-1.5 py-0.2 rounded border border-blue-200">
                            ~{bus.estimatedArrivalMinutes || 4}m
                          </span>
                        </div>
                        <span className="font-bold text-blue-900 truncate block mt-0.5">
                          {bus.nextStopName || 'Terminal'}
                        </span>
                      </div>
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px] text-slate-500">
                      <span className="truncate max-w-[180px]">Driver: {bus.driverName}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedBus(bus);
                        }}
                        className="font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 transition"
                      >
                        <Navigation className="w-3 h-3" />
                        Focus on Map
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
