const express = require('express');
const router = express.Router();
const complaintController = require('../controllers/complaintController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/', authorizeRoles('citizen', 'admin'), complaintController.submitComplaint);
router.get('/my', authorizeRoles('citizen', 'admin'), complaintController.getMyComplaints);
router.get('/track/:code', authorizeRoles('citizen', 'admin'), complaintController.trackComplaint);
router.get('/', authorizeRoles('admin'), complaintController.getAllComplaints);
router.patch('/:id/status', authorizeRoles('admin'), complaintController.updateComplaintStatus);
router.delete('/:id', authorizeRoles('admin'), complaintController.deleteComplaint);

module.exports = router;
