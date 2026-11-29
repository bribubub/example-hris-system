const express = require('express');
const router = express.Router();
const payrollController = require('../controllers/payrollController');
const { protect, isAdmin } = require('../middleware/authMiddleware'); // Ubah ke isAdmin

// Route untuk Dashboard User (Status Payroll & THP)
router.get('/my-status', protect, payrollController.getMyPayrollStatus);

// Download Slip (Pakai Token di URL Query)
router.get('/download-slip', protect, payrollController.downloadSlip);

// Admin Routes
router.post('/calculate', protect, isAdmin, payrollController.calculatePayroll);
router.post('/update-deduction', protect, isAdmin, payrollController.updatePayrollDeduction);
router.delete('/reset', protect, isAdmin, payrollController.resetPayroll);
router.post('/save', protect, isAdmin, payrollController.savePayroll);

module.exports = router;
