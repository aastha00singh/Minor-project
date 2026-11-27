const Alert = require('../models/Alert');
const Bus = require('../models/Bus');
const Notification = require('../models/Notification');

// Get active alerts (displayed in Commuter and Citizen views)
exports.getActiveAlerts = async (req, res) => {
  try {
    const alerts = await Alert.find({ active: true }).sort({ createdAt: -1 });
    res.json({ success: true, count: alerts.length, data: alerts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get all alerts (Admin / Driver)
exports.getAllAlerts = async (req, res) => {
  try {
    const alerts = await Alert.find().sort({ createdAt: -1 });
    res.json({ success: true, count: alerts.length, data: alerts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Create new alert (Admin or Driver) & notify Commuters
exports.createAlert = async (req, res) => {
  try {
    const { title, type, routeNumber, busNumber, severity, message, createdBy } = req.body;

    if (!title || !message) {
      return res.status(400).json({ success: false, message: 'Title and message are required' });
    }

    const authorLabel =
      createdBy ||
      (req.user ? `${req.user.role === 'driver' ? 'Driver' : 'Admin'} ${req.user.name}` : 'Operator');

    const alert = new Alert({
      title,
      type: type || 'Transit Delay',
      routeNumber: routeNumber || 'All',
      busNumber: busNumber || '',
      severity: severity || 'medium',
      message,
      createdBy: authorLabel,
      active: true
    });

    await alert.save();

    // If a driver reports a transit delay for their bus, reflect Delayed status on the bus
    if (req.user?.role === 'driver' && busNumber && alert.type === 'Transit Delay') {
      await Bus.findOneAndUpdate({ busNumber }, { tripStatus: 'Delayed', lastUpdated: new Date() });
    }

    // Broadcast a persistent notification to all Commuters
    await Notification.create({
      targetRole: 'commuter',
      targetUser: null,
      type: 'transit_delay',
      title: alert.title,
      message: alert.message,
      metadata: {
        alertId: alert._id,
        alertType: alert.type,
        routeNumber: alert.routeNumber,
        busNumber: alert.busNumber,
        severity: alert.severity
      }
    });

    res.status(201).json({ success: true, data: alert });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Toggle or update alert (Admin)
exports.updateAlert = async (req, res) => {
  try {
    const alert = await Alert.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }
    res.json({ success: true, data: alert });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Delete alert (Admin)
exports.deleteAlert = async (req, res) => {
  try {
    const alert = await Alert.findByIdAndDelete(req.params.id);
    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }
    res.json({ success: true, message: 'Alert deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
