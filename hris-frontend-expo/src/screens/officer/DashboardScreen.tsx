import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Platform } from 'react-native';
import { Card, Text, Button, ActivityIndicator, List, useTheme, Avatar, Portal, Modal, Divider, DataTable } from 'react-native-paper';
import { useAuth } from '../../context/AuthContext';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosConfig';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OfficerStackParamList } from '../../types/navigation';
import * as Linking from 'expo-linking';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '@env';

type OfficerDashboardProp = NativeStackNavigationProp<OfficerStackParamList, 'Dashboard'>;

const DashboardScreen = () => {
  const { user } = useAuth();
  const navigation = useNavigation<OfficerDashboardProp>();
  const theme = useTheme();
  
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // State Modal Log Absensi
  const [isLogModalVisible, setLogModalVisible] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/dashboard/officer-summary');
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchDashboardData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const handleDownloadSlip = async () => {
      const baseUrl = API_URL || 'http://localhost:5000/api';
      const token = await AsyncStorage.getItem('userToken');
      const url = `${baseUrl}/payroll/download-slip?token=${token}`; 
      if (Platform.OS === 'web') window.open(url, '_blank');
      else Linking.openURL(url);
  };

  const formatRupiah = (num: number) => {
      return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num || 0);
  };

  return (
    <View style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#FF6B00']} />}
      >
        {/* Header Section */}
        <View style={styles.header}>
            <View>
                <Text style={styles.greeting}>Halo, {user?.nama_lengkap}!</Text>
                <Text style={styles.subGreeting}>{user?.jabatan || 'Officer'}</Text>
            </View>
        </View>

        {/* 1. THP & Slip Gaji */}
        <Card style={styles.card}>
            <Card.Content>
                <Text style={styles.cardLabel}>Gaji Bersih Bulan Ini</Text>
                {isLoading ? <ActivityIndicator size="small" color="#FF6B00"/> : (
                    <Text style={styles.thpText}>
                        {stats?.thp > 0 ? formatRupiah(stats?.thp) : 'Rp -'}
                    </Text>
                )}
                <View style={styles.slipRow}>
                    <Text style={{color: stats?.isSlipReady ? 'green' : 'orange', fontWeight: 'bold'}}>
                        {stats?.slipStatus || 'Memuat...'}
                    </Text>
                    {stats?.isSlipReady && (
                        <Button mode="text" compact onPress={handleDownloadSlip} icon="download">Download</Button>
                    )}
                </View>
            </Card.Content>
        </Card>

        {/* 2. Statistik Grid */}
        <View style={styles.statsGrid}>
            <Card style={[styles.statCard, { borderLeftColor: '#2196F3' }]}>
                <Card.Content>
                    <Text style={styles.statNumber}>{stats?.sisaCuti ?? '-'}</Text>
                    <Text style={styles.statLabel}>Sisa Cuti</Text>
                </Card.Content>
            </Card>
            <Card style={[styles.statCard, { borderLeftColor: '#FF9800' }]}>
                <Card.Content>
                    <Text style={styles.statNumber}>{stats?.pendingRequests ?? '-'}</Text>
                    <Text style={styles.statLabel}>Pending</Text>
                </Card.Content>
            </Card>
        </View>

        {/* 3. Status Absensi Hari Ini */}
        <Card style={styles.card}>
            <Card.Title title="Kehadiran" left={(props) => <List.Icon {...props} icon="clock-outline" color="#FF6B00"/>} />
            <Card.Content>
                <Text style={styles.absensiStatus}>{stats?.attendanceStatus || 'Belum Absen'}</Text>
                <Text style={styles.absensiTime}>{stats?.lastLogText || '-'}</Text>
                
                <View style={styles.absensiActions}>
                    <Button 
                        mode="contained" 
                        onPress={() => setLogModalVisible(true)} 
                        style={styles.absenButton}
                        buttonColor="#FF6B00"
                        icon="history"
                    >
                        Lihat Log Absensi
                    </Button>
                </View>
            </Card.Content>
        </Card>

        {/* Menu Cepat */}
        <Text style={styles.sectionTitle}>Menu Cepat</Text>
        <View style={styles.shortcutGrid}>
            <TouchableOpacity style={styles.shortcutItem} onPress={() => navigation.navigate('Absensi')}>
                <Avatar.Icon size={48} icon="map-marker-radius" style={{backgroundColor: '#E3F2FD'}} color="#2196F3"/>
                <Text style={styles.shortcutText}>Absensi</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.shortcutItem} onPress={() => navigation.navigate('Pengajuan')}>
                <Avatar.Icon size={48} icon="file-document-edit-outline" style={{backgroundColor: '#FFF3E0'}} color="#FF9800"/>
                <Text style={styles.shortcutText}>Pengajuan</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.shortcutItem} onPress={() => navigation.navigate('Profil')}>
                <Avatar.Icon size={48} icon="account-circle-outline" style={{backgroundColor: '#E8F5E9'}} color="#4CAF50"/>
                <Text style={styles.shortcutText}>Profil</Text>
            </TouchableOpacity>
        </View>

        {/* MODAL LOG ABSENSI */}
        <Portal>
            <Modal visible={isLogModalVisible} onDismiss={() => setLogModalVisible(false)} contentContainerStyle={styles.modalContent}>
                <Text style={styles.modalTitle}>10 Absensi Terakhir</Text>
                <Divider style={{marginBottom: 10}} />
                
                <ScrollView>
                    <DataTable>
                        <DataTable.Header>
                            <DataTable.Title>Tanggal</DataTable.Title>
                            <DataTable.Title>Masuk</DataTable.Title>
                            <DataTable.Title>Pulang</DataTable.Title>
                            <DataTable.Title>Status</DataTable.Title>
                        </DataTable.Header>

                        {stats?.recentLogs && stats.recentLogs.length > 0 ? stats.recentLogs.map((log: any, index: number) => (
                            <DataTable.Row key={index}>
                                <DataTable.Cell>{log.tanggal}</DataTable.Cell>
                                <DataTable.Cell>{log.masuk}</DataTable.Cell>
                                <DataTable.Cell>{log.pulang}</DataTable.Cell>
                                <DataTable.Cell textStyle={{color: log.status === 'Terlambat' ? 'red' : 'green'}}>{log.status}</DataTable.Cell>
                            </DataTable.Row>
                        )) : (
                            <Text style={{textAlign: 'center', margin: 20, color: 'gray'}}>Belum ada data.</Text>
                        )}
                    </DataTable>
                </ScrollView>

                <Button mode="contained" onPress={() => setLogModalVisible(false)} style={{marginTop: 20}} buttonColor="#FF6B00">
                    Tutup
                </Button>
            </Modal>
        </Portal>

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  greeting: { fontSize: 22, fontWeight: 'bold', color: '#333' },
  subGreeting: { fontSize: 14, color: 'gray' },
  card: { marginBottom: 15, borderRadius: 12, backgroundColor: '#FFF', elevation: 2 },
  cardLabel: { fontSize: 14, color: 'gray', marginBottom: 5 },
  thpText: { fontSize: 28, fontWeight: 'bold', color: '#333' },
  slipRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  statCard: { flex: 1, marginHorizontal: 5, borderRadius: 12, backgroundColor: '#FFF', elevation: 2, borderLeftWidth: 4 },
  statNumber: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  statLabel: { fontSize: 12, color: 'gray' },
  absensiStatus: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 5 },
  absensiTime: { fontSize: 14, color: 'gray', marginBottom: 15 },
  absensiActions: { marginTop: 10 },
  absenButton: { borderRadius: 8 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginVertical: 10, color: '#333' },
  shortcutGrid: { flexDirection: 'row', justifyContent: 'space-around' },
  shortcutItem: { alignItems: 'center', margin: 10 },
  shortcutText: { marginTop: 5, fontSize: 12, color: '#333' },
  modalContent: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 12, maxHeight: '80%' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' }
});

export default DashboardScreen;