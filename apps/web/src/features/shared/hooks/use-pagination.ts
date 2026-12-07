'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

export interface PaginationControls<T> {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  paginatedItems: T[];
  startIndex: number;
  endIndex: number;
  hasPrev: boolean;
  hasNext: boolean;
  setPage: (nextPage: number) => void;
  nextPage: () => void;
  prevPage: () => void;
  resetPage: () => void;
}

/**
 * Generic custom hook: provides memoized client-side pagination over any array of type T.
 * Keeps DOM node count small when working with large catalogs (>= 200 items).
 */
export function usePagination<T>(
  items: readonly T[],
  pageSize = 12
): PaginationControls<T> {
  const safePageSize = Math.max(1, pageSize);
  const [page, setPageState] = useState(1);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));

  useEffect(() => {
    if (page > totalPages) {
      setPageState(1);
    }
  }, [page, totalPages]);

  const setPage = useCallback(
    (nextPage: number) => {
      const clamped = Math.min(Math.max(1, nextPage), totalPages);
      setPageState(clamped);
    },
    [totalPages]
  );

  const nextPage = useCallback(() => {
    setPageState((prev) => Math.min(prev + 1, totalPages));
  }, [totalPages]);

  const prevPage = useCallback(() => {
    setPageState((prev) => Math.max(prev - 1, 1));
  }, []);

  const resetPage = useCallback(() => {
    setPageState(1);
  }, []);

  const startIndex = totalItems === 0 ? 0 : (page - 1) * safePageSize;
  const endIndex = Math.min(startIndex + safePageSize, totalItems);

  const paginatedItems = useMemo(
    () => items.slice(startIndex, endIndex),
    [items, startIndex, endIndex]
  );

  return {
    page,
    pageSize: safePageSize,
    totalItems,
    totalPages,
    paginatedItems,
    startIndex,
    endIndex,
    hasPrev: page > 1,
    hasNext: page < totalPages,
    setPage,
    nextPage,
    prevPage,
    resetPage,
  };
}
