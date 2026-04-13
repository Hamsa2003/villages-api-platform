const express = require('express');
const router = express.Router();
const apiController = require('../controllers/apiController');
const { requireApiKey } = require('../middleware/auth');
const { apiRateLimiter } = require('../middleware/rateLimit');
const { apiLogger } = require('../middleware/apiLogger');
const { asyncHandler } = require('../middleware/errorHandler');

// Apply API key auth + rate limiting + logging to all v1 routes
router.use(requireApiKey, apiRateLimiter, apiLogger);

router.get('/search',                         asyncHandler(apiController.search));
router.get('/autocomplete',                   asyncHandler(apiController.autocomplete));
router.get('/states',                         asyncHandler(apiController.getStates));
router.get('/states/:id/districts',           asyncHandler(apiController.getDistricts));
router.get('/districts/:id/subdistricts',     asyncHandler(apiController.getSubDistricts));
router.get('/subdistricts/:id/villages',      asyncHandler(apiController.getVillages));
router.get('/villages/:id',                   asyncHandler(apiController.getVillage));

module.exports = router;
