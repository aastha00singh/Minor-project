const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isValidImageInput = (val) => {
  if (!val) return true;
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed) return true;
  if (/^https?:\/\/\S+$/i.test(trimmed)) return trimmed.length <= 2048;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 2_800_000; // ~2MB image cap
  }
  return false;
};

// Helper to generate readable tracking code: e.g. SS-2026-8492
const generateTrackingCode = () => {
  const year = new Date().getFullYear();
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `SS-${year}-${randomSuffix}`;
};

// Citizen submits complaint
exports.submitComplaint = async (req, res) => {
  try {
    const { category, title, description, locality, landmark, citizenName, citizenPhone, imageUrl } = req.body;
    const resolvedName = (citizenName || req.user?.name || '').trim();

    if (!category || !title || !description || !locality || !resolvedName) {
      return res.status(400).json({
        success: false,
        message: 'Please provide category, title, description, locality, and your name.'
      });
    }

    if (imageUrl && !isValidImageInput(imageUrl)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image attachment. Provide a valid http(s) image URL or upload an image under 2 MB.'
      });
    }

    let trackingCode = generateTrackingCode();
    while (await Complaint.findOne({ trackingCode })) {
      trackingCode = generateTrackingCode();
    }

    const complaint = new Complaint({
      trackingCode,
      citizenUser: req.user ? req.user._id : null,
      category,
      title: title.trim(),
      description: description.trim(),
      locality: locality.trim(),
      landmark: (landmark || '').trim(),
      imageUrl: (imageUrl || '').trim(),
      citizenName: resolvedName,
      citizenPhone: (citizenPhone || req.user?.phone || '').trim(),
      status: 'Submitted'
    });

    await complaint.save();

    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully',
      trackingCode: complaint.trackingCode,
      data: complaint
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Logged-in Citizen fetches their own grievances
exports.getMyComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find({ citizenUser: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, count: complaints.length, data: complaints });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Citizen / Admin tracks complaint by code
exports.trackComplaint = async (req, res) => {
  try {
    const { code } = req.params;
    const cleanCode = code.trim().toUpperCase();
    const complaint = await Complaint.findOne({ trackingCode: cleanCode });

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: `No complaint found with tracking code "${cleanCode}". Please verify your code.`
      });
    }

    res.json({ success: true, data: complaint });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: List all complaints
exports.getAllComplaints = async (req, res) => {
  try {
    const { status, category, search } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = status;
    if (category && category !== 'All') filter.category = category;
    if (search) {
      const safe = escapeRegex(search.trim());
      filter.$or = [
        { trackingCode: new RegExp(safe, 'i') },
        { title: new RegExp(safe, 'i') },
        { locality: new RegExp(safe, 'i') },
        { citizenName: new RegExp(safe, 'i') }
      ];
    }

    const complaints = await Complaint.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: complaints.length, data: complaints });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin updates status & remarks -> notifies Citizen
exports.updateComplaintStatus = async (req, res) => {
  try {
    const { status, adminRemarks, assignedDepartment } = req.body;
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    const prevStatus = complaint.status;
    if (status) complaint.status = status;
    if (adminRemarks !== undefined) complaint.adminRemarks = adminRemarks;
    if (assignedDepartment) complaint.assignedDepartment = assignedDepartment;

    if (status === 'Resolved' && !complaint.resolvedAt) {
      complaint.resolvedAt = new Date();
    } else if (status && status !== 'Resolved') {
      complaint.resolvedAt = null;
    }

    await complaint.save();

    // Notify Citizen when Admin updates their grievance
    if (complaint.citizenUser) {
      await Notification.create({
        targetRole: 'citizen',
        targetUser: complaint.citizenUser,
        type: 'grievance_update',
        title: `Grievance ${complaint.trackingCode}: ${complaint.status}`,
        message:
          complaint.adminRemarks ||
          `Your "${complaint.title}" grievance moved from ${prevStatus} to ${complaint.status}.`,
        metadata: {
          trackingCode: complaint.trackingCode,
          complaintId: complaint._id,
          status: complaint.status
        }
      });
    }

    res.json({
      success: true,
      message: 'Complaint status updated successfully',
      data: complaint
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Admin deletes complaint
exports.deleteComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findByIdAndDelete(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }
    res.json({ success: true, message: 'Complaint deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
