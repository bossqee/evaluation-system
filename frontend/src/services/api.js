import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '',
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pes_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err?.response?.status;
    if (status === 401 && !window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/register')) {
      localStorage.removeItem('pes_token');
      localStorage.removeItem('pes_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export function getApiError(err, fallback = 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์') {
  const data = err?.response?.data;
  if (data?.errors && Array.isArray(data.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message).join(', ');
  }
  return data?.message || err?.message || fallback;
}

export default api;
