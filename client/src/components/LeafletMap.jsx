import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import OccupancyBadge from './OccupancyBadge';

// Helper component to smoothly center/fly map when a bus is selected
function MapController({ selectedBus, routes }) {
  const map = useMap();

  useEffect(() => {
    if (selectedBus && selectedBus.currentLocation) {
      map.flyTo([selectedBus.currentLocation.lat, selectedBus.currentLocation.lng], 15, {
        duration: 1.2
      });
    }
  }, [selectedBus, map]);

  return null;
}

// Custom Bus Marker with Route Color & Pulse Ring
const createBusIcon = (bus) => {
  const color = bus.route?.color || '#2563eb';
  const isCrowded = bus.crowdStatus === 'Full' || bus.crowdStatus === 'Very Crowded';
  const badgeColor = isCrowded ? '#ef4444' : '#10b981';

  const html = `
    <div style="position: relative; width: 38px; height: 38px; display: flex; align-items: center; justify-content: center;">
      <span style="position: absolute; inset: -4px; border-radius: 9999px; background: ${color}33; animation: ping 2s cubic-bezier(0,0,0.2,1) infinite;"></span>
      <div style="width: 32px; height: 32px; border-radius: 9999px; background: white; border: 2.5px solid ${color}; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.25);">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M8 6v6"/>
          <path d="M16 6v6"/>
          <path d="M2 12h20"/>
          <path d="M4 18h16"/>
          <rect width="18" height="16" x="3" y="3" rx="2"/>
          <path d="M4 21v1"/>
          <path d="M20 21v1"/>
        </svg>
      </div>
      <div style="position: absolute; bottom: -2px; right: -2px; width: 10px; height: 10px; border-radius: 9999px; background: ${badgeColor}; border: 1.5px solid white;"></div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-bus-marker',
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -20]
  });
};

// Custom Stop Marker
const createStopIcon = (color = '#64748b') => {
  const html = `
    <div style="width: 14px; height: 14px; border-radius: 9999px; background: white; border: 3px solid ${color}; box-shadow: 0 2px 4px rgba(0,0,0,0.2);"></div>
  `;
  return L.divIcon({
    html,
    className: 'custom-stop-marker',
    iconSize: [14, 14],
    iconAnchor: [7, 7]
  });
};

export default function LeafletMap({
  buses = [],
  routes = [],
  selectedBus = null,
  onSelectBus = () => {},
  height = '500px'
}) {
  // Center of Suddhowala, Manduwala, Bhauwala & Premnagar region
  const defaultCenter = [30.3600, 77.9400];

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 shadow-xs" style={{ height }}>
      {/* Simulation Info Watermark Badge */}
      <div className="absolute top-3 right-3 z-[400] bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-xs flex items-center gap-2 text-xs">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        <span className="font-semibold text-slate-700">Live GIS Map</span>
        <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-mono">
          [SIMULATED GPS]
        </span>
      </div>

      <MapContainer
        center={defaultCenter}
        zoom={12}
        scrollWheelZoom={true}
        className="w-full h-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapController selectedBus={selectedBus} routes={routes} />

        {/* 1. Draw Route Lines & Stop Pins */}
        {routes.map((route) => {
          if (!route.stops || route.stops.length === 0) return null;
          const polylineCoords = route.stops.map((s) => [s.lat, s.lng]);

          return (
            <React.Fragment key={route._id}>
              {/* Route Path Line */}
              <Polyline
                positions={polylineCoords}
                pathOptions={{
                  color: route.color || '#2563eb',
                  weight: 5,
                  opacity: 0.65,
                  lineCap: 'round',
                  lineJoin: 'round'
                }}
              >
                <Tooltip sticky>
                  <div className="text-xs font-semibold">
                    Route {route.routeNumber}: {route.name}
                  </div>
                </Tooltip>
              </Polyline>

              {/* Stop Markers along Route */}
              {route.stops.map((stop, idx) => (
                <Marker
                  key={`stop-${route._id}-${idx}`}
                  position={[stop.lat, stop.lng]}
                  icon={createStopIcon(route.color)}
                >
                  <Popup>
                    <div className="text-xs">
                      <span className="font-bold text-slate-500 uppercase tracking-wide">
                        Stop #{idx + 1}
                      </span>
                      <h4 className="font-bold text-slate-900 text-sm">{stop.name}</h4>
                      <p className="text-slate-500 text-[11px] mt-0.5">Route {route.routeNumber}</p>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </React.Fragment>
          );
        })}

        {/* 2. Draw Live Buses */}
        {buses.map((bus) => {
          if (!bus.currentLocation || !bus.currentLocation.lat) return null;

          return (
            <Marker
              key={bus._id}
              position={[bus.currentLocation.lat, bus.currentLocation.lng]}
              icon={createBusIcon(bus)}
              eventHandlers={{
                click: () => onSelectBus(bus)
              }}
            >
              <Popup>
                <div className="p-1 min-w-[210px]">
                  <div className="flex items-center justify-between gap-2 border-b pb-2">
                    <div>
                      <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                        Route {bus.routeNumber}
                      </span>
                      <h3 className="font-extrabold text-slate-900 text-sm mt-0.5">
                        {bus.busNumber}
                      </h3>
                    </div>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {bus.tripStatus}
                    </span>
                  </div>

                  <div className="mt-2 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Current Stop:</span>
                      <span className="font-semibold text-slate-800 truncate max-w-[120px]">
                        {bus.currentStopName || 'En Route'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Next Stop:</span>
                      <span className="font-semibold text-slate-800 truncate max-w-[120px]">
                        {bus.nextStopName || 'Terminal'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Estimated ETA:</span>
                      <span className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                        ~{bus.estimatedArrivalMinutes || 5} mins
                      </span>
                    </div>

                    <div className="pt-2 border-t mt-2">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-slate-500 text-[11px]">Crowd Occupancy:</span>
                        <OccupancyBadge status={bus.crowdStatus} crowdLevel={bus.crowdLevel} />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-600 bg-slate-50 p-1.5 rounded">
                        <span>🪑 {bus.availableSeats ?? 0} seats</span>
                        <span>🧍 {bus.availableStanding ?? 0} standing</span>
                      </div>
                    </div>

                    <div className="pt-1 text-[10px] text-slate-400 text-center italic">
                      Simulated location updates every 7s
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
