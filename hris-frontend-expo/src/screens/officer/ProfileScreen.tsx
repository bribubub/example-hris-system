import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native'; 
import {
  Text,
  Avatar,
  Card,
  List,
  Button,
  useTheme,
  ActivityIndicator
} from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native'; 
import api from '../../api/axiosConfig'; 
import { useAuth } from '../../context/AuthContext'; 

const hitungMasaKerja = (tanggalMasuk: string): string => {
  if (!tanggalMasuk) return 'N/A';
  const tglMasukDate = new Date(tanggalMasuk);
  const hariIni = new Date();
  let tahun = hariIni.getFullYear() - tglMasukDate.getFullYear();
  let bulan = hariIni.getMonth() - tglMasukDate.getMonth();
  let hari = hariIni.getDate() - tglMasukDate.getDate();
  if (hari < 0) {
    bulan -= 1;
    hari += new Date(hariIni.getFullYear(), hariIni.getMonth(), 0).getDate();
  }
  if (bulan < 0) {
    tahun -= 1;
    bulan += 12;
  }
  return `${tahun} Tahun, ${bulan} Bulan, ${hari} Hari`;
};

const formatDate = (dateString: string) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('id-ID', {
    day: '2-digit', month: 'long', year: 'numeric'
  });
};

const ProfileScreen = () => {
  const { user, logout } = useAuth();
  const theme = useTheme(); 
  
  const [profileData, setProfileData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/auth/me');
      if (response.data.success) {
        setProfileData(response.data.user);
      } else {
        setError('Gagal memuat data profil.');
      }
    } catch (err: any) {
      console.error("Gagal refresh profil", err);
      setError(err.message || 'Terjadi kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      fetchProfile();
    }, [fetchProfile])
  );

  const handleLogout = () => {
    logout(); 
  };

  if (loading && !profileData) {
    return (
      <View style={styles.centerContent}>
        <ActivityIndicator size="large" color="#FF6B00" />
        <Text style={{marginTop: 10}}>Memuat data...</Text>
      </View>
    );
  }

  const displayData = profileData || user; 

  return (
    <View style={styles.flex1}>
      <ScrollView style={styles.scrollContainer}>
        {/* Header Profile */}
        <View style={styles.header}>
          <Card style={styles.headerCard}>
            <Card.Content style={styles.profileHeader}>
              <Avatar.Image 
                size={80} 
                source={{ uri: `https://ui-avatars.com/api/?name=${displayData?.nama_lengkap}&background=random` }}
              />
              <View style={styles.profileHeaderText}>
                <Text style={styles.nama}>{displayData?.nama_lengkap || 'Nama N/A'}</Text>
                <Text style={styles.jabatan}>{displayData?.jabatan || '-'}</Text>
                <Text style={styles.nik}>NIK: {displayData?.nik || '-'}</Text>
              </View>
            </Card.Content>
          </Card>
        </View>

        {/* 1. DATA KARYAWAN (Detail) */}
        <Card style={styles.card}>
          <Card.Title title="Data Karyawan" titleStyle={styles.cardTitle} />
          <Card.Content>
            <List.Item title="Departemen" description={displayData?.department_name || 'N/A'} left={() => <List.Icon icon="domain" />} />
            <List.Item title="Atasan" description={displayData?.atasan_name || 'N/A'} left={() => <List.Icon icon="account-supervisor" />} />
            <List.Item title="Status Karyawan" description={displayData?.status_karyawan} left={() => <List.Icon icon="briefcase-check" />} />
            <List.Item title="Tanggal Masuk" description={formatDate(displayData?.tanggal_masuk_kerja)} left={() => <List.Icon icon="calendar-import" />} />
            {displayData?.akhir_kontrak && (
                <List.Item title="Akhir Kontrak" description={formatDate(displayData?.akhir_kontrak)} left={() => <List.Icon icon="calendar-clock" />} />
            )}
            <List.Item title="Masa Kerja" description={hitungMasaKerja(displayData?.tanggal_masuk_kerja)} left={() => <List.Icon icon="timelapse" />} />
            <List.Item title="Sisa Cuti" description={`${displayData?.sisa_cuti ?? 0} Hari`} left={() => <List.Icon icon="beach" />} />
          </Card.Content>
        </Card>

        {/* 2. DATA PRIBADI (Lengkap) */}
        <Card style={styles.card}>
          <Card.Title title="Data Pribadi" titleStyle={styles.cardTitle} />
          <Card.Content>
            <List.Item title="Tempat, Tgl Lahir" description={`${displayData?.tempat_lahir || '-'}, ${formatDate(displayData?.tanggal_lahir)}`} left={() => <List.Icon icon="cake-variant" />} />
            <List.Item title="Jenis Kelamin" description={displayData?.jenis_kelamin || '-'} left={() => <List.Icon icon="gender-male-female" />} />
            <List.Item title="Status Pernikahan" description={displayData?.status_pernikahan || '-'} left={() => <List.Icon icon="ring" />} />
            <List.Item title="Agama" description={displayData?.agama || '-'} left={() => <List.Icon icon="moon-waning-crescent" />} />
            <List.Item title="Pendidikan" description={displayData?.pendidikan || '-'} left={() => <List.Icon icon="school" />} />
            <List.Item title="Asal Sekolah/Kampus" description={displayData?.asal_sekolah || '-'} left={() => <List.Icon icon="town-hall" />} />
          </Card.Content>
        </Card>

        {/* 3. KONTAK & ALAMAT (Lengkap) */}
        <Card style={styles.card}>
          <Card.Title title="Kontak & Alamat" titleStyle={styles.cardTitle} />
          <Card.Content>
            <List.Item title="Email" description={displayData?.email} left={() => <List.Icon icon="email" />} />
            <List.Item title="No. Telepon" description={displayData?.no_telp || '-'} left={() => <List.Icon icon="phone" />} />
            <List.Item title="Kontak Darurat" description={displayData?.no_telp_darurat || '-'} left={() => <List.Icon icon="phone-alert" />} />
            <List.Item title="No. KTP" description={displayData?.no_ktp || '-'} left={() => <List.Icon icon="card-account-details" />} />
            <List.Item title="Alamat KTP" description={displayData?.alamat_ktp || '-'} left={() => <List.Icon icon="home-map-marker" />} titleNumberOfLines={3} />
            <List.Item title="Alamat Domisili" description={displayData?.alamat_domisi || '-'} left={() => <List.Icon icon="map-marker" />} titleNumberOfLines={3} />
          </Card.Content>
        </Card>

        {/* 4. INFORMASI KEUANGAN (Bank & Gaji) */}
        <Card style={styles.card}>
          <Card.Title title="Informasi Keuangan" titleStyle={styles.cardTitle} />
          <Card.Content>
            <List.Item title="Nama Bank" description={displayData?.nama_bank || '-'} left={() => <List.Icon icon="bank" />} />
            <List.Item title="No. Rekening" description={displayData?.no_rekening || '-'} left={() => <List.Icon icon="credit-card" />} />
            <List.Item title="Gaji Pokok" description={new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(displayData?.gaji_pokok || 0)} left={() => <List.Icon icon="cash" />} />
            <List.Item title="Status JP" description={displayData?.status_jp || 'Tidak'} left={() => <List.Icon icon="shield-check" />} />
          </Card.Content>
        </Card>

        {/* Tombol Logout */}
        <View style={styles.buttonSection}>
          <Button icon="logout" mode="contained" onPress={handleLogout} buttonColor="#D32F2F" style={styles.logoutBtn}>
            Logout
          </Button>
        </View>
        <View style={{height: 40}} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollContainer: { flex: 1 },
  centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { padding: 16, backgroundColor: '#FF6B00', paddingBottom: 40 },
  headerCard: { borderRadius: 12, elevation: 4 },
  profileHeader: { flexDirection: 'row', alignItems: 'center', padding: 10 },
  profileHeaderText: { marginLeft: 16, flex: 1 },
  nama: { fontSize: 20, fontWeight: 'bold' },
  jabatan: { fontSize: 14, color: 'gray' },
  nik: { fontSize: 12, color: 'gray', marginTop: 2 },
  card: { marginHorizontal: 16, marginTop: -20, marginBottom: 30, borderRadius: 12, elevation: 2, backgroundColor: '#FFF' },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#FF6B00' },
  buttonSection: { paddingHorizontal: 16, marginTop: 10 },
  logoutBtn: { borderRadius: 8 },
});

export default ProfileScreen;