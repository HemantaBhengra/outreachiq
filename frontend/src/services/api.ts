import axios from 'axios';

const RAW_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
const API_BASE_URL = RAW_API_BASE_URL.trim().replace(/\/+$/, '');

const SESSION_KEY = 'outreachiq_preview_session';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { token?: string };
      if (parsed.token) {
        config.headers.Authorization = `Bearer ${parsed.token}`;
      }
    }
  } catch {
    // Ignore malformed session data
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error?.response && error?.message === 'Network Error') {
      return Promise.reject(
        new Error(
          `Network Error: cannot reach API at ${API_BASE_URL}. Verify VITE_API_BASE_URL on Netlify and CORS_ORIGINS on Railway.`
        )
      );
    }
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'An unexpected network error occurred.';
    return Promise.reject(new Error(message));
  }
);
