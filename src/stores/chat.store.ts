import { create } from 'zustand';
import { api } from '@/api/client';

export interface Session {
  id: string;
  user_id: string;
  title: string;
  is_active: boolean;
  is_favorite?: boolean;
  context_size?: number;
  streaming?: boolean;
  created_at: string;
  updated_at: string;
}

export interface SessionSettings {
  temperature: number | null;
  top_p: number | null;
  system_prompt: string | null;
  master_additional_prompt: string | null;
  model: string | null;
  context_size: number;
  streaming: boolean;
}

export interface MessageMetadata {
  agent_id?: string;
  used_agents?: string[];
}

export interface Message {
  id: string;
  session_id: string;
  role: string;
  content: string;
  created_at: string;
  metadata?: MessageMetadata | null;
}

interface ChatState {
  sessions: Session[];
  sessionsTotal: number;
  currentSessionId: string | null;
  messagesBySession: Record<string, Message[]>;
  messagesTotalBySession: Record<string, number>;
  isLoadingSessions: boolean;
  isLoadingMessages: boolean;
  sendingBySession: Record<string, boolean>;
  streamingControllersBySession: Record<string, AbortController | undefined>;
  fetchSessions: (page?: number, pageSize?: number) => Promise<void>;
  createSession: (title?: string) => Promise<Session>;
  selectSession: (id: string | null) => void;
  fetchMessages: (sessionId: string, page?: number, pageSize?: number) => Promise<void>;
  sendMessage: (
    sessionId: string,
    message: string,
    agentId?: string | null,
    options?: Record<string, unknown> | null
  ) => Promise<void>;
  deleteSession: (sessionId: string) => Promise<void>;
  updateSessionTitle: (sessionId: string, title: string) => Promise<void>;
  toggleSessionFavorite: (sessionId: string) => Promise<void>;
  sessionSettingsBySession: Record<string, SessionSettings>;
  fetchSessionSettings: (sessionId: string) => Promise<void>;
  updateSessionSettings: (
    sessionId: string,
    patch: Partial<SessionSettings>
  ) => Promise<void>;
  appendMessage: (sessionId: string, msg: Message) => void;
  cancelStreaming: (sessionId: string) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  sessions: [],
  sessionsTotal: 0,
  currentSessionId: null,
  messagesBySession: {},
  messagesTotalBySession: {},
  sessionSettingsBySession: {},
  isLoadingSessions: false,
  isLoadingMessages: false,
  sendingBySession: {},
   streamingControllersBySession: {},

  fetchSessions: async (page = 1, pageSize = 20) => {
    set({ isLoadingSessions: true });
    try {
      const { data } = await api.get<{
        items: Session[];
        total: number;
        page: number;
        page_size: number;
        pages: number;
      }>('/api/v1/chat/sessions', { params: { page, page_size: pageSize } });
      set({
        sessions: data.items,
        sessionsTotal: data.total,
        isLoadingSessions: false,
      });
    } catch {
      set({ isLoadingSessions: false });
    }
  },

  createSession: async (title = 'Новая сессия') => {
    const { data } = await api.post<Session>('/api/v1/chat/sessions', { title });
    set((s) => ({
      sessions: [data, ...s.sessions],
      sessionsTotal: s.sessionsTotal + 1,
      currentSessionId: data.id,
      messagesBySession: { ...s.messagesBySession, [data.id]: [] },
      messagesTotalBySession: { ...s.messagesTotalBySession, [data.id]: 0 },
    }));
    return data;
  },

  selectSession: (id) => set({ currentSessionId: id }),

  fetchMessages: async (sessionId, page = 1, pageSize = 50) => {
    set({ isLoadingMessages: true });
    try {
      const { data } = await api.get<{
        items: (Message & { metadata?: MessageMetadata | null })[];
        total: number;
        page: number;
        page_size: number;
        pages: number;
      }>(`/api/v1/chat/sessions/${sessionId}/messages`, {
        params: { page, page_size: pageSize },
      });
      const items: Message[] = (data.items ?? []).map((m) => ({
        id: m.id,
        session_id: m.session_id,
        role: m.role,
        content: m.content,
        created_at: m.created_at,
        metadata: m.metadata ?? undefined,
      }));
      set((s) => {
        const existing = s.messagesBySession[sessionId] ?? [];
        // Сохраняем временные пользовательские сообщения, пока ответ ещё в процессе
        const tempUserMessages = existing.filter(
          (m) => m.role === 'user' && m.id.startsWith('temp-user-')
        );
        return {
          messagesBySession: {
            ...s.messagesBySession,
            [sessionId]: [...items, ...tempUserMessages],
          },
          messagesTotalBySession: { ...s.messagesTotalBySession, [sessionId]: data.total },
          isLoadingMessages: false,
        };
      });
    } catch {
      set({ isLoadingMessages: false });
    }
  },

  sendMessage: async (sessionId, message, agentId, options) => {
    const trimmed = message.trim();
    if (!trimmed) return;

    const { sessionSettingsBySession } = get();
    const streamingEnabled = sessionSettingsBySession[sessionId]?.streaming ?? false;

    const userMsg: Message = {
      id: `temp-user-${Date.now()}`,
      session_id: sessionId,
      role: 'user',
      content: trimmed,
      created_at: new Date().toISOString(),
    };

    set((s) => {
      const list = s.messagesBySession[sessionId] ?? [];
      return {
        messagesBySession: {
          ...s.messagesBySession,
          [sessionId]: [...list, userMsg],
        },
        messagesTotalBySession: {
          ...s.messagesTotalBySession,
          [sessionId]: (s.messagesTotalBySession[sessionId] ?? 0) + 1,
        },
        sendingBySession: {
          ...s.sendingBySession,
          [sessionId]: true,
        },
      };
    });

    if (!streamingEnabled) {
      try {
        const { data } = await api.post<{
          message_id: string;
          role: string;
          content: string;
          session_id: string;
        }>('/api/v1/chat/messages', {
          session_id: sessionId,
          message: trimmed,
          agent_id: agentId || undefined,
          options: options ?? undefined,
        });
        const assistantMsg: Message = {
          id: data.message_id,
          session_id: data.session_id,
          role: data.role,
          content: data.content,
          created_at: new Date().toISOString(),
          metadata: (data as { metadata?: MessageMetadata }).metadata,
        };
        set((s) => {
          const list = s.messagesBySession[sessionId] ?? [];
          return {
            messagesBySession: {
              ...s.messagesBySession,
              [sessionId]: [...list, assistantMsg],
            },
            messagesTotalBySession: {
              ...s.messagesTotalBySession,
              [sessionId]: (s.messagesTotalBySession[sessionId] ?? 0) + 1,
            },
            sendingBySession: {
              ...s.sendingBySession,
              [sessionId]: false,
            },
          };
        });
      } catch {
        set((s) => ({
          sendingBySession: { ...s.sendingBySession, [sessionId]: false },
        }));
      }
      return;
    }

    const controller = new AbortController();
    set((s) => ({
      streamingControllersBySession: {
        ...s.streamingControllersBySession,
        [sessionId]: controller,
      },
    }));

    try {
      const API_BASE = (import.meta as any).env.VITE_API_URL || '';
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`${API_BASE}/api/v1/chat/messages/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          session_id: sessionId,
          message: trimmed,
          agent_id: agentId || undefined,
          options: options ?? undefined,
        }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        throw new Error('Streaming request failed');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let assistantContent = '';
      const assistantId = `stream-${Date.now()}`;
      const assistantCreatedAt = new Date().toISOString();

      const upsertAssistant = (content: string) => {
        set((s) => {
          const list = s.messagesBySession[sessionId] ?? [];
          const existingIndex = list.findIndex((m) => m.id === assistantId);
          let nextList: Message[];
          if (existingIndex === -1) {
            const assistant: Message = {
              id: assistantId,
              session_id: sessionId,
              role: 'assistant',
              content,
              created_at: assistantCreatedAt,
            };
            nextList = [...list, assistant];
          } else {
            nextList = list.map((m, idx) =>
              idx === existingIndex ? { ...m, content } : m
            );
          }
          return {
            messagesBySession: {
              ...s.messagesBySession,
              [sessionId]: nextList,
            },
            messagesTotalBySession: {
              ...s.messagesTotalBySession,
              [sessionId]:
                existingIndex === -1
                  ? (s.messagesTotalBySession[sessionId] ?? 0) + 1
                  : s.messagesTotalBySession[sessionId] ?? 0,
            },
          };
        });
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';
        for (const frame of frames) {
          const lines = frame.split('\n');
          const dataLine = lines.find((l) => l.startsWith('data: '));
          if (!dataLine) continue;
          try {
            const payload = JSON.parse(dataLine.slice(6).trim()) as {
              content?: string;
              done?: boolean;
            };
            if (payload.content) {
              assistantContent += payload.content;
              upsertAssistant(assistantContent);
            }
          } catch {
            // ignore malformed frame
          }
        }
      }
    } catch {
      // ignore, пользователь уже видит своё сообщение
    } finally {
      set((s) => ({
        sendingBySession: { ...s.sendingBySession, [sessionId]: false },
        streamingControllersBySession: (() => {
          const next = { ...s.streamingControllersBySession };
          delete next[sessionId];
          return next;
        })(),
      }));
    }
  },

  deleteSession: async (sessionId) => {
    await api.delete(`/api/v1/chat/sessions/${sessionId}`);
    const { currentSessionId } = get();
    set((s) => ({
      sessions: s.sessions.filter((x) => x.id !== sessionId),
      sessionsTotal: Math.max(0, s.sessionsTotal - 1),
      currentSessionId: currentSessionId === sessionId ? null : currentSessionId,
      messagesBySession: (() => {
        const next = { ...s.messagesBySession };
        delete next[sessionId];
        return next;
      })(),
      messagesTotalBySession: (() => {
        const next = { ...s.messagesTotalBySession };
        delete next[sessionId];
        return next;
      })(),
      sendingBySession: (() => {
        const next = { ...s.sendingBySession };
        delete next[sessionId];
        return next;
      })(),
    }));
  },

  updateSessionTitle: async (sessionId, title) => {
    const { data } = await api.patch<Session>(`/api/v1/chat/sessions/${sessionId}`, { title });
    set((s) => ({
      sessions: s.sessions.map((x) => (x.id === sessionId ? { ...x, ...data } : x)),
    }));
  },

  toggleSessionFavorite: async (sessionId) => {
    const session = get().sessions.find((x) => x.id === sessionId);
    const is_favorite = !session?.is_favorite;
    const { data } = await api.patch<Session>(`/api/v1/chat/sessions/${sessionId}`, {
      is_favorite,
    });
    set((s) => ({
      sessions: s.sessions.map((x) => (x.id === sessionId ? { ...x, ...data } : x)),
    }));
  },

  fetchSessionSettings: async (sessionId) => {
    try {
      const { data } = await api.get<SessionSettings>(
        `/api/v1/chat/sessions/${sessionId}/settings`
      );
      set((s) => ({
        sessionSettingsBySession: {
          ...s.sessionSettingsBySession,
          [sessionId]: data,
        },
      }));
    } catch {
      // ignore
    }
  },

  updateSessionSettings: async (sessionId, patch) => {
    const { data } = await api.patch<SessionSettings>(
      `/api/v1/chat/sessions/${sessionId}/settings`,
      patch
    );
    set((s) => ({
      sessionSettingsBySession: {
        ...s.sessionSettingsBySession,
        [sessionId]: data,
      },
      sessions: s.sessions.map((x) =>
        x.id === sessionId
          ? { ...x, context_size: data.context_size, streaming: data.streaming }
          : x
      ),
    }));
  },

  appendMessage: (sessionId, msg) => {
    set((s) => {
      const list = s.messagesBySession[sessionId] ?? [];
      return {
        messagesBySession: {
          ...s.messagesBySession,
          [sessionId]: [...list, msg],
        },
        messagesTotalBySession: {
          ...s.messagesTotalBySession,
          [sessionId]: (s.messagesTotalBySession[sessionId] ?? 0) + 1,
        },
      };
    });
  },

  cancelStreaming: (sessionId) => {
    const { streamingControllersBySession } = get();
    const controller = streamingControllersBySession[sessionId];
    if (controller) {
      controller.abort();
    }
    set((s) => ({
      sendingBySession: { ...s.sendingBySession, [sessionId]: false },
    }));
  },
}));
