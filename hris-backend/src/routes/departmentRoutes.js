const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/departmentController');
const { protect } = require('../middleware/authMiddleware'); // Cukup 'protect'

// @route   GET /api/departments
// @desc    Mengambil semua data departemen
router.get(
  '/', 
  protect, // Hanya perlu login untuk melihat
  departmentController.getAllDepartments 
);

module.exports = router;