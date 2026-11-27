const mongoose = require('mongoose');

const busSchema = new mongoose.Schema(
  {
    busNumber: { type: String, required: true, unique: true, trim: true },
    route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
    routeNumber: { type: String, required: true },
    driverName: { type: String, default: 'Unassigned' },
    driverPhone: { type: String, default: '' },
    assignedDriverId: { type: String, default: 'driver-1' },

    // Capacities & Occupancy
    seatingCapacity: { type: Number, default: 32, min: 1 },
    standingCapacity: { type: Number, default: 18, min: 0 },
    passengerCount: { type: Number, default: 0, min: 0 },
    availableSeats: { type: Number, default: 32 },
    availableStanding: { type: Number, default: 18 },
    crowdStatus: {
      type: String,
      enum: ['Comfortable', 'Crowded', 'Very Crowded', 'Full'],
      default: 'Comfortable'
    },
    crowdLevel: {
      type: String,
      enum: ['Low', 'Medium', 'Full'],
      default: 'Low'
    },
    manualCrowdLevel: {
      type: String,
      enum: ['Low', 'Medium', 'Full', null],
      default: null
    },

    // Trip & Location
    tripStatus: {
      type: String,
      enum: ['In Transit', 'At Stop', 'Delayed', 'Out of Service', 'Completed'],
      default: 'In Transit'
    },
    currentStopIndex: { type: Number, default: 0 },
    currentStopName: { type: String, default: '' },
    nextStopName: { type: String, default: '' },
    estimatedArrivalMinutes: { type: Number, default: 5 },
    currentLocation: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true }
    },

    // Simulated flag
    isSimulated: { type: Boolean, default: true },
    simulationDirection: { type: Number, default: 1 },
    lastUpdated: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

// Compute occupancy stats consistently while respecting driver's manual Crowd Level override
busSchema.methods.recalculateOccupancy = function () {
  const seats = this.seatingCapacity;
  const standing = this.standingCapacity;
  const total = seats + standing;
  const count = Math.max(0, Math.min(total, this.passengerCount));

  this.passengerCount = count;
  this.availableSeats = Math.max(0, seats - count);

  const standingUsed = Math.max(0, count - seats);
  this.availableStanding = Math.max(0, standing - standingUsed);

  if (this.manualCrowdLevel) {
    this.crowdLevel = this.manualCrowdLevel;
    if (this.manualCrowdLevel === 'Low') {
      this.crowdStatus = 'Comfortable';
    } else if (this.manualCrowdLevel === 'Medium') {
      this.crowdStatus = 'Crowded';
    } else {
      this.crowdStatus = 'Full';
    }
  } else {
    if (count <= Math.floor(seats * 0.5)) {
      this.crowdStatus = 'Comfortable';
      this.crowdLevel = 'Low';
    } else if (count <= seats) {
      this.crowdStatus = 'Crowded';
      this.crowdLevel = 'Medium';
    } else if (count < total) {
      this.crowdStatus = 'Very Crowded';
      this.crowdLevel = 'Full';
    } else {
      this.crowdStatus = 'Full';
      this.crowdLevel = 'Full';
    }
  }

  this.lastUpdated = new Date();
};

busSchema.pre('save', function (next) {
  this.recalculateOccupancy();
  next();
});

module.exports = mongoose.model('Bus', busSchema);
