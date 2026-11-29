import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import React, { useState, useRef } from 'react';
import { Alert, StyleSheet, View, TouchableOpacity, Platform, Dimensions } from 'react-native';
import { ActivityIndicator, Appbar, Button, Text } from 'react-native-paper'; 
import { useFocusEffect } from '@react-navigation/native'; 
import api from '../../api/axiosConfig';
import MapViewComponent from '../../components/MapView/MapViewComponent';
import { useAuth } from '../../context/AuthContext';
import * as DocumentPicker from 'expo-document-picker';

const OFFICE_COORDINATE = {
  latitude: -6.5829743115324195,
  longitude: 106.77954988686264,
};

const RADIUS_METERS = 100;
const { width, height } = Dimensions.get('window');

const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371e3; 
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const AttendanceScreen = () => {
  const { user } = useAuth();
  const [location, setLocation] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<string>('Memuat Status...'); 
  const [permission, requestPermission] = useCameraPermissions();
  const [showCamera, setShowCamera] = useState(false);
  const [isClockInAction, setIsClockInAction] = useState(true); 
  const cameraRef = useRef<CameraView>(null);

  useFocusEffect(
    React.useCallback(() => {
      const checkStatus = async () => {
        try {
          const response = await api.get('/attendance/today-status');
          if (response.data.success) {
            setStatus(response.data.data.status);
          }
        } catch (error) { setStatus('Gagal memuat status.'); }
      };
      checkStatus();
    }, [])
  );

  const getIPLocation = async () => {
      try {
          setStatus('GPS Macet. Mencoba Lokasi IP...');
          const res = await fetch('http://ip-api.com/json');
          const data = await res.json();
          if (data.status === 'success') {
              return { coords: { latitude: data.lat, longitude: data.lon } };
          }
          return null;
      } catch (e) { return null; }
  };

  const handleAttendanceAction = async (isClockIn: boolean) => {
    setIsClockInAction(isClockIn); 
    setIsLoading(true);
    setStatus('Mencari Lokasi...');

    try {
        const { status: locStatus } = await Location.requestForegroundPermissionsAsync();
        if (locStatus !== 'granted') {
            Alert.alert('Izin Ditolak', 'Butuh izin lokasi.');
            setIsLoading(false);
            return;
        }

        const loc = await Location.getCurrentPositionAsync({ 
            accuracy: Location.Accuracy.Balanced,
            timeout: 8000 
        });
        
        setLocation(loc);
        processLocationResult(loc, isClockIn);

    } catch (e: any) {
        const ipLoc = await getIPLocation();
        if (ipLoc) {
            setLocation(ipLoc);
            processLocationResult(ipLoc, isClockIn);
        } else {
            if (Platform.OS === 'web') {
                if (window.confirm('Lokasi gagal dideteksi. Lanjut sebagai Luar Kantor?')) {
                    setLocation({ coords: { latitude: 0, longitude: 0 } });
                    openCameraFlow();
                } else { setIsLoading(false); setStatus('Gagal ambil lokasi.'); }
            } else {
                Alert.alert('Lokasi Gagal', 'Gagal mendeteksi lokasi. Lanjut sebagai Luar Kantor?', [
                    { text: 'Batal', onPress: () => { setIsLoading(false); setStatus('Gagal ambil lokasi.'); } },
                    { text: 'Lanjut', onPress: () => { setLocation({ coords: { latitude: 0, longitude: 0 } }); openCameraFlow(); }}
                ]);
            }
        }
    }
  };

  const processLocationResult = (loc: any, isClockIn: boolean) => {
    const dist = getDistance(loc.coords.latitude, loc.coords.longitude, OFFICE_COORDINATE.latitude, OFFICE_COORDINATE.longitude);
    if (dist <= RADIUS_METERS) {
        setStatus('Lokasi: Di Kantor. Memproses Absen...');
        if (isClockIn) processClockIn(loc, null, 'On-Site'); 
        else processClockOut(loc, null);
    } else {
        openCameraFlow();
    }
  };

  const openCameraFlow = async () => {
    setStatus('Membuka Kamera...');
    
    // IZIN KAMERA (Penting di Web)
    if (!permission || !permission.granted) {
        const camRes = await requestPermission();
        if (!camRes.granted) {
            if (Platform.OS === 'web') {
                alert("Wajib izinkan kamera di browser untuk selfie!");
                pickImageWeb(); // Fallback ke upload jika di-block
                return;
            }
            Alert.alert("Gagal", "Wajib izin kamera!");
            setIsLoading(false);
            return;
        }
    }
    
    setShowCamera(true);
    setIsLoading(false);
  };

  const takePicture = async () => {
    if (cameraRef.current && location) {
      try {
        const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.3 });
        if (photo?.base64) {
            setShowCamera(false); 
            setIsLoading(true); 
            const base64String = photo.base64.startsWith('data:') ? photo.base64 : `data:image/jpeg;base64,${photo.base64}`; 
            if (isClockInAction) processClockIn(location, base64String, 'Luar Kantor');
            else processClockOut(location, base64String);
        }
      } catch (error) { 
          console.error(error);
          Alert.alert('Error', 'Gagal ambil foto. Coba klik tombol MANUAL.'); 
          setIsLoading(false); 
      }
    }
  };

  const pickImageWeb = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'image/*' });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        const response = await fetch(file.uri);
        const blob = await response.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
          setIsLoading(true);
          if (isClockInAction) processClockIn(location || {coords:{latitude:0,longitude:0}}, reader.result as string, 'Luar Kantor');
          else processClockOut(location || {coords:{latitude:0,longitude:0}}, reader.result as string);
        };
        reader.readAsDataURL(blob);
      } else { setIsLoading(false); }
    } catch (error: any) { Alert.alert('Error', 'Gagal upload.'); setIsLoading(false); }
  };

  const processClockIn = async (loc: any, base64Photo: string | null, tipe: string) => {
    try {
      await api.post('/attendance/clockin', {
        latitude: loc.coords.latitude, longitude: loc.coords.longitude,
        tipe_absensi: tipe, selfie_url: base64Photo 
      });
      Alert.alert('Sukses', `Clock In Berhasil! (${tipe})`);
      setStatus(`Sudah Clock In (${tipe})`);
    } catch (error: any) { Alert.alert('Gagal', error.response?.data?.message || 'Error'); }
    setIsLoading(false);
  };

  const processClockOut = async (loc: any, base64Photo: string | null) => {
    try {
      await api.patch('/attendance/clockout', {
        latitude: loc.coords.latitude, longitude: loc.coords.longitude,
        selfie_url: base64Photo 
      });
      Alert.alert('Sukses', 'Clock Out berhasil!');
      setStatus('Sudah Clock Out');
    } catch (error: any) { Alert.alert('Gagal', error.response?.data?.message || 'Error'); }
    setIsLoading(false);
  };
  
  return (
    <View style={styles.flex1}>
      <View style={styles.container}>
        <View style={styles.mapContainer}>
          <MapViewComponent
            initialRegion={{
              latitude: location ? location.coords.latitude : OFFICE_COORDINATE.latitude,
              longitude: location ? location.coords.longitude : OFFICE_COORDINATE.longitude,
              latitudeDelta: 0.01, longitudeDelta: 0.01,
            }}
            officeLocation={OFFICE_COORDINATE}
            userLocation={location ? location.coords : undefined}
          />
        </View>
        <View style={styles.contentContainer}>
          <Text style={styles.title}>Hi, {user?.nama_lengkap}!</Text>
          <Button mode="contained" onPress={() => handleAttendanceAction(true)} loading={isLoading} disabled={isLoading} style={styles.button} buttonColor="#FF6B00">Clock In</Button>
          <Button mode="outlined" onPress={() => handleAttendanceAction(false)} loading={isLoading} disabled={isLoading} style={[styles.button, { borderColor: '#FF6B00' }]} textColor="#FF6B00">Clock Out</Button>
          <Text style={styles.statusText}>{status}</Text>
        </View>
      </View>

      {showCamera && (
        <View style={styles.cameraOverlay}>
          <CameraView style={StyleSheet.absoluteFill} facing="front" ref={cameraRef} />
          <View style={styles.cameraControls}>
            <TouchableOpacity onPress={() => setShowCamera(false)} style={styles.cancelButton}><Text style={{color: '#FFF'}}>Batal</Text></TouchableOpacity>
            <TouchableOpacity onPress={takePicture} style={styles.shutterButton} />
            <TouchableOpacity onPress={pickImageWeb} style={styles.cancelButton}><Text style={{color: '#FFF'}}>Manual</Text></TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1, position: 'relative' },
  container: { flex: 1, backgroundColor: '#fff' },
  mapContainer: { flex: 1 },
  contentContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  button: { width: '100%', padding: 8, marginBottom: 16 },
  statusText: { marginTop: 20, fontSize: 14, color: 'gray' },
  cameraOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%', backgroundColor: 'black', zIndex: 99999 },
  cameraControls: { position: 'absolute', bottom: 80, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingHorizontal: 20, zIndex: 100000 },
  shutterButton: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#fff', borderWidth: 5, borderColor: '#ccc' },
  cancelButton: { padding: 10, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 8 },
});

export default AttendanceScreen;
