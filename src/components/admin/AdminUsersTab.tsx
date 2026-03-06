import { useEffect, useMemo, useState } from 'react';
import { Tag, Select, Switch, Space, Input, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useAdminStore, type AdminUser } from '@/stores/admin.store';
import { ResizableTable } from './ResizableTable';

const ROLES = ['guest', 'user', 'admin', 'super_admin'];

export function AdminUsersTab() {
  const { users, usersTotal, loadingUsers, fetchUsers, updateUser } = useAdminStore();
  const [roleFilter, setRoleFilter] = useState<string | undefined>();
  const [emailFilter, setEmailFilter] = useState<string | undefined>();
  const [page, setPage] = useState<number>(1);
  const pageSize = 10;

  useEffect(() => {
    fetchUsers({
      offset: (page - 1) * pageSize,
      limit: pageSize,
      role: roleFilter,
      email: emailFilter,
    });
  }, [fetchUsers, page, pageSize, roleFilter, emailFilter]);

  const handleRoleFilterChange = (value: string | undefined) => {
    setRoleFilter(value || undefined);
    setPage(1);
  };

  const handleEmailSearch = (value: string) => {
    const trimmed = value.trim() || undefined;
    setEmailFilter(trimmed);
    setPage(1);
  };

  const handleRoleChange = async (user: AdminUser, role: string) => {
    await updateUser(user.id, { role });
  };

  const handleActiveChange = async (user: AdminUser, isActive: boolean) => {
    await updateUser(user.id, { is_active: isActive });
  };

  const columns: ColumnsType<AdminUser> = useMemo(
    () => [
      {
        title: 'Email',
        dataIndex: 'email',
        key: 'email',
        ellipsis: true,
        width: 220,
      },
      {
        title: 'Имя',
        dataIndex: 'name',
        key: 'name',
        ellipsis: true,
        width: 180,
      },
      {
        title: 'Роль',
        dataIndex: 'role',
        key: 'role',
        width: 160,
        render: (value: string, record) => (
          <Select
            size="small"
            value={value}
            style={{ width: '100%' }}
            onChange={(v) => handleRoleChange(record, v)}
            options={ROLES.map((r) => ({ value: r, label: r }))}
          />
        ),
      },
      {
        title: 'Активен',
        dataIndex: 'is_active',
        key: 'is_active',
        width: 110,
        render: (v: boolean, record) => (
          <Switch checked={v} onChange={(checked) => handleActiveChange(record, checked)} />
        ),
      },
      {
        title: 'Создан',
        dataIndex: 'created_at',
        key: 'created_at',
        width: 190,
        render: (v: string) => {
          const d = new Date(v);
          const formatted = isNaN(d.getTime())
            ? v
            : d.toLocaleString('ru-RU', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });
          return <span>{formatted}</span>;
        },
      },
      {
        title: 'Статус',
        key: 'status',
        width: 120,
        render: (_: unknown, r: AdminUser) =>
          r.is_active ? <Tag color="green">Активен</Tag> : <Tag color="default">Отключён</Tag>,
      },
    ],
    [handleRoleChange, handleActiveChange],
  );

  return (
    <div>
      <Space style={{ marginBottom: 12, justifyContent: 'space-between', width: '100%' }}>
        <Space size="middle">
          <span>Фильтр по роли:</span>
          <Select
            allowClear
            size="small"
            style={{ width: 160 }}
            placeholder="Все роли"
            value={roleFilter}
            onChange={(v) => handleRoleFilterChange(v || undefined)}
            options={ROLES.map((r) => ({ value: r, label: r }))}
          />
        </Space>
        <Space size="small">
          <Typography.Text type="secondary">Поиск по email:</Typography.Text>
          <Input.Search
            allowClear
            placeholder="пример@почта.ru"
            size="small"
            onSearch={handleEmailSearch}
            style={{ width: 220 }}
          />
        </Space>
      </Space>
      <ResizableTable<AdminUser>
        rowKey="id"
        columns={columns}
        dataSource={users}
        loading={loadingUsers}
        pagination={{
          total: usersTotal,
          pageSize,
          current: page,
          showSizeChanger: false,
          onChange: (p) => setPage(p),
        }}
        size="small"
        scroll={{ x: 900 }}
      />
    </div>
  );
}

