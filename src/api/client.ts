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
    const url = originalRequest?.url || '';

    // Для MFA‑операций не пытаемся рефрешить сессию и не редиректим,
    // чтобы оставаться на соответствующей форме.
    if (
      url.includes('/api/v1/auth/mfa/verify') ||
      url.includes('/api/v1/auth/mfa/enable') ||
      url.includes('/api/v1/auth/mfa/setup')
    ) {
      return Promise.reject(err);
    }

    if (err.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshed = await useAuthStore.getState().refreshSession();
      if (refreshed) {
        return api.request(originalRequest);
      }
      // Считаем пользователя разлогиненным, но не делаем прямой редирект.
      // Перенаправление выполняется через ProtectedRoute после checkAuth().
      useAuthStore.setState({ user: null, isAuthenticated: false });
    }
    return Promise.reject(err);
  }
);
