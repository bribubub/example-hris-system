import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Platform } from 'react-native';
import { TextInput, Button, ActivityIndicator, Menu, Divider } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import api from '../../api/axiosConfig';
import { UserSummary } from '../../types'; 
import DateTimePickerModal from 'react-native-modal-datetime-picker';

type Role = { id: number; name: string };
type Department = { id: number; name: string };
type Atasan = UserSummary;

const ROLES: Role[] = [
  { id: 4, name: 'Officer' },
  { id: 3, name: 'Manager' },
  { id: 2, name: 'Direktur' },
  { id: 1, name: 'Admin' },
];

const AddUserScreen = () => {
  const navigation = useNavigation();
  const [isLoading, setIsLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);

  // --- Dropdown Data ---
  const [departments, setDepartments] = useState<Department[]>([]);
  const [atasanList, setAtasanList] = useState<Atasan[]>([]);

  // --- Form State ---
  // Login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Data Diri
  const [namaLengkap, setNamaLengkap] = useState('');
  const [nik, setNik] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [tempatLahir, setTempatLahir] = useState('');
  const [tglLahir, setTglLahir] = useState<Date | null>(null);
  const [jenisKelamin, setJenisKelamin] = useState('Laki-laki'); // Dropdown sederhana
  const [statusPernikahan, setStatusPernikahan] = useState('');
  const [agama, setAgama] = useState('');
  const [pendidikan, setPendidikan] = useState('');
  const [asalSekolah, setAsalSekolah] = useState('');

  // Kontak
  const [noKtp, setNoKtp] = useState('');
  const [alamatKtp, setAlamatKtp] = useState('');
  const [alamatDomisili, setAlamatDomisili] = useState('');
  const [noTelp, setNoTelp] = useState('');
  const [noDarurat, setNoDarurat] = useState('');

  // Pekerjaan
  const [statusKaryawan, setStatusKaryawan] = useState('Kontrak');
  const [tglMasuk, setTglMasuk] = useState<Date | null>(new Date());
  const [akhirKontrak, setAkhirKontrak] = useState<Date | null>(null);
  
  // Keuangan
  const [namaBank, setNamaBank] = useState('');
  const [noRekening, setNoRekening] = useState('');
  const [gajiPokok, setGajiPokok] = useState('');
  const [totalPinjaman, setTotalPinjaman] = useState('');

  // Dropdown Selection
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [selectedAtasan, setSelectedAtasan] = useState<Atasan | null>(null);

  // Menus & Pickers
  const [roleMenu, setRoleMenu] = useState(false);
  const [deptMenu, setDeptMenu] = useState(false);
  const [atasanMenu, setAtasanMenu] = useState(false);
  
  const [datePickerMode, setDatePickerMode] = useState<'lahir' | 'masuk' | 'akhir'>('lahir');
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);

  // --- Fetch Data ---
  useEffect(() => {
    const fetchData = async () => {
      setIsDataLoading(true);
      try {
        const deptRes = await api.get('/departments');
        setDepartments(deptRes.data.data);
        const userRes = await api.get('/users');
        setAtasanList(userRes.data.data);
      } catch (error) {
        Alert.alert('Error', 'Gagal memuat data referensi.');
      }
      setIsDataLoading(false);
    };
    fetchData();
  }, []);

  const showDatePicker = (mode: 'lahir' | 'masuk' | 'akhir') => {
    setDatePickerMode(mode);
    setDatePickerVisibility(true);
  };

  const handleConfirmDate = (date: Date) => {
    if (datePickerMode === 'lahir') setTglLahir(date);
    if (datePickerMode === 'masuk') setTglMasuk(date);
    if (datePickerMode === 'akhir') setAkhirKontrak(date);
    setDatePickerVisibility(false);
  };

  const handleSimpan = async () => {
    // Validasi Wajib
    if (!email || !password || !namaLengkap || !nik || !jabatan || !tglLahir || !selectedRole || !noKtp || !noTelp) {
      Alert.alert('Error', 'Mohon lengkapi field wajib (*).');
      return;
    }
    
    setIsLoading(true);
    try {
      await api.post('/users', {
        email, password, nama_lengkap: namaLengkap, nik, jabatan,
        role_id: selectedRole.id,
        department_id: selectedDept?.id || null,
        atasan_id: selectedAtasan?.id || null,
        
        tanggal_lahir: tglLahir.toISOString().split('T')[0],
        tempat_lahir: tempatLahir,
        jenis_kelamin: jenisKelamin,
        status_pernikahan: statusPernikahan,
        agama, pendidikan, asal_sekolah: asalSekolah,
        
        no_ktp: noKtp,
        alamat_ktp: alamatKtp,
        alamat_domisi: alamatDomisili, // Typo di DB: alamat_domisi
        no_telp: noTelp,
        no_telp_darurat: noDarurat,
        
        status_karyawan: statusKaryawan,
        tanggal_masuk_kerja: tglMasuk?.toISOString().split('T')[0],
        akhir_kontrak: akhirKontrak?.toISOString().split('T')[0] || null,
        
        nama_bank: namaBank,
        no_rekening: noRekening,
        gaji_pokok: parseFloat(gajiPokok) || 0,
        total_pinjaman: parseFloat(totalPinjaman) || 0,
        sisa_cuti: 12 // Default
      });

      Alert.alert('Sukses', 'Karyawan berhasil ditambahkan.');
      navigation.goBack(); 

    } catch (error: any) {
      console.error(error.response?.data);
      Alert.alert('Gagal', error.response?.data?.message || 'Terjadi kesalahan');
    }
    setIsLoading(false);
  };
  
  const formatDate = (date: Date | null) => date ? date.toLocaleDateString('id-ID') : 'Pilih Tanggal';

  if (isDataLoading) return <ActivityIndicator style={{ marginTop: 50 }} />;

  return (
    <View style={styles.flex1}>
      <ScrollView style={styles.container} contentContainerStyle={{paddingBottom: 40}}>
        
        <Text style={styles.header}>Akun & Role</Text>
        <TextInput label="Email *" mode="outlined" style={styles.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address"/>
        <TextInput label="Password *" mode="outlined" style={styles.input} value={password} onChangeText={setPassword} secureTextEntry />
        
        <Menu
          visible={roleMenu}
          onDismiss={() => setRoleMenu(false)}
          anchor={<Button mode="outlined" onPress={() => setRoleMenu(true)} style={styles.input}>{selectedRole?.name || 'Pilih Role *'}</Button>}
        >
          {ROLES.map((role) => <Menu.Item key={role.id} onPress={() => { setSelectedRole(role); setRoleMenu(false); }} title={role.name} />)}
        </Menu>

        <Divider style={styles.divider} />
        <Text style={styles.header}>Data Pribadi</Text>
        
        <TextInput label="Nama Lengkap *" mode="outlined" style={styles.input} value={namaLengkap} onChangeText={setNamaLengkap} />
        <TextInput label="NIK Karyawan *" mode="outlined" style={styles.input} value={nik} onChangeText={setNik} />
        <TextInput label="No. KTP (NIK Kependudukan) *" mode="outlined" style={styles.input} value={noKtp} onChangeText={setNoKtp} keyboardType="numeric"/>
        
        <View style={styles.row}>
          <TextInput label="Tempat Lahir" mode="outlined" style={[styles.input, styles.half]} value={tempatLahir} onChangeText={setTempatLahir} />
          <Button mode="outlined" onPress={() => showDatePicker('lahir')} style={[styles.input, styles.half]}>{formatDate(tglLahir) || 'Tgl Lahir *'}</Button>
        </View>

        <TextInput label="Jenis Kelamin (Laki-laki/Perempuan)" mode="outlined" style={styles.input} value={jenisKelamin} onChangeText={setJenisKelamin} />
        <TextInput label="Status Pernikahan (TK/0, K/1...)" mode="outlined" style={styles.input} value={statusPernikahan} onChangeText={setStatusPernikahan} />
        <TextInput label="Agama" mode="outlined" style={styles.input} value={agama} onChangeText={setAgama} />
        <TextInput label="Pendidikan Terakhir" mode="outlined" style={styles.input} value={pendidikan} onChangeText={setPendidikan} />
        <TextInput label="Asal Sekolah/Kampus" mode="outlined" style={styles.input} value={asalSekolah} onChangeText={setAsalSekolah} />

        <Divider style={styles.divider} />
        <Text style={styles.header}>Kontak & Alamat</Text>
        <TextInput label="No. Telepon *" mode="outlined" style={styles.input} value={noTelp} onChangeText={setNoTelp} keyboardType="phone-pad"/>
        <TextInput label="No. Darurat" mode="outlined" style={styles.input} value={noDarurat} onChangeText={setNoDarurat} keyboardType="phone-pad"/>
        <TextInput label="Alamat KTP" mode="outlined" style={styles.input} value={alamatKtp} onChangeText={setAlamatKtp} multiline numberOfLines={2}/>
        <TextInput label="Alamat Domisili" mode="outlined" style={styles.input} value={alamatDomisili} onChangeText={setAlamatDomisili} multiline numberOfLines={2}/>

        <Divider style={styles.divider} />
        <Text style={styles.header}>Pekerjaan & Struktur</Text>
        <TextInput label="Jabatan *" mode="outlined" style={styles.input} value={jabatan} onChangeText={setJabatan} />
        <TextInput label="Status Karyawan (Tetap/Kontrak)" mode="outlined" style={styles.input} value={statusKaryawan} onChangeText={setStatusKaryawan} />
        
        <View style={styles.row}>
          <Button mode="outlined" onPress={() => showDatePicker('masuk')} style={[styles.input, styles.half]}>Masuk: {formatDate(tglMasuk)}</Button>
          <Button mode="outlined" onPress={() => showDatePicker('akhir')} style={[styles.input, styles.half]}>Akhir: {formatDate(akhirKontrak)}</Button>
        </View>

        <Menu
          visible={deptMenu}
          onDismiss={() => setDeptMenu(false)}
          anchor={<Button mode="outlined" onPress={() => setDeptMenu(true)} style={styles.input}>{selectedDept?.name || 'Pilih Departemen'}</Button>}
        >
          {departments.map((dept) => <Menu.Item key={dept.id} onPress={() => { setSelectedDept(dept); setDeptMenu(false); }} title={dept.name} />)}
        </Menu>
        
        <Menu
          visible={atasanMenu}
          onDismiss={() => setAtasanMenu(false)}
          anchor={<Button mode="outlined" onPress={() => setAtasanMenu(true)} style={styles.input}>{selectedAtasan?.nama_lengkap || 'Pilih Atasan'}</Button>}
        >
          {atasanList.map((atasan) => <Menu.Item key={atasan.id} onPress={() => { setSelectedAtasan(atasan); setAtasanMenu(false); }} title={atasan.nama_lengkap} />)}
        </Menu>

        <Divider style={styles.divider} />
        <Text style={styles.header}>Keuangan</Text>
        <TextInput label="Nama Bank" mode="outlined" style={styles.input} value={namaBank} onChangeText={setNamaBank} />
        <TextInput label="No. Rekening" mode="outlined" style={styles.input} value={noRekening} onChangeText={setNoRekening} keyboardType="numeric"/>
        <TextInput label="Gaji Pokok" mode="outlined" style={styles.input} value={gajiPokok} onChangeText={setGajiPokok} keyboardType="numeric" />
        <TextInput label="Total Pinjaman Awal" mode="outlined" style={styles.input} value={totalPinjaman} onChangeText={setTotalPinjaman} keyboardType="numeric" />
        
        <Button mode="contained" style={styles.button} onPress={handleSimpan} loading={isLoading} disabled={isLoading} buttonColor='#FF6B00'>
          Simpan Data Karyawan
        </Button>
      </ScrollView>
      
      <DateTimePickerModal
        isVisible={isDatePickerVisible}
        mode="date"
        onConfirm={handleConfirmDate}
        onCancel={() => setDatePickerVisibility(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1, backgroundColor: '#FFF' },
  container: { padding: 16 },
  header: { fontSize: 18, fontWeight: 'bold', marginTop: 10, marginBottom: 10, color: '#333' },
  input: { marginBottom: 10, backgroundColor: '#FFF' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  half: { width: '48%' },
  divider: { marginVertical: 15 },
  button: { marginTop: 20, marginBottom: 40, padding: 5 }
});

export default AddUserScreen;
