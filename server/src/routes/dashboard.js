const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles, requireTenantAccess } = require('../middleware/auth');
const dashboardController = require('../controllers/dashboardController');

router.use(authenticateToken);
router.use(requireTenantAccess);

router.get('/stats', authorizeRoles('owner', 'manager'), dashboardController.getStats);

module.exports = router;
