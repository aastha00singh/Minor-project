const app = require('./app');
const connectDB = require('./config/db');
const Route = require('./models/Route');
const User = require('./models/User');
const seedDatabase = require('./seed/seedData');
const simulator = require('./services/simulator');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    const [routeCount, userCount] = await Promise.all([
      Route.countDocuments(),
      User.countDocuments()
    ]);

    if (routeCount === 0 || userCount === 0) {
      console.log('[Init] Initializing sample Smart Sehar routes, users, and civic data...');
      await seedDatabase();
    }

    if (process.env.ENABLE_SIMULATION !== 'false') {
      simulator.start();
    }

    app.listen(PORT, () => {
      console.log('=======================================================');
      console.log(`  Smart Sehar API Server running on http://localhost:${PORT}`);
      console.log(`  Health Check: http://localhost:${PORT}/api/health`);
      console.log('=======================================================');
    });
  } catch (error) {
    console.error('[Startup Error]', error.message);
    process.exit(1);
  }
};

startServer();
