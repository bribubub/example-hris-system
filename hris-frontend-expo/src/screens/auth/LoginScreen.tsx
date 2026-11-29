import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions // <-- Impor ini
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, TextInput, Card } from 'react-native-paper'; // <-- Impor Card
import { useAuth } from '../../context/AuthContext';

// Path logo
const logo = require('../../../assets/logo.png'); 

// --- FUNGSI BARU UNTUK FORMAT WAKTU ---
// Fungsi helper untuk menambahkan '0' di depan angka < 10
const formatWaktu = (val: number): string => {
  return val < 10 ? `0${val}` : `${val}`;
};

const LoginScreen = () => {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  
  // --- STATE BARU UNTUK JAM ---
  const [currentTime, setCurrentTime] = useState<string>('--:--:--');

  const { login } = useAuth(); 
  const { width } = useWindowDimensions(); // <-- Dapatkan lebar layar
  const isDesktop = width > 768; // <-- Definisikan breakpoint desktop

  // --- EFEK BARU UNTUK JAM REAL-TIME ---
  useEffect(() => {
    const timerID = setInterval(() => {
      const d = new Date();
      const jam = formatWaktu(d.getHours());
      const menit = formatWaktu(d.getMinutes());
      const detik = formatWaktu(d.getSeconds());
      
      setCurrentTime(`${jam}:${menit}:${detik}`);
    }, 1000);

    return () => {
      clearInterval(timerID);
    };
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Email dan password tidak boleh kosong');
      return;
    }
    setIsLoading(true);
    const result = await login(email, password);
    setIsLoading(false);
    if (!result.success) {
      Alert.alert('Login Gagal', result.message || 'Email atau password salah');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}> 
      <View style={styles.fullScreenContainer}> 
        
        <Card style={[styles.loginCard, isDesktop && styles.loginCardDesktop]}>
          <Card.Content style={styles.cardContent}>
            <Image source={logo} style={styles.logo} resizeMode="contain" />
            
            <Text style={styles.welcomeText}>
              Welcome to Navigatour Travel Service
            </Text>
            <Text style={styles.loginPrompt}>
              Please log in using the form below.
            </Text>

            <Text style={styles.clock}>{currentTime}</Text> 

            <TextInput
              label="Enter Your Email..."
              value={email}
              onChangeText={setEmail}
              mode="flat"
              style={styles.input}
              underlineColor="transparent"
              activeUnderlineColor="#FF6B00"
              keyboardType="email-address"
              autoCapitalize="none"
              theme={{ colors: { 
                placeholder: '#666', 
                text: '#333', 
                primary: '#FF6B00', 
                background: '#F5F5F5' // Abu muda agar beda dengan card putih
              }}}
            />
            
            <TextInput
              label="Enter Your Password..."
              value={password}
              onChangeText={setPassword}
              mode="flat"
              style={styles.input}
              underlineColor="transparent"
              activeUnderlineColor="#FF6B00"
              secureTextEntry={!showPassword}
              right={
                <TextInput.Icon 
                  icon={showPassword ? "eye-off" : "eye"} 
                  onPress={() => setShowPassword(!showPassword)}
                  color="#666"
                />
              }
              theme={{ colors: { 
                placeholder: '#666', 
                text: '#333', 
                primary: '#FF6B00', 
                background: '#F5F5F5' 
              }}}
            />

            <Button 
              mode="contained" 
              onPress={handleLogin}
              disabled={isLoading}
              loading={isLoading}
              style={styles.button}
              labelStyle={styles.buttonText}
              theme={{ colors: { primary: '#FF6B00' } }} // Tombol oranye
            >
              {!isLoading && "Login"}
            </Button>
          </Card.Content>
        </Card>
      </View>
    </SafeAreaView>
  );
};

// StyleSheet
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FF6B00', // Background luar tetap oranye
  },
  fullScreenContainer: { 
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginCard: { 
    width: '90%', 
    borderRadius: 15,
    backgroundColor: '#FFFFFF', // Card Putih Solid
    paddingVertical: 20, 
    elevation: 5, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  loginCardDesktop: { 
    maxWidth: 450, 
    paddingVertical: 30,
  },
  cardContent: {
    paddingHorizontal: 20, 
    alignItems: 'center', 
  },
  logo: {
    width: 400, 
    height: 200,
    marginBottom: 20,
    marginTop: 0, 
  },
  welcomeText: {
    fontSize: 20, 
    color: '#333', // Teks Gelap
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5,
  },
  loginPrompt: {
    fontSize: 14,
    color: '#666', // Abu Gelap
    textAlign: 'center',
    marginBottom: 20,
  },
  clock: {
    fontSize: 40, 
    color: '#FF6B00', // Jam Oranye agar senada dengan logo
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    width: '100%',
    height: 50,
    borderRadius: 10,
    marginBottom: 15,
    paddingHorizontal: 10,
  },
  button: {
    width: '100%',
    height: 50,
    justifyContent: 'center',
    borderRadius: 10,
    marginTop: 20,
    // backgroundColor dihandle theme primary
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF', // Teks tombol putih
  },
});

export default LoginScreen;