import { useEffect, useState } from 'react';
import { Spin, Typography } from 'antd';
import { UserOutlined, RobotOutlined } from '@ant-design/icons';
import type { Message } from '@/stores/chat.store';
import { formatMessageDate } from '@/utils/dateFormat';
import { MessageContent } from './MessageContent';
import styles from './MessageList.module.css';

const THINKING_PHRASES = [
  'Думает…',
  'Анализирует запрос…',
  'Читает данные…',
  'Формирует ответ…',
  'Обрабатывает…',
];

interface MessageListProps {
  messages: Message[];
  isLoading?: boolean;
  isSending?: boolean;
  agentNames?: Record<string, string>;
}

export function MessageList({
  messages,
  isLoading,
  isSending,
  agentNames = {},
}: MessageListProps) {
  const [thinkingIndex, setThinkingIndex] = useState(0);

  useEffect(() => {
    if (!isSending) return;
    const t = setInterval(() => {
      setThinkingIndex((i) => (i + 1) % THINKING_PHRASES.length);
    }, 2500);
    return () => clearInterval(t);
  }, [isSending]);

  const getAgentLabel = (msg: Message) => {
    if (msg.role !== 'assistant' || !msg.metadata) return null;
    const { agent_id, used_agents } = msg.metadata;
    if (!agent_id) return null;

    // Если есть цепочка used_agents, скрываем служебные router-агенты
    // (agent-master, agent-llm) и показываем только фактических исполнителей.
    if (used_agents && used_agents.length > 0) {
      const routerIds = new Set(['agent-master', 'agent-llm']);
      const visible = used_agents.filter((id) => !routerIds.has(id));
      const list = visible.length > 0 ? visible : used_agents;
      const names = list.map((id) => agentNames[id] || id).join(', ');
      return `Использованные агенты: ${names}`;
    }

    return `Агент: ${agentNames[agent_id] || agent_id}`;
  };

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <Spin size="large" />
      </div>
    );
  }
  if (!messages.length && !isSending) {
    return (
      <div className={styles.empty}>
        <Typography.Text type="secondary">
          Нет сообщений. Напишите первое сообщение.
        </Typography.Text>
      </div>
    );
  }
  return (
    <div className={styles.wrapper}>
      {messages.map((msg) => {
        const isAssistant = msg.role === 'assistant';
        const agentLabel = isAssistant ? getAgentLabel(msg) : null;
        const timeLabel = formatMessageDate(msg.created_at);
        return (
          <div
            key={msg.id}
            className={isAssistant ? styles.bubbleAssistant : styles.bubbleUser}
          >
            <div className={styles.avatar}>
              {isAssistant ? (
                <RobotOutlined style={{ color: 'var(--color-primary)' }} />
              ) : (
                <UserOutlined style={{ color: 'var(--color-primary)' }} />
              )}
            </div>
            <div className={styles.content}>
              {isAssistant ? (
                <>
                  <div className={styles.metaRow}>
                    <span className={styles.metaLabel}>
                      {agentLabel ?? 'Агент'}
                    </span>
                    <span className={styles.metaTime}>{timeLabel}</span>
                  </div>
                  <div className={styles.separator} />
                  <MessageContent content={msg.content} />
                  <div className={styles.separator} />
                </>
              ) : (
                <>
                  <MessageContent content={msg.content} />
                  <Typography.Text
                    type="secondary"
                    style={{ fontSize: 11, display: 'block', marginTop: 4 }}
                  >
                    {timeLabel}
                  </Typography.Text>
                </>
              )}
            </div>
          </div>
        );
      })}
      {isSending && (
        <div className={styles.bubbleAssistant}>
          <div className={styles.avatar}>
            <RobotOutlined style={{ color: 'var(--color-primary)' }} />
          </div>
          <div className={styles.content}>
            <Typography.Text className={styles.thinkingText} type="secondary">
              {THINKING_PHRASES[thinkingIndex]}
            </Typography.Text>
          </div>
        </div>
      )}
    </div>
  );
}
