// src/components/MapView/MapViewComponent.web.tsx
import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css'; // Impor CSS standar Leaflet

// --- PERBAIKAN UNTUK IKON MARKER ---
// Leaflet terkadang bermasalah dengan bundler modern (seperti Webpack)
// dan tidak bisa menemukan path ikonnya. Kode di bawah ini memperbaikinya secara manual.
import L from 'leaflet';
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});
// --- AKHIR DARI PERBAIKAN ---

// Definisikan tipe data untuk props (harus sama dengan versi native)
interface MapViewComponentProps {
  initialRegion: { latitude: number; longitude: number; };
  userLocation?: { latitude: number; longitude: number };
  officeLocation: { latitude: number; longitude: number };
}

const MapViewComponent: React.FC<MapViewComponentProps> = ({
  initialRegion,
  userLocation,
  officeLocation,
}) => {
  // Leaflet menggunakan format [latitude, longitude]
  const userPosition: [number, number] | undefined = userLocation
    ? [userLocation.latitude, userLocation.longitude]
    : undefined;
    
  const officePosition: [number, number] = [officeLocation.latitude, officeLocation.longitude];
  
  const centerPosition: [number, number] = userPosition || officePosition;

  return (
    // MapContainer butuh style height eksplisit
    <div style={{ height: '100%', width: '100%' }}>
      <MapContainer center={centerPosition} zoom={15} style={{ height: '100%', width: '100%' }}>
        {/* TileLayer adalah penyedia gambar peta. OpenStreetMap gratis & open source */}
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        
        {/* Penanda Lokasi Kantor */}
        <Marker position={officePosition}>
          <Popup>Kantor Navigatour</Popup>
        </Marker>

        {/* Penanda Lokasi Pengguna */}
        {userPosition && (
          <Marker position={userPosition}>
            <Popup>Lokasi Anda Saat Ini</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
};

export default MapViewComponent;
