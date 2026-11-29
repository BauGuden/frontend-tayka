'use client';

import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { ApiError, get } from '@/lib/api';

export function DataProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: false } },
  }));
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

export function useApi<T>(path: string, params: Record<string, string> = {}, enabled = true, poll = false) {
  return useQuery({
    queryKey: [path, params],
    queryFn: ({ signal }) => get<T>(path, params, signal),
    enabled,
    ...(poll && { staleTime: 0, refetchInterval: 4000, refetchIntervalInBackground: false, refetchOnWindowFocus: 'always' as const }),
  });
}

export function LoadState({ error, retry }: { error: Error | null; retry: () => unknown }) {
  if (!error) return <div className="skeleton" role="status" aria-label="Cargando datos" />;
  return <div className="notice" role="alert">
    <p>{error instanceof ApiError ? error.message : 'No pudimos conectar con la API de TAYKA.'}</p>
    <button type="button" className="button secondary" onClick={retry}>Reintentar</button>
  </div>;
}
