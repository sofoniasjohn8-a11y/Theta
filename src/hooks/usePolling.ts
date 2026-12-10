import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Polls `fn` every `intervalMs` while `active` is true,
 * refreshing immediately on mount and on manual `refresh()`.
 */
export function usePolling<T>(fn: () => Promise<T>, intervalMs: number, active: boolean = true) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const fnRef = useRef(fn);

  useEffect(() => {
    fnRef.current = fn;
  }, [fn]);

  const run = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      setData(await fnRef.current());
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      if (manual) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    let alive = true;
    const tick = async () => {
      try {
        const next = await fnRef.current();
        if (alive) {
          setData(next);
          setError(null);
        }
      } catch {
        // silent during background polling; manual refresh surfaces errors
      }
    };
    tick();
    const timer = setInterval(tick, intervalMs);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [active, intervalMs]);

  return { data, error, refreshing, refresh: () => run(true) };
}
