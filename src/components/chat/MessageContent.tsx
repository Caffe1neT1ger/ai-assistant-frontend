import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Button } from 'antd';
import { CopyOutlined, CheckOutlined } from '@ant-design/icons';
import type { Components } from 'react-markdown';
import styles from './MessageContent.module.css';

interface MessageContentProps {
  content: string;
}

function getCodeString(children: React.ReactNode): string {
  if (typeof children === 'string') return children;
  if (Array.isArray(children)) return children.map(getCodeString).join('');
  if (children && typeof children === 'object' && 'props' in children)
    return getCodeString((children as React.ReactElement).props.children);
  return String(children ?? '');
}

function CodeBlock({ children, className }: { children?: React.ReactNode; className?: string }) {
  const [copied, setCopied] = useState(false);
  const isBlock = className?.startsWith('language-') || (className && className !== '');
  const code = getCodeString(children);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code.trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isBlock) {
    return (
      <div className={styles.codeBlockWrap}>
        <Button
          type="text"
          size="small"
          icon={copied ? <CheckOutlined /> : <CopyOutlined />}
          onClick={handleCopy}
          className={styles.copyBtn}
        >
          {copied ? 'Скопировано' : 'Копировать'}
        </Button>
        <pre className={styles.codeBlock}>
          <code>{code}</code>
        </pre>
      </div>
    );
  }
  return <code className={styles.inlineCode}>{children}</code>;
}

const components: Components = {
  code: ({ className, children }) => {
    const isBlock = className != null && className !== '';
    return isBlock ? (
      <CodeBlock className={className}>{children}</CodeBlock>
    ) : (
      <code className={styles.inlineCode}>{children}</code>
    );
  },
  table: ({ children }) => (
    <div className={styles.tableWrap}>
      <table className={styles.table}>{children}</table>
    </div>
  ),
  th: ({ children }) => <th className={styles.th}>{children}</th>,
  td: ({ children }) => <td className={styles.td}>{children}</td>,
  thead: ({ children }) => <thead className={styles.thead}>{children}</thead>,
  tbody: ({ children }) => <tbody>{children}</tbody>,
};

export function MessageContent({ content }: MessageContentProps) {
  return (
    <div className={styles.markdown}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
