const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles, requireTenantAccess } = require('../middleware/auth');
const staffController = require('../controllers/staffController');

router.use(authenticateToken);
router.use(requireTenantAccess);

// Only owner/manager can manage staff
router.get('/', authorizeRoles('owner', 'manager'), staffController.getStaff);
router.post('/', authorizeRoles('owner', 'manager'), staffController.createStaff);
router.put('/:id', authorizeRoles('owner', 'manager'), staffController.updateStaff);
router.delete('/:id', authorizeRoles('owner', 'manager'), staffController.deleteStaff);

module.exports = router;
