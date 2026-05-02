const express = require('express');
const router = express.Router();
const { authenticateToken, requireTenantAccess } = require('../middleware/auth');
const tablesController = require('../controllers/tablesController');

router.use(authenticateToken);
router.use(requireTenantAccess);

router.get('/', tablesController.getTables);
router.post('/', tablesController.createTable);
router.patch('/:id/status', tablesController.updateTableStatus);

module.exports = router;
