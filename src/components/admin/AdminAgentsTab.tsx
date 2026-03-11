import { Button, Dropdown, message, Modal, Space, Tag, Tooltip, Typography } from 'antd';
import type { MenuProps } from 'antd';
import {
  CheckCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  EllipsisOutlined,
  PlusOutlined,
  StopOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useEffect, useState } from 'react';
import type { TableColumnsType } from 'antd';
import type { AdminAgent } from '@/stores/admin.store';
import { useAdminStore } from '@/stores/admin.store';
import { api } from '@/api/client';
import { AgentFormModal } from './AgentFormModal';
import { ResizableTable } from './ResizableTable';

export function AdminAgentsTab() {
  const {
    agents,
    loadingAgents,
    fetchAgents,
    createAgent,
    updateAgent,
    deleteAgent,
    enableAgent,
    disableAgent,
  } = useAdminStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AdminAgent | null>(null);
  const [healthCheckingId, setHealthCheckingId] = useState<string | null>(null);

  const handleHealthCheck = async (agentId: string) => {
    setHealthCheckingId(agentId);
    try {
      const { data } = await api.get<{ status: string; message?: string }>(
        `/api/v1/agents/${agentId}/health`
      );
      const ok = data?.status === 'ok' || data?.status === 'healthy';
      if (ok) {
        message.success(`Агент ${agentId}: доступен`);
      } else {
        message.warning(`Агент ${agentId}: ${data?.message ?? data?.status ?? 'нет ответа'}`);
      }
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      message.error(`Агент ${agentId}: ${err?.response?.data?.detail ?? 'недоступен'}`);
    } finally {
      setHealthCheckingId(null);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  const handleCreate = () => {
    setEditingAgent(null);
    setModalOpen(true);
  };

  const handleEdit = (record: AdminAgent) => {
    setEditingAgent(record);
    setModalOpen(true);
  };

  const handleModalSubmit = async (values: {
    agent_id: string;
    name: string;
    description?: string;
    agent_type?: string;
    is_enabled?: boolean;
    is_protected?: boolean;
    category?: string;
    required_roles?: string[];
    config?: Record<string, unknown>;
    timeout?: number;
  }) => {
    try {
      if (editingAgent) {
        await updateAgent(editingAgent.id, values);
        message.success('Агент обновлён');
      } else {
        await createAgent(values);
        message.success('Агент создан');
      }
      setModalOpen(false);
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      message.error(err?.response?.data?.detail ?? 'Ошибка');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAgent(id);
      message.success('Агент удалён');
    } catch (e: unknown) {
      const err = e as { response?: { status?: number; data?: { detail?: string } } };
      if (err?.response?.status === 403) {
        message.error(err?.response?.data?.detail ?? 'Нельзя удалить защищённого агента');
      } else {
        message.error(err?.response?.data?.detail ?? 'Ошибка удаления');
      }
    }
  };

  const handleEnable = async (id: string) => {
    try {
      await enableAgent(id);
      message.success('Агент включён');
    } catch {
      message.error('Ошибка');
    }
  };

  const handleDisable = async (id: string) => {
    try {
      await disableAgent(id);
      message.success('Агент отключён');
    } catch {
      message.error('Ошибка');
    }
  };

  const columns: TableColumnsType<AdminAgent> = [
    {
      title: 'agent_id',
      dataIndex: 'agent_id',
      key: 'agent_id',
      width: 140,
      ellipsis: true,
      render: (v: string) => <span style={{ color: 'var(--color-text)' }}>{v}</span>,
    },
    {
      title: 'Название',
      dataIndex: 'name',
      key: 'name',
      width: 160,
      ellipsis: true,
      render: (v: string) => <span style={{ color: 'var(--color-text)' }}>{v}</span>,
    },
    {
      title: 'Тип',
      dataIndex: 'type',
      key: 'type',
      width: 110,
    },
    {
      title: 'Категория',
      dataIndex: 'category',
      key: 'category',
      width: 120,
      ellipsis: true,
    },
    {
      title: 'Роли',
      key: 'required_roles',
      width: 180,
      render: (_: unknown, r: AdminAgent) =>
        r.required_roles && r.required_roles.length > 0 ? (
          <Space size={4} wrap>
            {r.required_roles.map((role) => (
              <Tag key={role}>{role}</Tag>
            ))}
          </Space>
        ) : (
          <span style={{ color: 'var(--color-text-secondary)' }}>Все</span>
        ),
    },
    {
      title: 'Таймаут, c',
      dataIndex: 'timeout',
      key: 'timeout',
      width: 100,
    },
    {
      title: 'Статус',
      key: 'status',
      width: 120,
      render: (_: unknown, r: AdminAgent) =>
        r.is_enabled ? (
          <Tag color="green">Включён</Tag>
        ) : (
          <Tag color="default">Выключен</Tag>
        ),
    },
    {
      title: 'Health',
      key: 'health',
      width: 100,
      render: (_: unknown, r: AdminAgent) => (
        <Tooltip title="Проверить доступность агента">
          <Button
            type="text"
            size="small"
            icon={<ThunderboltOutlined />}
            loading={healthCheckingId === r.id}
            onClick={() => handleHealthCheck(r.agent_id)}
          >
            Проверить
          </Button>
        </Tooltip>
      ),
    },
    {
      title: 'Защита',
      key: 'protected',
      width: 90,
      render: (_: unknown, r: AdminAgent) =>
        r.is_protected ? <Tag color="orange">Да</Tag> : null,
    },
    {
      title: '',
      key: 'actions',
      width: 56,
      align: 'center',
      render: (_: unknown, r: AdminAgent) => {
        const items: MenuProps['items'] = [
          {
            key: 'toggle',
            icon: r.is_enabled ? <StopOutlined /> : <CheckCircleOutlined />,
            label: r.is_enabled ? 'Выключить' : 'Включить',
            onClick: () => (r.is_enabled ? handleDisable(r.id) : handleEnable(r.id)),
          },
          {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Изменить',
            onClick: () => handleEdit(r),
          },
          ...(!r.is_protected
            ? [
                {
                  key: 'delete',
                  icon: <DeleteOutlined />,
                  label: 'Удалить',
                  danger: true,
                  onClick: () => {
                    Modal.confirm({
                      title: 'Удалить агента?',
                      okText: 'Да',
                      cancelText: 'Нет',
                      onOk: () => handleDelete(r.id),
                    });
                  },
                },
              ]
            : []),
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
          Добавить агента
        </Button>
        <Typography.Text type="secondary" style={{ display: 'block', marginTop: 6, fontSize: 12 }}>
          Новые агенты добавляются только через форму — укажите Agent ID, Service URL (хост:порт) и при необходимости промпт. Правки кода не требуются.
        </Typography.Text>
      </div>
      <ResizableTable<AdminAgent>
        rowKey="id"
        columns={columns}
        dataSource={agents}
        loading={loadingAgents}
        pagination={{ pageSize: 10, showSizeChanger: false }}
        size="small"
        scroll={{ x: 1200 }}
      />
      <AgentFormModal
        open={modalOpen}
        initial={editingAgent ?? undefined}
        onCancel={() => setModalOpen(false)}
        onFinish={handleModalSubmit}
      />
    </>
  );
}
