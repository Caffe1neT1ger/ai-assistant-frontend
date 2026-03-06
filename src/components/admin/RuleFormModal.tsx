import { Form, Input, InputNumber, Modal, Select, Switch } from 'antd';
import type { AdminAgent, AdminRoutingRule } from '@/stores/admin.store';

interface RuleFormModalProps {
  open: boolean;
  agents: AdminAgent[];
  initial?: AdminRoutingRule;
  onCancel: () => void;
  onFinish: (values: {
    agent_id: string;
    keywords?: string[];
    patterns?: string[];
    priority?: number;
    confidence_threshold?: number;
    is_active?: boolean;
  }) => Promise<void>;
}

export function RuleFormModal({
  open,
  agents,
  initial,
  onCancel,
  onFinish,
}: RuleFormModalProps) {
  const [form] = Form.useForm();

  const handleOk = async () => {
    const values = await form.validateFields();
    const keywords = typeof values.keywords === 'string'
      ? values.keywords.split(',').map((s: string) => s.trim()).filter(Boolean)
      : values.keywords ?? [];
    const patterns = typeof values.patterns === 'string'
      ? values.patterns.split(',').map((s: string) => s.trim()).filter(Boolean)
      : values.patterns ?? [];
    await onFinish({
      agent_id: values.agent_id,
      keywords,
      patterns,
      priority: values.priority ?? 0,
      confidence_threshold: values.confidence_threshold ?? 0.7,
      is_active: values.is_active ?? true,
    });
  };

  return (
    <Modal
      title={initial ? 'Редактировать правило' : 'Новое правило маршрутизации'}
      open={open}
      onCancel={onCancel}
      onOk={handleOk}
      okText={initial ? 'Сохранить' : 'Создать'}
      destroyOnClose
      afterOpenChange={(visible) => {
        if (visible) {
          form.setFieldsValue({
            agent_id: initial?.agent_id ?? undefined,
            keywords: initial?.keywords?.join(', ') ?? '',
            patterns: initial?.patterns?.join(', ') ?? '',
            priority: initial?.priority ?? 0,
            confidence_threshold: initial?.confidence_threshold ?? 0.7,
            is_active: initial?.is_active ?? true,
          });
        }
      }}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="agent_id"
          label="Агент (UUID записи)"
          rules={[{ required: true, message: 'Выберите агента' }]}
        >
          <Select
            placeholder="Выберите агента"
            showSearch
            optionFilterProp="label"
            options={agents.map((a) => ({
              value: a.id,
              label: `${a.name} (${a.agent_id})`,
            }))}
            disabled={!!initial}
          />
        </Form.Item>
        <Form.Item name="keywords" label="Ключевые слова (через запятую)">
          <Input placeholder="слово1, слово2" />
        </Form.Item>
        <Form.Item name="patterns" label="Паттерны (через запятую)">
          <Input placeholder="regex1, regex2" />
        </Form.Item>
        <Form.Item name="priority" label="Приоритет">
          <InputNumber min={0} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="confidence_threshold" label="Порог уверенности (0–1)">
          <InputNumber min={0} max={1} step={0.1} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="is_active" label="Активно" valuePropName="checked">
          <Switch />
        </Form.Item>
      </Form>
    </Modal>
  );
}
