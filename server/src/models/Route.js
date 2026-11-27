const mongoose = require('mongoose');

const stopSchema = new mongoose.Schema({
  stopId: { type: String, required: true },
  name: { type: String, required: true },
  sequence: { type: Number, required: true },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  estimatedMinutesFromStart: { type: Number, default: 0 }
});

const routeSchema = new mongoose.Schema(
  {
    routeNumber: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    color: { type: String, default: '#2563eb' },
    stops: [stopSchema],
    totalDistanceKm: { type: Number, default: 0 },
    operatingHours: { type: String, default: '06:00 AM - 10:30 PM' },
    frequencyMinutes: { type: Number, default: 15 },
    activeBusesCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Route', routeSchema);
