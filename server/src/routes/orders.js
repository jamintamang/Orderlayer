const express = require('express');
const router = express.Router();
const ordersController = require('../controllers/ordersController');
const { authenticateToken, authorizeRoles, requireTenantAccess } = require('../middleware/auth');

// All order routes require authentication and tenant access check
router.use(authenticateToken);
router.use(requireTenantAccess);

router.get('/', ordersController.getOrders);
router.post('/', authorizeRoles('owner', 'manager', 'waiter'), ordersController.createOrder);
router.patch('/:id/status', authorizeRoles('owner', 'manager', 'waiter', 'kitchen', 'cashier'), ordersController.updateOrderStatus);

module.exports = router;
