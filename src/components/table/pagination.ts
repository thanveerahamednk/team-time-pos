export function paginationPages(current: number, total: number): (number | '…')[] {
  if (total <= 0) return [];
  const candidates = [
    ...new Set([1, total, ...Array.from({ length: 5 }, (_, i) => current + i - 2)]),
  ]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);
  const pages: (number | '…')[] = [];
  candidates.forEach((page, index) => {
    const previous = candidates[index - 1];
    if (previous && page - previous === 2) pages.push(previous + 1);
    else if (previous && page - previous > 2) pages.push('…');
    pages.push(page);
  });
  return pages;
}
