const Bus = require('../models/Bus');
require('../models/Route');

class BusSimulator {
  constructor() {
    this.timer = null;
    this.isRunning = false;
    this.lastTickAt = 0;
    this.isTicking = false;
    this.intervalMs = parseInt(process.env.SIMULATION_INTERVAL_MS, 10) || 7000;
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    console.log(`[Simulator] Starting real-time bus simulation (ticks every ${this.intervalMs / 1000}s)`);
    this.timer = setInterval(() => this.tick(), this.intervalMs);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.isRunning = false;
    console.log('[Simulator] Bus simulation paused.');
  }

  // Serverless-friendly on-demand tick when background interval isn't active
  async tickIfStale() {
    if (this.isRunning || process.env.ENABLE_SIMULATION === 'false') return;
    const now = Date.now();
    if (now - this.lastTickAt < this.intervalMs || this.isTicking) return;
    await this.tick();
  }

  async tick() {
    if (this.isTicking) return;
    this.isTicking = true;
    this.lastTickAt = Date.now();
    try {
      const buses = await Bus.find({ isSimulated: true, tripStatus: { $ne: 'Out of Service' } }).populate('route');

      for (const bus of buses) {
        if (!bus.route || !bus.route.stops || bus.route.stops.length === 0) continue;

        const stops = bus.route.stops;
        const totalStops = stops.length;
        let direction = bus.simulationDirection || 1;
        let nextIndex = bus.currentStopIndex + direction;

        if (nextIndex >= totalStops) {
          direction = -1;
          nextIndex = totalStops - 2 >= 0 ? totalStops - 2 : 0;
        } else if (nextIndex < 0) {
          direction = 1;
          nextIndex = Math.min(1, totalStops - 1);
        }

        const targetStop = stops[nextIndex];
        const jitterLat = (Math.random() - 0.5) * 0.0006;
        const jitterLng = (Math.random() - 0.5) * 0.0006;

        bus.currentStopIndex = nextIndex;
        bus.currentLocation = {
          lat: Number((targetStop.lat + jitterLat).toFixed(6)),
          lng: Number((targetStop.lng + jitterLng).toFixed(6))
        };
        bus.simulationDirection = direction;
        bus.currentStopName = targetStop.name;

        const aheadIndex = nextIndex + direction;
        if (aheadIndex >= 0 && aheadIndex < totalStops) {
          bus.nextStopName = stops[aheadIndex].name;
          bus.estimatedArrivalMinutes = Math.floor(Math.random() * 4) + 3;
        } else {
          bus.nextStopName = direction === 1 ? 'Terminal Station (Reverse Trip)' : 'Origin Station';
          bus.estimatedArrivalMinutes = 2;
        }

        // Preserve driver's manual crowd override if active
        if (!bus.manualCrowdLevel) {
          const delta = Math.floor(Math.random() * 5) - 2;
          const totalCap = bus.seatingCapacity + bus.standingCapacity;
          bus.passengerCount = Math.max(0, Math.min(totalCap, bus.passengerCount + delta));
        }

        // Preserve explicit Delayed status set by driver
        if (bus.tripStatus !== 'Delayed') {
          bus.tripStatus = Math.random() < 0.2 ? 'At Stop' : 'In Transit';
        }

        bus.recalculateOccupancy();
        await bus.save();
      }
    } catch (err) {
      console.error('[Simulator Error]', err.message);
    } finally {
      this.isTicking = false;
    }
  }

  async stepBus(busId) {
    const bus = await Bus.findById(busId).populate('route');
    if (!bus || !bus.route || !bus.route.stops.length) return null;

    const stops = bus.route.stops;
    const nextIndex = (bus.currentStopIndex + 1) % stops.length;
    const targetStop = stops[nextIndex];

    bus.currentStopIndex = nextIndex;
    bus.currentLocation = { lat: targetStop.lat, lng: targetStop.lng };
    bus.currentStopName = targetStop.name;
    const ahead = (nextIndex + 1) % stops.length;
    bus.nextStopName = stops[ahead].name;
    bus.estimatedArrivalMinutes = 4;
    bus.lastUpdated = new Date();
    await bus.save();
    return bus;
  }
}

module.exports = new BusSimulator();
