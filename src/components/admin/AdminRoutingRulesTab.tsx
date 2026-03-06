import { Button, Dropdown, message, Modal } from 'antd';
import type { MenuProps } from 'antd';
import type { TableColumnsType } from 'antd';
import { DeleteOutlined, EditOutlined, EllipsisOutlined, PlusOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import type { AdminRoutingRule } from '@/stores/admin.store';
import { useAdminStore } from '@/stores/admin.store';
import { RuleFormModal } from './RuleFormModal';
import { ResizableTable } from './ResizableTable';

export function AdminRoutingRulesTab() {
  const { rules, agents, loadingRules, fetchRules, fetchAgents, createRule, updateRule, deleteRule } =
    useAdminStore();

  useEffect(() => {
    fetchRules();
    fetchAgents();
  }, [fetchRules, fetchAgents]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AdminRoutingRule | null>(null);

  const handleCreate = () => {
    setEditingRule(null);
    setModalOpen(true);
  };

  const handleEdit = (record: AdminRoutingRule) => {
    setEditingRule(record);
    setModalOpen(true);
  };

  const handleModalSubmit = async (values: {
    agent_id: string;
    keywords?: string[];
    patterns?: string[];
    priority?: number;
    confidence_threshold?: number;
    is_active?: boolean;
  }) => {
    try {
      if (editingRule) {
        await updateRule(editingRule.id, values);
        message.success('Правило обновлено');
      } else {
        await createRule(values);
        message.success('Правило создано');
      }
      setModalOpen(false);
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      message.error(err?.response?.data?.detail ?? 'Ошибка');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteRule(id);
      message.success('Правило удалено');
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      message.error(err?.response?.data?.detail ?? 'Ошибка удаления');
    }
  };

  const agentMap = Object.fromEntries(agents.map((a) => [a.id, a.name]));

  const columns: TableColumnsType<AdminRoutingRule> = [
    {
      title: 'Агент',
      key: 'agent',
      width: 160,
      render: (_: unknown, r: AdminRoutingRule) =>
        agentMap[r.agent_id] ?? r.agent_agent_id ?? r.agent_id,
    },
    {
      title: 'Ключевые слова',
      dataIndex: 'keywords',
      key: 'keywords',
      width: 180,
      ellipsis: true,
      render: (v: string[]) => (v?.length ? v.join(', ') : '—'),
    },
    {
      title: 'Паттерны',
      dataIndex: 'patterns',
      key: 'patterns',
      width: 180,
      ellipsis: true,
      render: (v: string[]) => (v?.length ? v.join(', ') : '—'),
    },
    {
      title: 'Приоритет',
      dataIndex: 'priority',
      key: 'priority',
      width: 90,
    },
    {
      title: 'Активно',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 80,
      render: (v: boolean) => (v ? 'Да' : 'Нет'),
    },
    {
      title: '',
      key: 'actions',
      width: 56,
      align: 'center',
      render: (_: unknown, r: AdminRoutingRule) => {
        const items: MenuProps['items'] = [
          {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Изменить',
            onClick: () => handleEdit(r),
          },
          {
            key: 'delete',
            icon: <DeleteOutlined />,
            label: 'Удалить',
            danger: true,
            onClick: () => {
              Modal.confirm({
                title: 'Удалить правило?',
                okText: 'Да',
                cancelText: 'Нет',
                onOk: () => handleDelete(r.id),
              });
            },
          },
        ];
        return (
          <Dropdown menu={{ items }} trigger={['click']} placement="bottomRight">
            <Button type="text" size="small" icon={<EllipsisOutlined />} />
          </Dropdown>
        );
      },
    },
  ];

  return (
    <>
      <div style={{ marginBottom: 12 }}>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleCreate}
          style={{ background: 'var(--color-primary)', borderColor: 'var(--color-primary)' }}
        >
          Добавить правило
        </Button>
      </div>
      <ResizableTable<AdminRoutingRule>
        rowKey="id"
        columns={columns}
        dataSource={rules}
        loading={loadingRules}
        pagination={{ pageSize: 10, showSizeChanger: false }}
        size="small"
      />
      <RuleFormModal
        open={modalOpen}
        agents={agents}
        initial={editingRule ?? undefined}
        onCancel={() => setModalOpen(false)}
        onFinish={handleModalSubmit}
      />
    </>
  );
}
