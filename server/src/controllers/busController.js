const Bus = require('../models/Bus');
const Route = require('../models/Route');
const simulator = require('../services/simulator');

const verifyDriverBusAccess = (user, bus) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (user.role !== 'driver') return false;
  if (user.driverId && bus.assignedDriverId === user.driverId) return true;
  if (user.assignedBusNumber && bus.busNumber === user.assignedBusNumber) return true;
  return false;
};

// Get all buses (with optional filters)
exports.getAllBuses = async (req, res) => {
  try {
    // Advance simulated buses on-demand when running in serverless mode
    await simulator.tickIfStale();

    const { routeNumber, tripStatus, assignedDriverId } = req.query;
    const filter = {};
    if (routeNumber) filter.routeNumber = routeNumber;
    if (tripStatus) filter.tripStatus = tripStatus;
    if (assignedDriverId) filter.assignedDriverId = assignedDriverId;

    const buses = await Bus.find(filter).populate('route').sort({ routeNumber: 1, busNumber: 1 });
    res.json({ success: true, count: buses.length, data: buses });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get single bus
exports.getBusById = async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.id).populate('route');
    if (!bus) {
      return res.status(404).json({ success: false, message: 'Bus not found' });
    }
    res.json({ success: true, data: bus });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update passenger occupancy (Driver or Admin)
exports.updateOccupancy = async (req, res) => {
  try {
    const { passengerCount, delta } = req.body;
    const bus = await Bus.findById(req.params.id).populate('route');
    if (!bus) {
      return res.status(404).json({ success: false, message: 'Bus not found' });
    }

    if (!verifyDriverBusAccess(req.user, bus)) {
      return res.status(403).json({ success: false, message: 'You are not assigned to operate this bus.' });
    }

    const maxCap = bus.seatingCapacity + bus.standingCapacity;
    if (typeof passengerCount === 'number') {
      bus.passengerCount = Math.max(0, Math.min(maxCap, passengerCount));
    } else if (typeof delta === 'number') {
      bus.passengerCount = Math.max(0, Math.min(maxCap, bus.passengerCount + delta));
    }

    // Numeric update returns crowd level to automatic calculation
    bus.manualCrowdLevel = null;
    bus.recalculateOccupancy();
    await bus.save();

    res.json({
      success: true,
      message: 'Occupancy updated successfully',
      data: bus
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Toggle Bus Crowd Level (Low / Medium / Full / Auto)
exports.updateCrowdLevel = async (req, res) => {
  try {
    const { crowdLevel } = req.body;
    const allowed = ['Low', 'Medium', 'Full', 'Auto'];
    if (!allowed.includes(crowdLevel)) {
      return res.status(400).json({
        success: false,
        message: 'crowdLevel must be one of: Low, Medium, Full, Auto'
      });
    }

    const bus = await Bus.findById(req.params.id).populate('route');
    if (!bus) {
      return res.status(404).json({ success: false, message: 'Bus not found' });
    }

    if (!verifyDriverBusAccess(req.user, bus)) {
      return res.status(403).json({ success: false, message: 'You are not assigned to operate this bus.' });
    }

    if (crowdLevel === 'Auto') {
      bus.manualCrowdLevel = null;
    } else {
      bus.manualCrowdLevel = crowdLevel;
      if (crowdLevel === 'Low') {
        bus.passengerCount = Math.max(1, Math.round(bus.seatingCapacity * 0.3));
      } else if (crowdLevel === 'Medium') {
        bus.passengerCount = Math.round(bus.seatingCapacity * 0.85);
      } else if (crowdLevel === 'Full') {
        bus.passengerCount = bus.seatingCapacity + bus.standingCapacity;
      }
    }

    bus.recalculateOccupancy();
    await bus.save();

    res.json({
      success: true,
      message: `Crowd level updated to ${crowdLevel}`,
      data: bus
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update bus trip status and manual location (Driver or Admin)
exports.updateLocationAndStatus = async (req, res) => {
  try {
    const { tripStatus, lat, lng, currentStopName, nextStopName, estimatedArrivalMinutes } = req.body;
    const bus = await Bus.findById(req.params.id).populate('route');
    if (!bus) {
      return res.status(404).json({ success: false, message: 'Bus not found' });
    }

    if (!verifyDriverBusAccess(req.user, bus)) {
      return res.status(403).json({ success: false, message: 'You are not assigned to operate this bus.' });
    }

    if (tripStatus) bus.tripStatus = tripStatus;
    if (lat !== undefined && lng !== undefined) {
      bus.currentLocation = { lat: Number(lat), lng: Number(lng) };
    }
    if (currentStopName) bus.currentStopName = currentStopName;
    if (nextStopName) bus.nextStopName = nextStopName;
    if (typeof estimatedArrivalMinutes === 'number') {
      bus.estimatedArrivalMinutes = estimatedArrivalMinutes;
    }

    bus.lastUpdated = new Date();
    await bus.save();

    res.json({ success: true, message: 'Bus status updated', data: bus });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Step to next stop manually (Driver or Admin)
exports.stepBusStop = async (req, res) => {
  try {
    const existing = await Bus.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Bus not found' });
    }

    if (!verifyDriverBusAccess(req.user, existing)) {
      return res.status(403).json({ success: false, message: 'You are not assigned to operate this bus.' });
    }

    const updated = await simulator.stepBus(req.params.id);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Bus or route not found' });
    }
    res.json({ success: true, message: 'Bus stepped to next stop', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: Create new bus
exports.createBus = async (req, res) => {
  try {
    const { busNumber, routeId, driverName, driverPhone, seatingCapacity, standingCapacity, assignedDriverId } = req.body;
    const route = await Route.findById(routeId);
    if (!route) {
      return res.status(400).json({ success: false, message: 'Valid route is required' });
    }

    const firstStop = route.stops[0] || { lat: 30.3465, lng: 77.936, name: 'Starting Point' };

    const bus = new Bus({
      busNumber: busNumber.trim().toUpperCase(),
      route: route._id,
      routeNumber: route.routeNumber,
      driverName: driverName || 'Unassigned',
      driverPhone: driverPhone || '',
      assignedDriverId: assignedDriverId || `driver-${Date.now().toString().slice(-4)}`,
      seatingCapacity: Number(seatingCapacity) || 32,
      standingCapacity: Number(standingCapacity) || 18,
      passengerCount: 0,
      currentStopName: firstStop.name,
      nextStopName: route.stops[1] ? route.stops[1].name : '',
      currentLocation: { lat: firstStop.lat, lng: firstStop.lng },
      isSimulated: true
    });

    await bus.save();
    res.status(201).json({ success: true, data: bus });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Admin: Update bus info
exports.updateBus = async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.id);
    if (!bus) {
      return res.status(404).json({ success: false, message: 'Bus not found' });
    }

    const fields = [
      'busNumber',
      'driverName',
      'driverPhone',
      'seatingCapacity',
      'standingCapacity',
      'isSimulated',
      'assignedDriverId',
      'tripStatus'
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) bus[f] = req.body[f];
    });

    bus.recalculateOccupancy();
    await bus.save();

    res.json({ success: true, data: bus });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Admin: Delete bus
exports.deleteBus = async (req, res) => {
  try {
    const bus = await Bus.findByIdAndDelete(req.params.id);
    if (!bus) {
      return res.status(404).json({ success: false, message: 'Bus not found' });
    }
    res.json({ success: true, message: 'Bus removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
