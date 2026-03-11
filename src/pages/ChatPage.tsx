import { useEffect, useRef, useState } from 'react';
import { Button, Dropdown, Switch, Typography } from 'antd';
import { SettingOutlined, MessageOutlined } from '@ant-design/icons';
import { useChatStore } from '@/stores/chat.store';
import { useAgentsStore } from '@/stores/agents.store';
import {
  MessageList,
  ChatInput,
  AgentSelector,
  ChatSettingsModal,
  getAgentOptionsForSend,
} from '@/features/chat';
import styles from './ChatPage.module.css';

export function ChatPage() {
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  const PROJECT_TITLE = 'AI Agent';
  const {
    currentSessionId,
    sessions,
    messagesBySession,
    sessionSettingsBySession,
    isLoadingMessages,
    sendingBySession,
    fetchSessions,
    fetchMessages,
    fetchSessionSettings,
    updateSessionSettings,
    sendMessage,
    cancelStreaming,
  } = useChatStore();
  const currentSession = currentSessionId
    ? sessions.find((s) => s.id === currentSessionId)
    : null;
  const { items: agents } = useAgentsStore();
  const agentNames = Object.fromEntries(agents.map((a) => [a.id, a.name]));
  const messagesScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  // По умолчанию выбираем Master Agent (или первого доступного агента)
  useEffect(() => {
    if (selectedAgentId || !agents.length) return;
    const master = agents.find(
      (a) => a.id === 'agent-master' || a.name.toLowerCase() === 'master agent'
    );
    setSelectedAgentId(master?.id ?? agents[0]?.id ?? null);
  }, [agents, selectedAgentId]);

  useEffect(() => {
    if (currentSessionId) {
      fetchMessages(currentSessionId);
      fetchSessionSettings(currentSessionId);
    }
  }, [currentSessionId, fetchMessages, fetchSessionSettings]);

  // Заголовок вкладки: название чата + проект или только проект (план 1.3)
  useEffect(() => {
    const title = currentSession?.title
      ? `${currentSession.title} | ${PROJECT_TITLE}`
      : PROJECT_TITLE;
    document.title = title;
    return () => {
      document.title = PROJECT_TITLE;
    };
  }, [currentSession?.title, currentSessionId]);

  // Ранее здесь автоматически отменялся стрим при смене чата / уходе со страницы.
  // По новым требованиям запросы не должны отменяться при переключениях,
  // поэтому автокансел отключён; управление только через кнопку «Стоп».

  const messages = currentSessionId ? messagesBySession[currentSessionId] ?? [] : [];
  const sessionSettings = currentSessionId
    ? sessionSettingsBySession[currentSessionId] ?? null
    : null;
  const streaming = sessionSettings?.streaming ?? false;
  const isSending = currentSessionId ? sendingBySession[currentSessionId] ?? false : false;

  // Автоскролл к последнему сообщению при его появлении
  useEffect(() => {
    const el = messagesScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  return (
    <div className={styles.page}>
      {currentSessionId ? (
        <>
          <div className={styles.chatArea}>
            <div className={styles.messagesScroll} ref={messagesScrollRef}>
              <MessageList
                messages={messages}
                isLoading={isLoadingMessages}
                isSending={isSending}
                agentNames={agentNames}
              />
            </div>
            <div className={styles.inputBar}>
              <ChatInput
                disabled={isSending && !streaming}
                placeholder="Введите ваш вопрос здесь..."
                canStop={isSending && streaming}
                onStop={
                  isSending && streaming && currentSessionId
                    ? () => cancelStreaming(currentSessionId)
                    : undefined
                }
                onSend={(text) =>
                  sendMessage(
                    currentSessionId,
                    text,
                    selectedAgentId,
                    (getAgentOptionsForSend(currentSessionId, selectedAgentId) ?? undefined) as Record<string, unknown> | undefined
                  )
                }
              />
              <div className={styles.inputBarFooter}>
                <AgentSelector value={selectedAgentId} onChange={setSelectedAgentId} />
                <label className={styles.streamingLabel}>
                  <Switch
                    size="small"
                    checked={streaming}
                    onChange={(checked) =>
                      updateSessionSettings(currentSessionId, { streaming: checked })
                    }
                  />
                  <span>Потоковый вывод</span>
                </label>
                <Dropdown
                  menu={{
                    items: [
                      {
                        key: 'settings',
                        icon: <SettingOutlined />,
                        label: 'Настройки чата',
                        onClick: () => setSettingsModalOpen(true),
                      },
                    ],
                  }}
                  trigger={['click']}
                >
                  <Button
                    type="text"
                    icon={<SettingOutlined />}
                    className={styles.settingsBtn}
                    title="Ещё"
                  />
                </Dropdown>
              </div>
            </div>
          </div>
          <ChatSettingsModal
            open={settingsModalOpen}
            sessionId={currentSessionId}
            initialSettings={sessionSettings}
            onCancel={() => setSettingsModalOpen(false)}
            onSave={updateSessionSettings}
            loadSettings={fetchSessionSettings}
          />
        </>
      ) : (
        <div className={styles.placeholder}>
          <div className={styles.emptyState}>
            <MessageOutlined className={styles.emptyStateIcon} />
            <Typography.Text type="secondary" className={styles.emptyStateText}>
              Чем я могу помочь вам сегодня?
            </Typography.Text>
          </div>
        </div>
      )}
    </div>
  );
}
