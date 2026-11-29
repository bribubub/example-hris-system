// Tipe data LENGKAP untuk User
export type User = {
  id: number;
  email: string;
  nik: string;
  nama_lengkap: string;
  tanggal_masuk_kerja: string; // ISO Date string (YYYY-MM-DD)
  status_karyawan: 'Kontrak' | 'Tetap' | 'Probation';
  akhir_kontrak?: string; // ISO Date string (opsional)
  jenis_kelamin: 'Laki-laki' | 'Perempuan';
  jabatan: string;
  pendidikan?: string;
  asal_sekolah?: string;
  agama?: string;
  tempat_lahir?: string;
  tanggal_lahir: string; // ISO Date string
  status_pernikahan: string;
  no_ktp: string;
  alamat_ktp: string;
  alamat_domisi: string;
  no_telp: string;
  no_telp_darurat?: string;
  nama_bank?: string;
  no_rekening?: string;
  sisa_cuti: number;
  role_name: 'Admin' | 'Direktur' | 'Manager' | 'Officer';
  department_name?: string;
  atasan_name?: string;
};


// --- TAMBAHKAN TIPE BARU INI ---
// Tipe data ringkas untuk daftar karyawan di halaman admin
export type UserSummary = {
  id: number;
  nik: string;
  nama_lengkap: string;
  jabatan: string;
  role_name: string;
  department_name?: string;
  atasan_name?: string;
};