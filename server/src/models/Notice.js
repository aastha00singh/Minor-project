const mongoose = require('mongoose');

const noticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['General', 'Water', 'Sanitation', 'Traffic', 'Emergency', 'Health'],
      default: 'General'
    },
    content: { type: String, required: true },
    isPinned: { type: Boolean, default: false },
    targetWards: { type: String, default: 'All Wards' },
    active: { type: Boolean, default: true },
    author: { type: String, default: 'Smart Sehar Municipal Authority' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notice', noticeSchema);
