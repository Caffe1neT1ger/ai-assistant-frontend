import { create } from 'zustand';
import { message } from 'antd';
import { api } from '@/api/client';

export interface User {
  id: string;
  email: string;
  name?: string;
  role: string;
  mfaEnabled: boolean;
}

const API_BASE = () => import.meta.env.VITE_API_URL || '';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ mfaRequired: boolean }>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  refreshSession: () => Promise<boolean>;
  updateProfile: (patch: { name?: string | null }) => Promise<void>;
  setAuthenticatedUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const { data } = await api.post<{ expires_in: number; mfa_required?: boolean }>(
        '/api/v1/auth/login',
        { email, password }
      );
      const mfaRequired = !!data.mfa_required;
      if (mfaRequired) {
        set({ isAuthenticated: false, isLoading: false, user: null });
        return { mfaRequired: true };
      }
      // MFA не требуется — access-token уже в cookie, можно подтянуть профиль.
      let user: User | null = null;
      try {
        const me = await api.get<{
          id: string;
          email: string;
          name?: string;
          role?: string;
          mfa_enabled?: boolean;
        }>('/api/v1/users/me');
        user = {
          id: me.data.id,
          email: me.data.email,
          name: me.data.name,
          role: me.data.role || 'user',
          mfaEnabled: me.data.mfa_enabled ?? false,
        };
      } catch {
        user = { id: '', email, role: 'user', mfaEnabled: false };
      }
      set({ user, isAuthenticated: true, isLoading: false });
      return { mfaRequired: false };
    } catch (e) {
      set({ isLoading: false });
      throw e;
    }
  },

  register: async (email, password, name) => {
    set({ isLoading: true });
    try {
      await api.post('/api/v1/auth/register', { email, password, name });
      // Дальнейшие шаги (login + MFA‑мастер) выполняются на страницах.
    } finally {
      set({ isLoading: false });
    }
  },

  logout: async () => {
    set({ user: null, isAuthenticated: false });
    try {
      await api.post('/api/v1/auth/logout');
      message.success('Вы вышли из аккаунта.');
    } catch {
      // cookie cleared on client anyway; ignore network errors
      message.error('Не удалось корректно завершить сессию, но вы уже вышли локально.');
    }
  },

  refreshSession: async () => {
    try {
      const res = await fetch(API_BASE() + '/api/v1/auth/refresh', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) return false;
      await res.json();
      return true;
    } catch {
      message.warning('Сессия истекла. Пожалуйста, войдите снова.');
      return false;
    }
  },

  checkAuth: async () => {
    set({ isLoading: true });
    try {
      // При первом заходе/F5 полагаемся на текущий access в HttpOnly cookie.
      // Если токен ещё валиден, /users/me вернёт профиль, и сессия сохранится.
      const me = await api.get<{
        id: string;
        email: string;
        name?: string;
        role?: string;
        mfa_enabled?: boolean;
      }>('/api/v1/users/me');
      set({
        user: {
          id: me.data.id,
          email: me.data.email,
          name: me.data.name,
          role: me.data.role || 'user',
          mfaEnabled: me.data.mfa_enabled ?? false,
        },
        isAuthenticated: true,
        isLoading: false,
      });
    } catch {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  updateProfile: async (patch) => {
    const { user } = get();
    if (!user) return;
    const { data } = await api.patch<{ id: string; email: string; name?: string; role?: string }>(
      '/api/v1/users/me',
      { name: patch.name ?? undefined }
    );
    set({
      user: {
        id: data.id,
        email: data.email,
        name: data.name,
        role: data.role || 'user',
        // mfaEnabled в ответе /users/me не приходит, поэтому сохраняем текущее значение.
        mfaEnabled: user.mfaEnabled,
      },
    });
  },

  setAuthenticatedUser: (user) => {
    set({
      user,
      isAuthenticated: true,
      isLoading: false,
    });
  },
}));
