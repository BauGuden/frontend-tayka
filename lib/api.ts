export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

const base = process.env.NEXT_PUBLIC_API_BASE_URL ??
  (process.env.NODE_ENV === 'development' ? '/tayka-api' : '');

export async function get<T>(path: string, params: Record<string, string> = {}, signal?: AbortSignal): Promise<T> {
  if (!base) throw new ApiError(0, 'Configura la dirección de la API de TAYKA.');
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value));
  const response = await fetch(`${base.replace(/\/$/, '')}/${path}${query.size ? '?' + query : ''}`, {
    signal: AbortSignal.any([AbortSignal.timeout(10000), ...(signal ? [signal] : [])]),
  });
  if (!response.ok) {
    const message = { 400: 'La consulta contiene datos inválidos.', 404: 'Este recurso ya no está disponible.', 503: 'El catálogo está temporalmente fuera de servicio.' };
    throw new ApiError(response.status, message[response.status as keyof typeof message] ?? 'No pudimos consultar TAYKA.');
  }
  return response.json();
}
