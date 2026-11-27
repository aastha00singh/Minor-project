const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['Transit Delay', 'Route Diversion', 'Civic Emergency', 'Weather Advisory'],
      default: 'Transit Delay'
    },
    routeNumber: { type: String, default: 'All' },
    busNumber: { type: String, default: '' },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium'
    },
    message: { type: String, required: true },
    active: { type: Boolean, default: true },
    createdBy: { type: String, default: 'System Operator' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Alert', alertSchema);
