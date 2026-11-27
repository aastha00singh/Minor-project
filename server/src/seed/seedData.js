const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Route = require('../models/Route');
const Bus = require('../models/Bus');
const CivicSchedule = require('../models/CivicSchedule');
const Notice = require('../models/Notice');
const Alert = require('../models/Alert');
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const Notification = require('../models/Notification');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const sampleRoutes = [
  {
    routeNumber: '101',
    name: 'Blue Line: Clock Tower ⇄ Suddhowala ⇄ Manduwala',
    description: 'Arterial western transit corridor connecting City Center, Premnagar, Peepal Chowk, Suddhowala, and Manduwala.',
    color: '#2563eb',
    totalDistanceKm: 18.5,
    operatingHours: '06:00 AM - 10:30 PM',
    frequencyMinutes: 12,
    stops: [
      { stopId: 'ST-101', name: 'Clock Tower (Ghanta Ghar)', sequence: 0, lat: 30.3255, lng: 78.0416, estimatedMinutesFromStart: 0 },
      { stopId: 'ST-102', name: 'Ballupur Chowk', sequence: 1, lat: 30.3340, lng: 78.0120, estimatedMinutesFromStart: 8 },
      { stopId: 'ST-103', name: 'Premnagar Main Market', sequence: 2, lat: 30.3390, lng: 77.9580, estimatedMinutesFromStart: 18 },
      { stopId: 'ST-104', name: 'Nanda Ki Chowki', sequence: 3, lat: 30.3420, lng: 77.9460, estimatedMinutesFromStart: 23 },
      { stopId: 'ST-105', name: 'Peepal Chowk (Suddhowala)', sequence: 4, lat: 30.3465, lng: 77.9360, estimatedMinutesFromStart: 28 },
      { stopId: 'ST-106', name: 'Suddhowala Central Stop', sequence: 5, lat: 30.3485, lng: 77.9320, estimatedMinutesFromStart: 32 },
      { stopId: 'ST-107', name: 'Manduwala Chowk (Colleges Hub)', sequence: 6, lat: 30.3720, lng: 77.9260, estimatedMinutesFromStart: 40 }
    ]
  },
  {
    routeNumber: '204',
    name: 'Green Line: Suddhowala ⇄ Manduwala ⇄ Bhauwala',
    description: 'Suburban connector serving local residents, institutions, and commuters between Suddhowala, Manduwala, and Bhauwala.',
    color: '#059669',
    totalDistanceKm: 11.2,
    operatingHours: '06:30 AM - 09:30 PM',
    frequencyMinutes: 15,
    stops: [
      { stopId: 'ST-201', name: 'Peepal Chowk (Suddhowala)', sequence: 0, lat: 30.3465, lng: 77.9360, estimatedMinutesFromStart: 0 },
      { stopId: 'ST-202', name: 'Suddhowala Market Junction', sequence: 1, lat: 30.3485, lng: 77.9320, estimatedMinutesFromStart: 4 },
      { stopId: 'ST-203', name: 'Dolphin / Institute Gate', sequence: 2, lat: 30.3600, lng: 77.9290, estimatedMinutesFromStart: 10 },
      { stopId: 'ST-204', name: 'Manduwala Main Bus Stand', sequence: 3, lat: 30.3720, lng: 77.9260, estimatedMinutesFromStart: 16 },
      { stopId: 'ST-205', name: 'Bhauwala Road Crossing', sequence: 4, lat: 30.3795, lng: 77.9150, estimatedMinutesFromStart: 22 },
      { stopId: 'ST-206', name: 'Bhauwala Main Chowk & Terminal', sequence: 5, lat: 30.3880, lng: 77.9040, estimatedMinutesFromStart: 30 }
    ]
  },
  {
    routeNumber: '305',
    name: 'Orange Line: ISBT Dehradun ⇄ Premnagar ⇄ Bhauwala Express',
    description: 'Long-haul inter-city bus connecting central ISBT terminal directly to Premnagar, Suddhowala, and Bhauwala.',
    color: '#d97706',
    totalDistanceKm: 22.0,
    operatingHours: '05:30 AM - 10:45 PM',
    frequencyMinutes: 20,
    stops: [
      { stopId: 'ST-301', name: 'ISBT Dehradun Terminal', sequence: 0, lat: 30.2870, lng: 78.0060, estimatedMinutesFromStart: 0 },
      { stopId: 'ST-302', name: 'Kamla Palace Crossing', sequence: 1, lat: 30.3120, lng: 77.9850, estimatedMinutesFromStart: 12 },
      { stopId: 'ST-303', name: 'Premnagar Cantonment', sequence: 2, lat: 30.3390, lng: 77.9580, estimatedMinutesFromStart: 24 },
      { stopId: 'ST-304', name: 'Peepal Chowk (Suddhowala)', sequence: 3, lat: 30.3465, lng: 77.9360, estimatedMinutesFromStart: 32 },
      { stopId: 'ST-305', name: 'Manduwala Bypass', sequence: 4, lat: 30.3720, lng: 77.9260, estimatedMinutesFromStart: 42 },
      { stopId: 'ST-306', name: 'Bhauwala Main Chowk', sequence: 5, lat: 30.3880, lng: 77.9040, estimatedMinutesFromStart: 52 }
    ]
  }
];

const sampleCivicSchedules = [
  {
    type: 'Water Supply',
    ward: 'Zone 1 - Suddhowala & Peepal Chowk',
    locality: 'Peepal Chowk, Suddhowala Main Bazaar & College Road',
    days: 'Daily',
    timing: '06:00 AM - 08:30 AM & 06:00 PM - 07:30 PM',
    status: 'Normal',
    notes: 'Direct municipal tubewell and overhead tank supply. Good water pressure.',
    inChargeName: 'Surender Rawat (Jal Sansthan)',
    helpline: '0135-271011'
  },
  {
    type: 'Water Supply',
    ward: 'Zone 2 - Manduwala',
    locality: 'Manduwala Chowk, Institute Road & Residential Sectors',
    days: 'Daily',
    timing: '06:30 AM - 09:00 AM & 06:30 PM - 08:00 PM',
    status: 'Normal',
    notes: 'Chlorinated supply. Booster pumps operational.',
    inChargeName: 'Manish Negi',
    helpline: '0135-271012'
  },
  {
    type: 'Water Supply',
    ward: 'Zone 3 - Bhauwala',
    locality: 'Bhauwala Village Center, Forest Road & Green Enclave',
    days: 'Tue, Thu, Sat, Sun',
    timing: '07:00 AM - 09:30 AM & 05:30 PM - 07:00 PM',
    status: 'Low Pressure',
    notes: 'Pipeline capacity upgrade ongoing near Bhauwala bridge.',
    inChargeName: 'Vipin Chauhan',
    helpline: '0135-271013'
  },
  {
    type: 'Water Supply',
    ward: 'Zone 4 - Premnagar & Nanda Ki Chowki',
    locality: 'Premnagar Main Market & Gurudwara Road',
    days: 'Daily',
    timing: '05:30 AM - 08:00 AM & 06:00 PM - 07:30 PM',
    status: 'Normal',
    notes: 'Normal dual cycle supply.',
    inChargeName: 'D. S. Bhandari',
    helpline: '0135-271014'
  },
  {
    type: 'Waste Collection',
    ward: 'Zone 1 - Suddhowala & Peepal Chowk',
    locality: 'Peepal Chowk to Suddhowala Junction',
    days: 'Daily (Morning)',
    timing: '07:00 AM - 10:30 AM',
    status: 'Normal',
    notes: 'Door-to-door green/blue bin collection. Plastic segregation mandatory.',
    inChargeName: 'Sanitation Supervisor Harish Chand',
    helpline: '1800-180-2026'
  },
  {
    type: 'Waste Collection',
    ward: 'Zone 2 - Manduwala',
    locality: 'Manduwala Main Road & Hostel Clusters',
    days: 'Daily',
    timing: '08:00 AM - 11:30 AM',
    status: 'Normal',
    notes: 'Commercial & hostel waste tipper vehicle daily rounds.',
    inChargeName: 'Prakash Pant',
    helpline: '1800-180-2026'
  },
  {
    type: 'Waste Collection',
    ward: 'Zone 3 - Bhauwala',
    locality: 'Bhauwala Main Chowk & Farmhouses lane',
    days: 'Mon, Wed, Fri',
    timing: '08:30 AM - 12:00 PM',
    status: 'Special Drive',
    notes: 'Dry waste and horticultural leaf waste collection.',
    inChargeName: 'Govind Ram',
    helpline: '1800-180-2026'
  },
  {
    type: 'Waste Collection',
    ward: 'Zone 4 - Premnagar',
    locality: 'All residential blocks & retail street',
    days: 'Daily',
    timing: '06:30 AM - 10:00 AM',
    status: 'Normal',
    notes: 'Municipal compactor vehicle tracking active.',
    inChargeName: 'Rajeshwar Prasad',
    helpline: '1800-180-2026'
  }
];

const sampleNotices = [
  {
    title: 'New Electric Bus Feeder Service Launched: Clock Tower to Manduwala & Bhauwala',
    category: 'Traffic',
    content: 'Smart Sehar has commissioned 4 brand new eco-friendly electric buses operating on the Clock Tower - Premnagar - Peepal Chowk - Suddhowala - Manduwala - Bhauwala route to ease student and resident daily commute.',
    isPinned: true,
    targetWards: 'All Zones',
    author: 'Smart Sehar Transit Corporation'
  },
  {
    title: 'Road Resurfacing Drive from Peepal Chowk to Suddhowala Bridge',
    category: 'General',
    content: 'Public Works Department has commenced asphalt patching from Peepal Chowk Suddhowala up to Manduwala turn. Minor single-lane traffic regulation in effect between 10:00 PM and 05:00 AM.',
    isPinned: true,
    targetWards: 'Zone 1 - Suddhowala',
    author: 'PWD Dehradun Division'
  },
  {
    title: 'Bhauwala Jal Sansthan Booster Pipeline Maintenance Schedule',
    category: 'Water',
    content: 'Water pressure in Bhauwala will be slightly reduced during the afternoon maintenance window on Thursday. Regular high pressure resumes by 06:00 PM.',
    isPinned: false,
    targetWards: 'Zone 3 - Bhauwala',
    author: 'Jal Sansthan Uttarakhand'
  },
  {
    title: '24/7 Citizen Redressal Camp at Manduwala Panchayat Bhavan',
    category: 'Sanitation',
    content: 'A civic redressal counter will be active this Saturday at Manduwala Panchayat Bhavan for on-the-spot resolution of street lighting and drainage grievances.',
    isPinned: false,
    targetWards: 'Zone 2 - Manduwala',
    author: 'Municipal Council Office'
  }
];

const sampleAlerts = [
  {
    title: 'Route 101: 10-Min Delay near Peepal Chowk (Suddhowala)',
    type: 'Transit Delay',
    routeNumber: '101',
    busNumber: 'UK-07-PA-4210',
    severity: 'medium',
    message: 'Slow moving traffic near Peepal Chowk due to drainage culvert repair. Buses are moving cautiously.',
    active: true,
    createdBy: 'Driver Ramesh Kumar (UK-07-PA-4210)'
  },
  {
    title: 'Route 204: Smooth Transit on Manduwala - Bhauwala Stretch',
    type: 'Transit Delay',
    routeNumber: '204',
    busNumber: 'UK-07-PB-5501',
    severity: 'low',
    message: 'All stops between Peepal Chowk, Suddhowala, Manduwala, and Bhauwala running strictly on schedule.',
    active: true,
    createdBy: 'Zonal Transit Dispatch'
  }
];

const demoUsers = [
  {
    name: 'Ananya Verma',
    email: 'commuter@smartsehar.in',
    password: 'Commuter@123',
    role: 'commuter',
    phone: '9897001101',
    isDemo: true
  },
  {
    name: 'Ramesh Kumar',
    email: 'driver@smartsehar.in',
    password: 'Driver@123',
    role: 'driver',
    phone: '9828011221',
    driverId: 'driver-1',
    assignedBusNumber: 'UK-07-PA-4210',
    isDemo: true
  },
  {
    name: 'Amit Dobhal',
    email: 'citizen@smartsehar.in',
    password: 'Citizen@123',
    role: 'citizen',
    phone: '9897011223',
    isDemo: true
  },
  {
    name: 'Rajeshwar Rawat',
    email: 'admin@smartsehar.in',
    password: 'Admin@123',
    role: 'admin',
    phone: '9897009900',
    isDemo: true
  },
  {
    name: 'Vikram Singh',
    email: 'driver2@smartsehar.in',
    password: 'Driver@123',
    role: 'driver',
    phone: '9828011222',
    driverId: 'driver-2',
    assignedBusNumber: 'UK-07-PA-4211',
    isDemo: false
  }
];

const seedDatabase = async () => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart_sehar';
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(uri);
    }
    console.log('[Seed] Connecting to MongoDB to initialize data...');

    await Promise.all([
      Route.deleteMany({}),
      Bus.deleteMany({}),
      CivicSchedule.deleteMany({}),
      Notice.deleteMany({}),
      Alert.deleteMany({}),
      Complaint.deleteMany({}),
      User.deleteMany({}),
      Notification.deleteMany({})
    ]);

    // 0. Seed Users (use .create so bcrypt pre-save hook hashes passwords)
    const createdUsers = [];
    for (const u of demoUsers) {
      createdUsers.push(await User.create(u));
    }
    const citizenUser = createdUsers.find((u) => u.email === 'citizen@smartsehar.in');
    console.log(`[Seed] Seeded ${createdUsers.length} User accounts (4 role demos + driver).`);

    // 1. Insert Routes
    const createdRoutes = await Route.insertMany(sampleRoutes);
    console.log(`[Seed] Seeded ${createdRoutes.length} Transit Routes.`);

    const routeMap = {};
    createdRoutes.forEach((r) => {
      routeMap[r.routeNumber] = r;
    });

    // 2. Seed Buses associated with saved routes
    const sampleBuses = [
      {
        busNumber: 'UK-07-PA-4210',
        route: routeMap['101']._id,
        routeNumber: '101',
        driverName: 'Ramesh Kumar',
        driverPhone: '9828011221',
        assignedDriverId: 'driver-1',
        seatingCapacity: 32,
        standingCapacity: 18,
        passengerCount: 12,
        tripStatus: 'In Transit',
        currentStopIndex: 4,
        currentStopName: 'Peepal Chowk (Suddhowala)',
        nextStopName: 'Suddhowala Central Stop',
        estimatedArrivalMinutes: 3,
        currentLocation: { lat: 30.3465, lng: 77.9360 },
        isSimulated: true,
        simulationDirection: 1
      },
      {
        busNumber: 'UK-07-PA-4211',
        route: routeMap['101']._id,
        routeNumber: '101',
        driverName: 'Vikram Singh',
        driverPhone: '9828011222',
        assignedDriverId: 'driver-2',
        seatingCapacity: 32,
        standingCapacity: 18,
        passengerCount: 26,
        tripStatus: 'In Transit',
        currentStopIndex: 6,
        currentStopName: 'Manduwala Chowk (Colleges Hub)',
        nextStopName: 'Peepal Chowk (Return)',
        estimatedArrivalMinutes: 5,
        currentLocation: { lat: 30.3720, lng: 77.9260 },
        isSimulated: true,
        simulationDirection: -1
      },
      {
        busNumber: 'UK-07-PB-5501',
        route: routeMap['204']._id,
        routeNumber: '204',
        driverName: 'Sunita Devi',
        driverPhone: '9828011223',
        assignedDriverId: 'driver-3',
        seatingCapacity: 30,
        standingCapacity: 15,
        passengerCount: 36,
        tripStatus: 'At Stop',
        currentStopIndex: 3,
        currentStopName: 'Manduwala Main Bus Stand',
        nextStopName: 'Bhauwala Road Crossing',
        estimatedArrivalMinutes: 6,
        currentLocation: { lat: 30.3720, lng: 77.9260 },
        isSimulated: true,
        simulationDirection: 1
      },
      {
        busNumber: 'UK-07-PC-8890',
        route: routeMap['204']._id,
        routeNumber: '204',
        driverName: 'Imran Khan',
        driverPhone: '9828011224',
        assignedDriverId: 'driver-4',
        seatingCapacity: 30,
        standingCapacity: 15,
        passengerCount: 45,
        tripStatus: 'In Transit',
        currentStopIndex: 5,
        currentStopName: 'Bhauwala Main Chowk & Terminal',
        nextStopName: 'Manduwala Return',
        estimatedArrivalMinutes: 2,
        currentLocation: { lat: 30.3880, lng: 77.9040 },
        isSimulated: true,
        simulationDirection: -1
      },
      {
        busNumber: 'UK-07-PC-8895',
        route: routeMap['305']._id,
        routeNumber: '305',
        driverName: 'Deepak Sharma',
        driverPhone: '9828011225',
        assignedDriverId: 'driver-5',
        seatingCapacity: 36,
        standingCapacity: 20,
        passengerCount: 15,
        tripStatus: 'In Transit',
        currentStopIndex: 3,
        currentStopName: 'Peepal Chowk (Suddhowala)',
        nextStopName: 'Manduwala Bypass',
        estimatedArrivalMinutes: 8,
        currentLocation: { lat: 30.3465, lng: 77.9360 },
        isSimulated: true,
        simulationDirection: 1
      }
    ];

    for (const b of sampleBuses) {
      const busDoc = new Bus(b);
      await busDoc.save();
    }
    console.log(`[Seed] Seeded ${sampleBuses.length} Active Buses.`);

    // 3. Seed Civic Schedules & Notices & Alerts
    await CivicSchedule.insertMany(sampleCivicSchedules);
    await Notice.insertMany(sampleNotices);
    const createdAlerts = await Alert.insertMany(sampleAlerts);

    // 4. Seed Complaints (linked to demo citizen where appropriate)
    const sampleComplaints = [
      {
        trackingCode: 'SS-2026-1011',
        citizenUser: citizenUser._id,
        category: 'Road Maintenance',
        title: 'Pothole patch needed near Peepal Chowk auto stand',
        description: 'A deep pothole has appeared right at Peepal Chowk Suddhowala near the auto-rickshaw stand causing vehicle slowdowns during morning hours.',
        locality: 'Peepal Chowk, Suddhowala',
        landmark: 'Opposite State Bank ATM & Peepal Tree',
        imageUrl: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=800&q=80',
        citizenName: 'Amit Dobhal',
        citizenPhone: '9897011223',
        status: 'In Progress',
        adminRemarks: 'PWD zonal road team inspected. Bitumen repair scheduled within 24 hours.',
        assignedDepartment: 'Public Works & Roads'
      },
      {
        trackingCode: 'SS-2026-1012',
        citizenUser: citizenUser._id,
        category: 'Street Light',
        title: 'Street lights not glowing along Manduwala College Road',
        description: 'Four consecutive LED street poles on Manduwala link road are completely dark, causing safety issues for evening students and commuters.',
        locality: 'Manduwala Main Road',
        landmark: 'Near Dolphin Institute turn',
        citizenName: 'Amit Dobhal',
        citizenPhone: '9897011223',
        status: 'Resolved',
        adminRemarks: 'Electrical line fault resolved and 4 new 45W LED fixtures installed.',
        assignedDepartment: 'Electrical & Street Lighting',
        resolvedAt: new Date(Date.now() - 43200000)
      },
      {
        trackingCode: 'SS-2026-1013',
        category: 'Water Supply',
        title: 'Low water pressure in Bhauwala village lane 2',
        description: 'Water pressure has dropped significantly over the past 3 days in the upper lane of Bhauwala.',
        locality: 'Bhauwala Village',
        landmark: 'Near Community Water Tank',
        citizenName: 'Kailash Joshi',
        citizenPhone: '9412011223',
        status: 'Submitted',
        adminRemarks: '',
        assignedDepartment: 'Jal Sansthan Wing'
      },
      {
        trackingCode: 'SS-2026-1014',
        category: 'Public Transport',
        title: 'Request for covered passenger shed at Manduwala Chowk',
        description: 'Passengers and students wait in rain and sun at Manduwala Chowk. Requesting a covered steel bus shelter.',
        locality: 'Manduwala Chowk',
        landmark: 'Main Bus Stop',
        citizenName: 'Rohan Semwal',
        citizenPhone: '9760044556',
        status: 'In Progress',
        adminRemarks: 'Shelter proposal forwarded to Municipal Infrastructure Board.',
        assignedDepartment: 'Transit Infrastructure Cell'
      }
    ];

    const createdComplaints = await Complaint.insertMany(sampleComplaints);

    // 5. Seed initial Notifications for Citizen & Commuter
    await Notification.insertMany([
      {
        targetRole: 'citizen',
        targetUser: citizenUser._id,
        type: 'grievance_update',
        title: 'Grievance SS-2026-1011: In Progress',
        message: 'PWD zonal road team inspected. Bitumen repair scheduled within 24 hours.',
        metadata: {
          trackingCode: 'SS-2026-1011',
          complaintId: createdComplaints[0]._id,
          status: 'In Progress'
        }
      },
      {
        targetRole: 'commuter',
        targetUser: null,
        type: 'transit_delay',
        title: createdAlerts[0].title,
        message: createdAlerts[0].message,
        metadata: {
          alertId: createdAlerts[0]._id,
          routeNumber: '101',
          busNumber: 'UK-07-PA-4210'
        }
      }
    ]);

    console.log('[Seed] Database successfully seeded with Smart Sehar data, demo users & notifications!');
  } catch (error) {
    console.error('[Seed Error]', error);
    throw error;
  }
};

if (require.main === module) {
  seedDatabase()
    .then(() => {
      mongoose.connection.close();
      process.exit(0);
    })
    .catch(() => process.exit(1));
}

module.exports = seedDatabase;
