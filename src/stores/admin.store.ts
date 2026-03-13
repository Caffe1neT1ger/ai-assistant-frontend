import { create } from 'zustand';
import { api } from '@/api/client';

export interface AdminAgent {
  id: string;
  agent_id: string;
  name: string;
  type: string;
  description?: string | null;
  is_enabled: boolean;
  is_protected: boolean;
  category?: string | null;
  required_roles?: string[] | null;
  config?: Record<string, unknown> | null;
  timeout?: number | null;
}

export interface AdminUser {
  id: string;
  email: string;
  name?: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface AdminRoutingRule {
  id: string;
  agent_id: string;
  agent_agent_id?: string;
  keywords: string[];
  patterns: string[];
  priority: number;
  is_active: boolean;
  confidence_threshold?: number;
}

export interface AdminAuditLog {
  id: string;
  user_id: string | null;
  action: string;
  resource_type: string | null;
  resource_id: string | null;
  details: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

interface AdminState {
  users: AdminUser[];
  usersTotal: number;
  agents: AdminAgent[];
  agentsTotal: number;
  rules: AdminRoutingRule[];
  rulesTotal: number;
  auditLogs: AdminAuditLog[];
  auditLogsTotal: number;
  loadingUsers: boolean;
  loadingAgents: boolean;
  loadingRules: boolean;
  loadingAuditLogs: boolean;
  fetchUsers: (params?: { offset?: number; limit?: number; role?: string; email?: string }) => Promise<void>;
  fetchAgents: (offset?: number, limit?: number) => Promise<void>;
  fetchRules: (offset?: number, limit?: number) => Promise<void>;
  fetchAuditLogs: (params?: {
    offset?: number;
    limit?: number;
    user_id?: string;
    action?: string;
    resource_type?: string;
    created_from?: string;
    created_to?: string;
  }) => Promise<void>;
  createAgent: (body: {
    agent_id: string;
    name: string;
    description?: string;
    agent_type?: string;
    is_enabled?: boolean;
    is_protected?: boolean;
    category?: string;
    required_roles?: string[];
    config?: Record<string, unknown>;
    timeout?: number;
  }) => Promise<AdminAgent>;
  updateAgent: (id: string, body: Partial<AdminAgent>) => Promise<void>;
  deleteAgent: (id: string) => Promise<void>;
  enableAgent: (id: string) => Promise<void>;
  disableAgent: (id: string) => Promise<void>;
  updateUser: (id: string, body: { role?: string; is_active?: boolean }) => Promise<void>;
  createRule: (body: {
    agent_id: string;
    keywords?: string[];
    patterns?: string[];
    priority?: number;
    confidence_threshold?: number;
    is_active?: boolean;
  }) => Promise<AdminRoutingRule>;
  updateRule: (id: string, body: Partial<AdminRoutingRule>) => Promise<void>;
  deleteRule: (id: string) => Promise<void>;
}

export const useAdminStore = create<AdminState>((set) => ({
  users: [],
  usersTotal: 0,
  agents: [],
  agentsTotal: 0,
  rules: [],
  rulesTotal: 0,
  auditLogs: [],
  auditLogsTotal: 0,
  loadingUsers: false,
  loadingAgents: false,
  loadingRules: false,
  loadingAuditLogs: false,

  fetchUsers: async (params) => {
    const { offset = 0, limit = 50, role, email } = params || {};
    set({ loadingUsers: true });
    try {
      const { data } = await api.get<{ items: AdminUser[]; total: number }>(
        '/api/v1/admin/users',
        { params: { offset, limit, role, email } }
      );
      set({
        users: data.items ?? [],
        usersTotal: data.total ?? 0,
        loadingUsers: false,
      });
    } catch {
      set({ loadingUsers: false });
    }
  },

  fetchAgents: async (offset = 0, limit = 100) => {
    set({ loadingAgents: true });
    try {
      const { data } = await api.get<{ items: AdminAgent[]; total: number }>(
        '/api/v1/admin/agents',
        { params: { offset, limit } }
      );
      set({ agents: data.items ?? [], agentsTotal: data.total ?? 0, loadingAgents: false });
    } catch {
      set({ loadingAgents: false });
    }
  },

  fetchRules: async (offset = 0, limit = 100) => {
    set({ loadingRules: true });
    try {
      const { data } = await api.get<{ items: AdminRoutingRule[]; total: number }>(
        '/api/v1/admin/routing-rules',
        { params: { offset, limit } }
      );
      set({ rules: data.items ?? [], rulesTotal: data.total ?? 0, loadingRules: false });
    } catch {
      set({ loadingRules: false });
    }
  },

  createAgent: async (body) => {
    const { data } = await api.post<AdminAgent>('/api/v1/admin/agents', body);
    set((s) => ({ agents: [data, ...s.agents], agentsTotal: s.agentsTotal + 1 }));
    return data;
  },

  updateAgent: async (id, body) => {
    const payload: Record<string, unknown> = {};
    if (body.name != null) payload.name = body.name;
    if (body.description != null) payload.description = body.description;
    const agentType = body.type ?? (body as { agent_type?: string }).agent_type;
    if (agentType != null) payload.agent_type = agentType;
    if (body.is_enabled != null) payload.is_enabled = body.is_enabled;
    if (body.is_protected != null) payload.is_protected = body.is_protected;
    if (body.category != null) payload.category = body.category;
    if (body.required_roles != null) payload.required_roles = body.required_roles;
    if (body.config != null) payload.config = body.config;
    if (body.timeout != null) payload.timeout = body.timeout;
    const { data } = await api.patch<AdminAgent>(`/api/v1/admin/agents/${id}`, payload);
    set((s) => ({
      agents: s.agents.map((a) => (a.id === id ? { ...a, ...data } : a)),
    }));
  },

  deleteAgent: async (id) => {
    await api.delete(`/api/v1/admin/agents/${id}`);
    set((s) => ({
      agents: s.agents.filter((a) => a.id !== id),
      agentsTotal: Math.max(0, s.agentsTotal - 1),
    }));
  },

  enableAgent: async (id) => {
    const { data } = await api.post<AdminAgent>(`/api/v1/admin/agents/${id}/enable`);
    set((s) => ({
      agents: s.agents.map((a) => (a.id === id ? { ...a, ...data } : a)),
    }));
  },

  disableAgent: async (id) => {
    const { data } = await api.post<AdminAgent>(`/api/v1/admin/agents/${id}/disable`);
    set((s) => ({
      agents: s.agents.map((a) => (a.id === id ? { ...a, ...data } : a)),
    }));
  },

  updateUser: async (id, body) => {
    const payload: Record<string, unknown> = {};
    if (body.role !== undefined) payload.role = body.role;
    if (body.is_active !== undefined) payload.is_active = body.is_active;
    const { data } = await api.patch<AdminUser>(`/api/v1/admin/users/${id}`, payload);
    set((s) => ({
      users: s.users.map((u) => (u.id === id ? { ...u, ...data } : u)),
    }));
  },

  createRule: async (body) => {
    const { data } = await api.post<AdminRoutingRule>('/api/v1/admin/routing-rules', {
      agent_id: body.agent_id,
      keywords: body.keywords ?? [],
      patterns: body.patterns ?? [],
      priority: body.priority ?? 0,
      confidence_threshold: body.confidence_threshold ?? 0.7,
      is_active: body.is_active ?? true,
    });
    set((s) => ({ rules: [data, ...s.rules], rulesTotal: s.rulesTotal + 1 }));
    return data;
  },

  updateRule: async (id, body) => {
    const payload: Record<string, unknown> = {};
    if (body.keywords != null) payload.keywords = body.keywords;
    if (body.patterns != null) payload.patterns = body.patterns;
    if (body.priority != null) payload.priority = body.priority;
    if (body.is_active != null) payload.is_active = body.is_active;
    if (body.confidence_threshold != null) payload.confidence_threshold = body.confidence_threshold;
    const { data } = await api.patch<AdminRoutingRule>(
      `/api/v1/admin/routing-rules/${id}`,
      payload
    );
    set((s) => ({
      rules: s.rules.map((r) => (r.id === id ? { ...r, ...data } : r)),
    }));
  },

  deleteRule: async (id) => {
    await api.delete(`/api/v1/admin/routing-rules/${id}`);
    set((s) => ({
      rules: s.rules.filter((r) => r.id !== id),
      rulesTotal: Math.max(0, s.rulesTotal - 1),
    }));
  },

  fetchAuditLogs: async (params) => {
    const { offset = 0, limit = 50, user_id, action, resource_type, created_from, created_to } =
      params ?? {};
    set({ loadingAuditLogs: true });
    try {
      const { data } = await api.get<{ items: AdminAuditLog[]; total: number }>(
        '/api/v1/admin/audit-logs',
        {
          params: {
            offset,
            limit,
            user_id,
            action,
            resource_type,
            created_from,
            created_to,
          },
        }
      );
      set({
        auditLogs: data.items ?? [],
        auditLogsTotal: data.total ?? 0,
        loadingAuditLogs: false,
      });
    } catch {
      set({ loadingAuditLogs: false });
    }
  },
}));
