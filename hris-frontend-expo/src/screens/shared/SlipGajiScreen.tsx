import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert, Linking, Platform } from 'react-native';
import { Appbar, Button, Card, Divider, Text, ActivityIndicator } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import api from '../../api/axiosConfig';
import { useAuth } from '../../context/AuthContext';
import { API_URL } from '@env';

const SlipGajiScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [slipData, setSlipData] = useState<any>(null);

  const fetchSlipData = async () => {
    setLoading(true);
    try {
      const response = await api.get('/payroll/my-status');
      if (response.data.success) {
        setSlipData(response.data.data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(React.useCallback(() => { fetchSlipData(); }, []));

  const handleDownload = async () => {
    if (!slipData?.is_final) {
        Alert.alert('Belum Tersedia', 'Slip gaji belum difinalisasi oleh Admin.');
        return;
    }
    try {
        const token = await AsyncStorage.getItem('userToken');
        const baseUrl = API_URL || 'http://localhost:5000/api';
        const url = `${baseUrl}/payroll/download-slip?token=${token}`;
        if (Platform.OS === 'web') window.open(url, '_blank');
        else Linking.openURL(url);
    } catch (e) { Alert.alert('Error', 'Gagal memproses.'); }
  };
  
  const formatRupiah = (val: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(val || 0);

  return (
    <View style={{flex: 1, backgroundColor: '#f5f5f5'}}>
      <ScrollView contentContainerStyle={{padding: 15}}>
        {loading ? (
            <ActivityIndicator size="large" style={{marginTop: 50}} color="#FF6B00" />
        ) : slipData ? (
            <Card style={styles.card}>
                <Card.Content>
                    <View style={styles.headerRow}>
                        <MaterialCommunityIcons name="file-pdf-box" size={40} color="#FF6B00" />
                        <View style={{marginLeft: 15}}>
                            <Text style={styles.title}>Slip Gaji Periode Ini</Text>
                            <Text style={styles.subtitle}>{new Date().getMonth() + 1}/{new Date().getFullYear()}</Text>
                        </View>
                    </View>
                    <Divider style={styles.divider} />
                    <View style={styles.infoRow}>
                        <Text style={styles.label}>Nama</Text>
                        <Text style={styles.value}>{user?.nama_lengkap}</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.label}>Gaji Bersih (THP)</Text>
                        <Text style={styles.thp}>{formatRupiah(slipData.thp)}</Text>
                    </View>
                    <View style={[styles.statusBadge, {backgroundColor: slipData.is_final ? '#4CAF50' : '#9E9E9E'}]}>
                        <Text style={styles.statusText}>{slipData.is_final ? 'SIAP DIUNDUH' : 'MENUNGGU FINALISASI'}</Text>
                    </View>
                    
                    <Button 
                        mode="contained" 
                        onPress={handleDownload} 
                        disabled={!slipData.is_final}
                        icon="download"
                        style={styles.btn}
                        buttonColor="#FF6B00"
                    >
                        Download PDF
                    </Button>
                </Card.Content>
            </Card>
        ) : (
            <Text style={{textAlign: 'center', marginTop: 50}}>Data tidak ditemukan.</Text>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
    card: { borderRadius: 10, elevation: 4 },
    headerRow: { flexDirection: 'row', alignItems: 'center' },
    title: { fontSize: 18, fontWeight: 'bold' },
    subtitle: { color: 'gray' },
    divider: { marginVertical: 15 },
    infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
    label: { color: 'gray' },
    value: { fontWeight: 'bold' },
    thp: { fontSize: 20, fontWeight: 'bold', color: '#2E7D32' },
    statusBadge: { padding: 8, borderRadius: 5, marginTop: 10, alignItems: 'center' },
    statusText: { color: 'white', fontWeight: 'bold', fontSize: 12 },
    btn: { marginTop: 20 }
});

export default SlipGajiScreen;