/**
 * Единый потоковый клиент для чата (план 1.5).
 * POST /api/v1/chat/messages/stream, парсинг SSE-подобных data: строк, отмена по AbortSignal.
 */

const API_BASE = import.meta.env.VITE_API_URL || '';

export interface StreamChatParams {
  session_id: string;
  message: string;
  agent_id?: string | null;
  options?: Record<string, unknown> | null;
}

export interface StreamChatCallbacks {
  signal: AbortSignal;
  onChunk: (accumulatedContent: string) => void;
  onDone?: () => void;
  onError?: (err: unknown) => void;
}

/**
 * Выполняет потоковый запрос к backend; access token в HttpOnly cookie (credentials: 'include').
 */
export async function streamChatMessage(
  params: StreamChatParams,
  callbacks: StreamChatCallbacks
): Promise<void> {
  const { signal, onChunk, onDone, onError } = callbacks;
  try {
    const response = await fetch(`${API_BASE}/api/v1/chat/messages/stream`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: params.session_id,
        message: params.message,
        agent_id: params.agent_id ?? undefined,
        options: params.options ?? undefined,
      }),
      signal,
    });

    if (!response.ok || !response.body) {
      throw new Error('Streaming request failed');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let accumulated = '';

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
            accumulated += payload.content;
            onChunk(accumulated);
          }
        } catch {
          // ignore malformed frame
        }
      }
    }
    onDone?.();
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') {
      return;
    }
    onError?.(err);
  }
}
