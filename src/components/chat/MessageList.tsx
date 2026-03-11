import { useState } from 'react';
import { Button, Spin, Typography, message } from 'antd';
import { UserOutlined, RobotOutlined, CopyOutlined } from '@ant-design/icons';
import type { Message } from '@/stores/chat.store';
import { formatMessageDate } from '@/utils/dateFormat';
import { ThinkingIndicator } from '@/shared/ui/ThinkingIndicator';
import { MessageContent } from './MessageContent';
import styles from './MessageList.module.css';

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
  const [copyingId, setCopyingId] = useState<string | null>(null);

  const handleCopy = async (msg: Message) => {
    if (!msg.content) return;
    setCopyingId(msg.id);
    try {
      await navigator.clipboard.writeText(msg.content);
      message.success('Ответ скопирован');
    } catch {
      message.error('Не удалось скопировать');
    } finally {
      setCopyingId(null);
    }
  };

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
  const lastMsg = messages[messages.length - 1];
  const lastIsStreamingPlaceholder =
    isSending &&
    lastMsg?.role === 'assistant' &&
    lastMsg.id.startsWith('stream-') &&
    !lastMsg.content;

  return (
    <div className={styles.wrapper}>
      {messages.map((msg) => {
        const isAssistant = msg.role === 'assistant';
        const isStreamingEmpty = isSending && isAssistant && msg.id.startsWith('stream-') && !msg.content;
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
                  {isStreamingEmpty ? (
                    <ThinkingIndicator />
                  ) : (
                    <MessageContent content={msg.content} />
                  )}
                  {!isStreamingEmpty && msg.content && (
                    <div className={styles.actionsRow}>
                      <Button
                        type="text"
                        size="small"
                        icon={<CopyOutlined />}
                        loading={copyingId === msg.id}
                        onClick={() => handleCopy(msg)}
                        className={styles.copyBtn}
                      >
                        Скопировать ответ
                      </Button>
                    </div>
                  )}
                  {!isStreamingEmpty && <div className={styles.separator} />}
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
      {isSending && !lastIsStreamingPlaceholder && (
        <div className={`${styles.bubbleAssistant} ${styles.thinkingBubble}`}>
          <div className={styles.avatar}>
            <RobotOutlined style={{ color: 'var(--color-primary)' }} />
          </div>
          <div className={styles.content}>
            <ThinkingIndicator />
          </div>
        </div>
      )}
    </div>
  );
}
