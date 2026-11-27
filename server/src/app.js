const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');

const connectDB = require('./config/db');
const Bus = require('./models/Bus');
const Route = require('./models/Route');
const Complaint = require('./models/Complaint');
const Alert = require('./models/Alert');
const Notice = require('./models/Notice');
const User = require('./models/User');
const seedDatabase = require('./seed/seedData');
const simulator = require('./services/simulator');
const { protect, authorizeRoles } = require('./middleware/authMiddleware');

// Load local env file if present (Vercel injects env vars directly)
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

const app = express();

// CORS configuration supporting localhost and Vercel deployments
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (
        allowedOrigins.length === 0 ||
        allowedOrigins.includes(origin) ||
        /^https?:\/\/localhost(:\d+)?$/.test(origin) ||
        /\.vercel\.app$/.test(origin)
      ) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true
  })
);

app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: true, limit: '4mb' }));
app.use(cookieParser());

// Ensure database connection and initial seed on first request (essential for serverless)
let seedChecked = false;
const ensureDbReady = async (req, res, next) => {
  try {
    await connectDB();
    if (!seedChecked) {
      seedChecked = true;
      const [routeCount, userCount] = await Promise.all([
        Route.countDocuments(),
        User.countDocuments()
      ]);
      if (routeCount === 0 || userCount === 0) {
        console.log('[Init] Empty database detected. Seeding initial Smart Sehar data...');
        await seedDatabase();
      }
    }
    next();
  } catch (error) {
    seedChecked = false;
    res.status(503).json({
      success: false,
      message: 'Database connection unavailable. Check MONGODB_URI configuration.',
      error: process.env.NODE_ENV === 'production' ? undefined : error.message
    });
  }
};

// Public Health & API Index
app.get(['/', '/api'], (req, res) => {
  res.json({
    status: 'online',
    appName: 'Smart Sehar API Server',
    version: '2.0.0',
    message: 'Smart Sehar Public Transit & Civic Services API',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      stats: '/api/stats',
      buses: '/api/buses',
      routes: '/api/routes',
      civic: '/api/civic',
      complaints: '/api/complaints',
      alerts: '/api/alerts',
      notifications: '/api/notifications'
    }
  });
});

app.get('/api/health', async (req, res) => {
  try {
    await connectDB();
    res.json({
      status: 'online',
      database: 'connected',
      appName: 'Smart Sehar API',
      version: '2.0.0',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({
      status: 'degraded',
      database: 'disconnected',
      message: error.message
    });
  }
});

// Apply DB readiness check to all /api/* routes below
app.use('/api', ensureDbReady);

// Public non-sensitive city pulse for Login showcase
app.get('/api/public/overview', async (req, res) => {
  try {
    const [activeBusesCount, routes, resolvedComplaintsCount, latestNotice] = await Promise.all([
      Bus.countDocuments({ tripStatus: { $ne: 'Out of Service' } }),
      Route.find({}, 'routeNumber name color frequencyMinutes operatingHours').sort({ routeNumber: 1 }).lean(),
      Complaint.countDocuments({ status: 'Resolved' }),
      Notice.findOne({ active: true }).sort({ isPinned: -1, createdAt: -1 }).select('title category createdAt').lean()
    ]);

    res.json({
      success: true,
      data: {
        activeBusesCount,
        routesCount: routes.length,
        routes,
        resolvedComplaintsCount,
        latestNotice
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Auth & Notifications Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));

// Protected Domain Routes
app.use('/api/buses', require('./routes/busRoutes'));
app.use('/api/routes', require('./routes/routeRoutes'));
app.use('/api/civic', require('./routes/civicRoutes'));
app.use('/api/complaints', require('./routes/complaintRoutes'));
app.use('/api/alerts', require('./routes/alertRoutes'));

// Admin System Overview Stats
app.get('/api/stats', protect, authorizeRoles('admin'), async (req, res) => {
  try {
    const [totalBuses, activeBuses, routesCount, openComplaints, totalComplaints, activeAlerts, noticesCount] =
      await Promise.all([
        Bus.countDocuments(),
        Bus.countDocuments({ tripStatus: { $ne: 'Out of Service' } }),
        Route.countDocuments(),
        Complaint.countDocuments({ status: { $in: ['Submitted', 'In Progress'] } }),
        Complaint.countDocuments(),
        Alert.countDocuments({ active: true }),
        Notice.countDocuments({ active: true })
      ]);

    const buses = await Bus.find({ tripStatus: { $ne: 'Out of Service' } });
    const totalPassengers = buses.reduce((acc, b) => acc + (b.passengerCount || 0), 0);
    const totalCapacity = buses.reduce((acc, b) => acc + ((b.seatingCapacity || 0) + (b.standingCapacity || 0)), 0);

    res.json({
      success: true,
      data: {
        totalBuses,
        activeBuses,
        routesCount,
        openComplaints,
        totalComplaints,
        activeAlerts,
        noticesCount,
        totalPassengers,
        totalCapacity,
        averageOccupancyPercent: totalCapacity > 0 ? Math.round((totalPassengers / totalCapacity) * 100) : 0
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Admin Simulation & Reset Controls
app.post('/api/simulation/toggle', protect, authorizeRoles('admin'), (req, res) => {
  if (simulator.isRunning) {
    simulator.stop();
  } else {
    simulator.start();
  }
  res.json({ success: true, isRunning: simulator.isRunning });
});

app.get('/api/simulation/status', protect, (req, res) => {
  res.json({ success: true, isRunning: simulator.isRunning });
});

app.post('/api/seed/reset', protect, authorizeRoles('admin'), async (req, res) => {
  try {
    await seedDatabase();
    res.json({ success: true, message: 'Database reset to initial realistic sample data.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[API Error]', err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error'
  });
});

module.exports = app;
