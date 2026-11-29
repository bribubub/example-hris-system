const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { protect, adminOnly, isAdmin } = require('../middleware/authMiddleware'); // Ambil isAdmin

// Hapus adminOnly dari sini agar semua user bisa akses
router.get('/attendance', protect, reportController.getAttendanceReport);
router.post('/attendance/update', protect, isAdmin, reportController.updateAttendanceManual); // Route Baru

// Admin-only reports
router.get('/bpjs', protect, isAdmin, reportController.getBPJSReport);
router.get('/tax', protect, isAdmin, reportController.getTaxReport);
router.post('/tax/update', protect, isAdmin, reportController.updateTaxLog);
router.get('/export/:type', protect, reportController.exportExcel);

module.exports = router;
