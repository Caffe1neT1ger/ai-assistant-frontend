import type { ReactNode } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { TableColumnsType, TableProps } from 'antd';
import { Table } from 'antd';
import styles from './ResizableTable.module.css';

type AnyRecord = object;

type ColDef = { key?: string; dataIndex?: string | string[]; width?: number };

interface ResizableHeaderCellProps {
  width?: number;
  onResize?: (_: unknown, data: { size: { width: number } }) => void;
  children: ReactNode;
  [key: string]: unknown;
}

function ResizableHeaderCell({
  width,
  onResize,
  children,
  ...rest
}: ResizableHeaderCellProps) {
  const start = useRef({ x: 0, w: 0 });
  const [isResizing, setIsResizing] = useState(false);

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (width == null || !onResize) return;
      e.preventDefault();
      e.stopPropagation();
      start.current = { x: e.clientX, w: width };
      setIsResizing(true);
    },
    [width, onResize]
  );

  useEffect(() => {
    if (!isResizing || !onResize) return;
    const onMove = (e: MouseEvent) => {
      const dx = e.clientX - start.current.x;
      const newW = Math.max(60, start.current.w + dx);
      onResize(null, { size: { width: newW } });
    };
    const onUp = () => setIsResizing(false);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing, onResize]);

  if (width == null || !onResize) {
    return <th {...rest}>{children}</th>;
  }

  return (
    <th {...rest} className={`${rest.className || ''} ${styles.resizableTh}`.trim()}>
      {children}
      <span
        role="presentation"
        className={styles.handle}
        onMouseDown={onMouseDown}
      />
    </th>
  );
}

export function ResizableTable<RecordType extends AnyRecord = AnyRecord>(
  props: TableProps<RecordType>
) {
  const { columns, ...rest } = props;
  const [cols, setCols] = useState<TableColumnsType<RecordType>>(() => columns ?? []);

  const handleResize = useCallback((index: number) => {
    return (_: unknown, { size }: { size: { width: number } }) => {
      setCols((prev) => {
        const next = [...prev];
        const col = next[index] as ColDef | undefined;
        if (col) next[index] = { ...col, width: size.width } as TableColumnsType<RecordType>[number];
        return next;
      });
    };
  }, []);

  const mergedColumns = cols.map((col, index) => {
    const c = col as ColDef;
    return {
      ...col,
      width: c.width,
      onHeaderCell: () => ({
        width: c.width,
        onResize: handleResize(index),
      }),
    };
  });

  return (
    <div className={styles.wrapper}>
      <Table<RecordType>
        {...rest}
        columns={mergedColumns}
        components={{
          header: {
            cell: ResizableHeaderCell,
          },
        }}
      />
    </div>
  );
}
