const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles, requireTenantAccess } = require('../middleware/auth');
const transactionController = require('../controllers/transactionController');

router.use(authenticateToken);
router.use(requireTenantAccess);

router.post('/pay', authorizeRoles('owner', 'manager', 'cashier'), transactionController.processPayment);
router.get('/', authorizeRoles('owner', 'manager', 'cashier'), transactionController.getTransactions);

module.exports = router;
