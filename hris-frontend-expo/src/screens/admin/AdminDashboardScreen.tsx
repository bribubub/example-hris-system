import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert, useWindowDimensions, TouchableOpacity } from 'react-native';
import {
  Text,
  ActivityIndicator,
  Card,
  useTheme,
  List,
  Button,
  Portal,
  Modal,
  Divider,
  DataTable
} from 'react-native-paper';
import { useFocusEffect, useNavigation } from '@react-navigation/native'; 
import { useAuth } from '../../context/AuthContext'; 
import api from '../../api/axiosConfig';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AdminStackParamList } from '../../types/navigation';

type AdminStats = {
  totalKaryawan: number;
  totalHadirHariIni: number;
  totalPengajuanPending: number;
  pendingList?: any[];
};

type DashboardNavigationProp = NativeStackNavigationProp<AdminStackParamList, 'AdminRoot'>;

const AdminDashboardScreen = ({ jumpTo }: { jumpTo?: (key: string) => void }) => {
  const { logout } = useAuth(); 
  const navigation = useNavigation<DashboardNavigationProp>();
  const theme = useTheme();
  const { width } = useWindowDimensions(); 
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<AdminStats | null>(null);
  
  // State Modal Approval
  const [isApprovalModalVisible, setApprovalModalVisible] = useState(false);

  const isSmallScreen = width < 600;

  const fetchDashboardData = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/dashboard/admin-summary');
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error: any) {
      console.error(error);
    }
    setIsLoading(false);
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      fetchDashboardData();
    }, [fetchDashboardData])
  );

  return (
    <View style={styles.container}>
      <ScrollView 
        style={styles.container} 
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.responsiveContainer}>
          {isLoading ? (
            <ActivityIndicator size="large" style={{ marginTop: 50 }} color="#FF6B00"/>
          ) : !stats ? (
            <Text style={{color: '#333', textAlign: 'center', marginTop: 20}}>Gagal memuat data.</Text>
          ) : (
            <>
              {/* Stats Container */}
              <View style={[
                styles.statsContainer, 
                isSmallScreen && styles.statsContainerColumn
              ]}>
                <Card style={[styles.statCard, isSmallScreen && styles.statCardMobile]}>
                  <Card.Content>
                    <Text style={styles.statNumber}>{stats.totalKaryawan}</Text>
                    <Text style={styles.statLabel}>Total Karyawan</Text>
                  </Card.Content>
                </Card>
                <Card style={[styles.statCard, isSmallScreen && styles.statCardMobile]}>
                  <Card.Content>
                    <Text style={styles.statNumber}>{stats.totalHadirHariIni}</Text>
                    <Text style={styles.statLabel}>Hadir Hari Ini</Text>
                  </Card.Content>
                </Card>
              </View>

              {/* Pengajuan Pending Card */}
              <Card style={styles.card}>
                <Card.Title 
                  title="Pengajuan Pending" 
                  subtitle="Membutuhkan tindakan Persetujuan"
                  titleStyle={{color: '#FF6B00', fontWeight: 'bold'}}
                  subtitleStyle={{color: '#666'}}
                />
                <Card.Content>
                  <Text style={styles.salaryText}>{stats.totalPengajuanPending}</Text>
                  <Button 
                    mode="contained" 
                    onPress={() => setApprovalModalVisible(true)}
                    style={{marginTop: 10}}
                    buttonColor="#FF6B00"
                    icon="format-list-bulleted"
                  >
                    Lihat Daftar Approval
                  </Button>
                </Card.Content>
              </Card>

              {/* Shortcut Card */}
              <Card style={styles.card}>
                <Card.Title title="Pintasan (Shortcut)" titleStyle={{color: '#333', fontWeight: 'bold'}}/>
                <Card.Content>
                  <List.Item
                    title="Data Karyawan"
                    description="Input/Edit data karyawan"
                    titleStyle={{color: '#333'}}
                    descriptionStyle={{color: '#666'}}
                    left={() => <List.Icon icon="account-group" color="#FF6B00"/>}
                    right={() => <List.Icon icon="chevron-right" color="#666"/>}
                    onPress={() => navigation.navigate('Data Karyawan' as any)}
                    style={styles.listItem}
                  />
                  <List.Item
                    title="Laporan & Payroll"
                    description="Lihat laporan dan hitung gaji"
                    titleStyle={{color: '#333'}}
                    descriptionStyle={{color: '#666'}}
                    left={() => <List.Icon icon="file-chart" color="#FF6B00"/>}
                    right={() => <List.Icon icon="chevron-right" color="#666"/>}
                    onPress={() => navigation.navigate('Laporan' as any)}
                    style={styles.listItem}
                  />
                </Card.Content>
              </Card>
            </>
          )}
        </View>

        {/* MODAL OVERVIEW APPROVAL - JARVIS MODE */}
        <Portal>
            <Modal visible={isApprovalModalVisible} onDismiss={() => setApprovalModalVisible(false)} contentContainerStyle={styles.modalContent}>
                <Text style={styles.modalTitle}>Daftar Tunggu Persetujuan</Text>
                <Divider style={{marginBottom: 10}} />
                
                <ScrollView horizontal showsHorizontalScrollIndicator={true} contentContainerStyle={{ flexGrow: 1 }}>
                    <DataTable style={{ width: '100%', minWidth: 600 }}>
                        <DataTable.Header>
                            <DataTable.Title>Karyawan</DataTable.Title>
                            <DataTable.Title>Tipe</DataTable.Title>
                            <DataTable.Title>Tanggal</DataTable.Title>
                            <DataTable.Title>Atasan</DataTable.Title>
                            <DataTable.Title>Keterangan</DataTable.Title>
                        </DataTable.Header>

                        {stats?.pendingList && stats.pendingList.length > 0 ? stats.pendingList.map((item: any, index: number) => (
                            <DataTable.Row key={index}>
                                <DataTable.Cell>{item.karyawan}</DataTable.Cell>
                                <DataTable.Cell>{item.tipe}</DataTable.Cell>
                                <DataTable.Cell>{item.tanggal}</DataTable.Cell>
                                <DataTable.Cell>{item.atasan}</DataTable.Cell>
                                <DataTable.Cell>{item.keterangan}</DataTable.Cell>
                            </DataTable.Row>
                        )) : (
                            <Text style={{textAlign: 'center', margin: 20, color: 'gray'}}>Tidak ada pengajuan pending.</Text>
                        )}
                    </DataTable>
                </ScrollView>

                <Button mode="contained" onPress={() => setApprovalModalVisible(false)} style={{marginTop: 20}} buttonColor="#FF6B00">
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
  scrollContent: { padding: 16, alignItems: 'center' },
  responsiveContainer: { width: '100%' },
  statsContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  statsContainerColumn: { flexDirection: 'column' },
  statCard: { flex: 1, marginHorizontal: 4, backgroundColor: '#FFF', elevation: 2, borderRadius: 12, borderLeftWidth: 4, borderLeftColor: '#FF6B00' },
  statCardMobile: { marginHorizontal: 0, marginBottom: 10 },
  statNumber: { fontSize: 28, fontWeight: 'bold', color: '#333' },
  statLabel: { fontSize: 14, color: 'gray' },
  card: { marginBottom: 16, backgroundColor: '#FFF', elevation: 2, borderRadius: 12 },
  salaryText: { fontSize: 32, fontWeight: 'bold', color: '#FF6B00' },
  listItem: { borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  modalContent: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 12, maxHeight: '80%' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' }
});

export default AdminDashboardScreen;