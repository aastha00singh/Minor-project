const express = require('express');
const router = express.Router();
const civicController = require('../controllers/civicController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect);

// Schedules
router.get('/schedules', civicController.getSchedules);
router.post('/schedules', authorizeRoles('admin'), civicController.createSchedule);
router.put('/schedules/:id', authorizeRoles('admin'), civicController.updateSchedule);
router.delete('/schedules/:id', authorizeRoles('admin'), civicController.deleteSchedule);

// Notices
router.get('/notices', civicController.getNotices);
router.post('/notices', authorizeRoles('admin'), civicController.createNotice);
router.put('/notices/:id', authorizeRoles('admin'), civicController.updateNotice);
router.delete('/notices/:id', authorizeRoles('admin'), civicController.deleteNotice);

// Emergency Contacts
router.get('/emergency-contacts', civicController.getEmergencyContacts);

module.exports = router;
