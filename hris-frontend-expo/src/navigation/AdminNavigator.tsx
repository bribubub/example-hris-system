import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import InputDataScreen from '../screens/admin/InputDataScreen';
import PayrollScreen from '../screens/admin/PayrollScreen';
import LaporanScreen from '../screens/admin/LaporanScreen';
import AdminApprovalScreen from '../screens/admin/AdminApprovalScreen';
import { CustomDrawerContent } from './CustomDrawerContent';

const Drawer = createDrawerNavigator();

const AdminNavigator = () => {
  return (
    <Drawer.Navigator 
      drawerContent={props => <CustomDrawerContent {...props} />}
      screenOptions={{ 
        headerShown: true, 
        headerStyle: { backgroundColor: '#FF6B00'}, 
        headerTintColor: '#fff',
        drawerActiveBackgroundColor: '#FF6B00',
        drawerActiveTintColor: '#fff'
      }}
    >
      <Drawer.Screen name="Dashboard" component={AdminDashboardScreen} />
      <Drawer.Screen name="Data Karyawan" component={InputDataScreen} />
      <Drawer.Screen name="Pembayaran Gaji" component={PayrollScreen} />
      <Drawer.Screen name="Laporan" component={LaporanScreen} />
      <Drawer.Screen name="Persetujuan" component={AdminApprovalScreen} />
    </Drawer.Navigator>
  );
};

export default AdminNavigator;
