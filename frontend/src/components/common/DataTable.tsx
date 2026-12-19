import type { ReactNode } from 'react';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  render: (row: T) => ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  getRowKey: (row: T) => string;
  minWidthClass?: string;
}

export function DataTable<T>({
  columns,
  data,
  getRowKey,
  minWidthClass = 'min-w-[600px]',
}: DataTableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table className={`w-full ${minWidthClass} text-left text-sm`}>
        <thead>
          <tr className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
            {columns.map((column) => (
              <th
                key={column.key}
                className={`px-4 py-2.5 first:pl-5 last:pr-5 ${
                  column.align === 'right' ? 'text-right' : 'text-left'
                } ${column.className ?? ''}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E5E7EB]">
          {data.map((row) => (
            <tr
              key={getRowKey(row)}
              className="transition-colors duration-150 hover:bg-[#F8FAFC]"
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`px-4 py-2.5 first:pl-5 last:pr-5 ${
                    column.align === 'right' ? 'text-right' : 'text-left'
                  } ${column.className ?? ''}`}
                >
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
