const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { asyncHandler } = require('../middleware/errorHandler');

router.post('/login',    asyncHandler(authController.login));
router.post('/register', asyncHandler(authController.register));
router.get('/me',        asyncHandler(authController.getMe));

module.exports = router;
