import { useState } from 'react';

export async function request(url: string, options?: RequestInit) {
  const response = await fetch(url, options);
  if (!response.ok)
    throw Object.assign(new Error('Puzzle request failed'), {
      status: response.status,
    });
  if (response.status !== 204) return response.json();
}

export function usePuzzleContinuation<T>(
  base: object | undefined,
  items: T[],
  cursor: string | null | undefined,
  load: (cursor: string) => Promise<{ items: T[]; nextCursor: string | null }>
) {
  const [extra, setExtra] = useState<{
    base: object;
    items: T[];
    cursor: string | null;
  }>();
  const [pending, setPending] = useState<object>();
  const [failure, setFailure] = useState<object>();
  const current = extra?.base === base ? extra : undefined;
  const next = current ? current.cursor : cursor;
  const busy = Boolean(base && pending === base);
  return {
    items: current ? [...items, ...current.items] : items,
    busy,
    failed: Boolean(base && failure === base),
    more:
      base && next
        ? async () => {
            if (busy) return;
            setPending(base);
            setFailure(undefined);
            try {
              const page = await load(next);
              setExtra({
                base,
                items: [...(current?.items ?? []), ...page.items],
                cursor: page.nextCursor,
              });
            } catch {
              setFailure(base);
            } finally {
              setPending((value) => (value === base ? undefined : value));
            }
          }
        : undefined,
  };
}
