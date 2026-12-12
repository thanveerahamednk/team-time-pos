import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnSizingState,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table';
import { Preferences } from '@capacitor/preferences';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  Columns3,
  Download,
  GripVertical,
  MoreHorizontal,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { EnhancedPagination } from './EnhancedPagination';
import { SearchField, type SearchFieldProps } from '../common/Workspace';

type ColumnMeta = {
  label?: string;
  align?: 'left' | 'center' | 'right';
  sticky?: 'left' | 'right';
  exportValue?: (value: unknown) => string;
};
export type DataColumn<T> = ColumnDef<T> & { meta?: ColumnMeta };
type ViewState = {
  visibility: VisibilityState;
  order: string[];
  sizing: ColumnSizingState;
  pageSize: number;
};
type Props<T> = {
  id: string;
  label: string;
  columns: DataColumn<T>[];
  data: T[];
  getRowId: (row: T) => string;
  search?: SearchFieldProps;
  filters?: ReactNode;
  actions?: ReactNode;
  toolbarTitle?: ReactNode;
  emptyMessage?: ReactNode;
  loading?: boolean;
  compact?: boolean;
  showPagination?: boolean;
  showToolbar?: boolean;
  initialPageSize?: number;
};

export function DataTable<T>({
  id,
  label,
  columns,
  data,
  getRowId,
  search,
  filters,
  actions,
  toolbarTitle,
  emptyMessage = 'No data available',
  loading = false,
  compact = false,
  showPagination = true,
  showToolbar = true,
  initialPageSize = 25,
}: Props<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [visibility, setVisibility] = useState<VisibilityState>({});
  const [order, setOrder] = useState<string[]>([]);
  const [sizing, setSizing] = useState<ColumnSizingState>({});
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: initialPageSize });
  const [ready, setReady] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const closeMenus = (event: Event) => {
      const target = event.target;
      rootRef.current
        ?.querySelectorAll<HTMLDetailsElement>('details.table-menu[open]')
        .forEach((menu) => {
          if (event.type === 'keydown' || !(target instanceof Node) || !menu.contains(target)) {
            menu.open = false;
            if (event.type === 'keydown') menu.querySelector('summary')?.focus();
          }
        });
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMenus(event);
    };
    document.addEventListener('pointerdown', closeMenus);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', closeMenus);
      document.removeEventListener('keydown', escape);
    };
  }, []);
  const totalPages = Math.max(
    1,
    Math.ceil(
      data.length / (pagination.pageSize === -1 ? Math.max(1, data.length) : pagination.pageSize),
    ),
  );
  const pageIndex = Math.min(pagination.pageIndex, totalPages - 1);
  const table = useReactTable({
    data,
    columns,
    getRowId,
    defaultColumn: { size: 150, minSize: 80, maxSize: 700 },
    state: {
      sorting,
      columnVisibility: visibility,
      columnOrder: order,
      columnSizing: sizing,
      pagination: {
        pageIndex,
        pageSize: pagination.pageSize === -1 ? Math.max(1, data.length) : pagination.pageSize,
      },
    },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setVisibility,
    onColumnOrderChange: setOrder,
    onColumnSizingChange: setSizing,
    onPaginationChange: setPagination,
    columnResizeMode: 'onChange',
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: showPagination ? getPaginationRowModel() : undefined,
    autoResetPageIndex: true,
  });
  useEffect(() => {
    let cancelled = false;
    void Preferences.get({ key: `teatime-table-${id}` })
      .then(({ value }) => {
        if (cancelled || !value) return;
        try {
          const saved = JSON.parse(value) as Partial<ViewState>;
          if (
            saved.visibility &&
            typeof saved.visibility === 'object' &&
            !Array.isArray(saved.visibility) &&
            Object.values(saved.visibility).every((v) => typeof v === 'boolean')
          )
            setVisibility(saved.visibility);
          if (Array.isArray(saved.order) && saved.order.every((v) => typeof v === 'string'))
            setOrder(saved.order);
          if (
            saved.sizing &&
            typeof saved.sizing === 'object' &&
            Object.values(saved.sizing).every((v) => typeof v === 'number' && v >= 80 && v <= 700)
          )
            setSizing(saved.sizing);
          if (saved.pageSize && [-1, 5, 10, 25, 50, 100].includes(saved.pageSize))
            setPagination({ pageIndex: 0, pageSize: saved.pageSize });
        } catch {
          /* Ignore a stale table preference. */
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      void Preferences.set({
        key: `teatime-table-${id}`,
        value: JSON.stringify({
          visibility,
          order,
          sizing,
          pageSize: pagination.pageSize,
        } satisfies ViewState),
      }).catch(() => {});
    }, 200);
    return () => clearTimeout(timer);
  }, [id, ready, visibility, order, sizing, pagination.pageSize]);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const close = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.contains(event.target))
        root.querySelectorAll('details[open]').forEach((item) => item.removeAttribute('open'));
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape')
        root.querySelectorAll('details[open]').forEach((item) => item.removeAttribute('open'));
    };
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', escape);
    };
  }, []);
  const allColumns = table.getAllLeafColumns();
  const visible = table.getVisibleLeafColumns();
  const orderedIds = allColumns.map((column) => column.id);
  function moveColumn(source: string, target: string) {
    if (source === target || !orderedIds.includes(source) || !orderedIds.includes(target)) return;
    const next = orderedIds.filter((value) => value !== source);
    next.splice(Math.max(0, next.indexOf(target)), 0, source);
    setOrder(next);
  }
  function shiftColumn(id: string, delta: number) {
    const index = orderedIds.indexOf(id);
    const target = index + delta;
    if (target < 0 || target >= orderedIds.length) return;
    const next = [...orderedIds];
    [next[index], next[target]] = [next[target], next[index]];
    setOrder(next);
  }
  function resetView() {
    setVisibility({});
    setOrder([]);
    setSizing({});
    setSorting([]);
    setPagination({ pageIndex: 0, pageSize: initialPageSize });
  }
  function cellStyle(columnId: string): CSSProperties {
    const index = visible.findIndex((column) => column.id === columnId);
    const column = visible[index];
    const meta = column?.columnDef.meta as ColumnMeta | undefined;
    if (!meta?.sticky) return { textAlign: meta?.align };
    const preceding = meta.sticky === 'left' ? visible.slice(0, index) : visible.slice(index + 1);
    const offset = preceding
      .filter((item) => (item.columnDef.meta as ColumnMeta | undefined)?.sticky === meta.sticky)
      .reduce((sum, item) => sum + item.getSize(), 0);
    return { textAlign: meta.align, [meta.sticky]: offset };
  }
  const columnLabel = (column: (typeof allColumns)[number]) =>
    (column.columnDef.meta as ColumnMeta | undefined)?.label ||
    (typeof column.columnDef.header === 'string' ? column.columnDef.header : column.id);
  function exportRows() {
    const exported = visible.filter((column) => column.accessorFn);
    const rows = [
      exported.map(columnLabel),
      ...table.getPrePaginationRowModel().rows.map((row) =>
        exported.map((column) => {
          const value = row.getValue(column.id);
          return (
            (column.columnDef.meta as ColumnMeta | undefined)?.exportValue?.(value) ??
            String(value ?? '')
          );
        }),
      ),
    ];
    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${value.replace(/^\s*[=+@-]/, "'$&").replaceAll('"', '""')}"`)
          .join(','),
      )
      .join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `teatime-${id}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }
  function printTable() {
    document.body.dataset.printTable = id;
    rootRef.current?.classList.add('print-active-table');
    try {
      window.print();
    } finally {
      delete document.body.dataset.printTable;
      rootRef.current?.classList.remove('print-active-table');
    }
  }
  return (
    <div
      ref={rootRef}
      className={`data-table-root ${compact ? 'data-table-compact' : ''} ${toolbarTitle ? 'data-table-has-title' : ''}`}
      data-table-id={id}
    >
      {showToolbar && (
        <div className="data-table-toolbar">
          <div className="data-table-toolbar-leading">
            {toolbarTitle}
            {search && <SearchField {...search} />}
            {filters}
          </div>
          <div className="data-table-toolbar-actions">
            {actions}
            <details className="table-menu column-menu">
              <summary aria-label="Columns">
                <Columns3 size={15} />
                <span>Columns</span>
                <ChevronDown size={12} />
              </summary>
              <div className="table-menu-content">
                <strong>Manage columns</strong>
                <p>Drag headers or use arrows to reorder.</p>
                {allColumns.map((column, index) => (
                  <div key={column.id} className="column-option">
                    <label>
                      <input
                        type="checkbox"
                        checked={column.getIsVisible()}
                        disabled={
                          !column.getCanHide() || (column.getIsVisible() && visible.length === 1)
                        }
                        onChange={column.getToggleVisibilityHandler()}
                      />
                      <span>{columnLabel(column)}</span>
                    </label>
                    <button
                      aria-label={`Move ${columnLabel(column)} left`}
                      disabled={index === 0}
                      onClick={() => shiftColumn(column.id, -1)}
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      aria-label={`Move ${columnLabel(column)} right`}
                      disabled={index === allColumns.length - 1}
                      onClick={() => shiftColumn(column.id, 1)}
                    >
                      <ArrowDown size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </details>
            <button
              className="table-tool-button"
              aria-label="Reset table view"
              title="Reset table view"
              onClick={resetView}
            >
              <RotateCcw size={15} />
            </button>
            <details className="table-menu">
              <summary aria-label="More table actions">
                <MoreHorizontal size={16} />
                <span>More</span>
              </summary>
              <div className="table-menu-content table-export-menu">
                <button
                  onClick={(event) => {
                    exportRows();
                    event.currentTarget.closest('details')?.removeAttribute('open');
                  }}
                >
                  <Download size={14} />
                  Export CSV
                </button>
                <button
                  onClick={(event) => {
                    event.currentTarget.closest('details')?.removeAttribute('open');
                    printTable();
                  }}
                >
                  <Printer size={14} />
                  Print / Save as PDF
                </button>
              </div>
            </details>
          </div>
        </div>
      )}
      <div
        className="data-table-scroll"
        tabIndex={0}
        role="region"
        aria-label={`${label} table area`}
      >
        <table
          aria-label={label}
          aria-busy={loading}
          className="common-data-table"
          style={{ width: table.getTotalSize(), minWidth: '100%' }}
        >
          <colgroup>
            {visible.map((column) => (
              <col key={column.id} style={{ width: column.getSize() }} />
            ))}
          </colgroup>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const column = header.column;
                  const sorted = column.getIsSorted();
                  const meta = column.columnDef.meta as ColumnMeta | undefined;
                  const label = columnLabel(column);
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      data-column-id={column.id}
                      className={meta?.sticky ? `data-sticky-${meta.sticky}` : ''}
                      style={cellStyle(column.id)}
                      aria-sort={
                        sorted === 'asc'
                          ? 'ascending'
                          : sorted === 'desc'
                            ? 'descending'
                            : undefined
                      }
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => {
                        event.preventDefault();
                        moveColumn(event.dataTransfer.getData('text/plain'), column.id);
                      }}
                    >
                      <div className="data-column-heading">
                        <button
                          draggable
                          className="column-drag"
                          aria-label={`Reorder ${label}`}
                          title={`Drag to reorder ${label}. Use left and right arrows to move.`}
                          onDragStart={(event) => {
                            event.dataTransfer.setData('text/plain', column.id);
                            event.dataTransfer.effectAllowed = 'move';
                          }}
                          onKeyDown={(event) => {
                            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                              event.preventDefault();
                              shiftColumn(column.id, event.key === 'ArrowLeft' ? -1 : 1);
                            }
                          }}
                        >
                          <GripVertical size={12} />
                        </button>
                        {column.getCanSort() ? (
                          <button
                            className="column-sort"
                            aria-label={`Sort by ${label}`}
                            onClick={column.getToggleSortingHandler()}
                          >
                            {flexRender(column.columnDef.header, header.getContext())}
                            {sorted === 'asc' ? (
                              <ArrowUp size={12} />
                            ) : sorted === 'desc' ? (
                              <ArrowDown size={12} />
                            ) : (
                              <ArrowUpDown size={12} />
                            )}
                          </button>
                        ) : (
                          <span>{flexRender(column.columnDef.header, header.getContext())}</span>
                        )}
                      </div>
                      {column.getCanResize() && (
                        <div
                          className={`column-resizer ${column.getIsResizing() ? 'resizing' : ''}`}
                          role="separator"
                          aria-label={`Resize ${label}`}
                          aria-orientation="vertical"
                          aria-valuemin={column.columnDef.minSize ?? 80}
                          aria-valuemax={column.columnDef.maxSize ?? 700}
                          aria-valuenow={Math.round(column.getSize())}
                          tabIndex={0}
                          onMouseDown={header.getResizeHandler()}
                          onTouchStart={header.getResizeHandler()}
                          onDoubleClick={() => column.resetSize()}
                          onKeyDown={(event) => {
                            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                              event.preventDefault();
                              const size = Math.min(
                                column.columnDef.maxSize ?? 700,
                                Math.max(
                                  column.columnDef.minSize ?? 80,
                                  column.getSize() + (event.key === 'ArrowLeft' ? -10 : 10),
                                ),
                              );
                              setSizing((current) => ({ ...current, [column.id]: size }));
                            }
                          }}
                        />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 6 }, (_, row) => (
                <tr key={row}>
                  {visible.map((column) => (
                    <td key={column.id}>
                      <span className="table-skeleton" />
                    </td>
                  ))}
                </tr>
              ))
            ) : table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id}>
                  {row.getVisibleCells().map((cell) => {
                    const meta = cell.column.columnDef.meta as ColumnMeta | undefined;
                    return (
                      <td
                        key={cell.id}
                        className={meta?.sticky ? `data-sticky-${meta.sticky}` : ''}
                        style={cellStyle(cell.column.id)}
                      >
                        <div className="data-cell-content" title={String(cell.getValue() ?? '')}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={Math.max(1, visible.length)} className="data-table-empty">
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {showPagination && (
        <EnhancedPagination
          pageIndex={pageIndex}
          pageSize={pagination.pageSize}
          totalCount={data.length}
          onPageChange={(next) => setPagination((current) => ({ ...current, pageIndex: next }))}
          onPageSizeChange={(size) => setPagination({ pageIndex: 0, pageSize: size })}
          isLoading={loading}
        />
      )}
    </div>
  );
}
