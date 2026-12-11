import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';

export interface LiveQueryState<T> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
}

/**
 * React 19 compatible wrapper around Dexie's `liveQuery`.
 */
export function useDexieLiveQuery<T>(
  querier: () => Promise<T> | T,
  deps: readonly unknown[] = [],
): LiveQueryState<T> {
  const [state, setState] = useState<LiveQueryState<T>>({
    data: undefined,
    error: null,
    isLoading: true,
  });

  useEffect(() => {
    let active = true;
    const subscription = liveQuery(querier).subscribe({
      next(value) {
        if (active) {
          setState({ data: value, error: null, isLoading: false });
        }
      },
      error(err) {
        if (active) {
          setState((prev) => ({
            data: prev.data,
            error: err instanceof Error ? err : new Error(String(err)),
            isLoading: false,
          }));
        }
      },
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}
