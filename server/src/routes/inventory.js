const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles, requireTenantAccess } = require('../middleware/auth');
const inv = require('../controllers/inventoryController');

router.use(authenticateToken);
router.use(requireTenantAccess);

router.get('/', authorizeRoles('owner', 'manager'), inv.getInventory);
router.post('/', authorizeRoles('owner', 'manager'), inv.createInventoryItem);
router.put('/:id', authorizeRoles('owner', 'manager'), inv.updateInventoryItem);
router.patch('/:id/adjust', authorizeRoles('owner', 'manager'), inv.adjustStock);
router.delete('/:id', authorizeRoles('owner', 'manager'), inv.deleteInventoryItem);

module.exports = router;
