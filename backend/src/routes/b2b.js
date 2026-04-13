const express = require('express');
const router = express.Router();
const b2bController = require('../controllers/b2bController');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

router.use(requireAuth);

router.get('/dashboard',          asyncHandler(b2bController.getDashboard));
router.get('/usage-chart',        asyncHandler(b2bController.getUsageChart));
router.get('/api-keys',           asyncHandler(b2bController.getApiKeys));
router.post('/api-keys',          asyncHandler(b2bController.createApiKey));
router.delete('/api-keys/:id',    asyncHandler(b2bController.revokeApiKey));
router.post('/api-keys/:id/rotate-secret', asyncHandler(b2bController.rotateSecret));

module.exports = router;
