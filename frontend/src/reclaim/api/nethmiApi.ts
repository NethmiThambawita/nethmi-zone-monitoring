import axios from 'axios';

const nethmiApi = axios.create({
  baseURL: (import.meta as any).env?.VITE_NETHMI_API_URL || 'http://localhost:5100/api',
  timeout: 10000,
});

nethmiApi.interceptors.request.use((config) => {
  const isAuthEndpoint = config.url?.includes('/auth/login') || config.url?.includes('/auth/register');
  if (!isAuthEndpoint) {
    const token = localStorage.getItem('nethmi_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

nethmiApi.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('nethmi_token');
      localStorage.removeItem('nethmi_user');
    }
    return Promise.reject(err);
  }
);

export default nethmiApi;
