export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

const base = process.env.NEXT_PUBLIC_API_BASE_URL ??
  (process.env.NODE_ENV === 'development' ? '/tayka-api' : '');

export function apiUrl(path: string, params: Record<string, string> = {}): string {
  if (!base) throw new ApiError(0, 'Configura la dirección de la API de TAYKA.');
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value));
  return `${base.replace(/\/$/, '')}/${path}${query.size ? '?' + query : ''}`;
}

async function request<T>(path: string, params: Record<string, string>, init: RequestInit, signal?: AbortSignal): Promise<T> {
  const response = await fetch(apiUrl(path, params), {
    ...init,
    credentials: path.startsWith('auth/') || path.includes('/mi-') || init.method === 'POST' ? 'include' : 'same-origin',
    signal: AbortSignal.any([AbortSignal.timeout(10000), ...(signal ? [signal] : [])]),
  });
  if (!response.ok) {
    const messages: Record<number, string> = { 400: 'La consulta contiene datos inválidos.', 401: 'Inicia sesión con Google.', 403: 'Tu cuenta no tiene acceso a esta acción.', 404: 'Este recurso ya no está disponible.', 413: 'La foto supera el tamaño permitido de 2 MB.', 503: 'TAYKA está temporalmente fuera de servicio.' };
    const detail = (init.method === 'POST' && [400, 401, 403, 409].includes(response.status) ||
      path.includes('/mi-pago') && response.status === 503)
      ? (await response.json().catch(() => null) as { message?: unknown } | null)?.message : undefined;
    throw new ApiError(response.status, typeof detail === 'string' ? detail : messages[response.status] ?? 'No pudimos consultar TAYKA.');
  }
  return response.status === 204 ? undefined as T : response.json();
}

export function get<T>(path: string, params: Record<string, string> = {}, signal?: AbortSignal): Promise<T> {
  return request<T>(path, params, {}, signal);
}

export function post<T>(path: string, body: object = {}): Promise<T> {
  return request<T>(path, {}, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

export function postForm<T>(path: string, body: FormData): Promise<T> {
  return request<T>(path, {}, { method: 'POST', body });
}

export function productMediaUrl(path: string): string {
  return path.startsWith('/catalog/imagenes/') ? apiUrl(path.slice(1)) : path;
}
