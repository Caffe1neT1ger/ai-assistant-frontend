import { create } from 'zustand';
import { api } from '@/api/client';

export interface User {
  id: string;
  email: string;
  name?: string;
  role: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
  updateProfile: (patch: { name?: string | null }) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: localStorage.getItem('accessToken'),
  refreshToken: localStorage.getItem('refreshToken'),
  isAuthenticated: !!localStorage.getItem('accessToken'),
  // При наличии токена при старте считаем, что идёт инициализация auth (checkAuth)
  isLoading: !!localStorage.getItem('accessToken'),

  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const { data } = await api.post<{
        access_token: string;
        refresh_token: string;
        token_type: string;
        user?: { id: string; email: string; name?: string; role?: string };
      }>('/api/v1/auth/login', { email, password });
      const access = data.access_token;
      const refresh = data.refresh_token;
      localStorage.setItem('accessToken', access);
      localStorage.setItem('refreshToken', refresh);
      let user: User | null = null;
      // Backend сейчас отдаёт только токены, поэтому сразу после логина
      // дополнительно запрашиваем профиль, чтобы получить актуальную роль (в т.ч. admin).
      try {
        const me = await api.get<{ id: string; email: string; name?: string; role?: string }>(
          '/api/v1/users/me'
        );
        user = {
          id: me.data.id,
          email: me.data.email,
          name: me.data.name,
          role: me.data.role || 'user',
        };
      } catch {
        user = { id: '', email, role: 'user' };
      }
      set({
        accessToken: access,
        refreshToken: refresh,
        user,
        isAuthenticated: true,
        isLoading: false,
      });
    } finally {
      set({ isLoading: false });
    }
  },

  register: async (email, password, name) => {
    set({ isLoading: true });
    try {
      await api.post('/api/v1/auth/register', { email, password, name });
      await get().login(email, password);
    } finally {
      set({ isLoading: false });
    }
  },

  logout: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
    });
  },

  checkAuth: async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      set({ isAuthenticated: false, user: null });
      return;
    }
    set({ isLoading: true });
    try {
      const { data } = await api.get<{ id: string; email: string; name?: string; role?: string }>(
        '/api/v1/users/me'
      );
      set({
        user: {
          id: data.id,
          email: data.email,
          name: data.name,
          role: data.role || 'user',
        },
        isAuthenticated: true,
        isLoading: false,
      });
    } catch {
      get().logout();
      set({ isLoading: false });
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
      },
    });
  },
}));
