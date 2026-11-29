import React, { useState } from 'react';
import { View, StyleSheet, Alert, FlatList, KeyboardAvoidingView, Platform, TouchableOpacity, ScrollView, useWindowDimensions } from 'react-native';
import { Appbar, Button, Text, ActivityIndicator, Card, TextInput, List, Chip, useTheme, Portal, Modal, Divider } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native'; 
import * as DocumentPicker from 'expo-document-picker';
import api from '../../api/axiosConfig';
import CustomRangeCalendar from '../../components/CustomRangeCalendar';
import CustomTimePicker from '../../components/CustomTimePicker';
import AsyncStorage from '@react-native-async-storage/async-storage';

type RiwayatItem = { id: number; tipe_pengajuan: string; tanggal_mulai: string; tanggal_selesai: string; status_approval: 'Pending' | 'Approved' | 'Rejected'; keterangan: string; alasan_rejection?: string; };
const TIPE_PENGAJUAN = ['Cuti', 'Cuti Khusus', 'Izin Sakit', 'Izin Biasa', 'WFH', 'Lembur'];

const PengajuanScreen = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width > 768;
  const [isLoading, setIsLoading] = useState(false);
  const [tipe, setTipe] = useState('Cuti');
  const [tglMulai, setTglMulai] = useState<Date | null>(null);
  const [tglSelesai, setTglSelesai] = useState<Date | null>(null);
  const [jamMulai, setJamMulai] = useState<Date | null>(null); 
  const [jamSelesai, setJamSelesai] = useState<Date | null>(null); 
  const [keterangan, setKeterangan] = useState('');
  const [file, setFile] = useState<string | null>(null); 
  const [fileName, setFileName] = useState<string>(''); 
  const [isRangeCalendarVisible, setRangeCalendarVisible] = useState(false); 
  const [isTimePickerVisible, setTimePickerVisibility] = useState(false);
  const [pickerMode, setPickerMode] = useState<'jamMulai' | 'jamSelesai'>('jamMulai');
  const [isTypeModalVisible, setTypeModalVisible] = useState(false); 
  const [riwayatList, setRiwayatList] = useState<RiwayatItem[]>([]);
  const [isRiwayatLoading, setIsRiwayatLoading] = useState(true);
  
  const resetFormFields = () => { setTglMulai(null); setTglSelesai(null); setJamMulai(null); setJamSelesai(null); setKeterangan(''); setFile(null); setFileName(''); };
  const handleTipeSelect = (tipeTerpilih: string) => { setTipe(tipeTerpilih); resetFormFields(); setTypeModalVisible(false); };
  
  const fetchRiwayat = async (silent = false) => {
    if (!silent) setIsRiwayatLoading(true);
    try {
      const response = await api.get('/pengajuan/my-history');
      if (response.data.success) setRiwayatList(response.data.data);
    } catch (error) { console.error(error); }
    if (!silent) setIsRiwayatLoading(false);
  };

  useFocusEffect(React.useCallback(() => { fetchRiwayat(false); const intervalId = setInterval(() => { fetchRiwayat(true); }, 10000); return () => clearInterval(intervalId); }, []));

  const handleConfirmDate = (start: Date, end: Date) => { setTglMulai(start); setTglSelesai(end); setRangeCalendarVisible(false); };
  const handleConfirmTime = (selectedTime: Date) => { if (pickerMode === 'jamMulai') setJamMulai(selectedTime); else setJamSelesai(selectedTime); setTimePickerVisibility(false); };

  const handlePilihFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['image/*', 'application/pdf'], copyToCacheDirectory: true });
      if (result.canceled) return;
      const asset = result.assets[0];
      setFileName(asset.name);
      if (Platform.OS === 'web') {
        const response = await fetch(asset.uri); const blob = await response.blob(); const reader = new FileReader();
        reader.onloadend = () => { setFile(reader.result as string); }; reader.readAsDataURL(blob);
      } else { setFile(asset.uri); }
    } catch (err) { Alert.alert('Error', 'Gagal memilih file.'); }
  };

  const formatDatePayload = (date: Date) => {
    const d = new Date(date);
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
  };

  const handleKirimPengajuan = async () => {
    if (!tglMulai) { Alert.alert('Error', 'Pilih tanggal.'); return; }
    setIsLoading(true);
    try {
      await api.post('/pengajuan', {
        tipe_pengajuan: tipe,
        tanggal_mulai: formatDatePayload(tglMulai),
        tanggal_selesai: formatDatePayload(tglSelesai || tglMulai),
        jam_mulai: jamMulai ? jamMulai.toLocaleTimeString('id-ID', { hour12: false }) : null,
        jam_selesai: jamSelesai ? jamSelesai.toLocaleTimeString('id-ID', { hour12: false }) : null,
        keterangan, file_lampiran: file 
      });
      Alert.alert('Sukses', 'Pengajuan terkirim.'); resetFormFields(); fetchRiwayat();
    } catch (error: any) { Alert.alert('Gagal', error.response?.data?.message || 'Error'); }
    setIsLoading(false);
  };
  
  const formatDate = (date: Date | null) => date ? date.toLocaleDateString('id-ID') : 'Pilih Tanggal';
  const renderRiwayatItem = ({ item }: { item: RiwayatItem }) => (
    <Card style={styles.historyCardItem}>
      <Card.Content>
        <View style={{flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5}}>
          <Text style={{fontWeight: 'bold'}}>{item.tipe_pengajuan}</Text>
          <Chip style={{backgroundColor: item.status_approval === 'Approved' ? '#c8e6c9' : item.status_approval === 'Rejected' ? '#ffcdd2' : '#fff9c4'}}>{item.status_approval}</Chip>
        </View>
        <Text style={{color: '#666', fontSize: 13}}>{`${new Date(item.tanggal_mulai).toLocaleDateString('id-ID')} - ${new Date(item.tanggal_selesai).toLocaleDateString('id-ID')}\nKet: ${item.keterangan}`}</Text>
      </Card.Content>
    </Card>
  );

  return (
    <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={styles.flex1}>
        <View style={styles.mainContainer}>
          <View style={styles.formSection}>
            <Card style={styles.formCard}>
              <Card.Title title="Buat Pengajuan Baru" />
              <Card.Content>
                <Button mode="outlined" onPress={() => setTypeModalVisible(true)} icon="chevron-down" style={styles.input} textColor="#FF6B00">{`Tipe: ${tipe}`}</Button>
                {tipe !== 'Lembur' ? (
                  <Button icon="calendar-range" mode="outlined" onPress={() => setRangeCalendarVisible(true)} style={styles.input} textColor="#FF6B00">
                    {tglMulai && tglSelesai ? `${formatDate(tglMulai)} - ${formatDate(tglSelesai)}` : "Pilih Rentang Tanggal"}
                  </Button>
                ) : (
                  <View>
                     <Button icon="calendar" mode="outlined" onPress={() => setRangeCalendarVisible(true)} style={styles.input} textColor="#FF6B00">{tglMulai ? formatDate(tglMulai) : 'Pilih Tanggal Lembur'}</Button>
                      <View style={styles.dateContainer}>
                        <Button mode="outlined" onPress={() => { setPickerMode('jamMulai'); setTimePickerVisibility(true); }} style={styles.dateButton} textColor="#FF6B00">{jamMulai ? jamMulai.toLocaleTimeString() : 'Jam Mulai'}</Button>
                        <Text style={styles.dateSeparator}>s/d</Text>
                        <Button mode="outlined" onPress={() => { setPickerMode('jamSelesai'); setTimePickerVisibility(true); }} style={styles.dateButton} textColor="#FF6B00">{jamSelesai ? jamSelesai.toLocaleTimeString() : 'Jam Selesai'}</Button>
                      </View>
                  </View>
                )}
                <TextInput label="Keterangan" value={keterangan} onChangeText={setKeterangan} mode="outlined" multiline style={styles.input} />
                {tipe === 'Izin Sakit' && (
                  <Button icon="file-upload" mode="outlined" onPress={handlePilihFile} style={styles.input} textColor="#FF6B00">{file ? (fileName || "File Terpilih") : "Lampirkan Surat Dokter (Wajib)"}</Button>
                )}
                <Button mode="contained" onPress={handleKirimPengajuan} loading={isLoading} style={styles.submitButton} buttonColor="#FF6B00">Kirim</Button>
              </Card.Content>
            </Card>
          </View>
          <View style={styles.listSection}>
            <Text style={styles.sectionTitle}>Riwayat Pengajuan</Text>
            <FlatList data={riwayatList} keyExtractor={(item) => item.id.toString()} renderItem={renderRiwayatItem} ListEmptyComponent={<Text style={{textAlign: 'center', marginTop: 20}}>Belum ada riwayat.</Text>} />
          </View>
        </View>
        <Portal>
          <Modal visible={isTypeModalVisible} onDismiss={() => setTypeModalVisible(false)} contentContainerStyle={styles.modalContent}>
            <Text style={styles.modalTitle}>Pilih Tipe Pengajuan</Text>
            {TIPE_PENGAJUAN.map((item) => (
              <TouchableOpacity key={item} onPress={() => handleTipeSelect(item)} style={styles.modalItem}>
                <Text style={{fontSize: 16, color: tipe === item ? '#FF6B00' : '#333'}}>{item}</Text>
              </TouchableOpacity>
            ))}
          </Modal>
        </Portal>
        <CustomRangeCalendar visible={isRangeCalendarVisible} onDismiss={() => setRangeCalendarVisible(false)} onConfirm={handleConfirmDate}/>
        <CustomTimePicker visible={isTimePickerVisible} onDismiss={() => setTimePickerVisibility(false)} onConfirm={handleConfirmTime} title="Pilih Jam"/>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1, backgroundColor: '#f5f5f5' },
  mainContainer: { flex: 1 },
  formSection: { padding: 10 },
  listSection: { flex: 1, padding: 10 },
  formCard: { elevation: 2, backgroundColor: '#FFF' },
  historyCardItem: { marginBottom: 8, backgroundColor: '#FFF' },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 8 },
  input: { marginBottom: 10, borderColor: '#FF6B00' },
  dateContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  dateButton: { flex: 1, borderColor: '#FF6B00', minHeight: 45, justifyContent: 'center' },
  dateSeparator: { marginHorizontal: 10 },
  submitButton: { padding: 5 },
  modalContent: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 8 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  modalItem: { paddingVertical: 15, borderBottomWidth: 0.5, borderBottomColor: '#eee' }
});

export default PengajuanScreen;
