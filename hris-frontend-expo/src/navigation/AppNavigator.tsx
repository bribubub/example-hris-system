import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext'; 

import LoginScreen from '../screens/auth/LoginScreen'; 
import OfficerNavigator from './OfficerNavigator'; 
import AdminNavigator from './AdminNavigator';
import ManagerNavigator from './ManagerNavigator';
import DirekturNavigator from './DirekturNavigator';
import SlipGajiScreen from '../screens/shared/SlipGajiScreen'; 

const Stack = createNativeStackNavigator();

const SplashScreen = () => (
  <View style={styles.container}><ActivityIndicator size="large" color="#FF6B00" /></View>
);

const AppNavigator = () => {
  const { token, isLoading, user, logout } = useAuth(); 

  // Validasi Role
  const isValidRole = user && ['Officer', 'Manager', 'Direktur', 'Admin'].includes(user.role);

  useEffect(() => {
      // Jika token ada tapi role tidak valid, logout paksa untuk membersihkan cache busuk
      if (!isLoading && token && user && !isValidRole) {
          console.warn("[NAV] Invalid role detected in cache. Logging out.");
          logout();
      }
  }, [isLoading, token, user, isValidRole]);

  if (isLoading) {
    return <SplashScreen />;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {token && isValidRole ? (
        <>
          {user.role === 'Officer' && <Stack.Screen name="AppStack" component={OfficerNavigator} />}
          {user.role === 'Manager' && <Stack.Screen name="AppStack" component={ManagerNavigator} />}
          {user.role === 'Direktur' && <Stack.Screen name="AppStack" component={DirekturNavigator} />}
          {user.role === 'Admin' && <Stack.Screen name="AppStack" component={AdminNavigator} />}
          
          <Stack.Screen name="SlipGaji" component={SlipGajiScreen} />
        </>
      ) : (
        <Stack.Screen name="Login" component={LoginScreen} />
      )}
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
});

export default AppNavigator;