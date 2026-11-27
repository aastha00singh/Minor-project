/**
 * Smart Sehar Automated API Test Suite
 * Run with: npm run test:api
 */
const http = require('http');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const BASE_URL = process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 5000}`;

const request = (reqPath, options = {}) => {
  return new Promise((resolve, reject) => {
    const url = new URL(reqPath, BASE_URL);
    const body = options.body ? JSON.stringify(options.body) : null;
    const req = http.request(
      url,
      {
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
          ...(body ? { 'Content-Length': Buffer.byteLength(body) } : {})
        }
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            resolve({ status: res.statusCode, data: parsed });
          } catch (e) {
            resolve({ status: res.statusCode, raw: data });
          }
        });
      }
    );

    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
};

const loginAs = async (email, password) => {
  const res = await request('/api/auth/login', {
    method: 'POST',
    body: { email, password }
  });
  return res.data?.token;
};

const runTests = async () => {
  console.log('--- STARTING SMART SEHAR API TESTS ---');
  let passed = 0;
  let failed = 0;

  const assert = (condition, testName) => {
    if (condition) {
      console.log(`  [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${testName}`);
      failed++;
    }
  };

  try {
    // 1. Health Check
    const health = await request('/api/health');
    assert(health.status === 200 && health.data.status === 'online', 'Health endpoint returns 200 online');

    // 2. Unauthenticated protection check
    const unauthStats = await request('/api/stats');
    assert(unauthStats.status === 401, 'Unauthenticated /api/stats returns 401');

    // 3. Login for all 4 roles
    const commuterToken = await loginAs('commuter@smartsehar.in', 'Commuter@123');
    const driverToken = await loginAs('driver@smartsehar.in', 'Driver@123');
    const citizenToken = await loginAs('citizen@smartsehar.in', 'Citizen@123');
    const adminToken = await loginAs('admin@smartsehar.in', 'Admin@123');
    assert(Boolean(commuterToken && driverToken && citizenToken && adminToken), 'All 4 demo roles sign in and receive JWT');

    // 4. Role-Based Access Control enforcement
    const citizenStats = await request('/api/stats', { token: citizenToken });
    assert(citizenStats.status === 403, 'Citizen is blocked (403) from Admin /api/stats');

    const commuterCreateBus = await request('/api/buses', {
      method: 'POST',
      token: commuterToken,
      body: { busNumber: 'TEST-99', routeId: '000000000000000000000000' }
    });
    assert(commuterCreateBus.status === 403, 'Commuter is blocked (403) from Admin fleet creation');

    // 5. Admin Stats
    const stats = await request('/api/stats', { token: adminToken });
    assert(stats.status === 200 && stats.data.success && typeof stats.data.data.totalBuses === 'number', 'Admin /api/stats returns city metrics');

    // 6. Buses & Crowd Level Toggle
    const busesRes = await request('/api/buses', { token: driverToken });
    assert(busesRes.status === 200 && busesRes.data.data.length > 0, 'Buses endpoint returns populated bus list');
    const driverBus = busesRes.data.data.find((b) => b.assignedDriverId === 'driver-1') || busesRes.data.data[0];

    const crowdFullRes = await request(`/api/buses/${driverBus._id}/crowd`, {
      method: 'PATCH',
      token: driverToken,
      body: { crowdLevel: 'Full' }
    });
    assert(
      crowdFullRes.status === 200 && crowdFullRes.data.data.crowdLevel === 'Full' && crowdFullRes.data.data.crowdStatus === 'Full',
      'Driver can toggle Bus Crowd Level to Full'
    );

    const occRes1 = await request(`/api/buses/${driverBus._id}/occupancy`, {
      method: 'PATCH',
      token: driverToken,
      body: { passengerCount: 10 }
    });
    assert(
      occRes1.status === 200 &&
      occRes1.data.data.crowdStatus === 'Comfortable' &&
      occRes1.data.data.crowdLevel === 'Low',
      'Occupancy update sets Comfortable / Low when passengers <= 50% seats'
    );

    // 7. Driver Delay Broadcast -> Commuter Notification
    const alertRes = await request('/api/alerts', {
      method: 'POST',
      token: driverToken,
      body: {
        title: 'Route 101: Test 10m Delay',
        type: 'Transit Delay',
        routeNumber: driverBus.routeNumber,
        busNumber: driverBus.busNumber,
        severity: 'medium',
        message: 'Automated test delay broadcast'
      }
    });
    assert(alertRes.status === 201 && alertRes.data.success, 'Driver can broadcast delay alert');

    const commuterNotifRes = await request('/api/notifications', { token: commuterToken });
    assert(
      commuterNotifRes.status === 200 &&
      commuterNotifRes.data.data.some((n) => n.type === 'transit_delay' && n.title === 'Route 101: Test 10m Delay'),
      'Commuter receives notification when Driver broadcasts a delay'
    );

    // 8. Citizen Grievance with Image + Admin Update -> Citizen Notification
    const submitRes = await request('/api/complaints', {
      method: 'POST',
      token: citizenToken,
      body: {
        category: 'Road Maintenance',
        title: 'Automated Test: Pothole with photo',
        description: 'Test description generated by automated test suite',
        locality: 'Ward 2 Test Zone',
        landmark: 'Near Milestone 4',
        imageUrl: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=400',
        citizenName: 'Amit Dobhal',
        citizenPhone: '9897011223'
      }
    });
    assert(submitRes.status === 201 && submitRes.data.data.imageUrl, 'Citizen submits complaint with image attachment');

    const complaintId = submitRes.data.data._id;
    const trackingCode = submitRes.data.trackingCode;

    const resolveRes = await request(`/api/complaints/${complaintId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'Resolved', adminRemarks: 'Repairs completed successfully.' }
    });
    assert(resolveRes.status === 200 && resolveRes.data.data.status === 'Resolved', 'Admin resolves complaint');

    const citizenNotifRes = await request('/api/notifications', { token: citizenToken });
    assert(
      citizenNotifRes.status === 200 &&
      citizenNotifRes.data.data.some((n) => n.metadata?.trackingCode === trackingCode),
      'Citizen receives notification when Admin updates their grievance'
    );

    // Clean up test complaint
    await request(`/api/complaints/${complaintId}`, { method: 'DELETE', token: adminToken });

    console.log(`\n--- TEST SUMMARY: ${passed} PASSED, ${failed} FAILED ---`);
    if (failed > 0) process.exit(1);
  } catch (error) {
    console.error('Test execution failed with error:', error);
    process.exit(1);
  }
};

runTests();
