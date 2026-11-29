import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, Alert, ScrollView, Platform, RefreshControl, TouchableOpacity } from 'react-native';
import { Text, ActivityIndicator, List, Avatar, FAB, Searchbar, Portal, Modal, TextInput, Button, Menu, IconButton, useTheme, Divider } from 'react-native-paper';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AdminStackParamList } from '../../types/navigation'; 
import api from '../../api/axiosConfig';
import { UserSummary } from '../../types';
import DateTimePickerModal from "react-native-modal-datetime-picker";

type Role = { id: number; name: string };
type Department = { id: number; name: string };
const ROLES: Role[] = [ { id: 4, name: 'Officer' }, { id: 3, name: 'Manager' }, { id: 2, name: 'Direktur' } ];

const InputDataScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<AdminStackParamList>>(); 
  const theme = useTheme();
  
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredUsers, setFilteredUsers] = useState<UserSummary[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [nik, setNik] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [tempatLahir, setTempatLahir] = useState('');
  const [tglLahir, setTglLahir] = useState<Date | null>(null);
  const [jenisKelamin, setJenisKelamin] = useState('Laki-laki'); 
  const [statusPernikahan, setStatusPernikahan] = useState('TK'); 
  const [jumlahTanggungan, setJumlahTanggungan] = useState('0'); 
  const [agama, setAgama] = useState('');
  const [pendidikan, setPendidikan] = useState('');
  const [asalSekolah, setAsalSekolah] = useState('');
  const [noKtp, setNoKtp] = useState('');
  const [alamatKtp, setAlamatKtp] = useState('');
  const [alamatDomisili, setAlamatDomisili] = useState('');
  const [noTelp, setNoTelp] = useState('');
  const [noDarurat, setNoDarurat] = useState('');
  const [statusKaryawan, setStatusKaryawan] = useState('Kontrak');
  const [tglMasuk, setTglMasuk] = useState<Date | null>(new Date());
  const [akhirKontrak, setAkhirKontrak] = useState<Date | null>(null);
  const [namaBank, setNamaBank] = useState('');
  const [noRekening, setNoRekening] = useState('');
  const [gajiPokok, setGajiPokok] = useState('');
  const [sisaCuti, setSisaCuti] = useState('12');
  const [statusJp, setStatusJp] = useState('Tidak');

  const [departments, setDepartments] = useState<Department[]>([]);
  const [allUsersReference, setAllUsersReference] = useState<UserSummary[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [selectedAtasan, setSelectedAtasan] = useState<UserSummary | null>(null);

  const [roleMenu, setRoleMenu] = useState(false);
  const [deptMenu, setDeptMenu] = useState(false);
  const [atasanMenu, setAtasanMenu] = useState(false);
  const [genderMenu, setGenderMenu] = useState(false);
  const [statusMenu, setStatusMenu] = useState(false);
  const [pernikahanMenu, setPernikahanMenu] = useState(false);
  const [statusJpMenu, setStatusJpMenu] = useState(false);
  
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [dateFieldType, setDateFieldType] = useState<'lahir' | 'masuk' | 'akhir'>('lahir');

  const fetchUsers = async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const response = await api.get('/users');
      if (response.data.success) {
        const nonAdmin = response.data.data.filter((u: any) => u.role_name !== 'Admin');
        setUsers(nonAdmin); setFilteredUsers(nonAdmin); setAllUsersReference(response.data.data);
      }
    } catch (error) { console.error(error); }
    setIsLoading(false); setRefreshing(false);
  };

  const fetchDepts = async () => {
      try {
          const res = await api.get('/departments');
          setDepartments(res.data.data);
      } catch (e) { console.error(e); }
  };

  useEffect(() => { fetchUsers(); fetchDepts(); }, []);
  useFocusEffect(React.useCallback(() => { fetchUsers(true); }, []));

  const getFilteredAtasanList = () => {
      if (!selectedRole) return [];
      if (selectedRole.name === 'Officer') return allUsersReference.filter(u => u.role_name === 'Manager');
      if (selectedRole.name === 'Manager') return allUsersReference.filter(u => u.role_name === 'Direktur');
      if (selectedRole.name === 'Direktur') return allUsersReference.filter(u => u.role_name === 'Admin');
      return [];
  };

  const resetForm = () => {
    setEmail(''); setPassword(''); setNamaLengkap(''); setNik(''); setJabatan('');
    setTempatLahir(''); setTglLahir(null); setJenisKelamin('Laki-laki');
    setStatusPernikahan('TK'); setJumlahTanggungan('0'); setAgama('');
    setPendidikan(''); setAsalSekolah(''); setNoKtp(''); setAlamatKtp('');
    setAlamatDomisili(''); setNoTelp(''); setNoDarurat('');
    setStatusKaryawan('Kontrak'); setTglMasuk(new Date()); setAkhirKontrak(null);
    setNamaBank(''); setNoRekening(''); setGajiPokok(''); setSisaCuti('12');
    setStatusJp('Tidak'); setSelectedRole(null); setSelectedDept(null); setSelectedAtasan(null);
    setIsEditMode(false); setEditingUserId(null);
  };

  const handleEdit = async (id: number) => {
    try {
      const res = await api.get(`/users/${id}`);
      if (res.data.success) {
        const u = res.data.data;
        setEmail(u.email); setNamaLengkap(u.nama_lengkap); setNik(u.nik); setJabatan(u.jabatan);
        setTempatLahir(u.tempat_lahir || ''); setAgama(u.agama || ''); setPendidikan(u.pendidikan || ''); setAsalSekolah(u.asal_sekolah || '');
        setTglLahir(u.tanggal_lahir ? new Date(u.tanggal_lahir) : null);
        setTglMasuk(u.tanggal_masuk_kerja ? new Date(u.tanggal_masuk_kerja) : null);
        setAkhirKontrak(u.akhir_kontrak ? new Date(u.akhir_kontrak) : null);
        setJenisKelamin(u.jenis_kelamin); setStatusPernikahan(u.status_pernikahan || 'TK');
        setJumlahTanggungan(u.jumlah_tanggungan?.toString() || '0');
        setNoKtp(u.no_ktp); setAlamatKtp(u.alamat_ktp); setAlamatDomisili(u.alamat_domisi);
        setNoTelp(u.no_telp); setNoDarurat(u.no_telp_darurat || '');
        setStatusKaryawan(u.status_karyawan); setStatusJp(u.status_jp || 'Tidak'); 
        setNamaBank(u.nama_bank || ''); setNoRekening(u.no_rekening || '');
        setGajiPokok(u.gaji_pokok?.toString() || ''); setSisaCuti(u.sisa_cuti?.toString() || '12');
        setSelectedRole(ROLES.find(r => r.name === u.role_name) || null);
        setSelectedDept(departments.find(d => d.name === u.department_name) || null);
        setSelectedAtasan(allUsersReference.find(a => a.nama_lengkap === u.atasan_name) || null);
        setEditingUserId(id); setIsEditMode(true); setModalVisible(true);
      }
    } catch (e) { Alert.alert('Error', 'Gagal muat data.'); }
  };

  const handleSimpan = async () => {
    const formatD = (d: Date | null) => d ? d.toISOString().split('T')[0] : null;
    const payload = {
        email, password, role_id: selectedRole?.id, department_id: selectedDept?.id, atasan_id: selectedAtasan?.id,
        nama_lengkap: namaLengkap, nik, jabatan, tempat_lahir: tempatLahir,
        tanggal_lahir: formatD(tglLahir), jenis_kelamin: jenisKelamin, status_pernikahan: statusPernikahan,
        jumlah_tanggungan: parseInt(jumlahTanggungan) || 0, agama, pendidikan, asal_sekolah: asalSekolah, no_ktp: noKtp,
        alamat_ktp: alamatKtp, alamat_domisi: alamatDomisili, no_telp: noTelp, no_telp_darurat: noDarurat,
        status_karyawan: statusKaryawan, tanggal_masuk_kerja: formatD(tglMasuk),
        akhir_kontrak: formatD(akhirKontrak), status_jp: statusJp, nama_bank: namaBank,
        no_rekening: noRekening, gaji_pokok: parseFloat(gajiPokok) || 0, sisa_cuti: parseInt(sisaCuti) || 12
    };
    try {
      if (isEditMode) await api.put(`/users/${editingUserId}`, payload);
      else await api.post('/users', { ...payload, password });
      setModalVisible(false); fetchUsers(true); Alert.alert('Sukses', 'Data disimpan.');
    } catch (e: any) { Alert.alert('Gagal', e.response?.data?.message || 'Error'); }
  };

  const showDatePicker = (type: 'lahir' | 'masuk' | 'akhir') => { 
      if (Platform.OS === 'web') return; // Di Web pake input native, gaperlu popup modal
      setDateFieldType(type); setDatePickerVisible(true); 
  };

  const handleDateConfirm = (date: Date) => {
      if (dateFieldType === 'lahir') setTglLahir(date);
      else if (dateFieldType === 'masuk') setTglMasuk(date);
      else if (dateFieldType === 'akhir') setAkhirKontrak(date);
      setDatePickerVisible(false);
  };

  // HELPER DATE INPUT UNTUK WEB (NATIVE)
  const renderDateInputWeb = (label: string, value: Date | null, setter: (d: Date | null) => void) => {
      const valStr = value ? value.toISOString().split('T')[0] : '';
      return (
          <View style={styles.input}>
              <Text style={{fontSize: 12, color: 'gray'}}>{label}</Text>
              <input 
                type="date" 
                value={valStr} 
                onChange={(e) => setter(e.target.value ? new Date(e.target.value) : null)}
                style={{
                    padding: '8px', 
                    borderRadius: '4px', 
                    border: '1px solid #ccc',
                    width: '100%',
                    marginTop: '4px'
                }}
              />
          </View>
      );
  };

  return (
    <View style={styles.flex1}>
      <Searchbar placeholder="Cari Karyawan..." onChangeText={setSearchQuery} value={searchQuery} style={styles.searchbar} />
      <FlatList
        data={users.filter(u => u.nama_lengkap.toLowerCase().includes(searchQuery.toLowerCase()) || u.nik.includes(searchQuery))}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <List.Item
            title={item.nama_lengkap} description={`${item.jabatan} (${item.role_name})`}
            left={() => <Avatar.Image size={40} source={{ uri: `https://ui-avatars.com/api/?name=${item.nama_lengkap}&background=random` }} style={{marginLeft: 15}} />}
            right={() => <IconButton icon="pencil" onPress={() => handleEdit(item.id)} />}
          />
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => fetchUsers(true)} />}
      />
      <FAB icon="plus" style={styles.fab} onPress={() => { resetForm(); setModalVisible(true); }} color="#FFF" />

      <Portal>
        <Modal visible={modalVisible} onDismiss={() => setModalVisible(false)} contentContainerStyle={styles.modalContent}>
          <ScrollView style={{padding: 20}}>
            <Text style={styles.modalTitle}>{isEditMode ? 'Edit' : 'Tambah'} Karyawan</Text>
            
            <Text style={styles.section}>Akun & Role</Text>
            <TextInput label="Email" value={email} onChangeText={setEmail} mode="outlined" dense style={styles.input} />
            <TextInput 
                label={isEditMode ? "Password Baru (Kosongkan jika tidak ganti)" : "Password"} 
                value={password} 
                onChangeText={setPassword} 
                mode="outlined" 
                dense 
                secureTextEntry 
                style={styles.input} 
            />
            
            <Menu visible={roleMenu} onDismiss={() => setRoleMenu(false)} anchor={<Button mode="outlined" onPress={() => setRoleMenu(true)} style={styles.input}>{selectedRole?.name || 'Pilih Role'}</Button>}>
              {ROLES.map(r => <Menu.Item key={r.id} onPress={() => { setSelectedRole(r); setRoleMenu(false); }} title={r.name} />)}
            </Menu>

            <Text style={styles.section}>Data Pribadi</Text>
            <TextInput label="Nama Lengkap" value={namaLengkap} onChangeText={setNamaLengkap} mode="outlined" dense style={styles.input} />
            <TextInput label="NIK" value={nik} onChangeText={setNik} mode="outlined" dense style={styles.input} />
            <TextInput label="No. KTP" value={noKtp} onChangeText={setNoKtp} mode="outlined" dense style={styles.input} keyboardType="numeric" />
            
            <View style={styles.row}>
                <TextInput label="Tempat Lahir" value={tempatLahir} onChangeText={setTempatLahir} mode="outlined" dense style={styles.halfInput} />
                {Platform.OS === 'web' ? (
                    <View style={styles.halfInput}>{renderDateInputWeb("Tgl Lahir", tglLahir, setTglLahir)}</View>
                ) : (
                    <Button mode="outlined" onPress={() => showDatePicker('lahir')} style={styles.halfInput}>
                        {tglLahir ? tglLahir.toLocaleDateString() : 'Tgl Lahir'}
                    </Button>
                )}
            </View>

            <View style={styles.row}>
                <View style={styles.halfInput}>
                    <Text style={styles.label}>Jenis Kelamin</Text>
                    <Menu visible={genderMenu} onDismiss={() => setGenderMenu(false)} anchor={<Button mode="outlined" onPress={() => setGenderMenu(true)} contentStyle={styles.btnContent}>{jenisKelamin}</Button>}>
                        <Menu.Item onPress={() => { setJenisKelamin('Laki-laki'); setGenderMenu(false); }} title="Laki-laki" />
                        <Menu.Item onPress={() => { setJenisKelamin('Perempuan'); setGenderMenu(false); }} title="Perempuan" />
                    </Menu>
                </View>
                <View style={styles.halfInput}>
                    <Text style={styles.label}>Agama</Text>
                    <TextInput value={agama} onChangeText={setAgama} mode="outlined" dense style={{height: 45}} />
                </View>
            </View>

            <View style={styles.row}>
                <View style={styles.halfInput}>
                    <Text style={styles.label}>Status Pernikahan</Text>
                    <Menu visible={pernikahanMenu} onDismiss={() => setPernikahanMenu(false)} anchor={<Button mode="outlined" onPress={() => setPernikahanMenu(true)} contentStyle={styles.btnContent}>{statusPernikahan === 'TK' ? 'Belum Kawin' : 'Kawin'}</Button>}>
                        <Menu.Item onPress={() => { setStatusPernikahan('TK'); setPernikahanMenu(false); }} title="TK (Tidak Kawin)" />
                        <Menu.Item onPress={() => { setStatusPernikahan('K'); setPernikahanMenu(false); }} title="K (Kawin)" />
                    </Menu>
                </View>
                <View style={styles.halfInput}>
                    <Text style={styles.label}>Tanggungan (0-3)</Text>
                    <TextInput value={jumlahTanggungan} onChangeText={v => setJumlahTanggungan(Math.min(3, parseInt(v || '0')).toString())} mode="outlined" dense keyboardType="numeric" style={{height: 45}} />
                </View>
            </View>

            <TextInput label="Pendidikan" value={pendidikan} onChangeText={setPendidikan} mode="outlined" dense style={styles.input} />
            <TextInput label="Asal Sekolah" value={asalSekolah} onChangeText={setAsalSekolah} mode="outlined" dense style={styles.input} />

            <Text style={styles.section}>Kontak & Alamat</Text>
            <TextInput label="No. HP" value={noTelp} onChangeText={setNoTelp} mode="outlined" dense style={styles.input} keyboardType="phone-pad" />
            <TextInput label="No. Darurat" value={noDarurat} onChangeText={setNoDarurat} mode="outlined" dense style={styles.input} keyboardType="phone-pad" />
            <TextInput label="Alamat KTP" value={alamatKtp} onChangeText={setAlamatKtp} mode="outlined" multiline numberOfLines={2} style={styles.input} />
            <TextInput label="Alamat Domisili" value={alamatDomisili} onChangeText={setAlamatDomisili} mode="outlined" multiline numberOfLines={2} style={styles.input} />

            <Text style={styles.section}>Pekerjaan & Atasan</Text>
            <TextInput label="Jabatan" value={jabatan} onChangeText={setJabatan} mode="outlined" dense style={styles.input} />
            <Menu visible={statusMenu} onDismiss={() => setStatusMenu(false)} anchor={<Button mode="outlined" onPress={() => setStatusMenu(true)} style={styles.input}>{statusKaryawan}</Button>}>
                <Menu.Item onPress={() => { setStatusKaryawan('Tetap'); setStatusMenu(false); }} title="Tetap" />
                <Menu.Item onPress={() => { setStatusKaryawan('Kontrak'); setStatusMenu(false); }} title="Kontrak" />
                <Menu.Item onPress={() => { setStatusKaryawan('Probation'); setStatusMenu(false); }} title="Probation" />
            </Menu>

            <View style={styles.row}>
                {Platform.OS === 'web' ? (
                    <View style={styles.halfInput}>{renderDateInputWeb("Masuk Kerja", tglMasuk, setTglMasuk)}</View>
                ) : (
                    <Button mode="outlined" onPress={() => showDatePicker('masuk')} style={styles.halfInput}>
                        Masuk: {tglMasuk?.toLocaleDateString()}
                    </Button>
                )}
                
                {statusKaryawan === 'Kontrak' && (
                    Platform.OS === 'web' ? (
                        <View style={styles.halfInput}>{renderDateInputWeb("Akhir Kontrak", akhirKontrak, setAkhirKontrak)}</View>
                    ) : (
                        <Button mode="outlined" onPress={() => showDatePicker('akhir')} style={styles.halfInput}>
                            Akhir: {akhirKontrak ? akhirKontrak.toLocaleDateString() : '-'}
                        </Button>
                    )
                )}
            </View>

            <Menu visible={deptMenu} onDismiss={() => setDeptMenu(false)} anchor={<Button mode="outlined" onPress={() => setDeptMenu(true)} style={styles.input}>{selectedDept?.name || 'Pilih Departemen'}</Button>}>
              {departments.map((dept) => <Menu.Item key={dept.id} onPress={() => { setSelectedDept(dept); setDeptMenu(false); }} title={dept.name} />)}
            </Menu>
            <Menu visible={atasanMenu} onDismiss={() => setAtasanMenu(false)} anchor={<Button mode="outlined" onPress={() => setAtasanMenu(true)} style={styles.input}>{selectedAtasan?.nama_lengkap || 'Pilih Atasan (Sesuai Hierarki)'}</Button>}>
                {getFilteredAtasanList().map(a => <Menu.Item key={a.id} onPress={() => { setSelectedAtasan(a); setAtasanMenu(false); }} title={`${a.nama_lengkap} (${a.role_name})`} />)}
            </Menu>

            <TextInput label="Sisa Cuti (Custom)" value={sisaCuti} onChangeText={setSisaCuti} mode="outlined" dense keyboardType="numeric" style={styles.input} />
            
            <Menu visible={statusJpMenu} onDismiss={() => setStatusJpMenu(false)} anchor={<Button mode="outlined" onPress={() => setStatusJpMenu(true)} style={styles.input}>Ikut JP: {statusJp}</Button>}>
                <Menu.Item onPress={() => { setStatusJp('Ya'); setStatusJpMenu(false); }} title="Ya (Ikut JP)" />
                <Menu.Item onPress={() => { setStatusJp('Tidak'); setStatusJpMenu(false); }} title="Tidak" />
            </Menu>

            <Text style={styles.section}>Gaji & Bank</Text>
            <TextInput label="Nama Bank" value={namaBank} onChangeText={setNamaBank} mode="outlined" dense style={styles.input} />
            <TextInput label="No. Rekening" value={noRekening} onChangeText={setNoRekening} mode="outlined" dense style={styles.input} keyboardType="numeric" />
            <TextInput label="Gaji Pokok" value={gajiPokok} onChangeText={setGajiPokok} mode="outlined" dense style={styles.input} keyboardType="numeric" />

            <Button mode="contained" onPress={handleSimpan} style={{marginTop: 20}} buttonColor="#FF6B00">Simpan</Button>
            <View style={{height: 40}} />
          </ScrollView>
        </Modal>
      </Portal>

      {Platform.OS !== 'web' && (
          <DateTimePickerModal isVisible={datePickerVisible} mode="date" onConfirm={handleDateConfirm} onCancel={() => setDatePickerVisible(false)} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1, backgroundColor: '#f5f5f5' },
  searchbar: { margin: 10 },
  fab: { position: 'absolute', margin: 16, right: 0, bottom: 0, backgroundColor: '#FF6B00' },
  modalContent: { backgroundColor: 'white', margin: 20, borderRadius: 12, flex: 1, maxWidth: 600, alignSelf: 'center', width: '90%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  section: { fontWeight: 'bold', color: '#FF6B00', marginTop: 15, marginBottom: 5 },
  label: { fontSize: 12, color: 'gray', marginBottom: 2, marginLeft: 2 },
  input: { marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  halfInput: { width: '49%' },
  btnContent: { height: 45, justifyContent: 'flex-start' },
  saveButton: { marginTop: 20, padding: 5 }
});

export default InputDataScreen;