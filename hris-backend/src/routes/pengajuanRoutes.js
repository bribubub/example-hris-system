const express = require('express');
const router = express.Router();
const pengajuanController = require('../controllers/pengajuanController');
const { protect, isAdmin } = require('../middleware/authMiddleware'); // Import isAdmin

// Semua route di file ini dilindungi oleh token JWT
router.use(protect);

// 1. Route untuk Karyawan (Membuat & Melihat riwayat)
// @route   POST /api/pengajuan
// @desc    Membuat pengajuan baru
router.post('/', pengajuanController.createPengajuan);

// @route   GET /api/pengajuan/my-history
// @desc    Melihat riwayat pengajuan pribadi
router.get('/my-history', pengajuanController.getMyPengajuan);


// 2. Route untuk Atasan (Manager/Direktur/Admin)
// @route   GET /api/pengajuan/approval-list
// @desc    Melihat daftar pengajuan yang butuh approval
router.get('/approval-list', pengajuanController.getPengajuanForApproval);

// @route   PATCH /api/pengajuan/:id/approve
// @desc    Menyetujui pengajuan
router.patch('/:id/approve', pengajuanController.approvePengajuan);

// @route   PATCH /api/pengajuan/:id/reject
// @desc    Menolak pengajuan
router.patch('/:id/reject', pengajuanController.rejectPengajuan);

// 3. Route Admin (Delete)
router.delete('/:id', isAdmin, pengajuanController.deletePengajuan);


module.exports = router;