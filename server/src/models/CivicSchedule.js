const mongoose = require('mongoose');

const civicScheduleSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: ['Water Supply', 'Waste Collection']
    },
    ward: { type: String, required: true, trim: true },
    locality: { type: String, required: true, trim: true },
    days: { type: String, default: 'Daily' }, // e.g. "Daily", "Mon, Wed, Fri", "Tue, Thu, Sat"
    timing: { type: String, required: true }, // e.g. "06:00 AM - 08:30 AM & 06:00 PM - 07:30 PM"
    status: {
      type: String,
      enum: ['Normal', 'Low Pressure', 'Delayed', 'Under Maintenance', 'Special Drive'],
      default: 'Normal'
    },
    notes: { type: String, default: '' },
    inChargeName: { type: String, default: 'Municipal Supervisor' },
    helpline: { type: String, default: '1800-180-2026' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('CivicSchedule', civicScheduleSchema);
