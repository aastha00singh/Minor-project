const express = require('express');
const router = express.Router();
const busController = require('../controllers/busController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', busController.getAllBuses);
router.get('/:id', busController.getBusById);
router.patch('/:id/occupancy', authorizeRoles('driver', 'admin'), busController.updateOccupancy);
router.patch('/:id/crowd', authorizeRoles('driver', 'admin'), busController.updateCrowdLevel);
router.patch('/:id/status', authorizeRoles('driver', 'admin'), busController.updateLocationAndStatus);
router.post('/:id/step', authorizeRoles('driver', 'admin'), busController.stepBusStop);
router.post('/', authorizeRoles('admin'), busController.createBus);
router.put('/:id', authorizeRoles('admin'), busController.updateBus);
router.delete('/:id', authorizeRoles('admin'), busController.deleteBus);

module.exports = router;
