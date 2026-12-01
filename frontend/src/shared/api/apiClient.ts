import axios from 'axios';
import { setSessionNotice } from './sessionNotice.ts';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const AUTH_UNAUTHORIZED_EVENT = 'brotar:unauthorized';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000,
});

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('brotar_access_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (typeof FormData !== 'undefined' && config.data instanceof FormData && config.headers) {
      // Browser must set multipart boundary; drop JSON default.
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const hadSession = Boolean(localStorage.getItem('brotar_access_token'));
      const message = (error.response?.data as { message?: unknown } | undefined)?.message;
      if (hadSession && typeof message === 'string' && /sesi[oó]n/i.test(message)) {
        // Explica en el login por que se cerro (otro navegador, inactividad...).
        setSessionNotice(message);
      }
      localStorage.removeItem('brotar_access_token');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
      }
    }
    return Promise.reject(error);
  },
);
