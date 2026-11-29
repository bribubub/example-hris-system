import axios from 'axios';
import { API_URL } from '@env';

// Ambil base URL dari .env.
// Sediakan fallback ke localhost untuk keamanan, meskipun .env harusnya menyediakan URL yang benar.
const baseURL = API_URL || 'http://localhost:5000/api';

console.log('API Base URL:', baseURL); // Debugging URL

const api = axios.create({
  baseURL: baseURL,
  timeout: 10000, // Timeout 10 detik
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true', 
  },
});

export default api;