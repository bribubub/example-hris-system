const pool = require('../config/database');
const fs = require('fs');
const path = require('path');

// Helper: Hitung jumlah hari kerja (Senin-Jumat) antara dua tanggal
const countWorkdays = (startDate, endDate) => {
    let count = 0;
    let curDate = new Date(startDate);
    const end = new Date(endDate);
    
    // Set jam ke 0 biar perbandingan tanggal akurat
    curDate.setHours(0,0,0,0);
    end.setHours(0,0,0,0);

    while (curDate <= end) {
        const dayOfWeek = curDate.getDay();
        if (dayOfWeek !== 0 && dayOfWeek !== 6) { // 0 = Minggu, 6 = Sabtu
            count++;
        }
        curDate.setDate(curDate.getDate() + 1);
    }
    return count;
};

const saveBase64File = (base64String, userId) => {
  if (!base64String) return null;
  try {
    const matches = base64String.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) return null;
    const buffer = Buffer.from(matches[2], 'base64');
    let ext = 'jpg';
    if (matches[1] === 'application/pdf') ext = 'pdf';
    const filename = `doc-${userId}-${Date.now()}.${ext}`;
    const uploadDir = path.join(__dirname, '../../uploads/pengajuan');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    fs.writeFileSync(path.join(uploadDir, filename), buffer);
    return `/uploads/pengajuan/${filename}`;
  } catch (err) { return null; }
};

exports.createPengajuan = async (req, res) => {
  const userId = req.user.id; 
  const { tipe_pengajuan, tanggal_mulai, tanggal_selesai, keterangan, jam_mulai, jam_selesai, file_lampiran } = req.body;
  if (!tipe_pengajuan || !tanggal_mulai || !tanggal_selesai || !keterangan) return res.status(400).json({ success: false, message: 'Data wajib diisi' });

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction(); 

    const [userRows] = await connection.execute('SELECT atasan_id, sisa_cuti FROM users WHERE id = ?', [userId]);
    if (userRows.length === 0) throw new Error('User not found');
    
    const atasanId = userRows[0].atasan_id;
    const currentSisaCuti = userRows[0].sisa_cuti;
    if (!atasanId) throw new Error('Atasan tidak ditemukan');

    let savedFilePath = saveBase64File(file_lampiran, userId);

    // FIX: Logika Potong Cuti Skip Sabtu-Minggu
    if (['Cuti', 'Cuti Khusus'].includes(tipe_pengajuan)) {
      const totalWorkdays = countWorkdays(tanggal_mulai, tanggal_selesai);
      
      if (totalWorkdays > 0) {
          if (currentSisaCuti < totalWorkdays) {
            await connection.rollback();
            return res.status(400).json({ success: false, message: `Sisa cuti tidak cukup. Butuh ${totalWorkdays}, sisa ${currentSisaCuti}` });
          }
          await connection.execute('UPDATE users SET sisa_cuti = sisa_cuti - ? WHERE id = ?', [totalWorkdays, userId]);
      }
    }

    const insertSql = `INSERT INTO pengajuan (user_id, atasan_id, tipe_pengajuan, tanggal_mulai, tanggal_selesai, jam_mulai, jam_selesai, keterangan, file_lampiran, status_approval) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')`;
    await connection.execute(insertSql, [userId, atasanId, tipe_pengajuan, tanggal_mulai, tanggal_selesai, jam_mulai || null, jam_selesai || null, keterangan, savedFilePath || null]);

    await connection.commit(); 
    res.status(201).json({ success: true, message: 'Pengajuan terkirim.' });
  } catch (error) {
    if (connection) await connection.rollback();
    res.status(500).json({ success: false, message: error.message });
  } finally { if (connection) connection.release(); }
};

exports.getMyPengajuan = async (req, res) => {
  try {
    const [rows] = await pool.execute(`SELECT p.*, u.nama_lengkap AS atasan_name FROM pengajuan p JOIN users u ON p.atasan_id = u.id WHERE p.user_id = ? ORDER BY p.created_at DESC`, [req.user.id]);
    res.status(200).json({ success: true, data: rows });
  } catch (error) { res.status(500).json({ success: false }); }
};

exports.getPengajuanForApproval = async (req, res) => {
  const { id, role } = req.user;
  try {
    let sql = `SELECT p.*, u.nama_lengkap AS karyawan_name, u.nik AS karyawan_nik, r.name AS karyawan_role FROM pengajuan p JOIN users u ON p.user_id = u.id JOIN roles r ON u.role_id = r.id WHERE p.status_approval = 'Pending'`;
    let params = [];
    if (role !== 'Admin') { sql += ` AND p.atasan_id = ?`; params.push(id); }
    const [rows] = await pool.execute(sql, params);
    res.status(200).json({ success: true, data: rows });
  } catch (error) { res.status(500).json({ success: false }); }
};

exports.approvePengajuan = async (req, res) => {
  try {
    await pool.execute("UPDATE pengajuan SET status_approval = 'Approved', approved_at = NOW() WHERE id = ?", [req.params.id]);
    res.status(200).json({ success: true });
  } catch (error) { res.status(500).json({ success: false }); }
};

exports.rejectPengajuan = async (req, res) => {
  const { alasan_rejection } = req.body;
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [rows] = await connection.execute(`SELECT user_id, tipe_pengajuan, tanggal_mulai, tanggal_selesai FROM pengajuan WHERE id = ?`, [req.params.id]);
    if (rows.length > 0) {
      const p = rows[0];
      if (['Cuti', 'Cuti Khusus'].includes(p.tipe_pengajuan)) {
        const totalWorkdays = countWorkdays(p.tanggal_mulai, p.tanggal_selesai);
        await connection.execute('UPDATE users SET sisa_cuti = sisa_cuti + ? WHERE id = ?', [totalWorkdays, p.user_id]);
      }
    }
    await connection.execute(`UPDATE pengajuan SET status_approval = 'Rejected', rejected_at = NOW(), alasan_rejection = ? WHERE id = ?`, [alasan_rejection, req.params.id]);
    await connection.commit();
    res.status(200).json({ success: true });
  } catch (error) { if (connection) await connection.rollback(); res.status(500).json({ success: false }); }
  finally { if (connection) connection.release(); }
};

exports.deletePengajuan = async (req, res) => {
  try { await pool.execute('DELETE FROM pengajuan WHERE id = ?', [req.params.id]); res.status(200).json({ success: true }); }
  catch (error) { res.status(500).json({ success: false }); }
};
