const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const pool = require('../config/database'); 

const generateToken = (id, email, role) => {
  return jwt.sign(
    { id, email, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );
};

exports.loginUser = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email dan password tidak boleh kosong' });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    const sql = `SELECT users.*, roles.name AS role_name FROM users JOIN roles ON users.role_id = roles.id WHERE users.email = ?`;
    const [rows] = await connection.execute(sql, [email]);

    if (rows.length === 0) return res.status(401).json({ success: false, message: 'Email atau password salah' });

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Email atau password salah' });

    const token = generateToken(user.id, user.email, user.role_name);
    delete user.password;

    res.status(200).json({
      success: true,
      message: `Login berhasil. Selamat datang, ${user.nama_lengkap}`,
      token: token,
      user: {
        id: user.id,
        nama_lengkap: user.nama_lengkap,
        email: user.email,
        role: user.role_name, // Mapping role
        jabatan: user.jabatan,
        atasan_id: user.atasan_id
      }
    });
  } catch (error) {
    console.error('Error saat login:', error);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server' });
  } finally {
    if (connection) connection.release();
  }
};

exports.getMe = async (req, res) => {
  const userId = req.user.id;
  let connection;
  try {
    connection = await pool.getConnection();
    const sql = `
      SELECT 
        u.id, u.email, u.nik, u.nama_lengkap, u.tanggal_masuk_kerja, 
        u.status_karyawan, u.akhir_kontrak, u.jenis_kelamin, 
        u.jabatan, u.pendidikan, u.asal_sekolah, u.agama, 
        u.tempat_lahir, u.tanggal_lahir, u.status_pernikahan, 
        u.no_ktp, u.alamat_ktp, u.alamat_domisi, u.no_telp, 
        u.no_telp_darurat, u.nama_bank, u.no_rekening, u.sisa_cuti,
        u.gaji_pokok,
        r.name AS role_name, 
        d.name AS department_name,
        a.nama_lengkap AS atasan_name
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.id
      LEFT JOIN departments d ON u.department_id = d.id
      LEFT JOIN users a ON u.atasan_id = a.id
      WHERE u.id = ?
    `;
    const [rows] = await connection.execute(sql, [userId]);

    if (rows.length === 0) return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
    
    const user = rows[0];
    
    // MAPPING KONSISTEN DI SINI
    const userResponse = {
        ...user,
        role: user.role_name, // Tambahkan properti 'role' agar sama dengan login
    };

    res.status(200).json({
      success: true,
      user: userResponse
    });

  } catch (error) {
    console.error('Error saat getMe:', error);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server' });
  } finally {
    if (connection) connection.release();
  }
};
