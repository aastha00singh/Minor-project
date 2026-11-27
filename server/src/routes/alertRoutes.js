const express = require('express');
const router = express.Router();
const alertController = require('../controllers/alertController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/active', alertController.getActiveAlerts);
router.get('/', authorizeRoles('admin', 'driver'), alertController.getAllAlerts);
router.post('/', authorizeRoles('driver', 'admin'), alertController.createAlert);
router.put('/:id', authorizeRoles('admin'), alertController.updateAlert);
router.delete('/:id', authorizeRoles('admin'), alertController.deleteAlert);

module.exports = router;
