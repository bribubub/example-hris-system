import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, useWindowDimensions, TouchableOpacity } from 'react-native';
import { Appbar, ActivityIndicator, Card, Text, Avatar, List, Button, Divider, useTheme } from 'react-native-paper';
import { useRoute, useNavigation } from '@react-navigation/native';
import api from '../../api/axiosConfig';

// Helper format
const formatRupiah = (angka: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(angka);
const formatDate = (dateString: string) => dateString ? new Date(dateString).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-';

// --- KOMPONEN KARTU ---
const InfoCard = ({ user }: { user: any }) => (
  <Card style={styles.card}>
    <Card.Title title="Informasi Utama" left={(props) => <Avatar.Icon {...props} icon="account" />} />
    <Card.Content>
      <View style={styles.row}>
        <View style={{alignItems: 'center', marginRight: 20}}>
          <Avatar.Image size={80} source={{ uri: `https://picsum.photos/seed/${user.nik}/200` }} />
        </View>
        <View style={{flex: 1}}>
          <Text variant="titleLarge" style={{fontWeight: 'bold'}}>{user.nama_lengkap}</Text>
          <Text variant="bodyMedium" style={{color: 'gray'}}>{user.jabatan}</Text>
          <Text variant="bodySmall">NIK: {user.nik}</Text>
          <ChipRole role={user.role_name} />
        </View>
      </View>
    </Card.Content>
  </Card>
);

const WorkCard = ({ user }: { user: any }) => (
  <Card style={styles.card}>
    <Card.Title title="Pekerjaan & Keuangan" left={(props) => <Avatar.Icon {...props} icon="briefcase" />} />
    <Card.Content>
      <List.Item title="Departemen" description={user.department_name || '-'} left={props => <List.Icon {...props} icon="domain" />} />
      <List.Item title="Atasan" description={user.atasan_name || '-'} left={props => <List.Icon {...props} icon="account-supervisor" />} />
      <List.Item title="Status Karyawan" description={user.status_karyawan} left={props => <List.Icon {...props} icon="id-card" />} />
      <List.Item title="Status Pensiun (JP)" description={user.status_jp || 'Tidak'} left={props => <List.Icon {...props} icon="account-cash" />} />
      <List.Item title="Tanggal Masuk" description={formatDate(user.tanggal_masuk_kerja)} left={props => <List.Icon {...props} icon="calendar-import" />} />
      {user.akhir_kontrak && <List.Item title="Akhir Kontrak" description={formatDate(user.akhir_kontrak)} left={props => <List.Icon {...props} icon="calendar-clock" />} />}
      <Divider style={{marginVertical: 10}} />
      <List.Item title="Gaji Pokok" description={formatRupiah(user.gaji_pokok)} left={props => <List.Icon {...props} icon="cash" />} />
      <List.Item title="Sisa Cuti" description={`${user.sisa_cuti} Hari`} left={props => <List.Icon {...props} icon="beach" />} />
    </Card.Content>
  </Card>
);

const PersonalCard = ({ user }: { user: any }) => (
  <Card style={styles.card}>
    <Card.Title title="Data Pribadi" left={(props) => <Avatar.Icon {...props} icon="account-details" />} />
    <Card.Content>
      <List.Item title="TTL" description={`${user.tempat_lahir || '-'}, ${formatDate(user.tanggal_lahir)}`} />
      <List.Item title="Jenis Kelamin" description={user.jenis_kelamin} />
      <List.Item title="Status Pernikahan" description={user.status_pernikahan} />
      <List.Item title="Agama" description={user.agama || '-'} />
      <List.Item title="Pendidikan" description={user.pendidikan || '-'} />
      <List.Item title="Asal Sekolah" description={user.asal_sekolah || '-'} />
    </Card.Content>
  </Card>
);

const ContactCard = ({ user }: { user: any }) => (
  <Card style={styles.card}>
    <Card.Title title="Kontak & Alamat" left={(props) => <Avatar.Icon {...props} icon="contacts" />} />
    <Card.Content>
      <List.Item title="Email" description={user.email} left={props => <List.Icon {...props} icon="email" />} />
      <List.Item title="No. Telepon" description={user.no_telp} left={props => <List.Icon {...props} icon="phone" />} />
      <List.Item title="No. Darurat" description={user.no_telp_darurat || '-'} left={props => <List.Icon {...props} icon="phone-alert" />} />
      <List.Item title="No. KTP" description={user.no_ktp} left={props => <List.Icon {...props} icon="card-account-details" />} />
      <List.Item title="Alamat KTP" description={user.alamat_ktp} descriptionNumberOfLines={3} left={props => <List.Icon {...props} icon="home-map-marker" />} />
      <List.Item title="Alamat Domisili" description={user.alamat_domisi} descriptionNumberOfLines={3} left={props => <List.Icon {...props} icon="map-marker" />} />
      <Divider style={{marginVertical: 10}} />
      <List.Item title="Nama Bank" description={user.nama_bank || '-'} left={props => <List.Icon {...props} icon="bank" />} />
      <List.Item title="No. Rekening" description={user.no_rekening || '-'} left={props => <List.Icon {...props} icon="credit-card" />} />
    </Card.Content>
  </Card>
);

const ChipRole = ({ role }: { role: string }) => {
  let color = '#757575';
  if (role === 'Admin') color = '#D32F2F';
  if (role === 'Direktur') color = '#7B1FA2';
  if (role === 'Manager') color = '#1976D2';
  if (role === 'Officer') color = '#388E3C';
  
  return (
    <View style={[styles.chip, { backgroundColor: color }]}>
      <Text style={{color: '#FFF', fontSize: 12, fontWeight: 'bold'}}>{role}</Text>
    </View>
  );
};

// --- SCREEN UTAMA ---
const UserDetailScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { userId } = route.params;
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const isDesktop = width > 768;

  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('info'); 

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await api.get(`/users/${userId}`);
        if (response.data.success) {
          setUser(response.data.data);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [userId]);

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" /></View>;
  if (!user) return <View style={styles.center}><Text>User tidak ditemukan.</Text></View>;

  // Render Desktop (Tabbed)
  const renderDesktop = () => (
    <View style={styles.desktopContainer}>
      <View style={styles.sidebarTab}>
        <TabButton title="Info Utama" active={activeTab==='info'} onPress={()=>setActiveTab('info')} icon="account" />
        <TabButton title="Pekerjaan" active={activeTab==='work'} onPress={()=>setActiveTab('work')} icon="briefcase" />
        <TabButton title="Pribadi" active={activeTab==='personal'} onPress={()=>setActiveTab('personal')} icon="account-details" />
        <TabButton title="Kontak" active={activeTab==='contact'} onPress={()=>setActiveTab('contact')} icon="contacts" />
      </View>
      <ScrollView style={styles.contentTab}>
        {activeTab === 'info' && <InfoCard user={user} />}
        {activeTab === 'work' && <WorkCard user={user} />}
        {activeTab === 'personal' && <PersonalCard user={user} />}
        {activeTab === 'contact' && <ContactCard user={user} />}
      </ScrollView>
    </View>
  );

  // Render Mobile (Scroll)
  const renderMobile = () => (
    <ScrollView style={styles.mobileContainer} contentContainerStyle={{paddingBottom: 20}}>
      <InfoCard user={user} />
      <WorkCard user={user} />
      <PersonalCard user={user} />
      <ContactCard user={user} />
    </ScrollView>
  );

  return (
    <View style={styles.flex1}>
      <Appbar.Header style={{ backgroundColor: '#FF6B00' }}>
        <Appbar.BackAction onPress={() => navigation.goBack()} color="#FFF" />
        <Appbar.Content title="Detail Karyawan" color="#FFF" />
      </Appbar.Header>
      
      {isDesktop ? renderDesktop() : renderMobile()}
    </View>
  );
};

// Helper Component Tab Button
const TabButton = ({ title, active, onPress, icon }: any) => (
  <TouchableOpacity 
    onPress={onPress} 
    style={[styles.tabBtn, active && styles.tabBtnActive]}
  >
    <Avatar.Icon size={30} icon={icon} style={{backgroundColor: 'transparent'}} color={active ? '#FF6B00' : '#666'} />
    <Text style={[styles.tabBtnText, active && styles.tabBtnTextActive]}>{title}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  flex1: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: { marginBottom: 16, backgroundColor: '#FFF', marginHorizontal: 4 },
  row: { flexDirection: 'row', alignItems: 'center' },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12, alignSelf: 'flex-start', marginTop: 5 },
  
  // Desktop Layout
  desktopContainer: { flex: 1, flexDirection: 'row', padding: 20, maxWidth: 1200, alignSelf: 'center', width: '100%' },
  sidebarTab: { width: 250, paddingRight: 20 },
  contentTab: { flex: 1 },
  
  // Mobile Layout
  mobileContainer: { padding: 10 },

  // Tab Button Styles
  tabBtn: { 
    flexDirection: 'row', alignItems: 'center', 
    padding: 15, borderRadius: 8, marginBottom: 10,
    backgroundColor: '#FFF' 
  },
  tabBtnActive: { backgroundColor: '#FFF3E0', borderLeftWidth: 4, borderLeftColor: '#FF6B00' },
  tabBtnText: { marginLeft: 10, fontSize: 16, color: '#666' },
  tabBtnTextActive: { color: '#FF6B00', fontWeight: 'bold' },
});

export default UserDetailScreen;
