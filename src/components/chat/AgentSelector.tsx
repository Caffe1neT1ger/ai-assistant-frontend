import { Select, Typography } from 'antd';
import { useAgentsStore } from '@/stores/agents.store';
import { useEffect } from 'react';
import styles from './AgentSelector.module.css';

interface AgentSelectorProps {
  value: string | null;
  onChange: (agentId: string | null) => void;
  placeholder?: string;
}

export function AgentSelector({
  value,
  onChange,
  placeholder = 'Выберите агента (опционально)',
}: AgentSelectorProps) {
  const { items, isLoading, fetchAgents } = useAgentsStore();

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  return (
    <div className={styles.wrapper}>
      <Typography.Text
        type="secondary"
        style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginRight: 8 }}
      >
        Агент:
      </Typography.Text>
      <Select
        value={value || undefined}
        onChange={(v) => onChange(v ?? null)}
        placeholder={placeholder}
        allowClear
        loading={isLoading}
        optionFilterProp="label"
        options={items.map((a) => ({
          value: a.id,
          label: a.name,
        }))}
        style={{ minWidth: 180 }}
        className={styles.select}
      />
    </div>
  );
}
