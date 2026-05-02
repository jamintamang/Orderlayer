const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles, requireTenantAccess } = require('../middleware/auth');
const tenantController = require('../controllers/tenantController');

router.use(authenticateToken);
router.use(requireTenantAccess);

router.get('/settings', authorizeRoles('owner', 'manager'), tenantController.getTenantSettings);
router.put('/settings', authorizeRoles('owner'), tenantController.updateTenantSettings);

module.exports = router;
