const pool = require('../config/database');
const { calculatePPh21TER } = require('../utils/taxCalculator');
const XLSX = require('xlsx'); 

// Helper Modular untuk ambil data absensi dengan logika Override
const getDataAbsensi = async (connection, month, year) => {
    const [users] = await connection.execute("SELECT id, nama_lengkap, nik FROM users WHERE role_id != 1");
    const report = [];
    
    for (const user of users) {
      // 1. HITUNG DATA ASLI DARI TABEL ATTENDANCES
      const [att] = await connection.execute(`
        SELECT 
            COUNT(id) as total_hadir, 
            SUM(CASE WHEN TIME(clock_in) > '09:05:00' THEN 1 ELSE 0 END) as total_terlambat 
        FROM attendances 
        WHERE user_id = ? AND MONTH(clock_in) = ? AND YEAR(clock_in) = ?
      `, [user.id, month, year]);

      // 2. HITUNG DATA PENGAJUAN (Cuti, Sakit, Izin)
      const [pen] = await connection.execute(`
        SELECT tipe_pengajuan, COUNT(*) as jumlah 
        FROM pengajuan 
        WHERE user_id = ? AND status_approval = 'Approved' AND MONTH(tanggal_mulai) = ? AND YEAR(tanggal_mulai) = ? 
        GROUP BY tipe_pengajuan
      `, [user.id, month, year]);
      
      const penMap = {};
      pen.forEach(r => penMap[r.tipe_pengajuan] = r.jumlah);

      // 3. AMBIL DATA OVERRIDE MANUAL DARI PAYROLL_LOGS
      const [ovr] = await connection.execute(`
        SELECT hadir_manual, terlambat_manual, sakit_manual, izin_manual, cuti_manual, alpha_manual 
        FROM payroll_logs 
        WHERE user_id = ? AND month = ? AND year = ?
      `, [user.id, month, year]);
      
      const log = ovr.length > 0 ? ovr[0] : {};
      
      // Logika Priority Override: Jika manual >= 0 maka pakai manual, jika -1 atau null maka pakai asli
      const getVal = (manualVal, originalVal) => (manualVal !== null && manualVal >= 0) ? manualVal : (originalVal || 0);

      report.push({
        id: user.id,
        Nama: user.nama_lengkap, 
        NIK: user.nik, 
        HadirAsli: att[0]?.total_hadir || 0,
        TerlambatAsli: att[0]?.total_terlambat || 0,
        Hadir: getVal(log.hadir_manual, att[0]?.total_hadir),
        Terlambat: getVal(log.terlambat_manual, att[0]?.total_terlambat),
        Cuti: getVal(log.cuti_manual, penMap['Cuti']),
        Sakit: getVal(log.sakit_manual, penMap['Izin Sakit'] || penMap['Sakit']),
        Izin: getVal(log.izin_manual, penMap['Izin Biasa'] || penMap['Izin']),
        Alpha: getVal(log.alpha_manual, 0),
      });
    }
    return report;
};

const getDataBPJS = async (connection, month, year) => {
    const [users] = await connection.execute("SELECT id, nama_lengkap, nik, gaji_pokok, status_jp FROM users WHERE role_id != 1");
    const report = [];
    for (const user of users) {
        const gaji = parseFloat(user.gaji_pokok || 0);
        const tunjanganTetap = 3000000; 
        const basis = gaji + tunjanganTetap;
        const kes_pt = basis * 0.04;
        const kes_kar = basis * 0.01;
        const jkk = basis * 0.0024;
        const jkm = basis * 0.003;
        const jht_pt = basis * 0.037;
        const jht_kar = basis * 0.02;
        const jp_pt = user.status_jp === 'Ya' ? basis * 0.02 : 0;
        const jp_kar = user.status_jp === 'Ya' ? basis * 0.01 : 0;
        const total = kes_pt + kes_kar + jkk + jkm + jht_pt + jht_kar + jp_pt + jp_kar;

        await connection.execute(`INSERT INTO bpjs_logs (user_id, month, year, gaji_pokok, tunjangan_tetap, kes_pt, kes_kar, jkk, jkm, jht_pt, jht_kar, jp_pt, jp_kar, total_iuran) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE gaji_pokok=VALUES(gaji_pokok), kes_pt=VALUES(kes_pt), kes_kar=VALUES(kes_kar), jkk=VALUES(jkk), jkm=VALUES(jkm), jht_pt=VALUES(jht_pt), jht_kar=VALUES(jht_kar), jp_pt=VALUES(jp_pt), jp_kar=VALUES(jp_kar), total_iuran=VALUES(total_iuran)`, [user.id, month, year, gaji, tunjanganTetap, kes_pt, kes_kar, jkk, jkm, jht_pt, jht_kar, jp_pt, jp_kar, total]);

        report.push({
            Nama: user.nama_lengkap, NIK: user.nik,
            'Basis Gaji': basis, 'Kes PT': kes_pt, 'Kes Kar': kes_kar, JKK: jkk, JKM: jkm, 'JHT PT': jht_pt, 'JHT Kar': jht_kar, 'JP PT': jp_pt, 'JP Kar': jp_kar, Total: total
        });
    }
    return report;
};

const getDataPajak = async (connection, month, year) => {
    const [users] = await connection.execute("SELECT id, nama_lengkap, nik, gaji_pokok, status_pernikahan, jumlah_tanggungan FROM users WHERE role_id != 1");
    const report = [];

    for (const user of users) {
        // Ambil data absen asli vs manual untuk transport
        const [att] = await connection.execute(`SELECT COUNT(id) as total_hadir FROM attendances WHERE user_id = ? AND MONTH(clock_in) = ? AND YEAR(clock_in) = ?`, [user.id, month, year]);
        const [ovr] = await connection.execute(`SELECT hadir_manual FROM payroll_logs WHERE user_id = ? AND month = ? AND year = ?`, [user.id, month, year]);
        
        let hadir = (ovr.length > 0 && ovr[0].hadir_manual >= 0) ? ovr[0].hadir_manual : (att[0]?.total_hadir || 0);

        const gaji = parseFloat(user.gaji_pokok || 0);
        const tunjTetap = 3000000;
        const tunjKom = 1000000;
        const tunjTrans = hadir * 20000;
        
        const [existingLog] = await connection.execute(`SELECT bonus, thr, pph21_manual FROM tax_logs WHERE user_id = ? AND month = ? AND year = ?`, [user.id, month, year]);
        const bonus = parseFloat(existingLog[0]?.bonus || 0);
        const thr = parseFloat(existingLog[0]?.thr || 0);
        const pphManual = parseFloat(existingLog[0]?.pph21_manual || -1);
        
        const basisBPJS = gaji + tunjTetap;
        const jkk = basisBPJS * 0.0024;
        const jkm = basisBPJS * 0.003;
        const kes_pt = basisBPJS * 0.04;
        const bruto = gaji + tunjTetap + tunjKom + tunjTrans + jkk + jkm + kes_pt + bonus + thr;
        
        const fullStatus = `${user.status_pernikahan || 'TK'}/${user.jumlah_tanggungan || 0}`;
        const pphObj = calculatePPh21TER(bruto, fullStatus);

        // LOGIKA PRIORITAS: Manual Wins
        const finalPPh = (pphManual >= 0) ? pphManual : pphObj.pph;

        await connection.execute(`INSERT INTO tax_logs (user_id, month, year, gaji_pokok, tunjangan_tetap, jkk, jkm, kes_pt, tunjangan_komunikasi, tunjangan_transport, bonus, thr, bruto_pajak, status_pernikahan, kategori_ter, tarif_pajak, pph21) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE gaji_pokok=VALUES(gaji_pokok), bruto_pajak=VALUES(bruto_pajak), pph21=VALUES(pph21), bonus=VALUES(bonus), thr=VALUES(thr)`, [user.id, month, year, gaji, tunjTetap, jkk, jkm, kes_pt, tunjKom, tunjTrans, bonus, thr, bruto, fullStatus, pphObj.kategori, pphObj.tarif, finalPPh]);

        report.push({
            id: user.id,
            Nama: user.nama_lengkap, 
            Status: fullStatus, 
            'Gaji Pokok': gaji, 
            'Tunj Tetap': tunjTetap, 'Tunj Kom': tunjKom, 'Tunj Trans': tunjTrans,
            'Bruto': bruto, 'TER': pphObj.ter_code, 'Tarif': pphObj.tarif, 'PPh 21': finalPPh, 
            Bonus: bonus, THR: thr, pph21_manual: pphManual
        });
    }
    return report;
};

// --- Main Controllers ---

exports.getAttendanceReport = async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();
    const month = req.query.month || (new Date().getMonth() + 1);
    const year = req.query.year || new Date().getFullYear();
    const data = await getDataAbsensi(connection, parseInt(month), parseInt(year));
    res.status(200).json({ success: true, data: data.map(d => ({
        id: d.id,
        nama_lengkap: d.Nama, nik: d.NIK, 
        hadir_sistem: d.HadirAsli,
        terlambat_sistem: d.TerlambatAsli,
        total_hadir: d.Hadir, total_terlambat: d.Terlambat, 
        total_cuti: d.Cuti, total_sakit: d.Sakit, total_izin: d.Izin, alpha_days: d.Alpha
    })) });
  } catch (e) { res.status(500).json({ success: false }); } finally { if (connection) connection.release(); }
};

exports.updateAttendanceManual = async (req, res) => {
    const { user_id, hadir, terlambat, sakit, izin, cuti, alpha } = req.body;
    let connection;
    try {
        connection = await pool.getConnection();
        const month = req.body.month || (new Date().getMonth() + 1);
        const year = req.body.year || new Date().getFullYear();
        const sql = `INSERT INTO payroll_logs (user_id, month, year, hadir_manual, terlambat_manual, sakit_manual, izin_manual, cuti_manual, alpha_manual) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE hadir_manual = VALUES(hadir_manual), terlambat_manual = VALUES(terlambat_manual), sakit_manual = VALUES(sakit_manual), izin_manual = VALUES(izin_manual), cuti_manual = VALUES(cuti_manual), alpha_manual = VALUES(alpha_manual)`;
        const p = (val) => (val === '' || val === undefined) ? -1 : parseInt(val);
        await connection.execute(sql, [user_id, month, year, p(hadir), p(terlambat), p(sakit), p(izin), p(cuti), p(alpha)]);
        res.status(200).json({ success: true });
    } catch (error) { res.status(500).json({ success: false }); } finally { if (connection) connection.release(); }
};

exports.getBPJSReport = async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();
    const month = req.query.month || (new Date().getMonth() + 1);
    const year = req.query.year || new Date().getFullYear();
    const data = await getDataBPJS(connection, parseInt(month), parseInt(year));
    res.status(200).json({ success: true, data: data.map(d => ({
        nama_lengkap: d.Nama, nik: d.NIK, basis_bpjs: d['Basis Gaji'], kes_pt: d['Kes PT'], kes_kar: d['Kes Kar'], jkk: d.JKK, jkm: d.JKM, jht_pt: d['JHT PT'], jht_kar: d['JHT Kar'], jp_pt: d['JP PT'], jp_kar: d['JP Kar'], total_iuran: d.Total
    })) });
  } catch (e) { res.status(500).json({ success: false }); } finally { if (connection) connection.release(); }
};

exports.getTaxReport = async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();
    const month = req.query.month || (new Date().getMonth() + 1);
    const year = req.query.year || new Date().getFullYear();
    const data = await getDataPajak(connection, parseInt(month), parseInt(year));
    res.status(200).json({ success: true, data: data.map(d => ({
        id: d.id,
        nama_lengkap: d.Nama, 
        status_pernikahan: d.Status, 
        gaji_pokok: d['Gaji Pokok'], 
        tunjangan_tetap: d['Tunj Tetap'],
        tunjangan_komunikasi: d['Tunj Kom'],
        tunjangan_transport: d['Tunj Trans'],
        bruto: d.Bruto, 
        kategori_tarif: d.TER, 
        tarif_pajak: d.Tarif, 
        pph21: d['PPh 21'], 
        bonus: d.Bonus, 
        thr: d.THR,
        pph21_manual: d.pph21_manual
    })) });
  } catch (e) { res.status(500).json({ success: false }); } finally { if (connection) connection.release(); }
};

exports.updateTaxLog = async (req, res) => {
    const { user_id, bonus, thr, pph21_manual } = req.body;
    let connection;
    try {
        connection = await pool.getConnection();
        const today = new Date();
        const month = req.body.month || (today.getMonth() + 1);
        const year = req.body.year || today.getFullYear();
        const sql = `INSERT INTO tax_logs (user_id, month, year, bonus, thr, pph21_manual) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE bonus = VALUES(bonus), thr = VALUES(thr), pph21_manual = VALUES(pph21_manual)`;
        
        const p = (v) => (v === '' || v === undefined) ? 0 : parseFloat(v);
        const pm = (v) => (v === '' || v === undefined) ? -1 : parseFloat(v);

        await connection.execute(sql, [user_id, month, year, p(bonus), p(thr), pm(pph21_manual)]);
        res.status(200).json({ success: true });
    } catch (error) { console.error(error); res.status(500).json({ success: false }); } finally { if (connection) connection.release(); }
};

exports.exportExcel = async (req, res) => {
    const { type } = req.params;
    let connection;
    try {
        connection = await pool.getConnection();
        const month = req.query.month || (new Date().getMonth() + 1);
        const year = req.query.year || new Date().getFullYear();
        let data = [];

        if (type === 'Absensi') data = await getDataAbsensi(connection, month, year);
        else if (type === 'BPJS') data = await getDataBPJS(connection, month, year);
        else if (type === 'Pajak') data = await getDataPajak(connection, month, year);
        else if (type === 'Payroll') {
            const [users] = await connection.execute("SELECT u.* FROM users u WHERE u.role_id != 1");
            for (const user of users) {
                const [logs] = await connection.execute(`SELECT * FROM payroll_logs WHERE user_id = ? AND month = ? AND year = ?`, [user.id, month, year]);
                if (logs.length > 0) {
                    const l = logs[0];
                    data.push({
                        Nama: user.nama_lengkap, 
                        NIK: user.nik, 
                        Bank: l.nama_bank || user.nama_bank,
                        'No Rekening': l.no_rekening || user.no_rekening,
                        'Gaji Pokok': l.gaji_pokok, 
                        'Gaji Prorata': l.gaji_prorata,
                        'Tunj. Transport': l.tunjangan_transport, 
                        'Tunj. Komunikasi': l.tunjangan_komunikasi, 
                        'Total Bruto': l.total_bruto, 
                        'BPJS TK': l.potongan_bpjs_tk,
                        'BPJS JP': l.potongan_bpjs_jp,
                        'BPJS Kes': l.potongan_bpjs_kes,
                        'PPh 21': l.potongan_pph21, 
                        'Pinjaman': l.potongan_pinjaman,
                        'Pot. Lain': l.potongan_lain,
                        'Total Potongan': l.total_pengurang, 
                        'Gaji Bersih (THP)': l.gaji_bersih
                    });
                }
            }
        }

        if (data.length === 0) return res.status(404).send('Data tidak ditemukan');

        const worksheet = XLSX.utils.json_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
        const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename=Laporan_${type}.xlsx`);
        res.send(buffer);

    } catch (e) { console.error(e); res.status(500).send('Error'); } finally { if (connection) connection.release(); }
};
