import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Impor menu tab bawah Admin
import AdminNavigator from './AdminNavigator';
// Impor layar-layar baru (yang akan kita buat)
import AddUserScreen from '../screens/admin/AddUserScreen';
// import EditUserScreen from '../screens/admin/EditUserScreen';

const Stack = createNativeStackNavigator();

// Ini adalah Navigator UTAMA untuk semua alur Admin
const AdminStackNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false // Kita sembunyikan header default stack
      }}
    >
      {/* Layar utamanya adalah menu 5 tab */}
      <Stack.Screen 
        name="AdminRoot" 
        component={AdminNavigator} 
      />
      
      {/* Layar-layar yang bisa diakses dari menu tab */}
      <Stack.Screen 
        name="AddUser" 
        component={AddUserScreen} 
        options={{ 
          headerShown: true, // Kita tampilkan header di halaman ini
          title: 'Tambah Karyawan Baru' 
        }} 
      />
      {/* <Stack.Screen 
        name="EditUser" 
        component={EditUserScreen}
        options={{ 
          headerShown: true,
          title: 'Edit Karyawan' 
        }} 
      /> 
      */}
    </Stack.Navigator>
  );
};

export default AdminStackNavigator;