const pool = require('../config/database');
const bcrypt = require('bcryptjs');

exports.createUser = async (req, res) => {
  const {
    email, password, role_id, department_id, atasan_id,
    nik, nama_lengkap, tanggal_masuk_kerja, status_karyawan,
    jenis_kelamin, jabatan, tanggal_lahir, status_pernikahan, jumlah_tanggungan,
    no_ktp, alamat_ktp, alamat_domisi, no_telp,
    gaji_pokok, sisa_cuti, status_jp
  } = req.body;

  if (!email || !password || !role_id || !nik || !nama_lengkap || !jabatan || !tanggal_lahir) {
    return res.status(400).json({ success: false, message: 'Data wajib tidak boleh kosong.' });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    const [existing] = await connection.execute('SELECT email FROM users WHERE email = ? OR nik = ?', [email, nik]);
    if (existing.length > 0) return res.status(400).json({ success: false, message: 'Email atau NIK sudah terdaftar' });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const insertSql = `
      INSERT INTO users (
        email, password, role_id, department_id, atasan_id, nik, nama_lengkap, 
        tanggal_masuk_kerja, status_karyawan, jenis_kelamin, jabatan, tanggal_lahir, 
        status_pernikahan, jumlah_tanggungan, no_ktp, alamat_ktp, alamat_domisi, no_telp, 
        gaji_pokok, sisa_cuti, status_jp
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    await connection.execute(insertSql, [
      email, hashedPassword, role_id, department_id || null, atasan_id || null,
      nik, nama_lengkap, tanggal_masuk_kerja || new Date(), 
      status_karyawan || 'Kontrak', jenis_kelamin || 'Laki-laki', 
      jabatan, tanggal_lahir, status_pernikahan || 'TK', jumlah_tanggungan || 0, no_ktp, 
      alamat_ktp, alamat_domisi, no_telp, 
      gaji_pokok || 0.00, sisa_cuti || 12, status_jp || 'Tidak'
    ]);

    res.status(201).json({ success: true, message: 'Karyawan baru berhasil ditambahkan' });
  } catch (error) { res.status(500).json({ success: false, message: 'Server Error' }); } 
  finally { if (connection) connection.release(); }
};

exports.getAllUsers = async (req, res) => {
  try {
    const sql = `SELECT u.*, r.name AS role_name, d.name AS department_name, a.nama_lengkap AS atasan_name FROM users u JOIN roles r ON u.role_id = r.id LEFT JOIN departments d ON u.department_id = d.id LEFT JOIN users a ON u.atasan_id = a.id ORDER BY u.nama_lengkap ASC`;
    const [rows] = await pool.execute(sql);
    res.status(200).json({ success: true, count: rows.length, data: rows });
  } catch (error) { res.status(500).json({ success: false }); }
};

exports.updateUser = async (req, res) => {
  const userIdToUpdate = req.params.id;
  const data = req.body;
  let connection;
  try {
    connection = await pool.getConnection();
    let updateFields = [];
    let queryParams = [];

    const fields = [
        'role_id', 'department_id', 'atasan_id', 'nik', 'nama_lengkap', 'status_karyawan',
        'jabatan', 'status_pernikahan', 'jumlah_tanggungan', 'alamat_domisi', 'no_telp',
        'gaji_pokok', 'sisa_cuti', 'tanggal_masuk_kerja', 'akhir_kontrak', 'jenis_kelamin',
        'tanggal_lahir', 'tempat_lahir', 'agama', 'pendidikan', 'asal_sekolah', 'no_ktp',
        'alamat_ktp', 'no_telp_darurat', 'nama_bank', 'no_rekening', 'status_jp'
    ];

    fields.forEach(f => {
        if (data[f] !== undefined) {
            updateFields.push(`${f} = ?`);
            queryParams.push(data[f]);
        }
    });

    if (data.password) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(data.password, salt);
      updateFields.push('password = ?');
      queryParams.push(hashedPassword);
    }

    if (updateFields.length === 0) return res.status(400).json({ success: false, message: 'No data changed' });

    const updateSql = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;
    queryParams.push(userIdToUpdate);
    await connection.execute(updateSql, queryParams);
    res.status(200).json({ success: true, message: 'Data updated' });
  } catch (error) { res.status(500).json({ success: false }); } 
  finally { if (connection) connection.release(); }
};

exports.getUserById = async (req, res) => {
  try {
    const [rows] = await pool.execute(`SELECT u.*, r.name AS role_name, d.name AS department_name, a.nama_lengkap AS atasan_name FROM users u LEFT JOIN roles r ON u.role_id = r.id LEFT JOIN departments d ON u.department_id = d.id LEFT JOIN users a ON u.atasan_id = a.id WHERE u.id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false });
    const user = rows[0];
    delete user.password;
    res.status(200).json({ success: true, data: user });
  } catch (error) { res.status(500).json({ success: false }); }
};

exports.deleteUser = async (req, res) => {
  try { await pool.execute('DELETE FROM users WHERE id = ?', [req.params.id]); res.status(200).json({ success: true }); }
  catch (error) { res.status(500).json({ success: false }); }
};
