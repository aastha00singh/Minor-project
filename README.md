# Smart Sehar (स्मार्ट शहर) - Integrated Public Transport & Civic Services Platform

**Smart Sehar** is an integrated, beginner-friendly MVP web application that bridges urban public transit tracking and essential municipal civic services into a unified, responsive dashboard. Designed for local testing and academic demonstration, it simulates real-time bus telemetry, dynamic crowd occupancy, estimated arrival times (ETAs), and provides an end-to-end municipal grievance redressal system.

---

## 🌟 Technology Stack

- **Frontend**: React 18, Vite, JavaScript, Tailwind CSS, Lucide React icons
- **Maps**: Leaflet & React-Leaflet with OpenStreetMap tiles (no paid API key required)
- **Backend**: Node.js & Express REST API
- **Database**: MongoDB (Mongoose ODM) connecting to `mongodb://127.0.0.1:27017/smart_sehar`
- **Simulation**: In-memory background ticker simulating realistic bus movement along stop coordinates and passenger boarding/alighting
- **Testing**: Built-in automated integration test suite (`npm run test:api`)

---

## 👥 Demonstration User Roles

A global **Role Switcher** is fixed in the top navigation bar, allowing 1-click switching between four core personas without complex registration:

1. **Commuter**:
   - Live interactive GIS map with bus markers, colored route paths, and stop pins
   - View bus list with current status (`In Transit`, `At Stop`), next stop, and ETA
   - Real-time seat availability, standing capacity, and crowd level badge
   - Active transit delay and emergency service alerts banner
2. **Driver**:
   - Select an assigned bus from the terminal dropdown
   - Real-time passenger count updates (`+1`, `-1`, `+5`, `-5`, or direct number input)
   - Dynamic recalculation of seating and standing occupancy
   - Manual next-stop advancement (`Arrived at Stop / Step Bus Forward`)
   - Broadcast delay or route disruption alerts directly to commuters
3. **Citizen**:
   - Civic schedules: Water supply timings and doorstep waste collection schedules with Ward filtering
   - 24/7 Emergency helpline directory with 1-tap dial buttons (Police 100, Ambulance 108, Fire 101, Women Safety 1091, Municipal Helpline 1800-180-2026)
   - Public municipal notices & monsoon advisories
   - File a new civic grievance (category, description, locality, landmark) and receive an instant reference tracking code (e.g. `SS-2026-1011`)
   - Track complaint redressal status with a 3-stage visual progress timeline
4. **Admin**:
   - Executive dashboard metrics: Active buses, total commuter load, open vs resolved complaints, active alerts
   - Complaints Management: review submitted grievances, update status (`Submitted` &rarr; `In Progress` &rarr; `Resolved`), and add official municipal resolution remarks
   - Fleet Management: commission new buses, assign routes, and adjust capacity configurations
   - Alert & Notice Broadcaster: publish citywide advisories and transit alerts

---

## 📊 Occupancy Logic & Crowd Thresholds

Each bus is configured with a **Seating Capacity** (e.g. 32 seats) and a **Standing Capacity** (e.g. 18 standing), giving a **Total Capacity** of 50.

Given the current passenger count $P$:
- $\text{Available Seats} = \max(0, \text{Seating Capacity} - P)$
- $\text{Available Standing} = \max(0, \text{Standing Capacity} - \max(0, P - \text{Seating Capacity}))$

### Crowd Status Classification:
| Crowd Status | Passenger Condition | Indicator Color |
|---|---|---|
| **Comfortable** | $P \le 0.5 \times \text{Seating Capacity}$ | 🟢 Emerald Green |
| **Crowded** | $0.5 \times \text{Seating Capacity} < P \le \text{Seating Capacity}$ | 🟡 Amber Yellow |
| **Very Crowded** | $\text{Seating Capacity} < P < \text{Total Capacity}$ | 🟠 Orange |
| **Full** | $P \ge \text{Total Capacity}$ | 🔴 Rose Red |

---

## 🚀 Step-by-Step Setup Instructions

### Prerequisites
- **Node.js**: v18+ (tested on Node v24)
- **MongoDB**: MongoDB Server installed and running locally on default port `27017` (verified running as Windows Service `MongoDB`)

### 1. Installation
In the project root directory, install root, server, and client dependencies:
```bash
# Option A: Run one-step install
npm run install:all
npm install

# Option B: Or install individually
cd server && npm install
cd ../client && npm install
cd ..
```

### 2. Database Seeding (Automatic or Manual)
When the server starts for the first time, it automatically checks MongoDB and populates rich sample data (3 routes, 5 buses, 8 civic schedules, 4 notices, 4 complaints, and 2 alerts).

You can also seed or reset the database anytime:
```bash
npm run seed
```
*(Or click the **"Reset Data"** button in the web application navbar).*

### 3. Run the Application
From the root directory, run both frontend and backend concurrently:
```bash
npm run dev
```

Alternatively, run in two separate terminals:
- **Terminal 1 (Backend API)**:
  ```bash
  npm run start:server
  ```
  *Server runs at: `http://localhost:5000`*
- **Terminal 2 (Frontend Client)**:
  ```bash
  npm run start:client
  ```
  *Frontend runs at: `http://localhost:3000`*

Open **`http://localhost:3000`** in your browser.

---

## 🧪 Testing & Verification Guide

### Automated API Integration Tests
Run the automated test suite covering all 14 core API endpoints and occupancy calculations:
```bash
npm run test:api
```

Expected output:
```
--- STARTING SMART SEHAR API TESTS ---
  [PASS] Health endpoint returns 200 online
  [PASS] Stats endpoint returns valid city metrics
  [PASS] Buses endpoint returns populated bus list
  [PASS] Occupancy update sets Comfortable when passengers <= 50% seats
  [PASS] Occupancy update sets Very Crowded when standing capacity is being used
  [PASS] Step bus manually advances to next stop
  [PASS] Routes endpoint returns at least 3 seeded routes with stops
  [PASS] Civic schedules filter by Water Supply successfully
  [PASS] Emergency contacts returned with police, ambulance, fire, helpline
  [PASS] Complaint submitted with unique tracking code
  [PASS] Tracking endpoint retrieves submitted complaint
  [PASS] Admin updates complaint status to In Progress
  [PASS] Admin resolves complaint and timestamp is recorded
  [PASS] Active alerts endpoint functions correctly
--- TEST SUMMARY: 14 PASSED, 0 FAILED ---
```

---

## 📋 Manual Feature Demonstration Checklist

1. **Role Switching**:
   - In the top right navbar, click between **Commuter**, **Driver**, **Citizen**, and **Admin**. Notice how views instantly adapt to each persona.
2. **Commuter Dashboard**:
   - Verify the Leaflet map displays colored route polylines, stops, and pulsing bus markers.
   - Filter by `Route 101`, `Route 204`, or `Route 305`.
   - Click a bus in the right card deck or on the map to see available seats, standing room, crowd level, and ETA to next stop.
3. **Driver Operations Console**:
   - Switch to **Driver** role.
   - Click `+5` or `+1` passengers. Observe the passenger count increase, available seats decrement, and crowd badge transition from *Comfortable* to *Crowded* or *Full*.
   - Click **"Arrived at Stop (Step Bus Forward)"** to advance the bus to the next stop manually.
   - In the "Report Delay" section, enter a reason (e.g., "Water pipeline work near circle") and click **Broadcast**. Switch to **Commuter** view and notice the alert appears immediately in the banner.
4. **Citizen Grievance & Civic Services**:
   - Switch to **Citizen** role.
   - In **Civic Schedules**, filter water supply schedules by Ward (e.g., `Ward 4 - Malviya Nagar`).
   - Click **Submit Complaint**, fill out a grievance (e.g., "Broken streetlight near sector gate"), and submit.
   - Copy the generated tracking code (e.g. `SS-2026-XXXX`).
   - Switch to **Track Grievance**, paste the code, and view the 3-stage progress timeline.
5. **Admin Resolution Workflow**:
   - Switch to **Admin** role.
   - View top stat cards (Active Transit Fleet, City Commuter Load, Open Grievances, Active Alerts).
   - In the **Citizen Grievances** tab, find the newly submitted complaint.
   - Click **Review & Update**, change status to `In Progress` or `Resolved`, enter official resolution remarks (e.g., "Zonal team replaced halogen bulb"), and click **Save**.
   - Return to **Citizen** view &rarr; **Track Grievance**, search the tracking code again, and verify the status is now `Resolved` with official municipal remarks displayed!

---

## 💡 Assumptions & Simulation Design
- **No Physical Sensors / GPS**: All vehicle movements and telemetry are simulated based on realistic municipal geographic coordinates along defined routes.
- **Simulation Engine**: A background worker runs on the Express server (`services/simulator.js`) that periodically progresses active buses along route stops and introduces realistic passenger fluctuations. You can pause or resume this at any time using the **Sim Moving / Sim Paused** button in the navbar.
- **Demonstration Authentication**: Role selection is open for evaluation and academic review without requiring mock passwords or external identity providers.
