import { describe, expect, it } from 'vitest';
import { paginationPages } from './pagination';

describe('shared pagination', () => {
  it('handles an empty listing', () => expect(paginationPages(1, 0)).toEqual([]));
  it('does not duplicate the only page', () => expect(paginationPages(1, 1)).toEqual([1]));
  it('includes nearby pages and both ends', () =>
    expect(paginationPages(6, 12)).toEqual([1, '…', 4, 5, 6, 7, 8, '…', 12]));
  it('fills a single skipped page instead of showing an ellipsis', () =>
    expect(paginationPages(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]));
  it('keeps page numbers in range near either boundary', () => {
    expect(paginationPages(1, 8)).toEqual([1, 2, 3, '…', 8]);
    expect(paginationPages(8, 8)).toEqual([1, '…', 6, 7, 8]);
  });
});
