import axios from 'axios';
import { demoAdapter, IS_DEMO_MODE } from './demoMode';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('versepay_token') || localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (IS_DEMO_MODE) {
    config.adapter = demoAdapter;
  }
  return config;
});

export default api;
