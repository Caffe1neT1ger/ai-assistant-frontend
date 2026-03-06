import { create } from 'zustand';
import { api } from '@/api/client';

export interface AgentListItem {
  id: string;
  name: string;
  type: string;
  description?: string;
  icon?: string;
  category?: string;
}

interface AgentsState {
  items: AgentListItem[];
  total: number;
  isLoading: boolean;
  fetchAgents: () => Promise<void>;
}

export const useAgentsStore = create<AgentsState>((set) => ({
  items: [],
  total: 0,
  isLoading: false,

  fetchAgents: async () => {
    set({ isLoading: true });
    try {
      const { data } = await api.get<{ items: AgentListItem[]; total: number }>(
        '/api/v1/agents'
      );
      set({ items: data.items ?? [], total: data.total ?? 0, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },
}));
