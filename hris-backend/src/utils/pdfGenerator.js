const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

exports.createPDF = async (data) => {
    const browser = await puppeteer.launch({
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    // Load Logo as Base64
    const logoPath = path.join(__dirname, '../assets/images/logo.png');
    let logoBase64 = '';
    if (fs.existsSync(logoPath)) {
        const logoData = fs.readFileSync(logoPath);
        logoBase64 = `data:image/png;base64,${logoData.toString('base64')}`;
    }

    const formatCurrency = (num) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(num || 0);
    };

    const htmlContent = `
    <html>
    <head>
        <style>
            body { font-family: Arial, sans-serif; font-size: 12px; color: #333; margin: 40px; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #FF6B00; padding-bottom: 10px; margin-bottom: 20px; }
            .logo { height: 60px; }
            .company-info { text-align: right; }
            .company-name { font-size: 18px; font-weight: bold; color: #FF6B00; }
            .title { text-align: center; font-size: 20px; font-weight: bold; margin-bottom: 20px; text-decoration: underline; }
            .employee-info { margin-bottom: 20px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
            .info-item { display: flex; }
            .info-label { width: 100px; font-weight: bold; }
            
            .table-container { display: flex; gap: 20px; }
            .section { flex: 1; border: 1px solid #ddd; border-radius: 5px; overflow: hidden; }
            .section-title { background: #FF6B00; color: #fff; padding: 8px; font-weight: bold; text-align: center; }
            .section-content { padding: 10px; }
            .row { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #eee; }
            .row:last-child { border-bottom: none; }
            
            .total-row { display: flex; justify-content: space-between; padding: 10px; background: #f9f9f9; font-weight: bold; margin-top: 10px; border: 1px solid #ddd; }
            .thp { font-size: 18px; color: #FF6B00; border: 2px solid #FF6B00; padding: 15px; margin-top: 20px; text-align: center; border-radius: 10px; }
            
            .attendance-recap { margin-top: 30px; border: 1px solid #ddd; }
            .attendance-title { background: #333; color: #fff; padding: 5px; font-size: 11px; text-align: center; }
            .attendance-grid { display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; }
            .att-item { border-right: 1px solid #eee; padding: 5px; }
            .att-item:last-child { border-right: none; }
            .att-label { font-size: 10px; color: #666; }
            .att-val { font-weight: bold; font-size: 14px; }
            
            .footer { margin-top: 40px; display: flex; justify-content: space-between; }
            .signature { text-align: center; width: 150px; }
            .sig-space { height: 60px; }
        </style>
    </head>
    <body>
        <div class="header">
            <img src="${logoBase64}" class="logo" />
            <div class="company-info">
                <div class="company-name">PAYROLL</div>
                <div>Project HR Management v1.0</div>
            </div>
        </div>

        <div class="title">SLIP GAJI KARYAWAN</div>

        <div class="employee-info">
            <div>
                <div class="info-item"><span class="info-label">Nama</span>: ${data.nama}</div>
                <div class="info-item"><span class="info-label">NIK</span>: ${data.nik}</div>
                <div class="info-item"><span class="info-label">Jabatan</span>: ${data.role}</div>
            </div>
            <div>
                <div class="info-item"><span class="info-label">Periode</span>: ${data.periode}</div>
                <div class="info-item"><span class="info-label">Unit Bisnis</span>: ${data.unit_bisnis || '-'}</div>
                <div class="info-item"><span class="info-label">Bank</span>: ${data.nama_bank || '-'}</div>
                <div class="info-item"><span class="info-label">No. Rek</span>: ${data.no_rekening || '-'}</div>
            </div>
        </div>

        <div class="table-container">
            <div class="section">
                <div class="section-title">PENGHASILAN (PENAMBAH)</div>
                <div class="section-content">
                    <div class="row"><span>Gaji Pokok</span> <span>${formatCurrency(data.gaji_pokok)}</span></div>
                    <div class="row"><span>Tunjangan Transport</span> <span>${formatCurrency(data.tunjangan.transport)}</span></div>
                    <div class="row"><span>Tunjangan Komunikasi</span> <span>${formatCurrency(data.tunjangan.komunikasi)}</span></div>
                    <div class="row"><span>Bonus / Insentif</span> <span>${formatCurrency(data.bonus || 0)}</span></div>
                    <div class="row"><span>THR</span> <span>${formatCurrency(data.thr || 0)}</span></div>
                </div>
                <div class="total-row"><span>TOTAL BRUTO</span> <span>${formatCurrency(data.total_bruto || data.bruto)}</span></div>
            </div>

            <div class="section">
                <div class="section-title">POTONGAN (PENGURANG)</div>
                <div class="section-content">
                    <div class="row"><span>BPJS Ketenagakerjaan</span> <span>${formatCurrency(data.potongan.bpjs_tk)}</span></div>
                    <div class="row"><span>BPJS Jaminan Pensiun</span> <span>${formatCurrency(data.potongan.bpjs_jp)}</span></div>
                    <div class="row"><span>BPJS Kesehatan</span> <span>${formatCurrency(data.potongan.bpjs_kesehatan)}</span></div>
                    <div class="row"><span>PPh 21 (Pajak)</span> <span>${formatCurrency(data.potongan.pph21)}</span></div>
                    <div class="row"><span>Pinjaman</span> <span>${formatCurrency(data.potongan.pinjaman)}</span></div>
                    <div class="row"><span>Potongan Lain</span> <span>${formatCurrency(data.potongan.lain)}</span></div>
                </div>
                <div class="total-row"><span>TOTAL POTONGAN</span> <span>${formatCurrency(data.total_pengurang)}</span></div>
            </div>
        </div>

        <div class="thp">
            TAKE HOME PAY (GAJI BERSIH): <strong>${formatCurrency(data.gaji_bersih)}</strong>
        </div>

        <div class="attendance-recap">
            <div class="attendance-title">REKAPITULASI KEHADIRAN (HARI)</div>
            <div class="attendance-grid">
                <div class="att-item"><div class="att-label">HADIR</div><div class="att-val">${data.absensi.hadir}</div></div>
                <div class="att-item"><div class="att-label">IZIN</div><div class="att-val">${data.absensi.izin}</div></div>
                <div class="att-item"><div class="att-label">SAKIT</div><div class="att-val">${data.absensi.sakit}</div></div>
                <div class="att-item"><div class="att-label">CUTI</div><div class="att-val">${data.absensi.cuti}</div></div>
                <div class="att-item"><div class="att-label">WFH</div><div class="att-val">${data.absensi.wfh}</div></div>
                <div class="att-item"><div class="att-label">LEMBUR</div><div class="att-val">${data.absensi.lembur}</div></div>
                <div class="att-item"><div class="att-label">ALPA</div><div class="att-val">${data.absensi.alpa}</div></div>
            </div>
        </div>

        <div class="footer">
            <div class="signature">
                <div>Diterima Oleh,</div>
                <div class="sig-space"></div>
                <div>( <strong>${data.nama}</strong> )</div>
            </div>
            <div class="signature">
                <div>HR Manager,</div>
                <div class="sig-space"></div>
                <div>( <strong>${data.atasan_name || 'HR Department'}</strong> )</div>
            </div>
        </div>
    </body>
    </html>
    `;

    await page.setContent(htmlContent);
    const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '20px', right: '20px', bottom: '20px', left: '20px' }
    });

    await browser.close();
    return pdfBuffer;
};