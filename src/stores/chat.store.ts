import { create } from 'zustand';
import { message } from 'antd';
import { api } from '@/api/client';
import { streamChatMessage, type StreamChatMetadata } from '@/api/streaming';

/** Текст ошибки из ответа API (формат 3.1: message / legacy detail). */
function apiErrorMessage(e: unknown, fallback: string): string {
  const err = e as { response?: { data?: { detail?: string; message?: string } } };
  return err.response?.data?.message ?? err.response?.data?.detail ?? fallback;
}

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
  /** Полная цепочка agent_id от оркестрации до исполнителя */
  routing_path?: string[];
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
    } catch (e: unknown) {
      set({ isLoadingSessions: false });
      const err = e as { response?: { data?: { detail?: string } } };
      message.error(err.response?.data?.detail ?? 'Не удалось загрузить список чатов.');
    }
  },

  createSession: async (title = 'Новая сессия') => {
    try {
      const { data } = await api.post<Session>('/api/v1/chat/sessions', { title });
      set((s) => ({
        sessions: [data, ...s.sessions],
        sessionsTotal: s.sessionsTotal + 1,
        currentSessionId: data.id,
        messagesBySession: { ...s.messagesBySession, [data.id]: [] },
        messagesTotalBySession: { ...s.messagesTotalBySession, [data.id]: 0 },
      }));
      message.success('Создан новый чат.');
      return data;
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      message.error(err.response?.data?.detail ?? 'Не удалось создать чат.');
      throw e;
    }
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
      // На всякий случай гарантируем сортировку по времени на клиенте
      items.sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      set((s) => {
        return {
          messagesBySession: {
            ...s.messagesBySession,
            // При явной подгрузке истории полагаемся на сервер как на источник правды
            [sessionId]: items,
          },
          messagesTotalBySession: { ...s.messagesTotalBySession, [sessionId]: data.total },
          isLoadingMessages: false,
        };
      });
    } catch (e: unknown) {
      set({ isLoadingMessages: false });
      const err = e as { response?: { data?: { detail?: string } } };
      message.error(err.response?.data?.detail ?? 'Не удалось загрузить сообщения чата.');
    }
  },

  sendMessage: async (sessionId, text, agentId, options) => {
    const trimmed = text.trim();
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
          metadata?: MessageMetadata | null;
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
          metadata: data.metadata ?? undefined,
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
      } catch (e: unknown) {
        set((s) => {
          const list = s.messagesBySession[sessionId] ?? [];
          const filtered = list.filter((m) => m.id !== userMsg.id);
          return {
            sendingBySession: { ...s.sendingBySession, [sessionId]: false },
            messagesBySession: { ...s.messagesBySession, [sessionId]: filtered },
            messagesTotalBySession: {
              ...s.messagesTotalBySession,
              [sessionId]: Math.max(0, (s.messagesTotalBySession[sessionId] ?? 0) - 1),
            },
          };
        });
        message.error(
          apiErrorMessage(e, 'Не удалось отправить сообщение. Попробуйте ещё раз.')
        );
      }
      return;
    }

    const controller = new AbortController();
    const assistantId = `stream-${Date.now()}`;
    const assistantCreatedAt = new Date().toISOString();
    // Placeholder сообщение сразу — без мерцания при появлении первого чанка (план 1.5)
    const placeholderAssistant: Message = {
      id: assistantId,
      session_id: sessionId,
      role: 'assistant',
      content: '',
      created_at: assistantCreatedAt,
    };
    set((s) => ({
      streamingControllersBySession: {
        ...s.streamingControllersBySession,
        [sessionId]: controller,
      },
      messagesBySession: {
        ...s.messagesBySession,
        [sessionId]: [...(s.messagesBySession[sessionId] ?? []), placeholderAssistant],
      },
      messagesTotalBySession: {
        ...s.messagesTotalBySession,
        [sessionId]: (s.messagesTotalBySession[sessionId] ?? 0) + 1,
      },
    }));

    const upsertAssistant = (content: string) => {
      set((s) => {
        const list = s.messagesBySession[sessionId] ?? [];
        const existingIndex = list.findIndex((m) => m.id === assistantId);
        const nextList =
          existingIndex === -1
            ? [
                ...list,
                {
                  id: assistantId,
                  session_id: sessionId,
                  role: 'assistant' as const,
                  content,
                  created_at: assistantCreatedAt,
                },
              ]
            : list.map((m, idx) =>
                idx === existingIndex ? { ...m, content } : m
              );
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

    try {
      await streamChatMessage(
        {
          session_id: sessionId,
          message: trimmed,
          agent_id: agentId ?? undefined,
          options: options ?? undefined,
        },
        {
          signal: controller.signal,
          onChunk: upsertAssistant,
          onDone: (meta: StreamChatMetadata | null | undefined) => {
            if (!meta) return;
            set((s) => {
              const list = s.messagesBySession[sessionId] ?? [];
              const idx = list.findIndex((m) => m.id === assistantId);
              if (idx === -1) return s;
              const nextList = list.map((m, i) =>
                i === idx
                  ? { ...m, metadata: meta as MessageMetadata }
                  : m
              );
              return {
                messagesBySession: { ...s.messagesBySession, [sessionId]: nextList },
              };
            });
          },
        }
      );
    } catch (e: unknown) {
      message.error(
        apiErrorMessage(e, 'Ошибка при потоковой генерации ответа. Попробуйте ещё раз.')
      );
      set((s) => {
        const list = s.messagesBySession[sessionId] ?? [];
        const filtered = list.filter((m) => m.id !== userMsg.id && m.id !== assistantId);
        return {
          messagesBySession: { ...s.messagesBySession, [sessionId]: filtered },
          messagesTotalBySession: {
            ...s.messagesTotalBySession,
            [sessionId]: Math.max(0, (s.messagesTotalBySession[sessionId] ?? 0) - 2),
          },
        };
      });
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
    try {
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
      message.success('Чат удалён.');
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      message.error(err.response?.data?.detail ?? 'Не удалось удалить чат.');
    }
  },

  updateSessionTitle: async (sessionId, title) => {
    try {
      const { data } = await api.patch<Session>(`/api/v1/chat/sessions/${sessionId}`, {
        title,
      });
      set((s) => ({
        sessions: s.sessions.map((x) => (x.id === sessionId ? { ...x, ...data } : x)),
      }));
      message.success('Название чата обновлено.');
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      message.error(err.response?.data?.detail ?? 'Не удалось обновить название чата.');
    }
  },

  toggleSessionFavorite: async (sessionId) => {
    try {
      const session = get().sessions.find((x) => x.id === sessionId);
      const is_favorite = !session?.is_favorite;
      const { data } = await api.patch<Session>(`/api/v1/chat/sessions/${sessionId}`, {
        is_favorite,
      });
      set((s) => ({
        sessions: s.sessions.map((x) => (x.id === sessionId ? { ...x, ...data } : x)),
      }));
      message.success(
        is_favorite ? 'Чат добавлен в избранное.' : 'Чат убран из избранного.'
      );
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      message.error(err.response?.data?.detail ?? 'Не удалось изменить избранное для чата.');
    }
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
