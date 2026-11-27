const CivicSchedule = require('../models/CivicSchedule');
const Notice = require('../models/Notice');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const EMERGENCY_HELPLINES = [
  { id: '1', name: 'National Emergency Helpline', number: '112', category: 'General', desc: 'Unified single-number emergency support across India' },
  { id: '2', name: 'Ambulance & Medical Emergency', number: '108', category: 'Medical', desc: 'Free emergency ambulance & trauma response dispatch' },
  { id: '3', name: 'Fire Control Room', number: '101', category: 'Fire', desc: 'City fire brigade & disaster rescue' },
  { id: '4', name: 'Police Control Room', number: '100', category: 'Police', desc: 'Immediate police assistance & crime reporting' },
  { id: '5', name: 'Women Safety Helpline', number: '1091', category: 'Safety', desc: 'Dedicated 24/7 women safety & transit assistance' },
  { id: '6', name: 'Smart Sehar Civic Helpline', number: '1800-180-2026', category: 'Civic', desc: 'Toll-free municipal complaints, water issues, sanitation' },
  { id: '7', name: 'Water Pipe Burst & Leakage Cell', number: '0141-220011', category: 'Water', desc: 'Direct emergency hotline for main pipeline leaks' },
  { id: '8', name: 'Electricity Breakdown Helpline', number: '1912', category: 'Power', desc: 'Power outages, transformer sparks, live wire alerts' }
];

// Civic Schedules
exports.getSchedules = async (req, res) => {
  try {
    const { type, ward, search } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (ward) filter.ward = new RegExp(escapeRegex(ward), 'i');
    if (search) {
      const safe = escapeRegex(search);
      filter.$or = [
        { ward: new RegExp(safe, 'i') },
        { locality: new RegExp(safe, 'i') },
        { notes: new RegExp(safe, 'i') }
      ];
    }

    const schedules = await CivicSchedule.find(filter).sort({ type: 1, ward: 1 });
    res.json({ success: true, count: schedules.length, data: schedules });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createSchedule = async (req, res) => {
  try {
    const schedule = new CivicSchedule(req.body);
    await schedule.save();
    res.status(201).json({ success: true, data: schedule });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.updateSchedule = async (req, res) => {
  try {
    const schedule = await CivicSchedule.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!schedule) {
      return res.status(404).json({ success: false, message: 'Schedule not found' });
    }
    res.json({ success: true, data: schedule });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteSchedule = async (req, res) => {
  try {
    const schedule = await CivicSchedule.findByIdAndDelete(req.params.id);
    if (!schedule) {
      return res.status(404).json({ success: false, message: 'Schedule not found' });
    }
    res.json({ success: true, message: 'Civic schedule deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Notices
exports.getNotices = async (req, res) => {
  try {
    const { category, activeOnly } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (activeOnly !== 'false') filter.active = true;

    const notices = await Notice.find(filter).sort({ isPinned: -1, createdAt: -1 });
    res.json({ success: true, count: notices.length, data: notices });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createNotice = async (req, res) => {
  try {
    const notice = new Notice(req.body);
    await notice.save();
    res.status(201).json({ success: true, data: notice });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.updateNotice = async (req, res) => {
  try {
    const notice = await Notice.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found' });
    }
    res.json({ success: true, data: notice });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteNotice = async (req, res) => {
  try {
    const notice = await Notice.findByIdAndDelete(req.params.id);
    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found' });
    }
    res.json({ success: true, message: 'Notice deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Emergency Contacts
exports.getEmergencyContacts = (req, res) => {
  res.json({ success: true, data: EMERGENCY_HELPLINES });
};
