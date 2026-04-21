import { Tabs, Typography } from 'antd';
import {
  AdminAgentsTab,
  AdminAuditTab,
  AdminRoutingRulesTab,
  AdminUsersTab,
} from '@/features/admin';
import styles from './AdminPage.module.css';

export function AdminPage() {
  return (
    <div className={styles.page}>
      <Typography.Title level={4} style={{ color: 'var(--color-text)', marginBottom: 16 }}>
        Админ-панель
      </Typography.Title>
      <Tabs
        items={[
          {
            key: 'agents',
            label: 'Агенты',
            children: (
              <div className={styles.tabPaneScroll}>
                <AdminAgentsTab />
              </div>
            ),
          },
          {
            key: 'users',
            label: 'Пользователи',
            children: (
              <div className={styles.tabPaneScroll}>
                <AdminUsersTab />
              </div>
            ),
          },
          {
            key: 'rules',
            label: 'Мастер агент',
            children: (
              <div className={styles.tabPaneScroll}>
                <AdminRoutingRulesTab />
              </div>
            ),
          },
          {
            key: 'audit',
            label: 'Аудит',
            children: (
              <div className={styles.tabPaneScroll}>
                <AdminAuditTab />
              </div>
            ),
          },
        ]}
        className={styles.tabs}
      />
    </div>
  );
}
