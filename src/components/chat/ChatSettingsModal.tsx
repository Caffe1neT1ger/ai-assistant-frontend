import { useEffect, useState, useCallback } from 'react';
import { Form, Input, InputNumber, Modal, Select, Slider, Switch, Tabs, Tooltip } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import { api } from '@/api/client';
import { useAgentsStore } from '@/stores/agents.store';
import type { SessionSettings } from '@/stores/chat.store';

const AGENT_OPTIONS_KEY = 'chat_agent_options';

/** Параметры, передаваемые в options при вызове агента (backend: SendMessageRequest.options, _build_effective_options). */
export interface AgentOptions {
  system_prompt?: string | null;
  temperature?: number | null;
  top_p?: number | null;
  model?: string | null;
  max_tokens?: number | null;
}

function getStoredAgentOptions(sessionId: string): Record<string, AgentOptions> {
  try {
    const raw = localStorage.getItem(`${AGENT_OPTIONS_KEY}_${sessionId}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function setStoredAgentOptions(sessionId: string, opts: Record<string, AgentOptions>) {
  try {
    localStorage.setItem(`${AGENT_OPTIONS_KEY}_${sessionId}`, JSON.stringify(opts));
  } catch {
    // ignore
  }
}

function hasAnyOption(stored: AgentOptions): boolean {
  return !!(
    stored.system_prompt != null ||
    stored.temperature != null ||
    stored.top_p != null ||
    stored.model != null ||
    stored.max_tokens != null
  );
}

export function getAgentOptionsForSend(sessionId: string, agentId: string | null): AgentOptions | undefined {
  if (!agentId) return undefined;
  const stored = getStoredAgentOptions(sessionId)[agentId];
  return stored && hasAnyOption(stored) ? stored : undefined;
}

interface ChatSettingsModalProps {
  open: boolean;
  sessionId: string | null;
  initialSettings: SessionSettings | null;
  onCancel: () => void;
  onSave: (sessionId: string, patch: Partial<SessionSettings>) => Promise<void>;
  loadSettings: (sessionId: string) => Promise<void>;
}

export function ChatSettingsModal({
  open,
  sessionId,
  initialSettings,
  onCancel,
  onSave,
  loadSettings,
}: ChatSettingsModalProps) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [perAgentOptions, setPerAgentOptions] = useState<Record<string, AgentOptions>>({});
  /** Список моделей по agent_id (загружается из GET /api/v1/agents/{id}/models для llm/rag). */
  const [modelsByAgentId, setModelsByAgentId] = useState<Record<string, string[]>>({});
  /** Список моделей Cloud.ru FM для llm-agent (глобальная модель по умолчанию). */
  const [globalModels, setGlobalModels] = useState<string[]>([]);
  /** Полный системный промпт Master Agent (для подсказки в общих настройках). */
  const [masterSystemPrompt, setMasterSystemPrompt] = useState<string | null>(null);
  const { items: agents, fetchAgents } = useAgentsStore();
  const contextSize = Form.useWatch('context_size', form) ?? 5;
  const temperatureVal = Form.useWatch('temperature', form);
  const topPVal = Form.useWatch('top_p', form);

  useEffect(() => {
    if (open) fetchAgents();
  }, [open, fetchAgents]);

  useEffect(() => {
    if (!open || !agents.length) return;
    const llmOrRag = agents.filter((a) => a.type === 'llm' || a.type === 'rag');
    llmOrRag.forEach((agent) => {
      api
        .get<{ models: string[] }>(`/api/v1/agents/${agent.id}/models`)
        .then(({ data }) =>
          setModelsByAgentId((prev) => ({
            ...prev,
            [agent.id]: Array.isArray(data?.models) ? data.models : [],
          }))
        )
        .catch(() => {
          setModelsByAgentId((prev) => ({ ...prev, [agent.id]: [] }));
        });
    });
    const llmAgent = agents.find((a) => a.id === 'agent-llm' || a.type === 'llm');
    if (llmAgent) {
      api
        .get<{ models: string[] }>(`/api/v1/agents/${llmAgent.id}/models`)
        .then(({ data }) => {
          setGlobalModels(Array.isArray(data?.models) ? data.models : []);
        })
        .catch(() => setGlobalModels([]));
    }
    const masterAgent = agents.find((a) => a.id === 'agent-master' || a.name === 'Master Agent');
    if (masterAgent) {
      api
        .get<{ config?: { default_system_prompt?: string | null } | null }>(
          `/api/v1/agents/${masterAgent.id}`
        )
        .then(({ data }) => {
          setMasterSystemPrompt(data.config?.default_system_prompt ?? null);
        })
        .catch(() => setMasterSystemPrompt(null));
    }
  }, [open, agents]);

  useEffect(() => {
    if (open && sessionId) {
      loadSettings(sessionId);
      setPerAgentOptions(getStoredAgentOptions(sessionId));
    }
  }, [open, sessionId, loadSettings]);

  useEffect(() => {
    if (open && initialSettings) {
      form.setFieldsValue({
        context_size: initialSettings.context_size,
        streaming: initialSettings.streaming,
        master_additional_prompt: initialSettings.master_additional_prompt ?? '',
        temperature: initialSettings.temperature ?? 0.7,
        top_p: initialSettings.top_p ?? 1,
        model: initialSettings.model ?? undefined,
      });
    }
  }, [open, initialSettings, form]);

  const updateAgentOption = useCallback((agentId: string, field: keyof AgentOptions, value: string | number | null) => {
    setPerAgentOptions((prev) => ({
      ...prev,
      [agentId]: {
        ...(prev[agentId] ?? {}),
        [field]: value === '' ? null : value,
      },
    }));
  }, []);

  const handleOk = async () => {
    if (!sessionId) return;
    try {
      const values = await form.validateFields();
      setSaving(true);
      await onSave(sessionId, {
        context_size: values.context_size,
        streaming: values.streaming,
        master_additional_prompt: values.master_additional_prompt || null,
        temperature: values.temperature ?? null,
        top_p: values.top_p ?? null,
        model: values.model || null,
      });
      setStoredAgentOptions(sessionId, perAgentOptions);
      onCancel();
    } finally {
      setSaving(false);
    }
  };

  const sliderInputStyle = { display: 'flex', alignItems: 'center', gap: 16 };
  const numInputStyle = { width: 72 };

  const tabItems = [
    {
      key: 'global',
      label: 'Общие',
      children: (
        <>
          <Form.Item
            label={
              <span>
                Максимальное количество сообщений в контексте
                <Tooltip title="Сколько последних сообщений диалога передавать агенту (1–100).">
                  <InfoCircleOutlined style={{ marginLeft: 6, color: 'var(--color-text-secondary)' }} />
                </Tooltip>
              </span>
            }
          >
            <div style={sliderInputStyle}>
              <Slider
                min={1}
                max={100}
                style={{ flex: 1 }}
                value={contextSize}
                onChange={(v) => form.setFieldsValue({ context_size: v })}
              />
              <Form.Item name="context_size" noStyle rules={[{ required: true }]}>
                <InputNumber min={1} max={100} style={numInputStyle} />
              </Form.Item>
            </div>
          </Form.Item>
          <Form.Item name="streaming" label="Потоковый вывод" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item
            label={
              <span>
                Temperature
                <Tooltip title="Случайность ответов (0–2).">
                  <InfoCircleOutlined style={{ marginLeft: 6, color: 'var(--color-text-secondary)' }} />
                </Tooltip>
              </span>
            }
          >
            <div style={sliderInputStyle}>
              <Slider
                min={0}
                max={2}
                step={0.1}
                style={{ flex: 1 }}
                value={temperatureVal ?? 0.7}
                onChange={(v) => form.setFieldsValue({ temperature: v })}
              />
              <Form.Item name="temperature" noStyle>
                <InputNumber min={0} max={2} step={0.1} style={numInputStyle} />
              </Form.Item>
            </div>
          </Form.Item>
          <Form.Item
            label={
              <span>
                Top P
                <Tooltip title="Nucleus sampling (0–1).">
                  <InfoCircleOutlined style={{ marginLeft: 6, color: 'var(--color-text-secondary)' }} />
                </Tooltip>
              </span>
            }
          >
            <div style={sliderInputStyle}>
              <Slider
                min={0}
                max={1}
                step={0.05}
                style={{ flex: 1 }}
                value={topPVal ?? 1}
                onChange={(v) => form.setFieldsValue({ top_p: v })}
              />
              <Form.Item name="top_p" noStyle>
                <InputNumber min={0} max={1} step={0.05} style={numInputStyle} />
              </Form.Item>
            </div>
          </Form.Item>
          <Form.Item name="model" label="Модель (по умолчанию)">
            <Select
              allowClear
              showSearch
              placeholder="Модель Cloud.ru FM (если не задана в агенте)"
              options={globalModels.map((m) => ({ label: m, value: m }))}
              style={{ width: '100%' }}
            />
          </Form.Item>
          <Form.Item
            name="master_additional_prompt"
            label={
              <span>
                Доп. промпт для Master Agent
                <Tooltip
                  placement="top"
                  trigger={['click']}
                  title={
                    <div
                      style={{
                        maxWidth: 520,
                        maxHeight: 320,
                        overflow: 'auto',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {masterSystemPrompt ||
                        'Системный промпт Master Agent не удалось загрузить или он не задан.'}
                    </div>
                  }
                >
                  <InfoCircleOutlined
                    style={{
                      marginLeft: 6,
                      color: 'var(--color-text-secondary)',
                      cursor: 'pointer',
                    }}
                  />
                </Tooltip>
              </span>
            }
          >
            <Input.TextArea
              rows={4}
              placeholder="Дополнение к системному промпту Master Agent (не заменяет его, а добавляется в конец)"
            />
          </Form.Item>
        </>
      ),
    },
    ...agents.filter((agent) => agent.name !== 'Master Agent').map((agent) => {
      const opts = perAgentOptions[agent.id] ?? {};
      const isLlmOrRag = agent.type === 'llm' || agent.type === 'rag';
      const tempVal = opts.temperature ?? undefined;
      const topPValAgent = opts.top_p ?? undefined;
      return {
        key: `agent_${agent.id}`,
        label: agent.name,
        children: (
          <div key={agent.id}>
            <Form.Item
              label="Системный промпт (дополнение)"
              extra="Дополнение к базовому системному промпту агента, а не его полная замена. Базовый промпт задаётся в конфигурации агента."
            >
              <Input.TextArea
                rows={3}
                placeholder="Дополнительные инструкции к системному промпту агента"
                value={opts.system_prompt ?? ''}
                onChange={(e) => updateAgentOption(agent.id, 'system_prompt', e.target.value || '')}
              />
            </Form.Item>
            <Form.Item
              label={
                <span>
                  Temperature
                  <Tooltip title="Случайность ответов (0–2).">
                    <InfoCircleOutlined style={{ marginLeft: 6, color: 'var(--color-text-secondary)' }} />
                  </Tooltip>
                </span>
              }
            >
              <div style={sliderInputStyle}>
                <Slider
                  min={0}
                  max={2}
                  step={0.1}
                  style={{ flex: 1 }}
                  value={tempVal ?? 0.7}
                  onChange={(v) => updateAgentOption(agent.id, 'temperature', v ?? null)}
                />
                <InputNumber
                  min={0}
                  max={2}
                  step={0.1}
                  style={numInputStyle}
                  value={tempVal ?? 0.7}
                  onChange={(v) => updateAgentOption(agent.id, 'temperature', v ?? null)}
                />
              </div>
            </Form.Item>
            {isLlmOrRag && (
              <>
                <Form.Item
                  label={
                    <span>
                      Top P
                      <Tooltip title="Nucleus sampling (0–1).">
                        <InfoCircleOutlined style={{ marginLeft: 6, color: 'var(--color-text-secondary)' }} />
                      </Tooltip>
                    </span>
                  }
                >
                  <div style={sliderInputStyle}>
                    <Slider
                      min={0}
                      max={1}
                      step={0.05}
                      style={{ flex: 1 }}
                      value={topPValAgent ?? 1}
                      onChange={(v) => updateAgentOption(agent.id, 'top_p', v ?? null)}
                    />
                    <InputNumber
                      min={0}
                      max={1}
                      step={0.05}
                      style={numInputStyle}
                      value={topPValAgent ?? 1}
                      onChange={(v) => updateAgentOption(agent.id, 'top_p', v ?? null)}
                    />
                  </div>
                </Form.Item>
                <Form.Item label="Модель Cloud.ru FM">
                  <Select
                    allowClear
                    showSearch
                    placeholder="Выберите модель"
                    options={(modelsByAgentId[agent.id] ?? []).map((m) => ({ label: m, value: m }))}
                    value={opts.model ?? undefined}
                    onChange={(v) => updateAgentOption(agent.id, 'model', v ?? null)}
                    style={{ width: '100%' }}
                  />
                </Form.Item>
              </>
            )}
            <Form.Item label="Max tokens">
              <InputNumber
                min={1}
                max={100000}
                style={{ width: '100%' }}
                placeholder="Макс. длина ответа в токенах"
                value={opts.max_tokens ?? undefined}
                onChange={(v) => updateAgentOption(agent.id, 'max_tokens', v ?? null)}
              />
            </Form.Item>
          </div>
        ),
      };
    }),
  ];

  return (
    <Modal
      title="Настройки чата"
      open={open}
      onOk={handleOk}
      onCancel={onCancel}
      okText="Сохранить"
      confirmLoading={saving}
      width={800}
      destroyOnClose
    >
      <Form
          form={form}
          layout="vertical"
          initialValues={{
            context_size: 5,
            streaming: false,
            temperature: 0.7,
            top_p: 1,
          }}
        >
        <Tabs items={tabItems} />
      </Form>
    </Modal>
  );
}
