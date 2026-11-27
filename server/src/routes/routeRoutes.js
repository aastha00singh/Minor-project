const express = require('express');
const router = express.Router();
const routeController = require('../controllers/routeController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', routeController.getAllRoutes);
router.get('/:id', routeController.getRouteById);
router.post('/', authorizeRoles('admin'), routeController.createRoute);
router.put('/:id', authorizeRoles('admin'), routeController.updateRoute);
router.delete('/:id', authorizeRoles('admin'), routeController.deleteRoute);

module.exports = router;
