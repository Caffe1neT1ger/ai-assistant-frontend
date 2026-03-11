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
            children: <AdminAgentsTab />,
          },
          {
            key: 'users',
            label: 'Пользователи',
            children: <AdminUsersTab />,
          },
          {
            key: 'rules',
            label: 'Правила маршрутизации',
            children: <AdminRoutingRulesTab />,
          },
          {
            key: 'audit',
            label: 'Аудит',
            children: <AdminAuditTab />,
          },
        ]}
        className={styles.tabs}
      />
    </div>
  );
}
