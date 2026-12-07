'use client';

import { useEffect, useState } from 'react';

/**
 * Generic custom hook: debounces any value of type T by delayMs milliseconds.
 * Prevents excessive API requests while typing search queries or adjusting filters.
 */
export function useDebounce<T>(value: T, delayMs = 250): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(value);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
