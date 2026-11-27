const Route = require('../models/Route');
const Bus = require('../models/Bus');

// Get all routes with active buses count
exports.getAllRoutes = async (req, res) => {
  try {
    const routes = await Route.find().sort({ routeNumber: 1 });
    
    // Enrich with live active buses count
    const enriched = await Promise.all(
      routes.map(async (r) => {
        const activeCount = await Bus.countDocuments({
          route: r._id,
          tripStatus: { $ne: 'Out of Service' }
        });
        const obj = r.toObject();
        obj.activeBusesCount = activeCount;
        return obj;
      })
    );

    res.json({ success: true, count: enriched.length, data: enriched });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get single route with stops
exports.getRouteById = async (req, res) => {
  try {
    const route = await Route.findById(req.params.id);
    if (!route) {
      return res.status(404).json({ success: false, message: 'Route not found' });
    }
    const buses = await Bus.find({ route: route._id });
    res.json({ success: true, data: { route, buses } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Create new route
exports.createRoute = async (req, res) => {
  try {
    const route = new Route(req.body);
    await route.save();
    res.status(201).json({ success: true, data: route });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Update route
exports.updateRoute = async (req, res) => {
  try {
    const route = await Route.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!route) {
      return res.status(404).json({ success: false, message: 'Route not found' });
    }
    res.json({ success: true, data: route });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Delete route
exports.deleteRoute = async (req, res) => {
  try {
    const route = await Route.findByIdAndDelete(req.params.id);
    if (!route) {
      return res.status(404).json({ success: false, message: 'Route not found' });
    }
    res.json({ success: true, message: 'Route deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
