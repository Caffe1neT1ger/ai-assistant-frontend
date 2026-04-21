import { Button, Checkbox, Divider, Dropdown, message, Modal, Space, Typography } from 'antd';
import type { MenuProps } from 'antd';
import type { TableColumnsType } from 'antd';
import { DeleteOutlined, EditOutlined, EllipsisOutlined, PlusOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import type { AdminRoutingRule } from '@/stores/admin.store';
import { useAdminStore } from '@/stores/admin.store';
import { RuleFormModal } from './RuleFormModal';
import { ResizableTable } from './ResizableTable';

export function AdminRoutingRulesTab() {
  const {
    rules,
    agents,
    loadingRules,
    fetchRules,
    fetchAgents,
    createRule,
    updateRule,
    deleteRule,
    updateAgent,
  } = useAdminStore();

  useEffect(() => {
    fetchRules();
    fetchAgents();
  }, [fetchRules, fetchAgents]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AdminRoutingRule | null>(null);
  const [savingDelegates, setSavingDelegates] = useState(false);
  const [delegateSelection, setDelegateSelection] = useState<string[]>([]);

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
  const masterAgent = agents.find((a) => a.agent_id === 'agent-master');
  const llmAgent = agents.find((a) => a.agent_id === 'agent-llm');
  const groupValue = llmAgent
    ? Array.from(new Set([llmAgent.agent_id, ...delegateSelection]))
    : delegateSelection;
  const allDelegateCandidates = agents.filter(
    (a) => a.agent_id !== 'agent-master' && a.agent_id !== 'agent-llm' && !!a.is_enabled
  );
  const configuredDelegateIdsRaw = (masterAgent?.config as { delegate_agent_ids?: unknown } | undefined)
    ?.delegate_agent_ids;
  const configuredDelegateIds = Array.isArray(configuredDelegateIdsRaw)
    ? configuredDelegateIdsRaw.filter((v): v is string => typeof v === 'string')
    : [];

  const delegateableAgentIds = new Set(
    rules.filter((r) => r.is_active).map((r) => r.agent_id)
  );
  const delegateableAgents = agents.filter(
    (a) => delegateableAgentIds.has(a.id) && a.agent_id !== 'agent-master' && a.agent_id !== 'agent-llm'
  );

  useEffect(() => {
    if (configuredDelegateIds.length > 0) {
      setDelegateSelection(configuredDelegateIds);
      return;
    }
    // Когда явный список не задан, backend использует активные routing rules.
    // Отражаем это в UI, чтобы не было "пустого делегирования".
    setDelegateSelection(delegateableAgents.map((a) => a.agent_id));
  }, [configuredDelegateIdsRaw, agents.length, rules.length]);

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
      <Typography.Paragraph style={{ marginBottom: 8 }}>
        Настройки Мастер-агента: активные правила маршрутизации и список агентов, которым
        разрешено делегирование через `LLM Router`.
      </Typography.Paragraph>
      <Typography.Paragraph type="secondary" style={{ marginBottom: 12 }}>
        Сейчас для делегирования доступны:{' '}
        {delegateableAgents.length
          ? delegateableAgents.map((a) => `${a.name} (${a.agent_id})`).join(', ')
          : 'нет активных агентов'}
      </Typography.Paragraph>
      <Space direction="vertical" style={{ width: '100%', marginBottom: 16 }}>
        <Typography.Text strong>Список агентов для делегирования через LLM Router</Typography.Text>
        <Checkbox.Group
          value={groupValue}
          disabled={!masterAgent || savingDelegates}
          style={{ width: '100%' }}
          onChange={(values) =>
            setDelegateSelection(
              values
                .filter((v): v is string => typeof v === 'string')
                .filter((id) => id !== llmAgent?.agent_id)
            )
          }
        >
          <Space
            direction="vertical"
            style={{
              width: '100%',
              maxHeight: 260,
              overflowY: 'auto',
              border: '1px solid var(--color-border)',
              borderRadius: 8,
              padding: 8,
            }}
          >
            {llmAgent && (
              <Checkbox value={llmAgent.agent_id} checked disabled>
                <Typography.Text>{llmAgent.name}</Typography.Text>{' '}
                <Typography.Text type="secondary">({llmAgent.agent_id})</Typography.Text>{' '}
                <Typography.Text type="secondary">— всегда выбран</Typography.Text>
              </Checkbox>
            )}
            {allDelegateCandidates.map((a) => (
              <Checkbox key={a.id} value={a.agent_id}>
                <Typography.Text>{a.name}</Typography.Text>{' '}
                <Typography.Text type="secondary">({a.agent_id})</Typography.Text>
              </Checkbox>
            ))}
          </Space>
        </Checkbox.Group>
        <Space>
          <Button
            type="primary"
            loading={savingDelegates}
            disabled={!masterAgent}
            onClick={async () => {
              if (!masterAgent) {
                message.error('Не найден agent-master');
                return;
              }
              try {
                setSavingDelegates(true);
                const currentConfig = (masterAgent.config as Record<string, unknown> | null) ?? {};
                await updateAgent(masterAgent.id, {
                  config: {
                    ...currentConfig,
                    delegate_agent_ids: delegateSelection,
                  },
                });

                // Явно синхронизируем правила в UI:
                // для агентов, снятых из делегирования, выключаем их rules.
                const selected = new Set(delegateSelection);
                const deactivatePromises = rules
                  .filter((r) => r.is_active && r.agent_agent_id && !selected.has(r.agent_agent_id))
                  .map((r) => updateRule(r.id, { is_active: false }));
                if (deactivatePromises.length) {
                  await Promise.all(deactivatePromises);
                }

                message.success('Список делегирования обновлён');
                await Promise.all([fetchAgents(), fetchRules()]);
              } catch (e: unknown) {
                const err = e as { response?: { data?: { detail?: string } } };
                message.error(err?.response?.data?.detail ?? 'Не удалось обновить список делегирования');
              } finally {
                setSavingDelegates(false);
              }
            }}
          >
            Сохранить список
          </Button>
          <Button
            onClick={() => setDelegateSelection(configuredDelegateIds)}
            disabled={savingDelegates}
          >
            Отменить
          </Button>
        </Space>
        <Typography.Text type="secondary">
          Если список заполнен, LLM Agent делегирует только этим агентам. Если пустой — используется список из
          активных правил маршрутизации.
        </Typography.Text>
      </Space>
      <Divider style={{ margin: '8px 0 16px' }} />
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
