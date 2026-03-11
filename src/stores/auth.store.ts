import { create } from 'zustand';
import { api } from '@/api/client';

export interface User {
  id: string;
  email: string;
  name?: string;
  role: string;
}

const API_BASE = () => import.meta.env.VITE_API_URL || '';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  refreshSession: () => Promise<boolean>;
  updateProfile: (patch: { name?: string | null }) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (email, password) => {
    set({ isLoading: true });
    try {
      await api.post<{ token_type: string; expires_in: number }>(
        '/api/v1/auth/login',
        { email, password }
      );
      set({ isAuthenticated: true });
      let user: User | null = null;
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
      set({ user, isLoading: false });
    } catch (e) {
      set({ isLoading: false });
      throw e;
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

  logout: async () => {
    set({ user: null, isAuthenticated: false });
    try {
      await api.post('/api/v1/auth/logout');
    } catch {
      // cookie cleared on client anyway; ignore network errors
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
      return false;
    }
  },

  checkAuth: async () => {
    set({ isLoading: true });
    try {
      const refreshed = await get().refreshSession();
      if (!refreshed) {
        set({ isAuthenticated: false, user: null, isLoading: false });
        return;
      }
      const me = await api.get<{ id: string; email: string; name?: string; role?: string }>(
        '/api/v1/users/me'
      );
      set({
        user: {
          id: me.data.id,
          email: me.data.email,
          name: me.data.name,
          role: me.data.role || 'user',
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
      },
    });
  },
}));
