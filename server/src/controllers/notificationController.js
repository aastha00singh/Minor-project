const Notification = require('../models/Notification');

// GET /api/notifications - Fetch notifications for the logged-in user/role
exports.getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({
      targetRole: req.user.role,
      $or: [{ targetUser: null }, { targetUser: req.user._id }]
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    const userIdStr = req.user._id.toString();
    const formatted = notifications.map((n) => ({
      ...n,
      isRead: Array.isArray(n.readBy) && n.readBy.some((id) => id.toString() === userIdStr)
    }));

    const unreadCount = formatted.filter((n) => !n.isRead).length;

    res.json({
      success: true,
      unreadCount,
      data: formatted
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// PATCH /api/notifications/:id/read
exports.markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        targetRole: req.user.role,
        $or: [{ targetUser: null }, { targetUser: req.user._id }]
      },
      { $addToSet: { readBy: req.user._id } },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    res.json({ success: true, data: notification });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// PATCH /api/notifications/read-all
exports.markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      {
        targetRole: req.user.role,
        $or: [{ targetUser: null }, { targetUser: req.user._id }]
      },
      { $addToSet: { readBy: req.user._id } }
    );

    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
