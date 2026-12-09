import React, { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn';

interface Column<T = any> {
  header: string;
  accessor: (row: T) => ReactNode;
  className?: string;
}

interface TableProps<T = any> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  emptyMessage?: string;
  className?: string;
}

function Table<T = any>({
  data,
  columns,
  loading = false,
  emptyMessage,
  className,
}: TableProps<T>) {
  const { t } = useTranslation();
  const skeletonRows = data.length === 0 ? 5 : Math.min(data.length, 50);

  return (
    <div className={cn('gd-table-wrap overflow-x-auto', className)}>
      <table className="gd-table min-w-full">
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th
                key={index}
                scope="col"
                className={cn('text-left', column.className)}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            Array.from({ length: skeletonRows }, (_, rowIndex) => (
              <tr key={rowIndex} className="animate-pulse" data-testid="table-skeleton-row">
                {columns.map((_, colIndex) => (
                  <td key={colIndex}>
                    <div className="gd-skel h-4 w-full" />
                  </td>
                ))}
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="gd-table-empty"
              >
                {emptyMessage ?? t('common.noData')}
              </td>
            </tr>
          ) : (
            data.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {columns.map((column, colIndex) => (
                  <td
                    key={colIndex}
                    className={cn('whitespace-nowrap', column.className)}
                  >
                    {column.accessor(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default Table;
