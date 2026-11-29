const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const attendanceRoutes = require('./attendanceRoutes');
const pengajuanRoutes = require('./pengajuanRoutes');
const userRoutes = require('./userRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const departmentRoutes = require('./departmentRoutes'); 
const reportRoutes = require('./reportRoutes');
const payrollRoutes = require('./payrollRoutes'); // <-- TAMBAHKAN

// Daftarkan semua route di sini
router.use('/auth', authRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/pengajuan', pengajuanRoutes);
router.use('/users', userRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/departments', departmentRoutes);
router.use('/reports', reportRoutes);
router.use('/payroll', payrollRoutes); // <-- TAMBAHKAN

module.exports = router;