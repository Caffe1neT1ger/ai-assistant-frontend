import { Button, Input } from 'antd';
import { SendOutlined, CloseOutlined } from '@ant-design/icons';
import { useState } from 'react';
import styles from './ChatInput.module.css';

const { TextArea } = Input;

interface ChatInputProps {
  disabled?: boolean;
  onSend: (text: string) => void;
  placeholder?: string;
  canStop?: boolean;
  onStop?: () => void;
}

export function ChatInput({
  disabled,
  onSend,
  placeholder = 'Введите сообщение...',
  canStop,
  onStop,
}: ChatInputProps) {
  const [value, setValue] = useState('');

  const handleSend = () => {
    const text = value.trim();
    if (!text || disabled) return;
    onSend(text);
    setValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className={styles.wrapper}>
      <TextArea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder ?? 'Введите сообщение...'}
        disabled={disabled}
        autoSize={{ minRows: 1, maxRows: 4 }}
        className={styles.textarea}
        style={{
          borderColor: 'var(--color-border)',
          color: 'var(--color-text)',
          background: 'var(--color-bg-container)',
          fontSize: '1rem',
        }}
      />
      <Button
        type={canStop ? 'default' : 'primary'}
        danger={!!canStop}
        icon={canStop ? <CloseOutlined /> : <SendOutlined />}
        onClick={canStop ? onStop : handleSend}
        disabled={!canStop && (disabled || !value.trim())}
        className={styles.btn}
        style={{
          background: canStop ? 'var(--color-bg-elevated)' : 'var(--color-primary)',
          borderColor: canStop ? 'var(--color-border-secondary)' : 'var(--color-primary)',
          fontSize: '1rem',
          borderRadius: '999px',
          width: 40,
          height: 40,
          paddingInline: 0,
        }}
      />
    </div>
  );
}
