import { useState } from 'react';
import { Button, Dropdown, List, Modal, Spin, Tooltip, Typography } from 'antd';
import {
  MessageOutlined,
  PlusOutlined,
  EllipsisOutlined,
  StarOutlined,
  StarFilled,
  EditOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import type { Session } from '@/stores/chat.store';
import { useChatStore } from '@/stores/chat.store';
import { useAppSettingsStore } from '@/stores/appSettings.store';
import { formatSessionTime } from '@/utils/dateFormat';
import styles from './SessionList.module.css';

interface SessionListProps {
  onSessionSelect?: (id: string) => void;
  /** Встроен в боковое меню (как в Chatbox) — другой стиль, без лишних отступов */
  embeddedInSidebar?: boolean;
  /** Не показывать кнопку «Новая» в шапке (есть «Новый чат» внизу сайдбара) */
  hideNewButtonInHeader?: boolean;
  /** Свёрнутый режим: только иконки чатов (для узкой панели) */
  collapsed?: boolean;
}

export function SessionList({
  onSessionSelect,
  embeddedInSidebar,
  hideNewButtonInHeader,
  collapsed: collapsedMode,
}: SessionListProps) {
  const [renameModalOpen, setRenameModalOpen] = useState(false);
  const [renamingSession, setRenamingSession] = useState<Session | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const {
    sessions,
    currentSessionId,
    isLoadingSessions,
    createSession,
    selectSession,
    deleteSession,
    updateSessionTitle,
    toggleSessionFavorite,
    updateSessionSettings,
    sendingBySession,
  } = useChatStore();
  const defaultChatSettings = useAppSettingsStore((s) => s.defaultChatSettings);

  const favoriteSessions = sessions.filter((s) => s.is_favorite);
  const otherSessions = sessions.filter((s) => !s.is_favorite);

  const handleCreate = async () => {
    const session = await createSession();
    await updateSessionSettings(session.id, {
      context_size: defaultChatSettings.context_size,
      streaming: defaultChatSettings.streaming,
    });
    onSessionSelect?.(session.id);
  };

  const handleSelect = (id: string) => {
    selectSession(id);
    onSessionSelect?.(id);
  };

  const handleDelete = async (id: string) => {
    await deleteSession(id);
  };

  const openRename = (item: Session) => {
    setRenamingSession(item);
    setRenameValue(item.title || '');
    setRenameModalOpen(true);
  };

  const submitRename = async () => {
    if (!renamingSession || !renameValue.trim()) return;
    const next = renameValue.trim().slice(0, 150);
    await updateSessionTitle(renamingSession.id, next);
    setRenameModalOpen(false);
    setRenamingSession(null);
  };

  const handleToggleFavorite = (item: Session) => {
    toggleSessionFavorite(item.id);
  };

  const confirmDelete = (id: string) => {
    Modal.confirm({
      title: 'Удалить сессию?',
      okText: 'Да',
      cancelText: 'Нет',
      onOk: () => handleDelete(id),
    });
  };

  const renderSessionItem = (item: Session) => {
    const isSending = !!sendingBySession[item.id];
    const menuItems: MenuProps['items'] = [
      {
        key: 'rename',
        icon: <EditOutlined />,
        label: 'Переименовать',
        onClick: () => openRename(item),
      },
      {
        key: 'favorite',
        icon: item.is_favorite ? <StarFilled /> : <StarOutlined />,
        label: item.is_favorite ? 'Убрать из избранного' : 'В избранное',
        onClick: () => handleToggleFavorite(item),
      },
      {
        type: 'divider',
      },
      {
        key: 'delete',
        icon: <DeleteOutlined />,
        label: 'Удалить',
        danger: true,
        onClick: () => confirmDelete(item.id),
      },
    ];

    return (
      <List.Item
        key={item.id}
        className={currentSessionId === item.id ? styles.itemActive : styles.item}
        onClick={() => handleSelect(item.id)}
        actions={[
          <Dropdown
            key="menu"
            menu={{ items: menuItems }}
            trigger={['click']}
            placement="bottomRight"
          >
            <Button
              type="text"
              size="small"
              icon={<EllipsisOutlined />}
              onClick={(e) => e.stopPropagation()}
              className={styles.menuBtn}
            />
          </Dropdown>,
        ]}
      >
        <List.Item.Meta
          avatar={
            item.is_favorite ? (
              <StarFilled style={{ color: 'var(--color-primary)' }} />
            ) : (
              <MessageOutlined style={{ color: 'var(--color-primary)' }} />
            )
          }
          title={
            <div className={styles.titleWrap} title={item.title || 'Без названия'}>
              <Typography.Text
                ellipsis
                style={{ color: 'var(--color-text)', display: 'block' }}
              >
                {item.title || 'Без названия'}
              </Typography.Text>
              {isSending && (
                <span className={styles.sendingBadge}>идёт ответ…</span>
              )}
            </div>
          }
          description={
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {formatSessionTime(item.updated_at)}
            </Typography.Text>
          }
        />
      </List.Item>
    );
  };

  const showHeader = !embeddedInSidebar || !hideNewButtonInHeader;

  /* Свёрнутый режим: только иконки чатов по центру */
  if (collapsedMode && embeddedInSidebar) {
    const allSessions = [...favoriteSessions, ...otherSessions];
    return (
      <div className={`${styles.wrapper} ${styles.wrapperSidebar} ${styles.wrapperCollapsed}`}>
        <Spin spinning={isLoadingSessions}>
          <div className={styles.collapsedList}>
            {allSessions.map((item) => (
              <Tooltip key={item.id} title={item.title || 'Без названия'} placement="right">
                <button
                  type="button"
                  className={`${styles.collapsedBtn} ${currentSessionId === item.id ? styles.collapsedBtnActive : ''}`}
                  onClick={() => handleSelect(item.id)}
                >
                  {item.is_favorite ? (
                    <StarFilled style={{ color: 'var(--color-primary)', fontSize: 18 }} />
                  ) : (
                    <MessageOutlined style={{ color: 'var(--color-text-secondary)', fontSize: 18 }} />
                  )}
                </button>
              </Tooltip>
            ))}
          </div>
        </Spin>
      </div>
    );
  }

  return (
    <>
      <div className={embeddedInSidebar ? `${styles.wrapper} ${styles.wrapperSidebar}` : styles.wrapper}>
        {showHeader && (
          <div className={styles.header}>
            {!embeddedInSidebar && (
              <Typography.Text strong style={{ color: 'var(--color-text)' }}>
                Сессии
              </Typography.Text>
            )}
            {embeddedInSidebar && <span />}
            {!hideNewButtonInHeader && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                size="small"
                onClick={handleCreate}
                style={{ background: 'var(--color-primary)', borderColor: 'var(--color-primary)' }}
              >
                Новая
              </Button>
            )}
          </div>
        )}
        <Spin spinning={isLoadingSessions}>
          {favoriteSessions.length > 0 && (
            <>
              <div className={styles.sectionLabel}>Избранное</div>
              <List
                className={styles.list}
                dataSource={favoriteSessions}
                renderItem={(item) => renderSessionItem(item)}
              />
            </>
          )}
          {otherSessions.length > 0 && (
            <>
              <div className={styles.sectionLabel}>
                {favoriteSessions.length > 0 ? 'Чаты' : ''}
              </div>
              <List
                className={styles.list}
                dataSource={otherSessions}
                locale={{ emptyText: favoriteSessions.length > 0 ? '' : 'Нет сессий' }}
                renderItem={(item) => renderSessionItem(item)}
              />
            </>
          )}
          {sessions.length === 0 && !isLoadingSessions && (
            <div className={styles.empty}>Нет сессий</div>
          )}
        </Spin>
      </div>
      <Modal
        title="Переименовать сессию"
        open={renameModalOpen}
        onOk={submitRename}
        onCancel={() => setRenameModalOpen(false)}
        okText="Сохранить"
        destroyOnClose
        afterOpenChange={(open) => {
          if (!open) setRenamingSession(null);
        }}
      >
        <input
          type="text"
          className={styles.renameInput}
          value={renameValue}
          onChange={(e) => setRenameValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submitRename()}
          placeholder="Название"
          style={{
            width: '100%',
            padding: '8px 12px',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-base)',
          }}
        />
      </Modal>
    </>
  );
}
