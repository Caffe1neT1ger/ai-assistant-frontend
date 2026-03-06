import { Tabs, Typography } from 'antd';
import { AdminAgentsTab } from '@/components/admin/AdminAgentsTab';
import { AdminAuditTab } from '@/components/admin/AdminAuditTab';
import { AdminRoutingRulesTab } from '@/components/admin/AdminRoutingRulesTab';
import { AdminUsersTab } from '@/components/admin/AdminUsersTab';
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
