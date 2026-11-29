const express = require('express');
const router = express.Router();

// PASTIKAN NAMA FILE INI BENAR: 'dashboardController' (dengan 'C' kecil)
const dashboardController = require('../controllers/dashboardController');

const { protect, isAdmin, isOfficer, isManager, isDirektur } = require('../middleware/authMiddleware'); // <-- TAMBAHKAN isDirektur

// Cek apakah dashboardController.getAdminSummary ada
if (!dashboardController || typeof dashboardController.getAdminSummary !== 'function') {
  // Ini akan memberi kita error yang lebih jelas jika controller-nya masih salah
  throw new Error('dashboardController.getAdminSummary is not a function or controller is missing');
}

// @route   GET /api/dashboard/admin-summary
router.get(
  '/admin-summary', 
  protect, 
  isAdmin, 
  dashboardController.getAdminSummary 
);

// @route   GET /api/dashboard/officer-summary
router.get(
  '/officer-summary', 
  protect, 
  isOfficer, 
  dashboardController.getOfficerSummary 
);

// @route   GET /api/dashboard/manager-summary
router.get(
  '/manager-summary',
  protect,
  isManager,
  dashboardController.getManagerSummary
);

// @route   GET /api/dashboard/direktur-summary
router.get(
  '/direktur-summary',
  protect,
  isDirektur,
  dashboardController.getDirekturSummary
);

module.exports = router;