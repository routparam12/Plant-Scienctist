const LOCAL_DEV_API_BASE = 'http://127.0.0.1:8000';
const PROD_API_BASE = 'https://plant-scienctist.onrender.com';

const LOCAL_HTTP_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]', '0.0.0.0']);

function stripTrailingSlashes(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

function normalizeConfiguredApiUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  const cleaned = stripTrailingSlashes(raw);
  if (!cleaned) return null;

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (parsed.protocol === 'http:' && !LOCAL_HTTP_HOSTS.has(parsed.hostname.toLowerCase())) {
      return null;
    }
    const basePath = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.origin}${basePath}`;
  } catch {
    return null;
  }
}

/**
 * Resolves the Plant Scientist FastAPI backend base URL in priority order:
 * 1. NEXT_PUBLIC_API_URL
 * 2. PLANT_SCIENTIST_API_URL
 * 3. NODE_ENV fallback ('production' -> Render, otherwise local 127.0.0.1:8000)
 */
export function resolveApiBaseUrl(): string {
  const fromPublic = normalizeConfiguredApiUrl(process.env.NEXT_PUBLIC_API_URL);
  if (fromPublic) return fromPublic;

  const fromServer = normalizeConfiguredApiUrl(process.env.PLANT_SCIENTIST_API_URL);
  if (fromServer) return fromServer;

  return process.env.NODE_ENV === 'production' ? PROD_API_BASE : LOCAL_DEV_API_BASE;
}

export const API_BASE_URL: string = resolveApiBaseUrl();

export function buildApiUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  if (normalized.startsWith('/api/')) {
    return normalized;
  }
  return `${resolveApiBaseUrl()}${normalized}`;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function readStoredAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return (
      window.localStorage.getItem('ps_access_token') ||
      window.sessionStorage.getItem('ps_access_token') ||
      null
    );
  } catch {
    return null;
  }
}

function prepareRequestTarget(
  url: string,
  headers: Headers,
  options: { token?: string | null; direct?: boolean }
): string {
  const targetUrl =
    options.direct || (!url.startsWith('/api/') && !/^https?:\/\//i.test(url))
      ? buildApiUrl(url)
      : url;
  const isSameOriginBff = targetUrl.startsWith('/api/');
  const bearerToken = options.token ?? (!isSameOriginBff ? readStoredAccessToken() : null);
  if (bearerToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${bearerToken}`);
  }
  return targetUrl;
}

function parseErrorDetail(data: unknown, fallback: string): string {
  if (!data || typeof data !== 'object') return fallback;
  const record = data as Record<string, unknown>;
  if (typeof record.detail === 'string' && record.detail.trim()) {
    return record.detail.trim();
  }
  if (Array.isArray(record.detail) && record.detail.length > 0) {
    const first = record.detail[0] as Record<string, unknown>;
    if (typeof first?.msg === 'string' && first.msg.trim()) {
      return first.msg.trim();
    }
  }
  if (typeof record.message === 'string' && record.message.trim()) {
    return record.message.trim();
  }
  return fallback;
}

export interface ApiFetchOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  formData?: FormData;
  token?: string | null;
  direct?: boolean;
  headers?: HeadersInit;
}

export async function apiFetchJson<T>(url: string, options: ApiFetchOptions = {}): Promise<T> {
  const method = options.method ?? 'GET';
  const headers = new Headers(options.headers);
  if (method !== 'GET') {
    headers.set('X-Requested-With', 'XMLHttpRequest');
  }
  if (options.body !== undefined && !options.formData) {
    headers.set('Content-Type', 'application/json');
  }

  const targetUrl = prepareRequestTarget(url, headers, options);
  const res = await fetch(targetUrl, {
    method,
    headers,
    credentials: 'include',
    body: options.formData
      ? options.formData
      : options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    throw new ApiError(parseErrorDetail(data, `Request failed (${res.status})`), res.status);
  }

  return data as T;
}

export async function apiFetchAudioBlob(
  url: string,
  body: Record<string, unknown>,
  options: { token?: string | null; direct?: boolean } = {}
): Promise<Blob> {
  const headers = new Headers({
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  });

  const targetUrl = prepareRequestTarget(url, headers, options);
  const res = await fetch(targetUrl, {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let errJson: unknown = null;
    try {
      errJson = await res.json();
    } catch {
      // ignore non-json
    }
    throw new ApiError(parseErrorDetail(errJson, `Audio synthesis failed (${res.status})`), res.status);
  }

  return res.blob();
}
