const express = require('express');
const router = express.Router();
const menuController = require('../controllers/menuController');
const { authenticateToken, authorizeRoles, requireTenantAccess } = require('../middleware/auth');

// All menu routes require authentication and tenant access check
router.use(authenticateToken);
router.use(requireTenantAccess);

// Categories
router.get('/categories', menuController.getCategories);
router.post('/categories', authorizeRoles('owner', 'manager'), menuController.createCategory);

// Menu Items
router.get('/items', menuController.getMenuItems);
router.post('/items', authorizeRoles('owner', 'manager'), menuController.createMenuItem);
router.put('/items/:id', authorizeRoles('owner', 'manager'), menuController.updateMenuItem);
router.delete('/items/:id', authorizeRoles('owner', 'manager'), menuController.deleteMenuItem);

module.exports = router;
