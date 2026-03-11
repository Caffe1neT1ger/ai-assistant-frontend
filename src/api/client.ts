import axios, { type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/stores/auth.store';

const API_BASE = import.meta.env.VITE_API_URL || '';

declare module 'axios' {
  interface InternalAxiosRequestConfig {
    _retry?: boolean;
  }
}

/** Access token только в HttpOnly cookie; заголовок Authorization не ставим. */
export const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const originalRequest = err.config as InternalAxiosRequestConfig;
    if (err.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshed = await useAuthStore.getState().refreshSession();
      if (refreshed) {
        return api.request(originalRequest);
      }
      useAuthStore.setState({ user: null, isAuthenticated: false });
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);
