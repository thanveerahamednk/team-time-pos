import { ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from 'lucide-react';
import { paginationPages } from './pagination';

export function EnhancedPagination({
  pageIndex,
  pageSize,
  totalCount,
  onPageChange,
  onPageSizeChange,
  isLoading = false,
}: {
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  isLoading?: boolean;
}) {
  const totalPages = totalCount
    ? Math.ceil(totalCount / (pageSize === -1 ? totalCount : pageSize))
    : 0;
  const current = Math.min(pageIndex + 1, Math.max(totalPages, 1));
  const start = totalCount ? (pageSize === -1 ? 1 : (current - 1) * pageSize + 1) : 0;
  const end = pageSize === -1 ? totalCount : Math.min(current * pageSize, totalCount);
  return (
    <div className="enhanced-pagination">
      <label className="rows-per-page">
        Rows per page:
        <select
          aria-label="Rows per page"
          disabled={isLoading}
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
        >
          {[5, 10, 25, 50, 100].map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
          <option value={-1}>All</option>
        </select>
      </label>
      <nav aria-label="Table pagination">
        <button
          aria-label="First page"
          disabled={isLoading || current === 1 || !totalPages}
          onClick={() => onPageChange(0)}
        >
          <ChevronsLeft size={16} />
        </button>
        <button
          aria-label="Previous page"
          disabled={isLoading || current === 1 || !totalPages}
          onClick={() => onPageChange(current - 2)}
        >
          <ChevronLeft size={16} />
        </button>
        {totalPages ? (
          paginationPages(current, totalPages).map((page, index) =>
            page === '…' ? (
              <span key={`ellipsis-${index}`}>…</span>
            ) : (
              <button
                key={page}
                aria-label={`Page ${page}`}
                aria-current={page === current ? 'page' : undefined}
                className={page === current ? 'current-page' : ''}
                disabled={isLoading}
                onClick={() => onPageChange(page - 1)}
              >
                {page}
              </button>
            ),
          )
        ) : (
          <span className="pagination-no-data">No data</span>
        )}
        <button
          aria-label="Next page"
          disabled={isLoading || current >= totalPages || !totalPages}
          onClick={() => onPageChange(current)}
        >
          <ChevronRight size={16} />
        </button>
        <button
          aria-label="Last page"
          disabled={isLoading || current >= totalPages || !totalPages}
          onClick={() => onPageChange(totalPages - 1)}
        >
          <ChevronsRight size={16} />
        </button>
      </nav>
      <span className="pagination-count" aria-live="polite">
        Showing {start}–{end} of {totalCount} rows
      </span>
    </div>
  );
}
