import React from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { DrawerContentScrollView, DrawerItem } from '@react-navigation/drawer';
import { Avatar, Title, Caption, Drawer, Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';

export function CustomDrawerContent(props: any) {
  const { user, logout } = useAuth();

  return (
    <View style={{ flex: 1 }}>
      <DrawerContentScrollView {...props}>
        <View style={styles.drawerContent}>
          <View style={styles.userInfoSection}>
            <View style={{ flexDirection: 'row', marginTop: 15, alignItems: 'center' }}>
              <Image 
                source={require('../../assets/images/logo.png')}
                style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: 'white' }}
                resizeMode="contain"
              />
              <View style={{ marginLeft: 15, flexDirection: 'column', flex: 1 }}>
                <Title style={styles.title} numberOfLines={1}>{user?.nama_lengkap || 'User'}</Title>
                <Caption style={styles.caption} numberOfLines={1}>{user?.role || 'Karyawan'}</Caption>
              </View>
            </View>
          </View>

          <Divider style={{marginVertical: 15}} />

          <Drawer.Section style={styles.drawerSection}>
            {props.state.routeNames.map((routeName: string, index: number) => {
              const focused = props.state.index === index;
              let iconName: any = 'circle'; // Default icon

              // Logika Switch Case yang Benar
              switch(routeName) {
                  case 'Dashboard': iconName = 'view-dashboard'; break;
                  case 'Absensi': iconName = 'fingerprint'; break;
                  case 'Pengajuan': iconName = 'file-document-edit'; break;
                  case 'Persetujuan': iconName = 'check-decagram'; break;
                  case 'Data Karyawan': iconName = 'account-group'; break; 
                  case 'Input Data': iconName = 'account-group'; break; // Fallback jika nama lama masih ada
                  case 'Pembayaran Gaji': iconName = 'cash-multiple'; break;
                  case 'Laporan': iconName = 'file-chart'; break;
                  case 'Slip Gaji': iconName = 'receipt'; break;
                  case 'Profil': iconName = 'account'; break;
                  default: iconName = 'circle-outline'; break;
              }

              return (
                <DrawerItem
                  key={routeName}
                  label={routeName}
                  icon={({ color, size }) => (
                    <MaterialCommunityIcons name={iconName} color={color} size={size} />
                  )}
                  focused={focused}
                  activeTintColor="#FF6B00"
                  inactiveTintColor="#333"
                  onPress={() => props.navigation.navigate(routeName)}
                />
              );
            })}
          </Drawer.Section>
        </View>
      </DrawerContentScrollView>
      
      <Drawer.Section style={styles.bottomDrawerSection}>
        <DrawerItem 
            icon={({color, size}) => (
                <MaterialCommunityIcons name="exit-to-app" color={color} size={size} />
            )}
            label="Sign Out"
            onPress={logout}
        />
      </Drawer.Section>
    </View>
  );
}

const styles = StyleSheet.create({
  drawerContent: { flex: 1 },
  userInfoSection: { paddingLeft: 20, paddingRight: 10 },
  title: { fontSize: 16, marginTop: 3, fontWeight: 'bold' },
  caption: { fontSize: 14, lineHeight: 14 },
  drawerSection: { marginTop: 15 },
  bottomDrawerSection: { marginBottom: 15, borderTopColor: '#f4f4f4', borderTopWidth: 1 },
});