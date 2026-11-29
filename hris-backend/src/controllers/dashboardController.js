const pool = require('../config/database');

// --- Dashboard Admin Summary ---
exports.getAdminSummary = async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();
    
    // 1. Hitung Statistik Dasar
    const [karyawanResult] = await connection.execute("SELECT COUNT(id) AS total FROM users WHERE role_id != 1");
    const [hadirResult] = await connection.execute("SELECT COUNT(id) AS total FROM attendances WHERE DATE(clock_in) = CURDATE()");
    const [pendingCountResult] = await connection.execute("SELECT COUNT(id) AS total FROM pengajuan WHERE status_approval = 'Pending'");

    // 2. Ambil Detail Pengajuan Pending (Untuk Modal Overview Admin)
    const [pendingDetailsResult] = await connection.execute(`
      SELECT 
        p.id, p.tipe_pengajuan, p.tanggal_mulai, p.tanggal_selesai, p.keterangan, p.created_at,
        u.nama_lengkap AS karyawan_name,
        a.nama_lengkap AS atasan_name
      FROM pengajuan p
      JOIN users u ON p.user_id = u.id
      JOIN users a ON p.atasan_id = a.id
      WHERE p.status_approval = 'Pending'
      ORDER BY p.created_at DESC
    `);

    res.status(200).json({
      success: true,
      data: {
        totalKaryawan: karyawanResult[0].total || 0,
        totalHadirHariIni: hadirResult[0].total || 0,
        totalPengajuanPending: pendingCountResult[0].total || 0,
        pendingList: pendingDetailsResult.map(item => ({
            id: item.id,
            karyawan: item.karyawan_name,
            atasan: item.atasan_name,
            tipe: item.tipe_pengajuan,
            tanggal: new Date(item.tanggal_mulai).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
            keterangan: item.keterangan,
            waktu_pengajuan: item.created_at
        }))
      }
    });
  } catch (error) {
    console.error('Error Admin Summary:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  } finally { if (connection) connection.release(); }
};

// --- Dashboard User Summary (Shared Logic) ---
const getUserDashboardData = async (userId) => {
    let connection;
    try {
        connection = await pool.getConnection();
        const today = new Date();
        const currentMonth = today.getMonth() + 1;
        const currentYear = today.getFullYear();

        const [userRes] = await connection.execute("SELECT sisa_cuti FROM users WHERE id = ?", [userId]);
        const sisaCuti = userRes[0]?.sisa_cuti || 0;

        const [payrollRes] = await connection.execute(
            `SELECT gaji_bersih, is_final FROM payroll_logs WHERE user_id = ? AND month = ? AND year = ?`,
            [userId, currentMonth, currentYear]
        );
        
        let thp = 0;
        let slipStatus = 'Belum Tersedia';
        let isSlipReady = false;
        if (payrollRes.length > 0) {
            if (payrollRes[0].is_final === 1) {
                thp = parseFloat(payrollRes[0].gaji_bersih || 0);
                slipStatus = 'Slip Gaji Tersedia';
                isSlipReady = true;
            } else { slipStatus = 'Sedang Diproses'; }
        }

        const [penRes] = await connection.execute("SELECT COUNT(id) AS total FROM pengajuan WHERE user_id = ? AND status_approval = 'Pending'", [userId]);
        const pendingRequests = penRes[0]?.total || 0;

        const [todayAtt] = await connection.execute(`SELECT clock_in, clock_out FROM attendances WHERE user_id = ? AND DATE(clock_in) = CURDATE()`, [userId]);
        let attendanceStatus = 'Belum Absen';
        let lastLogText = 'Hari ini belum ada data';
        if (todayAtt.length > 0) {
            const att = todayAtt[0];
            if (att.clock_out) {
                attendanceStatus = 'Sudah Pulang';
                lastLogText = `Masuk: ${formatTime(att.clock_in)} • Pulang: ${formatTime(att.clock_out)}`;
            } else {
                attendanceStatus = 'Sudah Absen Masuk';
                lastLogText = `Masuk: ${formatTime(att.clock_in)}`;
            }
        }

        const [historyRes] = await connection.execute(`SELECT clock_in, clock_out, tipe_absensi FROM attendances WHERE user_id = ? ORDER BY clock_in DESC LIMIT 10`, [userId]);
        const recentLogs = historyRes.map(log => {
            const clockIn = new Date(log.clock_in);
            const isLate = clockIn.getHours() >= 9 && clockIn.getMinutes() > 0;
            return {
                tanggal: clockIn.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' }),
                masuk: formatTime(log.clock_in),
                pulang: log.clock_out ? formatTime(log.clock_out) : '--:--',
                tipe: log.tipe_absensi,
                status: isLate ? 'Terlambat' : 'Hadir'
            };
        });

        return { sisaCuti, thp, slipStatus, isSlipReady, pendingRequests, attendanceStatus, lastLogText, recentLogs };
    } catch (error) { throw error; } finally { if (connection) connection.release(); }
};

const formatTime = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
};

exports.getOfficerSummary = async (req, res) => {
    try { const data = await getUserDashboardData(req.user.id); res.status(200).json({ success: true, data }); } catch (e) { res.status(500).json({ success: false }); }
};
exports.getManagerSummary = async (req, res) => {
    try { const data = await getUserDashboardData(req.user.id); res.status(200).json({ success: true, data }); } catch (e) { res.status(500).json({ success: false }); }
};
exports.getDirekturSummary = async (req, res) => {
    try { const data = await getUserDashboardData(req.user.id); res.status(200).json({ success: true, data }); } catch (e) { res.status(500).json({ success: false }); }
};
