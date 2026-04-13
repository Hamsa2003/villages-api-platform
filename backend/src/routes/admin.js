const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { requireAdmin } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

router.use(requireAdmin);

// Dashboard analytics
router.get('/stats',                asyncHandler(adminController.getDashboardStats));
router.get('/api-logs',             asyncHandler(adminController.getApiLogs));
router.get('/request-trends',       asyncHandler(adminController.getRequestTrends));
router.get('/response-times',       asyncHandler(adminController.getResponseTimes));

// User management
router.get('/users',                asyncHandler(adminController.getUsers));
router.get('/users/:id',            asyncHandler(adminController.getUser));
router.patch('/users/:id/approve',  asyncHandler(adminController.approveUser));
router.patch('/users/:id/reject',   asyncHandler(adminController.rejectUser));
router.patch('/users/:id/suspend',  asyncHandler(adminController.suspendUser));
router.patch('/users/:id/plan',     asyncHandler(adminController.updatePlan));
router.patch('/users/:id/notes',    asyncHandler(adminController.updateNotes));
router.delete('/users/:id',         asyncHandler(adminController.deleteUser));

// State access
router.get('/users/:id/state-access',    asyncHandler(adminController.getUserStateAccess));
router.post('/users/:id/state-access',   asyncHandler(adminController.grantStateAccess));
router.delete('/users/:id/state-access', asyncHandler(adminController.revokeStateAccess));

// Data browser
router.get('/villages',             asyncHandler(adminController.browseVillages));
router.get('/states',               asyncHandler(adminController.getStates));

module.exports = router;
