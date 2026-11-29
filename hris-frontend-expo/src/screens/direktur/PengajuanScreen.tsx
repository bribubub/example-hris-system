import React, { useState } from 'react';
import { View, StyleSheet, Alert, FlatList, KeyboardAvoidingView, Platform, TouchableOpacity, ScrollView, useWindowDimensions } from 'react-native';
import {
  Appbar,
  Button,
  Text,
  ActivityIndicator,
  Card,
  TextInput,
  List,
  Chip,
  useTheme,
  Portal,
  Modal,
  Divider
} from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native'; 
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system'; 
import api from '../../api/axiosConfig';
import CustomRangeCalendar from '../../components/CustomRangeCalendar';
import CustomTimePicker from '../../components/CustomTimePicker';

type RiwayatItem = {
  id: number;
  tipe_pengajuan: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  status_approval: 'Pending' | 'Approved' | 'Rejected';
  keterangan: string;
  alasan_rejection?: string;
};

const TIPE_PENGAJUAN = [
  'Cuti',
  'Cuti Khusus',
  'Izin Sakit',
  'Izin Biasa',
  'WFH',
  'Lembur',
];

const PengajuanScreen = () => {
  const theme = useTheme();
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
  
  const resetFormFields = () => {
    setTglMulai(null);
    setTglSelesai(null);
    setJamMulai(null);
    setJamSelesai(null);
    setKeterangan('');
    setFile(null);
    setFileName('');
  };

  const handleTipeSelect = (tipeTerpilih: string) => {
    setTipe(tipeTerpilih);
    resetFormFields(); 
    setTypeModalVisible(false);
  };
  
  const fetchRiwayat = async (silent = false) => {
    if (!silent) setIsRiwayatLoading(true);
    try {
      const response = await api.get('/pengajuan/my-history');
      if (response.data.success) {
        setRiwayatList(response.data.data);
      }
    } catch (error) { console.error(error); }
    if (!silent) setIsRiwayatLoading(false);
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchRiwayat(false);
      const intervalId = setInterval(() => { fetchRiwayat(true); }, 10000);
      return () => clearInterval(intervalId);
    }, [])
  );

  const openDateCalendar = () => {
    setRangeCalendarVisible(true);
  };

  const handleConfirmDate = (start: Date, end: Date) => {
    setTglMulai(start);
    setTglSelesai(end); 
    setRangeCalendarVisible(false);
  };

  const openTimePicker = (mode: 'jamMulai' | 'jamSelesai') => {
    setPickerMode(mode);
    setTimePickerVisibility(true);
  };

  const handleConfirmTime = (time: Date) => {
    if (pickerMode === 'jamMulai') setJamMulai(time);
    if (pickerMode === 'jamSelesai') setJamSelesai(time);
    setTimePickerVisibility(false);
  };

  const handlePilihFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ 
        type: '*/*', 
        copyToCacheDirectory: true 
      });
      
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedFile = result.assets[0];
        setFileName(selectedFile.name);

        if (Platform.OS === 'web') {
          const response = await fetch(selectedFile.uri);
          const blob = await response.blob();
          const reader = new FileReader();
          reader.onloadend = () => { 
            if (typeof reader.result === 'string') { 
                setFile(reader.result); 
            }
          };
          reader.readAsDataURL(blob);
        } else {
          try {
            const info = await FileSystem.getInfoAsync(selectedFile.uri);
            if (!info.exists) throw new Error("File tidak ditemukan");

            const base64 = await FileSystem.readAsStringAsync(selectedFile.uri, {
              encoding: FileSystem.EncodingType.Base64
            });
            
            let mimeType = selectedFile.mimeType;
            if (!mimeType) {
               const name = selectedFile.name.toLowerCase();
               if (name.endsWith('.jpg') || name.endsWith('.jpeg')) mimeType = 'image/jpeg';
               else if (name.endsWith('.png')) mimeType = 'image/png';
               else if (name.endsWith('.pdf')) mimeType = 'application/pdf';
               else mimeType = 'application/octet-stream';
            }
            
            setFile(`data:${mimeType};base64,${base64}`);
          } catch (readError: any) {
            console.error("FileSystem Error:", readError);
            Alert.alert('Error', `Gagal membaca file: ${readError.message}`);
          }
        }
      }
    } catch (error) { 
      console.error(error); 
      Alert.alert('Error', 'Gagal memilih file.'); 
    } 
  };

  const formatTimeForDB = (date: Date) => {
    const h = date.getHours().toString().padStart(2, '0');
    const m = date.getMinutes().toString().padStart(2, '0');
    return `${h}:${m}:00`;
  };

  const handleKirimPengajuan = async () => {
    if (!tglMulai || !keterangan) {
      Alert.alert('Data Tidak Lengkap', 'Harap isi tanggal dan keterangan.');
      return;
    }
    if (tipe === 'Lembur' && (!jamMulai || !jamSelesai)) {
      Alert.alert('Data Tidak Lengkap', 'Lembur wajib mengisi jam.');
      return;
    }
    if (tipe !== 'Lembur' && !tglSelesai) {
      Alert.alert('Data Tidak Lengkap', 'Harap isi rentang tanggal.');
      return;
    }
    if (tipe === 'Izin Sakit' && !file) {
      Alert.alert('Data Tidak Lengkap', 'Izin Sakit wajib melampirkan file.');
      return;
    }

    setIsLoading(true);
    try {
      await api.post('/pengajuan', {
        tipe_pengajuan: tipe,
        tanggal_mulai: tglMulai.toISOString().split('T')[0],
        tanggal_selesai: (tipe === 'Lembur' ? tglMulai : tglSelesai!).toISOString().split('T')[0],
        jam_mulai: jamMulai ? formatTimeForDB(jamMulai) : null,
        jam_selesai: jamSelesai ? formatTimeForDB(jamSelesai) : null,
        keterangan: keterangan,
        file_lampiran: file 
      });
      Alert.alert('Sukses', 'Pengajuan berhasil dikirim.');
      resetFormFields();
      fetchRiwayat();
    } catch (error: any) {
      Alert.alert('Gagal', error.response?.data?.message || 'Terjadi kesalahan');
    }
    setIsLoading(false);
  };
  
  const formatDate = (date: Date | null) => {
    return date ? date.toLocaleDateString('id-ID') : 'Pilih Tanggal';
  };
  const formatTime = (date: Date | null) => {
    return date ? date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : 'Pilih Jam';
  };

  const renderRiwayatItem = ({ item }: { item: RiwayatItem }) => {
    const descriptionText = `${formatDate(new Date(item.tanggal_mulai))} - ${formatDate(new Date(item.tanggal_selesai))}\nKet: ${item.keterangan}` +
                          (item.status_approval === 'Rejected' && item.alasan_rejection ? `\nAlasan: ${item.alasan_rejection}` : '');
    return (
      <Card style={styles.historyCardItem}>
        <Card.Content>
          <View style={{flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5}}>
            <Text style={{fontWeight: 'bold'}}>{item.tipe_pengajuan}</Text>
            <Chip icon={item.status_approval === 'Approved' ? 'check' : item.status_approval === 'Rejected' ? 'close' : 'clock'} style={{backgroundColor: item.status_approval === 'Approved' ? '#c8e6c9' : item.status_approval === 'Rejected' ? '#ffcdd2' : '#fff9c4'}} textStyle={{fontSize: 12}}>{item.status_approval}</Chip>
          </View>
          <Text style={{color: '#666', fontSize: 13}}>{descriptionText}</Text>
        </Card.Content>
      </Card>
    );
  };

  return (
    <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={styles.flex1}>
        
        <View style={styles.mainContainer}>
          <View style={styles.formSection}>
            <Card style={styles.formCard}>
              <Card.Title title="Buat Pengajuan Baru" />
              <Card.Content>
                <Button mode="outlined" onPress={() => setTypeModalVisible(true)} icon="chevron-down" style={[styles.input, { borderColor: '#FF6B00' }]} contentStyle={styles.dropdownButton} textColor="#FF6B00">{`Tipe: ${tipe}`}</Button>
                
                {tipe !== 'Lembur' ? (
                  <View style={{ marginBottom: 16 }}>
                    <Button icon="calendar-range" mode="outlined" onPress={openDateCalendar} style={[styles.dateButton, { borderColor: '#FF6B00' }]} textColor="#FF6B00">
                      {tglMulai && tglSelesai ? `${formatDate(tglMulai)}  s/d  ${formatDate(tglSelesai)}` : "Pilih Rentang Tanggal"}
                    </Button>
                  </View>
                ) : (
                  <View style={{marginBottom: 16}}>
                     <Button icon="calendar" mode="outlined" onPress={openDateCalendar} style={{marginBottom: 10, borderColor: '#FF6B00'}} textColor="#FF6B00">{tglMulai ? formatDate(tglMulai) : 'Pilih Tanggal Lembur'}</Button>
                      <View style={styles.dateContainer}>
                        <Button icon="clock-outline" mode="outlined" onPress={() => openTimePicker('jamMulai')} style={[styles.dateButton, { borderColor: '#FF6B00' }]} textColor="#FF6B00">{formatTime(jamMulai) || 'Jam Mulai'}</Button>
                        <Text style={styles.dateSeparator}>s/d</Text>
                        <Button icon="clock-outline" mode="outlined" onPress={() => openTimePicker('jamSelesai')} style={[styles.dateButton, { borderColor: '#FF6B00' }]} textColor="#FF6B00">{formatTime(jamSelesai) || 'Jam Selesai'}</Button>
                      </View>
                  </View>
                )}

                <TextInput label="Keterangan" value={keterangan} onChangeText={setKeterangan} mode="outlined" multiline numberOfLines={2} style={styles.input} activeOutlineColor="#FF6B00" outlineColor="#ccc" theme={{ colors: { onSurfaceVariant: '#666', text: '#000', placeholder: '#666', background: '#fff' } }} />

                {tipe === 'Izin Sakit' && (
                  <Button icon={file ? "file-check" : "file-upload"} mode="outlined" onPress={handlePilihFile} style={[styles.input, { borderColor: '#FF6B00' }]} textColor="#FF6B00">{file ? (fileName || "File Terpilih") : "Lampirkan Surat Dokter (Wajib)"}</Button>
                )}
                
                <Button mode="contained" onPress={handleKirimPengajuan} loading={isLoading} disabled={isLoading} style={styles.submitButton} buttonColor="#FF6B00">Kirim</Button>
              </Card.Content>
            </Card>
          </View>

          <View style={styles.listSection}>
            <Text style={styles.sectionTitle}>Riwayat Pengajuan</Text>
            {isRiwayatLoading ? ( <ActivityIndicator style={{marginTop: 20}} /> ) : (
              <FlatList data={riwayatList} keyExtractor={(item) => item.id.toString()} renderItem={renderRiwayatItem} ListEmptyComponent={<Text style={{textAlign: 'center', marginTop: 20, color: 'gray'}}>Belum ada riwayat.</Text>} contentContainerStyle={{ paddingBottom: 20 }} />
            )}
          </View>
        </View>

        <Portal>
          <Modal visible={isTypeModalVisible} onDismiss={() => setTypeModalVisible(false)} contentContainerStyle={[styles.modalContent, isDesktop && styles.modalContentDesktop]}>
            <Text style={styles.modalTitle}>Pilih Tipe Pengajuan</Text>
            <Divider />
            <ScrollView style={{maxHeight: 300}}> 
            {TIPE_PENGAJUAN.map((item) => (
              <TouchableOpacity key={item} onPress={() => handleTipeSelect(item)} style={styles.modalItem}>
                <Text style={{fontSize: 16, color: tipe === item ? '#FF6B00' : '#333'}}>{item}</Text>
                {tipe === item && <List.Icon icon="check" color="#FF6B00" />}
              </TouchableOpacity>
            ))}
            </ScrollView>
            <Button onPress={() => setTypeModalVisible(false)} style={{marginTop: 10}}>Batal</Button>
          </Modal>
        </Portal>

        <CustomRangeCalendar visible={isRangeCalendarVisible} onDismiss={() => setRangeCalendarVisible(false)} onConfirm={handleConfirmDate} />
        <CustomTimePicker visible={isTimePickerVisible} onDismiss={() => setTimePickerVisibility(false)} onConfirm={handleConfirmTime} title={pickerMode === 'jamMulai' ? "Pilih Jam Mulai" : "Pilih Jam Selesai"} />
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1, backgroundColor: '#f5f5f5' },
  mainContainer: { flex: 1, flexDirection: 'column' },
  formSection: { maxHeight: '60%', padding: 10, paddingBottom: 0 },
  listSection: { flex: 1, padding: 10, marginTop: 20 },
  formCard: { elevation: 2, backgroundColor: '#FFF' },
  historyCardItem: { marginBottom: 8, backgroundColor: '#FFF', elevation: 1 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 8, color: '#333' },
  input: { marginBottom: 8, minHeight: 40, justifyContent: 'center', backgroundColor: '#FFF' },
  dropdownButton: { justifyContent: 'flex-start', height: 40 },
  dateContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  dateButton: { borderColor: '#FF6B00', minHeight: 45, justifyContent: 'center' },
  dateSeparator: { marginHorizontal: 10, fontSize: 16, color: 'gray' },
  submitButton: { padding: 2 },
  modalContent: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 8 },
  modalContentDesktop: { width: 400, maxHeight: 500, alignSelf: 'center' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
  modalItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: '#eee' }
});

export default PengajuanScreen;
