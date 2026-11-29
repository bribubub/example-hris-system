const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// @route   POST /api/auth/login
// @desc    Login user dan dapatkan token
// @access  Public
router.post('/login', authController.loginUser);

// @route   GET /api/auth/me
// @desc    Dapatkan data user yang sedang login (via token)
// @access  Private (Dilindungi middleware 'protect')
router.get('/me', protect, authController.getMe);

module.exports = router;