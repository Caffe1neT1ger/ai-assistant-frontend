import { useEffect, useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Dropdown, Space } from 'antd';
import {
  PlusOutlined,
  MessageOutlined,
  SettingOutlined,
  TeamOutlined,
  UserOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '@/stores/auth.store';
import { useChatStore } from '@/stores/chat.store';
import { useAppSettingsStore } from '@/stores/appSettings.store';
import { SessionList } from '@/features/chat';
import { Logo } from '@/shared/ui/Logo';
import type { MenuProps } from 'antd';
import styles from './MainLayout.module.css';

const { Header, Sider, Content } = Layout;

const headerStyle: React.CSSProperties = {
  background: 'var(--color-bg-header)',
  color: 'var(--color-text-inverse)',
  display: 'flex',
  alignItems: 'center',
  padding: '0 12px',
  gap: 12,
};

export function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(280);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { fetchSessions, createSession, updateSessionSettings, selectSession } = useChatStore();
  const defaultChatSettings = useAppSettingsStore((s) => s.defaultChatSettings);
  const startPage = useAppSettingsStore((s) => s.startPage);

  const handleNewChat = async () => {
    const session = await createSession();
    await updateSessionSettings(session.id, {
      context_size: defaultChatSettings.context_size,
      streaming: defaultChatSettings.streaming,
    });
    selectSession(session.id);
  };

  const isPageWithSessionsSidebar =
    location.pathname === '/chat' ||
    location.pathname === '/settings' ||
    location.pathname === '/admin' ||
    location.pathname === '/home';

  useEffect(() => {
    if (isPageWithSessionsSidebar) fetchSessions();
  }, [isPageWithSessionsSidebar, fetchSessions]);

  useEffect(() => {
    const updateSidebarWidth = () => {
      if (typeof window === 'undefined') return;
      const w = window.innerWidth;
      // Боковое меню занимает около 18% ширины экрана,
      // но не меньше 280px и не больше 560px (в 2 раза больше текущей ширины).
      const next = Math.round(Math.min(560, Math.max(280, w * 0.18)));
      setSidebarWidth(next);
    };
    updateSidebarWidth();
    window.addEventListener('resize', updateSidebarWidth);
    return () => window.removeEventListener('resize', updateSidebarWidth);
  }, []);

  const userMenuItems: MenuProps['items'] = [
    { key: '/settings', icon: <SettingOutlined />, label: 'Настройки' },
    { key: 'logout', icon: <LogoutOutlined />, label: 'Выйти', danger: true },
  ];

  return (
    <Layout style={{ height: '100vh', overflow: 'hidden', display: 'flex' }}>
      <Sider
        breakpoint="lg"
        width={collapsed ? 64 : sidebarWidth}
        collapsedWidth={64}
        collapsed={collapsed}
        style={{ background: 'transparent' }}
        trigger={null}
      >
        <div className={`${styles.sidebar} ${collapsed ? styles.sidebarCollapsed : ''}`}>
          <div className={styles.sidebarHeader}>
            <Logo
              collapsed={collapsed}
              onClick={() => navigate(startPage === 'home' ? '/home' : '/chat')}
            />
          </div>
          <div className={styles.sidebarBody}>
            {isPageWithSessionsSidebar && (
              <>
                {!collapsed && <div className={styles.sectionLabel}>Чат</div>}
                <div className={styles.sessionsWrap}>
                  <SessionList
                    embeddedInSidebar
                    hideNewButtonInHeader
                    collapsed={collapsed}
                    onSessionSelect={() => navigate('/chat')}
                  />
                </div>
              </>
            )}
          </div>
          <div className={styles.sidebarFooter}>
            {location.pathname === '/chat' ? (
              <button
                type="button"
                className={`${styles.footerBtn} ${styles.footerBtnPrimary}`}
                onClick={handleNewChat}
                title="Новый чат"
              >
                <PlusOutlined />
                <span className={styles.footerBtnLabel}>Новый чат</span>
              </button>
            ) : (
              <button
                type="button"
                className={styles.footerBtn}
                onClick={() => navigate('/chat')}
                title="Чат"
              >
                <MessageOutlined />
                <span className={styles.footerBtnLabel}>Чат</span>
              </button>
            )}
            <button
              type="button"
              className={styles.footerBtn}
              onClick={() => navigate('/settings')}
              title="Настройки"
            >
              <SettingOutlined />
              <span className={styles.footerBtnLabel}>Настройки</span>
            </button>
            {(user?.role === 'admin' || user?.role === 'super_admin') && (
              <button
                type="button"
                className={styles.footerBtn}
                onClick={() => navigate('/admin')}
                title="Админка"
              >
                <TeamOutlined />
                <span className={styles.footerBtnLabel}>Админка</span>
              </button>
            )}
            <div className={styles.version}>О нас (1.0)</div>
          </div>
        </div>
      </Sider>
      <Layout style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Header style={{ ...headerStyle, flexShrink: 0 }}>
          <span
            onClick={() => setCollapsed(!collapsed)}
            style={{ cursor: 'pointer', fontSize: 18 }}
          >
            {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          </span>
          <div style={{ flex: 1 }} />
          <Dropdown
            menu={{
              items: userMenuItems,
              onClick: ({ key }) => {
                if (key === 'logout') logout();
                else if (key && key.startsWith('/')) navigate(key);
              },
            }}
            trigger={['click']}
          >
            <Space style={{ cursor: 'pointer', color: 'var(--color-text-inverse)' }}>
              <UserOutlined />
              <span>{user?.email ?? user?.name ?? 'Пользователь'}</span>
            </Space>
          </Dropdown>
        </Header>
        <Content
          style={{
            flex: 1,
            minHeight: 0,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            margin: 12,
            padding: 16,
            background: 'var(--color-bg-container)',
            borderRadius: 'var(--radius-base)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}
