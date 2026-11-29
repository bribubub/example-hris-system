import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, Platform, Linking } from 'react-native';
import {
  Text,
  ActivityIndicator,
  Button,
  DataTable,
  Menu,
  Portal,
  Modal,
  TextInput
} from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosConfig';
import { API_URL } from '@env'; 
import AsyncStorage from '@react-native-async-storage/async-storage';

const REPORT_TYPES = ['Absensi', 'BPJS', 'Pajak', 'Payroll'];

const LaporanScreen = () => {
  const [loading, setLoading] = useState(false);
  const [reportType, setReportType] = useState('Absensi');
  const [data, setData] = useState<any[]>([]);
  const [menuVisible, setMenuVisible] = useState(false);
  
  // State Edit Pajak
  const [editPajakVisible, setEditPajakVisible] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [bonus, setBonus] = useState('');
  const [thr, setThr] = useState('');
  const [pphManual, setPphManual] = useState('');

  // State Edit Absensi
  const [editAbsenVisible, setEditAbsenVisible] = useState(false);
  const [manualHadir, setManualHadir] = useState('');
  const [manualTerlambat, setManualTerlambat] = useState('');
  const [manualSakit, setManualSakit] = useState('');
  const [manualIzin, setManualIzin] = useState('');
  const [manualCuti, setManualCuti] = useState('');
  const [manualAlpha, setManualAlpha] = useState('');

  // State Edit Potongan Payroll (Pinjaman & Lainnya) - BARU
  const [editPotonganVisible, setEditPotonganVisible] = useState(false);
  const [manualPinjaman, setManualPinjaman] = useState('');
  const [manualPotonganLain, setManualPotonganLain] = useState('');

  const fetchReport = async (type: string) => {
    setLoading(true);
    setReportType(type);
    setData([]);
    
    let endpoint = '';
    switch (type) {
        case 'Absensi': endpoint = '/reports/attendance'; break;
        case 'BPJS': endpoint = '/reports/bpjs'; break;
        case 'Pajak': endpoint = '/reports/tax'; break;
        case 'Payroll': endpoint = '/payroll/calculate'; break;
    }

    try {
        const res = type === 'Payroll' 
            ? await api.post(endpoint, {}) 
            : await api.get(endpoint);

        if (res.data.success) {
            setData(res.data.data);
        }
    } catch (error) {
        console.error(error);
        Alert.alert('Error', 'Gagal memuat laporan.');
    }
    setLoading(false);
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchReport(reportType);
    }, [reportType])
  );

  const handleDownload = async () => {
      const baseUrl = API_URL || 'http://localhost:5000/api';
      const token = await AsyncStorage.getItem('userToken'); // Ambil token
      const url = `${baseUrl}/reports/export/${reportType}?token=${token}`; // Tambahkan token ke URL
      
      if (Platform.OS === 'web') {
          window.open(url, '_blank');
      } else {
          Linking.openURL(url);
      }
  };

  // --- Handlers Pajak ---
  const openEditPajak = (item: any) => {
      setEditItem(item);
      setBonus(item.bonus?.toString() || '0');
      setThr(item.thr?.toString() || '0');
      setPphManual(item.pph21_manual !== undefined && item.pph21_manual >= 0 ? item.pph21_manual.toString() : '');
      setEditPajakVisible(true);
  };

  const handleSavePajak = async () => {
      if (!editItem) return;
      try {
          await api.post('/reports/tax/update', {
              user_id: editItem.id,
              bonus: parseFloat(bonus),
              thr: parseFloat(thr),
              pph21_manual: pphManual === '' ? -1 : parseFloat(pphManual)
          });
          setEditPajakVisible(false);
          fetchReport('Pajak'); 
          Alert.alert('Sukses', 'Data pajak diupdate.');
      } catch (error) { Alert.alert('Error', 'Gagal update pajak.'); }
  };

  // --- Handlers Absensi ---
  const openEditAbsen = (item: any) => {
      setEditItem(item);
      setManualHadir(item.total_hadir?.toString() || '0');
      setManualTerlambat(item.total_terlambat?.toString() || '0');
      setManualSakit(item.total_sakit?.toString() || '0');
      setManualIzin(item.total_izin?.toString() || '0');
      setManualCuti(item.total_cuti?.toString() || '0');
      setManualAlpha(item.alpha_days?.toString() || '0');
      setEditAbsenVisible(true);
  };

  const handleSaveAbsen = async () => {
      if (!editItem) return;
      try {
          await api.post('/reports/attendance/update', {
              user_id: editItem.id,
              hadir: manualHadir,
              terlambat: manualTerlambat,
              sakit: manualSakit,
              izin: manualIzin,
              cuti: manualCuti,
              alpha: manualAlpha
          });
          setEditAbsenVisible(false);
          fetchReport('Absensi'); 
          Alert.alert('Sukses', 'Data absensi manual diupdate.');
      } catch (error) { Alert.alert('Error', 'Gagal update kehadiran.'); }
  };

  // --- Handlers Payroll Potongan (BARU) ---
  const openEditPotongan = (item: any) => {
      setEditItem(item);
      // item.potongan.pinjaman
      setManualPinjaman(item.potongan.pinjaman?.toString() || '0');
      setManualPotonganLain(item.potongan.lain?.toString() || '0');
      setEditPotonganVisible(true);
  };

  const handleSavePotongan = async () => {
      if (!editItem) return;
      try {
          // Kita update satu per satu karena endpoint backend updatePayrollDeduction handle 1 field
          // Atau kita bisa bikin paralel.
          // user_id ada di item.user_id (karena payroll calculate return user_id)
          
          await api.post('/payroll/update-deduction', {
              user_id: editItem.user_id,
              field: 'potongan_pinjaman',
              value: parseFloat(manualPinjaman) || 0
          });
          
          await api.post('/payroll/update-deduction', {
              user_id: editItem.user_id,
              field: 'potongan_lain',
              value: parseFloat(manualPotonganLain) || 0
          });

          setEditPotonganVisible(false);
          fetchReport('Payroll'); // Refresh tabel payroll
          Alert.alert('Sukses', 'Potongan gaji diupdate.');
      } catch (error) { 
          console.error(error);
          Alert.alert('Error', 'Gagal update potongan.'); 
      }
  };

  const formatRupiah = (val: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(val || 0);

  const renderTable = () => {
      if (data.length === 0) return <Text style={{textAlign: 'center', marginTop: 20}}>Tidak ada data.</Text>;

      if (reportType === 'Absensi') {
          return (
            <ScrollView horizontal showsHorizontalScrollIndicator={true} contentContainerStyle={{flexGrow: 1, justifyContent: 'center'}}>
              <DataTable style={styles.table}>
                <DataTable.Header>
                  <DataTable.Title style={{width: 200}}>Nama Karyawan</DataTable.Title>
                  <DataTable.Title numeric style={{width: 100, justifyContent: 'center'}}>Hadir (Sis)</DataTable.Title>
                  <DataTable.Title numeric style={{width: 80, justifyContent: 'center'}}>Hadir (Fix)</DataTable.Title>
                  <DataTable.Title numeric style={{width: 100, justifyContent: 'center'}}>Terlambat</DataTable.Title>
                  <DataTable.Title numeric style={{width: 80, justifyContent: 'center'}}>Sakit</DataTable.Title>
                  <DataTable.Title numeric style={{width: 80, justifyContent: 'center'}}>Izin</DataTable.Title>
                  <DataTable.Title numeric style={{width: 80, justifyContent: 'center'}}>Cuti</DataTable.Title>
                  <DataTable.Title numeric style={{width: 80, justifyContent: 'center'}}>Alpha</DataTable.Title>
                  <DataTable.Title style={{width: 80, justifyContent: 'center'}}>Aksi</DataTable.Title>
                </DataTable.Header>
                {data.map((item, i) => (
                  <DataTable.Row key={i}>
                    <DataTable.Cell style={{width: 200}}>{item.nama_lengkap}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 100, justifyContent: 'center', backgroundColor: '#F0F0F0'}}>{item.hadir_sistem}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 80, justifyContent: 'center', fontWeight: 'bold'}}>{item.total_hadir}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 100, justifyContent: 'center'}}>{item.total_terlambat}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 80, justifyContent: 'center'}}>{item.total_sakit}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 80, justifyContent: 'center'}}>{item.total_izin}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 80, justifyContent: 'center'}}>{item.total_cuti}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 80, justifyContent: 'center'}}>{item.alpha_days}</DataTable.Cell>
                    <DataTable.Cell style={{width: 80, justifyContent: 'center'}}>
                        <Button compact onPress={() => openEditAbsen(item)}>Edit</Button>
                    </DataTable.Cell>
                  </DataTable.Row>
                ))}
              </DataTable>
            </ScrollView>
          );
      } else if (reportType === 'Pajak') {
          return (
            <ScrollView horizontal showsHorizontalScrollIndicator={true} contentContainerStyle={{flexGrow: 1, justifyContent: 'center'}}>
              <DataTable style={styles.table}>
                <DataTable.Header>
                  <DataTable.Title style={{width: 200}}>Nama Karyawan</DataTable.Title>
                  <DataTable.Title numeric style={{width: 80, justifyContent: 'center'}}>Status</DataTable.Title>
                  <DataTable.Title numeric style={{width: 150, justifyContent: 'center'}}>Gaji Pokok</DataTable.Title>
                  <DataTable.Title numeric style={{width: 150, justifyContent: 'center'}}>Tunj. Tetap</DataTable.Title>
                  <DataTable.Title numeric style={{width: 150, justifyContent: 'center'}}>Tunj. Kom</DataTable.Title>
                  <DataTable.Title numeric style={{width: 150, justifyContent: 'center'}}>Tunj. Trans</DataTable.Title>
                  <DataTable.Title numeric style={{width: 150, justifyContent: 'center'}}>Bruto Sebulan</DataTable.Title>
                  <DataTable.Title numeric style={{width: 100, justifyContent: 'center'}}>TER</DataTable.Title>
                  <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>PPh 21</DataTable.Title>
                  <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>Bonus</DataTable.Title>
                  <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>THR</DataTable.Title>
                  <DataTable.Title style={{width: 80, justifyContent: 'center'}}>Aksi</DataTable.Title>
                </DataTable.Header>
                {data.map((item, i) => (
                  <DataTable.Row key={i}>
                    <DataTable.Cell style={{width: 200}}>{item.nama_lengkap}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 80, justifyContent: 'center'}}>{item.status_pernikahan}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 150, justifyContent: 'center'}}>{formatRupiah(item.gaji_pokok)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 150, justifyContent: 'center'}}>{formatRupiah(item.tunjangan_tetap)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 150, justifyContent: 'center'}}>{formatRupiah(item.tunjangan_komunikasi)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 150, justifyContent: 'center'}}>{formatRupiah(item.tunjangan_transport)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 150, justifyContent: 'center'}}>{formatRupiah(item.bruto)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 100, justifyContent: 'center'}}>{item.kategori_tarif} ({item.tarif_pajak * 100}%)</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah(item.pph21)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah(item.bonus)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah(item.thr)}</DataTable.Cell>
                    <DataTable.Cell style={{width: 80, justifyContent: 'center'}}><Button compact onPress={() => openEditPajak(item)}>Edit</Button></DataTable.Cell>
                  </DataTable.Row>
                ))}
              </DataTable>
            </ScrollView>
          );
      } else if (reportType === 'BPJS') {
          return (
            <ScrollView horizontal showsHorizontalScrollIndicator={true} contentContainerStyle={{flexGrow: 1, justifyContent: 'center'}}>
              <DataTable style={styles.table}>
                <DataTable.Header>
                  <DataTable.Title style={{width: 200}}>Nama Karyawan</DataTable.Title>
                  <DataTable.Title numeric style={{width: 150, justifyContent: 'center'}}>Basis Gaji</DataTable.Title>
                  <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>Kes (PT)</DataTable.Title>
                  <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>Kes (Kar)</DataTable.Title>
                  <DataTable.Title numeric style={{width: 100, justifyContent: 'center'}}>JKK</DataTable.Title>
                  <DataTable.Title numeric style={{width: 100, justifyContent: 'center'}}>JKM</DataTable.Title>
                  <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>JHT (PT)</DataTable.Title>
                  <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>JHT (Kar)</DataTable.Title>
                  <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>JP (PT)</DataTable.Title>
                  <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>JP (Kar)</DataTable.Title>
                  <DataTable.Title numeric style={{width: 150, justifyContent: 'center'}}>Total Iuran</DataTable.Title>
                </DataTable.Header>
                {data.map((item, i) => (
                  <DataTable.Row key={i}>
                    <DataTable.Cell style={{width: 200}}>{item.nama_lengkap}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 150, justifyContent: 'center'}}>{formatRupiah(item.basis_bpjs)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah(item.kes_pt)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah(item.kes_kar)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 100, justifyContent: 'center'}}>{formatRupiah(item.jkk)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 100, justifyContent: 'center'}}>{formatRupiah(item.jkm)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah(item.jht_pt)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah(item.jht_kar)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah(item.jp_pt)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah(item.jp_kar)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 150, justifyContent: 'center'}}>{formatRupiah(item.total_iuran)}</DataTable.Cell>
                  </DataTable.Row>
                ))}
              </DataTable>
            </ScrollView>
          );
      } else if (reportType === 'Payroll') {
          return (
            <ScrollView horizontal showsHorizontalScrollIndicator={true} contentContainerStyle={{flexGrow: 1, justifyContent: 'center'}}>
              <DataTable style={styles.table}>
                <DataTable.Header>
                  <DataTable.Title style={{width: 200}}>Nama Karyawan</DataTable.Title>
                  <DataTable.Title style={{width: 150, justifyContent: 'center'}}>NIK</DataTable.Title>
                  <DataTable.Title style={{width: 150, justifyContent: 'center'}}>Bank</DataTable.Title>
                  <DataTable.Title style={{width: 150, justifyContent: 'center'}}>No. Rek</DataTable.Title>
                  <DataTable.Title numeric style={{width: 150, justifyContent: 'center'}}>Gaji Pokok</DataTable.Title>
                  <DataTable.Title numeric style={{width: 150, justifyContent: 'center'}}>Gaji Prorata</DataTable.Title>
                  <DataTable.Title numeric style={{width: 150, justifyContent: 'center'}}>Tunj. Trans</DataTable.Title>
                  <DataTable.Title numeric style={{width: 150, justifyContent: 'center'}}>Tunj. Kom</DataTable.Title>
                  <DataTable.Title numeric style={{width: 150, justifyContent: 'center'}}>Total Bruto</DataTable.Title>
                  
                  <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>BPJS TK</DataTable.Title>
                  <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>BPJS JP</DataTable.Title>
                  <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>BPJS Kes</DataTable.Title>
                  <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>PPh 21</DataTable.Title>
                  <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>Pinjaman</DataTable.Title>
                  <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>Pot. Lain</DataTable.Title>
                  
                  <DataTable.Title numeric style={{width: 150, justifyContent: 'center'}}>Total Pot.</DataTable.Title>
                  <DataTable.Title numeric style={{width: 180, justifyContent: 'center'}}>THP</DataTable.Title>
                  <DataTable.Title style={{width: 80, justifyContent: 'center'}}>Aksi</DataTable.Title>
                </DataTable.Header>
                {data.map((item, i) => (
                  <DataTable.Row key={i}>
                    <DataTable.Cell style={{width: 200}}>{item.nama}</DataTable.Cell>
                    <DataTable.Cell style={{width: 150, justifyContent: 'center'}}>{item.nik}</DataTable.Cell>
                    <DataTable.Cell style={{width: 150, justifyContent: 'center'}}>{item.nama_bank || '-'}</DataTable.Cell>
                    <DataTable.Cell style={{width: 150, justifyContent: 'center'}}>{item.no_rekening || '-'}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 150, justifyContent: 'center'}}>{formatRupiah(item.gaji_pokok)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 150, justifyContent: 'center'}}>{formatRupiah(item.gaji_prorata)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 150, justifyContent: 'center'}}>{formatRupiah(item.tunjangan?.transport || 0)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 150, justifyContent: 'center'}}>{formatRupiah(item.tunjangan?.komunikasi || 0)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 150, justifyContent: 'center'}}>{formatRupiah(item.bruto)}</DataTable.Cell>
                    
                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah(item.potongan.bpjs_tk)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah(item.potongan.bpjs_jp)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah(item.potongan.bpjs_kesehatan)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah(item.potongan.pph21)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah(item.potongan.pinjaman)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah(item.potongan.lain)}</DataTable.Cell>
                    
                    <DataTable.Cell numeric style={{width: 150, justifyContent: 'center'}}>{formatRupiah(item.total_pengurang)}</DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 180, justifyContent: 'center', fontWeight: 'bold'}}>{formatRupiah(item.gaji_bersih)}</DataTable.Cell>
                    <DataTable.Cell style={{width: 80, justifyContent: 'center'}}>
                        <Button compact onPress={() => openEditPotongan(item)}>Edit</Button>
                    </DataTable.Cell>
                  </DataTable.Row>
                ))}
              </DataTable>
            </ScrollView>
          );
      }
      
      return <Text>Tipe laporan belum didukung UI.</Text>;
  };

  return (
    <View style={styles.flex1}>
      <View style={styles.filterContainer}>
        <Menu
          visible={menuVisible}
          onDismiss={() => setMenuVisible(false)}
          anchor={<Button mode="outlined" onPress={() => setMenuVisible(true)} icon="filter-variant">{reportType}</Button>}
        >
          {REPORT_TYPES.map(type => (
            <Menu.Item key={type} onPress={() => { fetchReport(type); setMenuVisible(false); }} title={type} />
          ))}
        </Menu>
        
        <Button mode="contained" onPress={handleDownload} icon="file-excel" buttonColor="green">
            Export Excel
        </Button>
      </View>

      {loading ? (
          <ActivityIndicator size="large" style={{marginTop: 50}} color="#FF6B00" />
      ) : (
          <View style={{flex: 1, backgroundColor: '#fff', borderRadius: 8, elevation: 2}}>
            {renderTable()}
          </View>
      )}

      {/* Modal Edit Pajak */}
      <Portal>
          <Modal visible={editPajakVisible} onDismiss={() => setEditPajakVisible(false)} contentContainerStyle={styles.modalContent}>
              <Text style={{fontSize: 18, fontWeight: 'bold', marginBottom: 10}}>Update Komponen Pajak</Text>
              <TextInput label="Bonus" value={bonus} onChangeText={setBonus} keyboardType="numeric" mode="outlined" style={{marginBottom: 10}} />
              <TextInput label="THR" value={thr} onChangeText={setThr} keyboardType="numeric" mode="outlined" style={{marginBottom: 10}} />
              <TextInput 
                label="PPh 21 Manual (Kosongkan utk Otomatis)" 
                value={pphManual} 
                onChangeText={setPphManual} 
                keyboardType="numeric" 
                mode="outlined" 
                style={{marginBottom: 20}} 
              />
              <Button mode="contained" onPress={handleSavePajak}>Simpan</Button>
          </Modal>
      </Portal>

      {/* Modal Edit Absensi (BARU) */}
      <Portal>
          <Modal visible={editAbsenVisible} onDismiss={() => setEditAbsenVisible(false)} contentContainerStyle={styles.modalContent}>
              <Text style={{fontSize: 18, fontWeight: 'bold', marginBottom: 10}}>Update Data Absensi Manual</Text>
              <TextInput label="Hadir" value={manualHadir} onChangeText={setManualHadir} keyboardType="numeric" mode="outlined" style={{marginBottom: 10}} />
              <TextInput label="Terlambat (Kali)" value={manualTerlambat} onChangeText={setManualTerlambat} keyboardType="numeric" mode="outlined" style={{marginBottom: 10}} />
              <TextInput label="Sakit" value={manualSakit} onChangeText={setManualSakit} keyboardType="numeric" mode="outlined" style={{marginBottom: 10}} />
              <TextInput label="Izin" value={manualIzin} onChangeText={setManualIzin} keyboardType="numeric" mode="outlined" style={{marginBottom: 10}} />
              <TextInput label="Cuti" value={manualCuti} onChangeText={setManualCuti} keyboardType="numeric" mode="outlined" style={{marginBottom: 10}} />
              <TextInput label="Alpha" value={manualAlpha} onChangeText={setManualAlpha} keyboardType="numeric" mode="outlined" style={{marginBottom: 20}} />
              <Button mode="contained" onPress={handleSaveAbsen}>Simpan</Button>
          </Modal>
      </Portal>

      {/* Modal Edit Potongan Payroll (BARU) */}
      <Portal>
          <Modal visible={editPotonganVisible} onDismiss={() => setEditPotonganVisible(false)} contentContainerStyle={styles.modalContent}>
              <Text style={{fontSize: 18, fontWeight: 'bold', marginBottom: 10}}>Update Potongan Payroll</Text>
              <TextInput label="Pinjaman (Rp)" value={manualPinjaman} onChangeText={setManualPinjaman} keyboardType="numeric" mode="outlined" style={{marginBottom: 10}} />
              <TextInput label="Potongan Lain (Rp)" value={manualPotonganLain} onChangeText={setManualPotonganLain} keyboardType="numeric" mode="outlined" style={{marginBottom: 20}} />
              <Button mode="contained" onPress={handleSavePotongan}>Simpan</Button>
          </Modal>
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1, backgroundColor: '#F5F5F5', padding: 15 },
  filterContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  table: { backgroundColor: '#fff', minWidth: 800 }, 
  modalContent: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 8 }
});

export default LaporanScreen;