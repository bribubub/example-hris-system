import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import DashboardScreen from '../screens/officer/DashboardScreen';
import AttendanceScreen from '../screens/officer/AttendanceScreen';
import PengajuanScreen from '../screens/officer/PengajuanScreen';
import ProfileScreen from '../screens/officer/ProfileScreen';
import SlipGajiScreen from '../screens/shared/SlipGajiScreen';
import { CustomDrawerContent } from './CustomDrawerContent';

const Drawer = createDrawerNavigator();

const OfficerNavigator = () => {
  return (
    <Drawer.Navigator 
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{ 
        headerShown: true,
        headerStyle: { backgroundColor: '#FF6B00' },
        headerTintColor: '#fff',
        drawerActiveBackgroundColor: '#FFF3E0',
        drawerActiveTintColor: '#FF6B00',
        drawerLabelStyle: { fontWeight: 'bold' }
      }}
    >
      <Drawer.Screen name="Dashboard" component={DashboardScreen} />
      <Drawer.Screen name="Absensi" component={AttendanceScreen} />
      <Drawer.Screen name="Pengajuan" component={PengajuanScreen} />
      <Drawer.Screen name="Slip Gaji" component={SlipGajiScreen} />
      <Drawer.Screen name="Profil" component={ProfileScreen} />
    </Drawer.Navigator>
  );
};

export default OfficerNavigator;