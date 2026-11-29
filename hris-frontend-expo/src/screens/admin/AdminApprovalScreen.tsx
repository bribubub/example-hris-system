import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Alert, Platform, Linking, Image } from 'react-native';
import {
  Text,
  ActivityIndicator,
  Avatar,
  Chip,
  Button,
  Modal, 
  Portal,
  TextInput,
  useTheme,
  Card
} from 'react-native-paper';
import api from '../../api/axiosConfig';
import { useNavigation, useFocusEffect } from '@react-navigation/native'; 
import { API_URL } from '@env'; 

const BASE_API_URL = API_URL || 'http://localhost:5000/api';
const ROOT_URL = BASE_API_URL.split('/api')[0];

type ApprovalItem = {
  id: number;
  dataType: 'pengajuan' | 'absensi'; 
  karyawan_name: string;
  karyawan_nik: string;
  karyawan_role?: string; 
  tanggal: string; 
  tanggal_selesai?: string;
  info_utama: string; 
  info_detail: string; 
  file_lampiran?: string; 
};

const AdminApprovalScreen = () => {
  const theme = useTheme();
  const [isLoading, setIsLoading] = useState(true);
  const [approvalList, setApprovalList] = useState<ApprovalItem[]>([]);
  
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ApprovalItem | null>(null);
  const [alasanRejection, setAlasanRejection] = useState('');

  const fetchApprovalList = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [pengajuanRes, attendanceRes] = await Promise.all([
        api.get('/pengajuan/approval-list'),
        api.get('/attendance/approval-list')
      ]);

      const pengajuanData = pengajuanRes.data.success ? pengajuanRes.data.data.map((item: any) => ({
        id: item.id,
        dataType: 'pengajuan',
        karyawan_name: item.karyawan_name,
        karyawan_nik: item.karyawan_nik,
        karyawan_role: item.karyawan_role,
        tanggal: item.tanggal_mulai,
        tanggal_selesai: item.tanggal_selesai,
        info_utama: item.tipe_pengajuan,
        info_detail: item.keterangan,
        file_lampiran: item.file_lampiran
      })) : [];

      const attendanceData = attendanceRes.data.success ? attendanceRes.data.data.map((item: any) => ({
        id: item.id,
        dataType: 'absensi',
        karyawan_name: item.karyawan_name,
        karyawan_nik: item.karyawan_nik,
        karyawan_role: item.karyawan_role,
        tanggal: item.clock_in,
        info_utama: `Absensi ${item.tipe_absensi}`,
        info_detail: `Lokasi: ${item.clock_in_location}`,
        file_lampiran: item.selfie_clock_in_url
      })) : [];

      setApprovalList([...pengajuanData, ...attendanceData]);

    } catch (error: any) {
      console.error(error);
      const msg = error.response?.data?.message || 'Gagal memuat daftar approval.';
      Platform.OS === 'web' ? alert(msg) : Alert.alert('Error', msg);
    }
    setIsLoading(false);
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      fetchApprovalList();
    }, [fetchApprovalList])
  );

  const processApprove = async (item: ApprovalItem) => {
    try {
      const endpoint = item.dataType === 'pengajuan' 
        ? `/pengajuan/${item.id}/approve`
        : `/attendance/${item.id}/approve`;
      await api.patch(endpoint);
      fetchApprovalList(); 
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Gagal memproses.';
      Platform.OS === 'web' ? alert(msg) : Alert.alert('Gagal', msg);
    }
  };

  const handleApprove = (item: ApprovalItem) => {
    const message = `Setujui ${item.info_utama} dari ${item.karyawan_name}?`;
    if (Platform.OS === 'web') {
      if (window.confirm(message)) processApprove(item);
    } else {
      Alert.alert("Konfirmasi", message, [
        { text: "Batal", style: "cancel" },
        { text: "Approve", onPress: () => processApprove(item) }
      ]);
    }
  };

  const showRejectModal = (item: ApprovalItem) => {
    setSelectedItem(item);
    setAlasanRejection(''); 
    setModalVisible(true);
  };
  const hideRejectModal = () => setModalVisible(false);

  const handleConfirmReject = async () => {
    if (!selectedItem) return;
    try {
      const endpoint = selectedItem.dataType === 'pengajuan' 
        ? `/pengajuan/${selectedItem.id}/reject`
        : `/attendance/${selectedItem.id}/reject`;

      await api.patch(endpoint, { alasan_rejection: alasanRejection });
      hideRejectModal();
      fetchApprovalList(); 
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Gagal memproses.';
      Platform.OS === 'web' ? alert(msg) : Alert.alert('Gagal', msg);
    }
  };

  // FUNGSI DELETE BARU
  const processDelete = async (item: ApprovalItem) => {
    try {
      const endpoint = item.dataType === 'pengajuan' 
        ? `/pengajuan/${item.id}`
        : `/attendance/${item.id}`;
      await api.delete(endpoint);
      fetchApprovalList();
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Gagal menghapus data.';
      Platform.OS === 'web' ? alert(msg) : Alert.alert('Gagal', msg);
    }
  };

  const handleDelete = (item: ApprovalItem) => {
    const message = `Hapus permanen data ${item.info_utama} dari ${item.karyawan_name}?`;
    if (Platform.OS === 'web') {
      if (window.confirm(message)) processDelete(item);
    } else {
      Alert.alert("Konfirmasi Hapus", message, [
        { text: "Batal", style: "cancel" },
        { text: "Hapus", onPress: () => processDelete(item), style: 'destructive' }
      ]);
    }
  };

  const handleViewAttachment = (filePath: string) => {
    if (!filePath) return;
    const cleanRoot = ROOT_URL.endsWith('/') ? ROOT_URL.slice(0, -1) : ROOT_URL;
    const cleanPath = filePath.startsWith('/') ? filePath.slice(1) : filePath;
    const fullUrl = `${cleanRoot}/${cleanPath}`; 
    Linking.openURL(fullUrl);
  };

  const formatDate = (dateStr: string) => {
      return new Date(dateStr).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
  };

  const renderItem = ({ item }: { item: ApprovalItem }) => {
    let imageUrl = null;
    if (item.file_lampiran) {
        const cleanRoot = ROOT_URL.endsWith('/') ? ROOT_URL.slice(0, -1) : ROOT_URL;
        const cleanPath = item.file_lampiran.startsWith('/') ? item.file_lampiran.slice(1) : item.file_lampiran;
        imageUrl = `${cleanRoot}/${cleanPath}`;
    }

    const dateDisplay = (item.dataType === 'pengajuan' && item.tanggal_selesai && item.tanggal !== item.tanggal_selesai)
        ? `${formatDate(item.tanggal)} - ${formatDate(item.tanggal_selesai)}`
        : formatDate(item.tanggal);

    // LOGIKA FILTER TOMBOL UNTUK ADMIN
    const isDirektur = item.karyawan_role === 'Direktur';

    return (
      <Card style={styles.card}>
        <Card.Title
          title={item.karyawan_name}
          subtitle={`${item.karyawan_nik} (${item.karyawan_role || '-'})`}
          left={(props) => <Avatar.Image {...props} size={40} source={{ uri: `https://ui-avatars.com/api/?name=${item.karyawan_name}&background=random` }} />}
        />
        <Card.Content>
          <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 8}}>
            <Chip icon={item.dataType === 'pengajuan' ? "briefcase" : "map-marker"} style={styles.chip}>{item.info_utama}</Chip>
            <Text style={{marginLeft: 10, color: '#333', fontWeight: 'bold', fontSize: 13}}>
              {dateDisplay}
            </Text>
          </View>
          <Text style={styles.keterangan}>{item.info_detail}</Text>
          {imageUrl && (
            <View style={{marginTop: 10}}>
                <Image source={{ uri: imageUrl }} style={styles.attachmentImage} resizeMode="contain" />
                <Button mode="text" onPress={() => handleViewAttachment(item.file_lampiran!)} textColor="#FF6B00">Buka Ukuran Penuh</Button>
            </View>
          )}        
        </Card.Content>
        <Card.Actions style={styles.actions}>
          {isDirektur ? (
            <>
              <Button mode="outlined" onPress={() => showRejectModal(item)} textColor={theme.colors.error} style={{borderColor: theme.colors.error}}>Tolak</Button>
              <Button mode="contained" onPress={() => handleApprove(item)} buttonColor="#FF6B00" style={{marginLeft: 8}}>Setujui</Button>
            </>
          ) : (
            <Button mode="contained" onPress={() => handleDelete(item)} buttonColor={theme.colors.error} icon="delete">Hapus Data</Button>
          )}
        </Card.Actions>
      </Card>
    );
  };

  return (
    <View style={styles.flex1}>
      {isLoading ? (
        <ActivityIndicator style={styles.loader} size="large" color="#FF6B00" />
      ) : (
        <FlatList data={approvalList} keyExtractor={(item) => `${item.dataType}-${item.id}`} renderItem={renderItem} contentContainerStyle={styles.list} ListEmptyComponent={<Text style={{textAlign: 'center', marginTop: 20}}>Tidak ada data persetujuan.</Text>} />
      )}
      <Portal>
        <Modal visible={modalVisible} onDismiss={hideRejectModal} contentContainerStyle={styles.modalContent}>
          <Text style={styles.modalTitle}>Konfirmasi Penolakan</Text>
          <TextInput label="Alasan Penolakan" mode="outlined" multiline numberOfLines={3} value={alasanRejection} onChangeText={setAlasanRejection} style={{marginBottom: 16}} />
          <Button mode="contained" onPress={handleConfirmReject} buttonColor={theme.colors.error}>Tolak Permintaan</Button>
        </Modal>
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1, backgroundColor: '#f5f5f5' },
  loader: { marginTop: 50 },
  list: { padding: 16 },
  card: { marginBottom: 16, backgroundColor: '#FFF', elevation: 2, borderRadius: 8 },
  chip: { alignSelf: 'flex-start', marginBottom: 8 },
  keterangan: { fontStyle: 'italic', color: 'gray' },
  actions: { justifyContent: 'flex-end', padding: 16 },
  attachmentImage: { width: '100%', height: 250, borderRadius: 8, marginTop: 5, backgroundColor: '#EEE' },
  modalContent: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 8 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 16 }
});

export default AdminApprovalScreen;