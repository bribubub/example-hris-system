const pool = require('../config/database');
const { calculatePPh21TER } = require('../utils/taxCalculator');
const pdfGenerator = require('../utils/pdfGenerator'); 

const getAttendanceDetails = async (connection, userId, month, year) => {
  const [attRows] = await connection.execute(`SELECT COUNT(id) as total_hadir FROM attendances WHERE user_id = ? AND MONTH(clock_in) = ? AND YEAR(clock_in) = ? AND status_approval = 'Approved'`, [userId, month, year]);
  const [penRows] = await connection.execute(`SELECT tipe_pengajuan, COUNT(*) as jumlah FROM pengajuan WHERE user_id = ? AND status_approval = 'Approved' AND MONTH(tanggal_mulai) = ? AND YEAR(tanggal_mulai) = ? GROUP BY tipe_pengajuan`, [userId, month, year]);
  const penMap = {};
  penRows.forEach(r => penMap[r.tipe_pengajuan] = r.jumlah);
  return { total_hadir_raw: attRows[0]?.total_hadir || 0, cuti: penMap['Cuti'] || 0, sakit: penMap['Izin Sakit'] || 0, izin: penMap['Izin Biasa'] || 0, wfh: penMap['WFH'] || 0, lembur: penMap['Lembur'] || 0 };
};

const calculateLogic = async (connection, user, currentMonth, currentYear) => {
  const gajiPokok = parseFloat(user.gaji_pokok || 0);
  const tunjanganTetap = 3000000;
  const basisBPJS = gajiPokok + tunjanganTetap;
  const RATE_TRANSPORT = 20000;
  const tunjanganKomunikasi = 1000000;

  const { total_hadir_raw } = await getAttendanceDetails(connection, user.id, currentMonth, currentYear);
  const [payrollOverrides] = await connection.execute(`SELECT * FROM payroll_logs WHERE user_id = ? AND month = ? AND year = ?`, [user.id, currentMonth, currentYear]);
  const overrides = payrollOverrides.length > 0 ? payrollOverrides[0] : {};

  const [taxLog] = await connection.execute(`SELECT pph21, bonus, thr FROM tax_logs WHERE user_id = ? AND month = ? AND year = ?`, [user.id, currentMonth, currentYear]);
  const taxData = taxLog.length > 0 ? taxLog[0] : {};

  const [bpjsLog] = await connection.execute(`SELECT kes_pt, kes_kar, jkk, jkm, jht_pt, jht_kar, jp_pt, jp_kar FROM bpjs_logs WHERE user_id = ? AND month = ? AND year = ?`, [user.id, currentMonth, currentYear]);
  const bpjsData = bpjsLog.length > 0 ? bpjsLog[0] : {};

  const totalGaji = gajiPokok; 
  let totalHadir = (overrides.hadir_manual !== null && overrides.hadir_manual >= 0) ? overrides.hadir_manual : total_hadir_raw;
  const tunjanganTransport = totalHadir * RATE_TRANSPORT;

  const bonus = parseFloat(taxData.bonus || 0);
  const thr = parseFloat(taxData.thr || 0);
  const finalTunjKom = (overrides.tunj_kom_override !== null && overrides.tunj_kom_override > 0) ? parseFloat(overrides.tunj_kom_override) : tunjanganKomunikasi;

  const totalBruto = totalGaji + tunjanganTransport + finalTunjKom + bonus + thr;

  const valJhtKar = parseFloat(bpjsData.jht_kar || 0) || (basisBPJS * 0.02);
  const valJpKar = parseFloat(bpjsData.jp_kar || 0) || (user.status_jp === 'Ya' ? basisBPJS * 0.01 : 0);
  const valKesKar = parseFloat(bpjsData.kes_kar || 0) || (basisBPJS * 0.01);
  const finalPph21 = parseFloat(taxData.pph21 || 0);

  const potonganPinjaman = parseFloat(overrides.potongan_pinjaman || 0);
  const potonganLain = parseFloat(overrides.potongan_lain || 0);

  // LOGIKA PENGURANG & THP (PRIORITASKAN MANUAL OVERRIDE DARI CLIENT)
  let totalPengurang = valJhtKar + valJpKar + valKesKar + finalPph21 + potonganPinjaman + potonganLain;
  if (overrides.total_pengurang_manual !== null && overrides.total_pengurang_manual >= 0) {
      totalPengurang = parseFloat(overrides.total_pengurang_manual);
  }

  let gajiBersih = totalBruto - totalPengurang;
  if (overrides.gaji_bersih_manual !== null && overrides.gaji_bersih_manual >= 0) {
      gajiBersih = parseFloat(overrides.gaji_bersih_manual);
  }
  
  return {
    user_id: user.id, nama: user.nama_lengkap, nik: user.nik, nama_bank: user.nama_bank, no_rekening: user.no_rekening,
    gaji_pokok: gajiPokok, total_hadir: totalHadir, gaji_prorata: totalGaji, 
    bruto: totalBruto, bonus, thr,
    tunjangan: { transport: tunjanganTransport, komunikasi: finalTunjKom },
    potongan: { bpjs_tk: valJhtKar + valJpKar, bpjs_jp: valJpKar, bpjs_jht: valJhtKar, bpjs_kesehatan: valKesKar, pph21: finalPph21, pinjaman: potonganPinjaman, lain: potonganLain },
    total_pengurang: totalPengurang,
    gaji_bersih: gajiBersih,
  };
};

exports.calculatePayroll = async (req, res) => {
    let connection;
    try {
        connection = await pool.getConnection();
        const today = new Date();
        const currentMonth = today.getMonth() + 1;
        const currentYear = today.getFullYear();
        const [users] = await connection.execute("SELECT u.*, d.name AS unit_bisnis FROM users u LEFT JOIN departments d ON u.department_id = d.id WHERE u.role_id != 1");
        const payrollData = [];
        for (const user of users) {
            const data = await calculateLogic(connection, user, currentMonth, currentYear);
            payrollData.push(data);
            const syncSql = `
                INSERT INTO payroll_logs (
                    user_id, month, year, 
                    gaji_pokok, total_hadir, gaji_prorata, 
                    tunjangan_transport, tunjangan_komunikasi, total_bruto,
                    potongan_bpjs_tk, potongan_bpjs_jp, potongan_bpjs_kes,
                    potongan_pph21, total_pengurang, gaji_bersih,
                    nama_bank, no_rekening
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                    gaji_pokok = VALUES(gaji_pokok),
                    gaji_prorata = VALUES(gaji_prorata),
                    tunjangan_transport = VALUES(tunjangan_transport),
                    tunjangan_komunikasi = VALUES(tunjangan_komunikasi),
                    total_bruto = VALUES(total_bruto),
                    potongan_bpjs_tk = VALUES(potongan_bpjs_tk),
                    potongan_bpjs_jp = VALUES(potongan_bpjs_jp),
                    potongan_bpjs_kes = VALUES(potongan_bpjs_kes),
                    potongan_pph21 = VALUES(potongan_pph21),
                    total_pengurang = VALUES(total_pengurang),
                    gaji_bersih = VALUES(gaji_bersih),
                    nama_bank = VALUES(nama_bank),
                    no_rekening = VALUES(no_rekening)
            `;
            
            await connection.execute(syncSql, [
                data.user_id, currentMonth, currentYear,
                data.gaji_pokok, data.total_hadir, data.gaji_prorata,
                data.tunjangan.transport, data.tunjangan.komunikasi, data.bruto,
                data.potongan.bpjs_tk, data.potongan.bpjs_jp, data.potongan.bpjs_kesehatan,
                data.potongan.pph21, data.total_pengurang, data.gaji_bersih,
                data.nama_bank, data.no_rekening
            ]);
        }
        const [finalCheck] = await connection.execute(`SELECT 1 FROM payroll_logs WHERE month = ? AND year = ? AND is_final = 1 LIMIT 1`, [currentMonth, currentYear]);
        res.status(200).json({ success: true, data: payrollData, is_final: finalCheck.length > 0 });
    } catch (error) { console.error(error); res.status(500).json({ success: false, message: 'Server Error' }); } finally { if (connection) connection.release(); }
};

exports.updatePayrollDeduction = async (req, res) => {
    const { user_id, field, value } = req.body;
    let connection;
    try {
        const allowedFields = ['potongan_lain', 'potongan_pinjaman', 'hadir_manual', 'tunj_kom_override', 'total_pengurang_manual', 'gaji_bersih_manual'];
        let dbColumn = field;
        if (field === 'pinjaman') dbColumn = 'potongan_pinjaman';
        if (field === 'lain') dbColumn = 'potongan_lain';
        if (field === 'thp') dbColumn = 'gaji_bersih_manual';
        if (field === 'total_potongan') dbColumn = 'total_pengurang_manual';
        
        if (!allowedFields.includes(dbColumn)) return res.status(400).json({ success: false, message: 'Invalid field' });
        connection = await pool.getConnection();
        const today = new Date();
        const sql = `INSERT INTO payroll_logs (user_id, month, year, ${dbColumn}) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE ${dbColumn} = VALUES(${dbColumn})`;
        await connection.execute(sql, [user_id, today.getMonth() + 1, today.getFullYear(), value]);
        res.status(200).json({ success: true, message: 'Updated' });
    } catch (error) { res.status(500).json({ success: false }); } finally { if (connection) connection.release(); }
};

exports.savePayroll = async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();
    const today = new Date();
    await connection.execute(`UPDATE payroll_logs SET is_final = 1 WHERE month = ? AND year = ?`, [today.getMonth() + 1, today.getFullYear()]);
    res.status(200).json({ success: true, message: 'Payroll final' });
  } catch (error) { res.status(500).json({ success: false }); } finally { if (connection) connection.release(); }
};

exports.resetPayroll = async (req, res) => {
    let connection;
    try {
        connection = await pool.getConnection();
        const today = new Date();
        await connection.execute(`UPDATE payroll_logs SET is_final = 0 WHERE month = ? AND year = ?`, [today.getMonth() + 1, today.getFullYear()]);
        res.status(200).json({ success: true, message: 'Payroll di-reset.' });
    } catch (error) { res.status(500).json({ success: false }); } finally { if (connection) connection.release(); }
};

exports.getMyPayrollStatus = async (req, res) => {
    const userId = req.user.id;
    let connection;
    try {
        connection = await pool.getConnection();
        const today = new Date();
        const [rows] = await connection.execute(`SELECT gaji_bersih, is_final FROM payroll_logs WHERE user_id = ? AND month = ? AND year = ?`, [userId, today.getMonth() + 1, today.getFullYear()]);
        if (rows.length > 0) res.status(200).json({ success: true, data: { thp: rows[0].gaji_bersih, is_final: rows[0].is_final === 1 } });
        else res.status(200).json({ success: true, data: { thp: 0, is_final: false } });
    } catch (error) { res.status(500).json({ success: false }); } finally { if (connection) connection.release(); }
};

exports.downloadSlip = async (req, res) => {
    const userId = req.user.id;
    let connection;
    try {
        connection = await pool.getConnection();
        const today = new Date();
        const currentMonth = today.getMonth() + 1;
        const currentYear = today.getFullYear();
        const [users] = await connection.execute(`SELECT u.*, r.name as role_name, d.name as unit_bisnis, a.nama_lengkap as atasan_name FROM users u LEFT JOIN roles r ON u.role_id = r.id LEFT JOIN departments d ON u.department_id = d.id LEFT JOIN users a ON u.atasan_id = a.id WHERE u.id = ?`, [userId]);
        if (users.length === 0) return res.status(404).send('User not found');
        const user = users[0];
        const [payrollRows] = await connection.execute(`SELECT * FROM payroll_logs WHERE user_id = ? AND month = ? AND year = ? AND is_final = 1`, [userId, currentMonth, currentYear]);
        if (payrollRows.length === 0) return res.status(404).send('Slip belum final.');
        const payroll = payrollRows[0];
        const attSummary = await getAttendanceDetails(connection, userId, currentMonth, currentYear);
        const data = { 
            ...payroll, 
            user_id: user.id, 
            nama: user.nama_lengkap, 
            nik: user.nik, 
            role: user.role_name, 
            unit_bisnis: user.unit_bisnis, 
            nama_bank: user.nama_bank,
            no_rekening: user.no_rekening, 
            atasan_name: user.atasan_name || 'Admin',
            periode: `${currentMonth}/${currentYear}`, 
            gaji_pokok: payroll.gaji_pokok, 
            tunjangan: { transport: payroll.tunjangan_transport, komunikasi: payroll.tunjangan_komunikasi }, 
            potongan: { bpjs_tk: payroll.potongan_bpjs_tk, bpjs_jp: payroll.potongan_bpjs_jp, bpjs_kesehatan: payroll.potongan_bpjs_kes, pph21: payroll.potongan_pph21, pinjaman: payroll.potongan_pinjaman, lain: payroll.potongan_lain }, 
            absensi: { hadir: payroll.total_hadir, izin: attSummary.izin, sakit: attSummary.sakit, cuti: attSummary.cuti, wfh: attSummary.wfh, lembur: attSummary.lembur, alpa: payroll.alpha || 0 }, 
            total_pengurang: payroll.total_pengurang, 
            gaji_bersih: payroll.gaji_bersih, 
            bonus: payroll.bonus, 
            thr: payroll.thr, 
            total_bruto: payroll.total_bruto 
        };
        const pdfBuffer = await pdfGenerator.createPDF(data);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=SlipGaji_${user.nik}.pdf`);
        res.send(pdfBuffer);
    } catch (error) { console.error(error); res.status(500).send('Error'); } finally { if (connection) connection.release(); }
};