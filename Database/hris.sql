-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: localhost
-- Generation Time: Feb 24, 2026 at 02:22 AM
-- Server version: 12.2.2-MariaDB
-- PHP Version: 8.5.3

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `hris_project`
--

-- --------------------------------------------------------

--
-- Table structure for table `attendances`
--

CREATE TABLE `attendances` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `clock_in` datetime NOT NULL,
  `clock_in_location` varchar(255) NOT NULL COMMENT 'Simpan Latitude,Longitude',
  `selfie_clock_in_url` longtext DEFAULT NULL,
  `clock_out` datetime DEFAULT NULL,
  `clock_out_location` varchar(255) DEFAULT NULL,
  `selfie_clock_out_url` longtext DEFAULT NULL,
  `tipe_absensi` enum('On-Site','Work From Home','Luar Kantor','Alpha','Izin','Sakit','Cuti') NOT NULL,
  `status_approval` enum('Pending','Approved','Rejected') NOT NULL DEFAULT 'Approved' COMMENT 'Default "Approved" utk "On-Site", "Pending" utk "Luar Kantor"',
  `approval_by_id` int(10) UNSIGNED DEFAULT NULL COMMENT 'ID Admin/Manager yg approve absensi "Luar Kantor"',
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `bpjs_logs`
--

CREATE TABLE `bpjs_logs` (
  `id` int(11) NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `month` int(11) NOT NULL,
  `year` int(11) NOT NULL,
  `gaji_pokok` decimal(15,2) DEFAULT 0.00,
  `tunjangan_tetap` decimal(15,2) DEFAULT 0.00,
  `basis_bpjs` decimal(15,2) DEFAULT 0.00,
  `kes_pt` decimal(15,2) DEFAULT 0.00,
  `kes_kar` decimal(15,2) DEFAULT 0.00,
  `jkk` decimal(15,2) DEFAULT 0.00,
  `jkm` decimal(15,2) DEFAULT 0.00,
  `jht_pt` decimal(15,2) DEFAULT 0.00,
  `jht_kar` decimal(15,2) DEFAULT 0.00,
  `jp_pt` decimal(15,2) DEFAULT 0.00,
  `jp_kar` decimal(15,2) DEFAULT 0.00,
  `total_iuran` decimal(15,2) DEFAULT 0.00,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `departments`
--

CREATE TABLE `departments` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(100) NOT NULL COMMENT 'Contoh: IT, HRD, Finance, Management'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `departments`
--

INSERT INTO `departments` (`id`, `name`) VALUES
(1, 'IT'),
(2, 'HRD'),
(3, 'Finance'),
(4, 'Management');

-- --------------------------------------------------------

--
-- Table structure for table `payroll_logs`
--

CREATE TABLE `payroll_logs` (
  `id` int(11) NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `month` int(11) NOT NULL,
  `year` int(11) NOT NULL,
  `gaji_pokok` decimal(15,2) DEFAULT 0.00,
  `tunjangan_tetap` decimal(15,2) DEFAULT 0.00,
  `tunjangan_transport` decimal(15,2) DEFAULT 0.00,
  `tunjangan_komunikasi` decimal(15,2) DEFAULT 0.00,
  `lembur` decimal(15,2) DEFAULT 0.00,
  `bonus` decimal(15,2) DEFAULT 0.00,
  `thr` decimal(15,2) DEFAULT 0.00,
  `bruto` decimal(15,2) DEFAULT 0.00,
  `bpjs_kesehatan` decimal(15,2) DEFAULT 0.00,
  `bpjs_jht` decimal(15,2) DEFAULT 0.00,
  `bpjs_jp` decimal(15,2) DEFAULT 0.00,
  `pph21` decimal(15,2) DEFAULT 0.00,
  `pinjaman` decimal(15,2) DEFAULT 0.00,
  `potongan_lain` decimal(15,2) DEFAULT 0.00,
  `thp` decimal(15,2) DEFAULT 0.00,
  `status` enum('Draft','Final') DEFAULT 'Draft',
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `alpha` int(11) DEFAULT 0,
  `bpjs_total` decimal(15,2) DEFAULT 0.00,
  `total_pengurang` decimal(15,2) DEFAULT 0.00,
  `hadir_manual` int(11) DEFAULT 0,
  `tunj_kom_override` decimal(10,2) DEFAULT NULL,
  `bpjs_tk_override` decimal(10,2) DEFAULT NULL,
  `bpjs_jp_override` decimal(10,2) DEFAULT NULL,
  `bpjs_kes_override` decimal(10,2) DEFAULT NULL,
  `is_final` tinyint(1) DEFAULT 0,
  `total_hadir` int(11) DEFAULT 0,
  `gaji_prorata` decimal(15,2) DEFAULT 0.00,
  `total_bruto` decimal(15,2) DEFAULT 0.00,
  `potongan_bpjs_tk` decimal(15,2) DEFAULT 0.00,
  `potongan_bpjs_jp` decimal(15,2) DEFAULT 0.00,
  `potongan_bpjs_kes` decimal(15,2) DEFAULT 0.00,
  `potongan_pph21` decimal(15,2) DEFAULT 0.00,
  `potongan_pinjaman` decimal(15,2) DEFAULT 0.00,
  `gaji_bersih` decimal(15,2) DEFAULT 0.00,
  `terlambat_manual` int(11) DEFAULT -1,
  `sakit_manual` int(11) DEFAULT -1,
  `izin_manual` int(11) DEFAULT -1,
  `cuti_manual` int(11) DEFAULT -1,
  `alpha_manual` int(11) DEFAULT -1,
  `total_pengurang_manual` decimal(15,2) DEFAULT -1.00,
  `gaji_bersih_manual` decimal(15,2) DEFAULT -1.00,
  `nama_bank` varchar(100) DEFAULT NULL,
  `no_rekening` varchar(50) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `pengajuan`
--

CREATE TABLE `pengajuan` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL COMMENT 'User yang mengajukan',
  `atasan_id` int(10) UNSIGNED NOT NULL COMMENT 'Atasan yang dituju (snapshot saat pengajuan dibuat)',
  `tipe_pengajuan` enum('Cuti','Cuti Khusus','Izin Sakit','Izin Biasa','WFH','Lembur') NOT NULL,
  `tanggal_mulai` date NOT NULL,
  `tanggal_selesai` date NOT NULL,
  `jam_mulai` time DEFAULT NULL COMMENT 'Khusus untuk Lembur atau Izin Jam',
  `jam_selesai` time DEFAULT NULL COMMENT 'Khusus untuk Lembur atau Izin Jam',
  `keterangan` text NOT NULL,
  `file_lampiran` varchar(255) DEFAULT NULL COMMENT 'URL file, wajib untuk Izin Sakit',
  `status_approval` enum('Pending','Approved','Rejected') NOT NULL DEFAULT 'Pending',
  `approved_at` datetime DEFAULT NULL,
  `rejected_at` datetime DEFAULT NULL,
  `alasan_rejection` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `roles`
--

CREATE TABLE `roles` (
  `id` tinyint(1) UNSIGNED NOT NULL,
  `name` varchar(50) NOT NULL COMMENT 'Contoh: Admin, Direktur, Manager, Officer'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `roles`
--

INSERT INTO `roles` (`id`, `name`) VALUES
(1, 'Admin'),
(2, 'Direktur'),
(3, 'Manager'),
(4, 'Officer');

-- --------------------------------------------------------

--
-- Table structure for table `tax_logs`
--

CREATE TABLE `tax_logs` (
  `id` int(11) NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `month` int(11) NOT NULL,
  `year` int(11) NOT NULL,
  `gaji_pokok` decimal(15,2) DEFAULT 0.00,
  `tunjangan_tetap` decimal(15,2) DEFAULT 0.00,
  `jkk` decimal(15,2) DEFAULT 0.00,
  `jkm` decimal(15,2) DEFAULT 0.00,
  `kes_pt` decimal(15,2) DEFAULT 0.00,
  `tunjangan_komunikasi` decimal(15,2) DEFAULT 0.00,
  `tunjangan_transport` decimal(15,2) DEFAULT 0.00,
  `bonus` decimal(15,2) DEFAULT 0.00,
  `thr` decimal(15,2) DEFAULT 0.00,
  `bruto_pajak` decimal(15,2) DEFAULT 0.00,
  `status_pernikahan` varchar(10) DEFAULT NULL,
  `kategori_ter` varchar(10) DEFAULT NULL,
  `kategori_tarif` varchar(10) DEFAULT NULL,
  `tarif_pajak` decimal(5,4) DEFAULT NULL,
  `pph21` decimal(15,2) DEFAULT 0.00,
  `pph21_manual` decimal(15,2) DEFAULT -1.00,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(10) UNSIGNED NOT NULL,
  `role_id` tinyint(1) UNSIGNED NOT NULL,
  `department_id` int(10) UNSIGNED DEFAULT NULL,
  `atasan_id` int(10) UNSIGNED DEFAULT NULL COMMENT 'Menyimpan ID user atasan (Self-referencing). NULL jika dia paling atas.',
  `email` varchar(191) NOT NULL,
  `password` varchar(255) NOT NULL COMMENT 'Hash Bcrypt (cost 10)',
  `nik` varchar(50) NOT NULL,
  `nama_lengkap` varchar(150) NOT NULL,
  `tanggal_masuk_kerja` date NOT NULL,
  `status_karyawan` enum('Kontrak','Tetap','Probation') NOT NULL DEFAULT 'Kontrak',
  `status_jp` enum('Ya','Tidak') DEFAULT 'Tidak',
  `akhir_kontrak` date DEFAULT NULL COMMENT 'Diisi jika status_karyawan = Kontrak',
  `jenis_kelamin` enum('Laki-laki','Perempuan') NOT NULL,
  `jabatan` varchar(100) NOT NULL,
  `pendidikan` varchar(100) DEFAULT NULL,
  `asal_sekolah` varchar(150) DEFAULT NULL,
  `agama` varchar(50) DEFAULT NULL,
  `tempat_lahir` varchar(100) DEFAULT NULL,
  `tanggal_lahir` date NOT NULL,
  `status_pernikahan` varchar(50) NOT NULL COMMENT 'Penting untuk PPh (TK/0, K/1, dll)',
  `jumlah_tanggungan` int(11) DEFAULT 0,
  `no_ktp` varchar(50) NOT NULL,
  `alamat_ktp` text NOT NULL,
  `alamat_domisi` text NOT NULL,
  `no_telp` varchar(20) NOT NULL,
  `no_telp_darurat` varchar(20) DEFAULT NULL,
  `nama_bank` varchar(50) DEFAULT NULL,
  `no_rekening` varchar(50) DEFAULT NULL,
  `sisa_cuti` int(5) NOT NULL DEFAULT 12,
  `gaji_pokok` decimal(15,2) NOT NULL DEFAULT 0.00,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `role_id`, `department_id`, `atasan_id`, `email`, `password`, `nik`, `nama_lengkap`, `tanggal_masuk_kerja`, `status_karyawan`, `status_jp`, `akhir_kontrak`, `jenis_kelamin`, `jabatan`, `pendidikan`, `asal_sekolah`, `agama`, `tempat_lahir`, `tanggal_lahir`, `status_pernikahan`, `jumlah_tanggungan`, `no_ktp`, `alamat_ktp`, `alamat_domisi`, `no_telp`, `no_telp_darurat`, `nama_bank`, `no_rekening`, `sisa_cuti`, `gaji_pokok`, `created_at`, `updated_at`) VALUES
(1, 1, 2, NULL, 'admin@hris.com', '$2a$10$pcmocEvBYqvWrF26bwpliuAhuMX9PDiaC5T5KmelITTbI0PmdNWf2', 'ADM-001', 'Admin HRIS', '2024-01-01', 'Tetap', 'Tidak', NULL, 'Perempuan', 'HR Admin', 'D3', 'LP3I', 'ISLAM', 'Jombang', '1990-01-01', 'K/0', 0, '3201010101900001', 'Alamat KTP Admin', 'Alamat Domisili Admin', '081200000001', '08945678121', 'ABCD', '1200019', 12, 8000000.00, '2025-11-15 19:51:54', '2025-12-12 20:20:33');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `attendances`
--
ALTER TABLE `attendances`
  ADD PRIMARY KEY (`id`),
  ADD KEY `attendances_user_id_foreign` (`user_id`),
  ADD KEY `attendances_approval_by_id_foreign` (`approval_by_id`);

--
-- Indexes for table `bpjs_logs`
--
ALTER TABLE `bpjs_logs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_bpjs` (`user_id`,`month`,`year`);

--
-- Indexes for table `departments`
--
ALTER TABLE `departments`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `payroll_logs`
--
ALTER TABLE `payroll_logs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_payroll_log` (`user_id`,`month`,`year`);

--
-- Indexes for table `pengajuan`
--
ALTER TABLE `pengajuan`
  ADD PRIMARY KEY (`id`),
  ADD KEY `pengajuan_user_id_foreign` (`user_id`),
  ADD KEY `pengajuan_atasan_id_foreign` (`atasan_id`);

--
-- Indexes for table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `tax_logs`
--
ALTER TABLE `tax_logs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_tax_log` (`user_id`,`month`,`year`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `nik` (`nik`),
  ADD KEY `users_role_id_foreign` (`role_id`),
  ADD KEY `users_department_id_foreign` (`department_id`),
  ADD KEY `users_atasan_id_foreign` (`atasan_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `attendances`
--
ALTER TABLE `attendances`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=91;

--
-- AUTO_INCREMENT for table `bpjs_logs`
--
ALTER TABLE `bpjs_logs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=417;

--
-- AUTO_INCREMENT for table `departments`
--
ALTER TABLE `departments`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `payroll_logs`
--
ALTER TABLE `payroll_logs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=699;

--
-- AUTO_INCREMENT for table `pengajuan`
--
ALTER TABLE `pengajuan`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=60;

--
-- AUTO_INCREMENT for table `roles`
--
ALTER TABLE `roles`
  MODIFY `id` tinyint(1) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `tax_logs`
--
ALTER TABLE `tax_logs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=784;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `attendances`
--
ALTER TABLE `attendances`
  ADD CONSTRAINT `attendances_approval_by_id_foreign` FOREIGN KEY (`approval_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `attendances_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `bpjs_logs`
--
ALTER TABLE `bpjs_logs`
  ADD CONSTRAINT `bpjs_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `payroll_logs`
--
ALTER TABLE `payroll_logs`
  ADD CONSTRAINT `payroll_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `pengajuan`
--
ALTER TABLE `pengajuan`
  ADD CONSTRAINT `pengajuan_atasan_id_foreign` FOREIGN KEY (`atasan_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `pengajuan_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `tax_logs`
--
ALTER TABLE `tax_logs`
  ADD CONSTRAINT `tax_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `users_atasan_id_foreign` FOREIGN KEY (`atasan_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `users_department_id_foreign` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `users_role_id_foreign` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
