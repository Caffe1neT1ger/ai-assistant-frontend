import { useEffect, useState } from 'react';
import { DatePicker, Select, Space, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import type { AdminAuditLog } from '@/stores/admin.store';
import { useAdminStore } from '@/stores/admin.store';
import { ResizableTable } from './ResizableTable';

const PAGE_SIZE = 20;

const ACTION_OPTIONS = [
  { value: 'login_success', label: 'login_success' },
  { value: 'login_failed', label: 'login_failed' },
  { value: 'admin_update_user', label: 'admin_update_user' },
  { value: 'agent_create', label: 'agent_create' },
  { value: 'agent_update', label: 'agent_update' },
  { value: 'agent_delete', label: 'agent_delete' },
  { value: 'agent_enable', label: 'agent_enable' },
  { value: 'agent_disable', label: 'agent_disable' },
  { value: 'routing_rule_create', label: 'routing_rule_create' },
  { value: 'routing_rule_update', label: 'routing_rule_update' },
  { value: 'routing_rule_delete', label: 'routing_rule_delete' },
];

const RESOURCE_OPTIONS = [
  { value: 'user', label: 'user' },
  { value: 'agent', label: 'agent' },
  { value: 'routing_rule', label: 'routing_rule' },
];

export function AdminAuditTab() {
  const { auditLogs, auditLogsTotal, loadingAuditLogs, fetchAuditLogs } = useAdminStore();
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState<string | undefined>();
  const [resourceTypeFilter, setResourceTypeFilter] = useState<string | undefined>();
  const [createdFrom, setCreatedFrom] = useState<string | undefined>();
  const [createdTo, setCreatedTo] = useState<string | undefined>();

  useEffect(() => {
    fetchAuditLogs({
      offset: (page - 1) * PAGE_SIZE,
      limit: PAGE_SIZE,
      action: actionFilter,
      resource_type: resourceTypeFilter,
      created_from: createdFrom,
      created_to: createdTo,
    });
  }, [fetchAuditLogs, page, actionFilter, resourceTypeFilter, createdFrom, createdTo]);

  const columns: TableColumnsType<AdminAuditLog> = [
    {
      title: 'Дата',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 170,
      render: (v: string) => {
        const d = new Date(v);
        return isNaN(d.getTime())
          ? v
          : d.toLocaleString('ru-RU', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });
      },
    },
    {
      title: 'User ID',
      dataIndex: 'user_id',
      key: 'user_id',
      width: 280,
      ellipsis: true,
    },
    {
      title: 'Действие',
      dataIndex: 'action',
      key: 'action',
      width: 160,
    },
    {
      title: 'Ресурс',
      dataIndex: 'resource_type',
      key: 'resource_type',
      width: 120,
    },
    {
      title: 'Resource ID',
      dataIndex: 'resource_id',
      key: 'resource_id',
      width: 280,
      ellipsis: true,
    },
    {
      title: 'Детали',
      key: 'details',
      width: 200,
      ellipsis: true,
      render: (_: unknown, r: AdminAuditLog) =>
        r.details && Object.keys(r.details).length > 0 ? (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {JSON.stringify(r.details).slice(0, 80)}
            {(JSON.stringify(r.details).length > 80) ? '…' : ''}
          </Typography.Text>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <div>
      <Space style={{ marginBottom: 12 }} wrap>
        <Typography.Text type="secondary">Действие:</Typography.Text>
        <Select
          allowClear
          placeholder="Все"
          size="small"
          style={{ width: 180 }}
          value={actionFilter}
          onChange={setActionFilter}
          options={ACTION_OPTIONS}
        />
        <Typography.Text type="secondary">Тип ресурса:</Typography.Text>
        <Select
          allowClear
          placeholder="Все"
          size="small"
          style={{ width: 140 }}
          value={resourceTypeFilter}
          onChange={setResourceTypeFilter}
          options={RESOURCE_OPTIONS}
        />
        <Typography.Text type="secondary">Период:</Typography.Text>
        <DatePicker.RangePicker
          size="small"
          onChange={(_, dateStrings) => {
            setCreatedFrom(
              dateStrings[0] ? `${dateStrings[0]}T00:00:00.000Z` : undefined
            );
            setCreatedTo(
              dateStrings[1] ? `${dateStrings[1]}T23:59:59.999Z` : undefined
            );
          }}
          allowClear
        />
      </Space>
      <ResizableTable<AdminAuditLog>
        rowKey="id"
        columns={columns}
        dataSource={auditLogs}
        loading={loadingAuditLogs}
        size="small"
        scroll={{ x: 1100 }}
        pagination={{
          total: auditLogsTotal,
          pageSize: PAGE_SIZE,
          current: page,
          showSizeChanger: false,
          onChange: setPage,
        }}
      />
    </div>
  );
}
