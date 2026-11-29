const pool = require('../config/database');
const fs = require('fs');
const path = require('path');

const getTodayDate = () => new Date().toISOString().split('T')[0];

const saveBase64Image = (base64String, userId, prefix) => {
  if (!base64String) return null;

  try {
    // Log untuk diagnosa
    console.log(`[DEBUG] Received string length: ${base64String.length}`);
    console.log(`[DEBUG] String start: ${base64String.substring(0, 50)}`);

    // 1. Ambil data setelah koma TERAKHIR (Solusi Double Header)
    let pureBase64 = base64String;
    if (base64String.includes(',')) {
        const parts = base64String.split(',');
        pureBase64 = parts[parts.length - 1]; // Ambil bagian paling akhir
    }

    // 2. Bersihkan karakter non-base64 (spasi, newline, dll)
    pureBase64 = pureBase64.replace(/\s/g, '');

    // 3. Convert ke Buffer
    const buffer = Buffer.from(pureBase64, 'base64');
    
    console.log(`[DEBUG] Final Buffer length: ${buffer.length} bytes`);

    if (buffer.length < 500) { // Foto asli biasanya > 5KB, 500 byte itu minimal banget
        console.error("[ERROR] Buffer too small, likely invalid data.");
        return null;
    }

    const filename = `${prefix}-${userId}-${Date.now()}.jpg`;
    const uploadDir = path.resolve(__dirname, '../../uploads/attendance');
    
    if (!fs.existsSync(uploadDir)){
        fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filePath = path.join(uploadDir, filename);
    fs.writeFileSync(filePath, buffer);
    
    return `/uploads/attendance/${filename}`;

  } catch (err) {
    console.error("[CRITICAL ERROR] saveBase64Image:", err.message);
    return null;
  }
};

exports.clockIn = async (req, res) => {
  const userId = req.user.id; 
  const { latitude, longitude, tipe_absensi, selfie_url } = req.body;
  if (latitude === undefined || longitude === undefined || !tipe_absensi) return res.status(400).json({ success: false, message: 'Data tidak lengkap' });
  
  const statusApproval = (tipe_absensi === 'On-Site') ? 'Approved' : 'Pending';
  const clockInLocation = `${latitude},${longitude}`;
  const clockInTime = new Date();
  const today = getTodayDate();
  
  let connection;
  try {
    connection = await pool.getConnection();
    const [existing] = await connection.execute(`SELECT id FROM attendances WHERE user_id = ? AND DATE(clock_in) = ?`, [userId, today]);
    if (existing.length > 0) return res.status(400).json({ success: false, message: 'Sudah absen hari ini' });
    
    let savedPhotoPath = saveBase64Image(selfie_url, userId, 'in');
    
    const insertSql = `INSERT INTO attendances (user_id, clock_in, clock_in_location, selfie_clock_in_url, tipe_absensi, status_approval) VALUES (?, ?, ?, ?, ?, ?)`;
    await connection.execute(insertSql, [userId, clockInTime, clockInLocation, savedPhotoPath, tipe_absensi, statusApproval]);
    res.status(201).json({ success: true, message: 'Clock-in berhasil' });
  } catch (error) { 
      console.error(error);
      res.status(500).json({ success: false, message: error.message }); 
  } finally { if (connection) connection.release(); }
};

exports.clockOut = async (req, res) => {
  const userId = req.user.id;
  const { latitude, longitude, selfie_url } = req.body;
  const clockOutLocation = `${latitude},${longitude}`;
  const clockOutTime = new Date();
  const today = getTodayDate();
  let connection;
  try {
    connection = await pool.getConnection();
    const [rows] = await connection.execute(`SELECT id FROM attendances WHERE user_id = ? AND DATE(clock_in) = ? AND clock_out IS NULL`, [userId, today]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Belum clock-in' });
    
    let savedPhotoPath = saveBase64Image(selfie_url, userId, 'out');
    await connection.execute(`UPDATE attendances SET clock_out = ?, clock_out_location = ?, selfie_clock_out_url = ? WHERE id = ?`, [clockOutTime, clockOutLocation, savedPhotoPath, rows[0].id]);
    res.status(200).json({ success: true, message: 'Clock-out berhasil' });
  } catch (error) { res.status(500).json({ success: false }); } 
  finally { if (connection) connection.release(); }
};

exports.getMyHistory = async (req, res) => {
  try {
    const [rows] = await pool.execute(`SELECT id, clock_in, clock_out, tipe_absensi, status_approval FROM attendances WHERE user_id = ? ORDER BY clock_in DESC LIMIT 50`, [req.user.id]);
    res.status(200).json({ success: true, data: rows });
  } catch (error) { res.status(500).json({ success: false }); }
};

exports.getTodayStatus = async (req, res) => {
  try {
    const [rows] = await pool.execute(`SELECT clock_in, clock_out, tipe_absensi FROM attendances WHERE user_id = ? AND DATE(clock_in) = ?`, [req.user.id, getTodayDate()]);
    if (rows.length === 0) return res.status(200).json({ success: true, data: { status: 'Belum Absen' } });
    const att = rows[0];
    res.status(200).json({ success: true, data: { status: att.clock_out ? 'Sudah Pulang' : 'Sudah Clock In', clockIn: att.clock_in, clockOut: att.clock_out, tipe: att.tipe_absensi } });
  } catch (error) { res.status(500).json({ success: false }); }
};

exports.getAttendanceForApproval = async (req, res) => {
  try {
    let sql = `SELECT a.*, u.nama_lengkap AS karyawan_name, u.nik AS karyawan_nik, r.name AS karyawan_role FROM attendances a JOIN users u ON a.user_id = u.id JOIN roles r ON u.role_id = r.id WHERE a.status_approval = 'Pending'`;
    let params = [];
    if (req.user.role !== 'Admin') { sql += ` AND u.atasan_id = ?`; params.push(req.user.id); }
    const [rows] = await pool.execute(sql, params);
    res.status(200).json({ success: true, data: rows });
  } catch (error) { res.status(500).json({ success: false }); }
};

exports.approveAttendance = async (req, res) => {
  try { await pool.execute("UPDATE attendances SET status_approval = 'Approved', approval_by_id = ? WHERE id = ?", [req.user.id, req.params.id]); res.status(200).json({ success: true }); }
  catch (error) { res.status(500).json({ success: false }); }
};

exports.rejectAttendance = async (req, res) => {
  try { await pool.execute("UPDATE attendances SET status_approval = 'Rejected', approval_by_id = ? WHERE id = ?", [req.user.id, req.params.id]); res.status(200).json({ success: true }); }
  catch (error) { res.status(500).json({ success: false }); }
};

exports.deleteAttendance = async (req, res) => {
  try { await pool.execute('DELETE FROM attendances WHERE id = ?', [req.params.id]); res.status(200).json({ success: true }); }
  catch (error) { res.status(500).json({ success: false }); }
};

exports.manualInput = async (req, res) => {
  const { user_id, date, status } = req.body;
  try {
    await pool.execute(`INSERT INTO attendances (user_id, clock_in, tipe_absensi, status_approval, clock_in_location) VALUES (?, ?, ?, 'Approved', 'Manual Input')`, [user_id, `${date} 08:00:00`, status]);
    res.status(201).json({ success: true });
  } catch (error) { res.status(500).json({ success: false }); }
};