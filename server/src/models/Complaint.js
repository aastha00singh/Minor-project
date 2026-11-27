const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema(
  {
    trackingCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true
    },
    citizenUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    category: {
      type: String,
      required: true,
      enum: [
        'Road Maintenance',
        'Sanitation & Garbage',
        'Water Supply',
        'Street Light',
        'Public Transport',
        'Drainage & Sewerage',
        'Other'
      ]
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    locality: { type: String, required: true },
    landmark: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    citizenName: { type: String, required: true },
    citizenPhone: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Submitted', 'In Progress', 'Resolved', 'Rejected'],
      default: 'Submitted'
    },
    adminRemarks: { type: String, default: '' },
    assignedDepartment: { type: String, default: 'Civic Redressal Cell' },
    resolvedAt: { type: Date }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Complaint', complaintSchema);
