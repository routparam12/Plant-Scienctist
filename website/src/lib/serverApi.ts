import { cookies, headers } from 'next/headers';
import {
  SESSION_COOKIE_NAME,
  buildSessionCookieHeader,
  decryptSession,
  encryptSession,
  isSecureHeaders,
  type EncryptedSessionPayload,
} from './session';

import { resolveApiBaseUrl } from './api';

export function resolveBackendBaseUrl(): string {
  return resolveApiBaseUrl();
}

export async function getServerSession(): Promise<EncryptedSessionPayload | null> {
  const cookieStore = await cookies();
  return decryptSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);
}

async function isSecureServerRequest(): Promise<boolean> {
  try {
    const hdrs = await headers();
    if (isSecureHeaders(hdrs)) {
      return true;
    }
    return process.env.NODE_ENV === 'production';
  } catch {
    return true;
  }
}

/**
 * Allowlists ONLY the documented Plant Scientist OpenAPI v1 endpoints.
 */
export function matchAllowedProxyRoute(
  method: string,
  segments: string[]
): { allowed: boolean; requireAuth: boolean; binaryResponse?: boolean } {
  const m = method.toUpperCase();
  const [r0, r1, r2, r3] = segments;

  if (r0 === 'me' && segments.length === 1 && (m === 'GET' || m === 'PATCH')) {
    return { allowed: true, requireAuth: true };
  }
  if (r0 === 'me' && r1 === 'onboarding' && r2 === 'complete' && segments.length === 3 && m === 'POST') {
    return { allowed: true, requireAuth: true };
  }
  if (r0 === 'crops' && r1 === 'catalog' && segments.length === 2 && m === 'GET') {
    return { allowed: true, requireAuth: false };
  }
  if (r0 === 'crops' && segments.length === 1 && (m === 'GET' || m === 'POST')) {
    return { allowed: true, requireAuth: true };
  }
  if (r0 === 'crops' && segments.length === 2 && (m === 'GET' || m === 'PATCH' || m === 'DELETE')) {
    return { allowed: true, requireAuth: true };
  }
  if (r0 === 'farms' && segments.length === 1 && (m === 'GET' || m === 'POST')) {
    return { allowed: true, requireAuth: true };
  }
  if (r0 === 'farms' && r2 === 'crops' && segments.length === 3 && m === 'POST') {
    return { allowed: true, requireAuth: true };
  }
  if (r0 === 'farms' && r2 === 'crops' && r3 && segments.length === 4 && (m === 'PATCH' || m === 'DELETE')) {
    return { allowed: true, requireAuth: true };
  }
  if (r0 === 'diagnoses' && segments.length === 1 && (m === 'GET' || m === 'POST')) {
    return { allowed: true, requireAuth: true };
  }
  if (r0 === 'diagnoses' && segments.length === 2 && m === 'PATCH') {
    return { allowed: true, requireAuth: true };
  }
  if (r0 === 'assistant' && r1 === 'message' && segments.length === 2 && m === 'POST') {
    return { allowed: true, requireAuth: true };
  }
  if (r0 === 'media' && r1 === 'upload' && segments.length === 2 && m === 'POST') {
    return { allowed: true, requireAuth: true };
  }
  if (r0 === 'media' && segments.length >= 2 && m === 'GET') {
    return { allowed: true, requireAuth: true, binaryResponse: true };
  }
  if (r0 === 'voice' && r1 === 'transcribe' && segments.length === 2 && m === 'POST') {
    return { allowed: true, requireAuth: true };
  }
  if (r0 === 'voice' && r1 === 'tts' && segments.length === 2 && m === 'POST') {
    return { allowed: true, requireAuth: true, binaryResponse: true };
  }
  if (r0 === 'voice' && r1 === 'query' && segments.length === 2 && m === 'POST') {
    return { allowed: true, requireAuth: true };
  }

  return { allowed: false, requireAuth: true };
}

export interface UpstreamCallResult<T = unknown> {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
  refreshedSessionHeader?: string;
  sessionExpired?: boolean;
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 45000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timer);
  }
}

async function attemptTokenRefresh(
  session: EncryptedSessionPayload
): Promise<EncryptedSessionPayload | null> {
  try {
    const res = await fetchWithTimeout(
      `${resolveBackendBaseUrl()}/v1/auth/refresh`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: session.refreshToken }),
      },
      45000
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { access_token?: string; refresh_token?: string };
    if (!data.access_token || !data.refresh_token) return null;
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      user: session.user,
      issuedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

export function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback;
  const obj = payload as Record<string, unknown>;
  if (typeof obj.detail === 'string' && obj.detail.trim()) return obj.detail.trim();
  if (Array.isArray(obj.detail) && obj.detail.length > 0) {
    const first = obj.detail[0] as Record<string, unknown>;
    if (typeof first?.msg === 'string') return first.msg;
  }
  if (typeof obj.message === 'string' && obj.message.trim()) return obj.message.trim();
  return fallback;
}

export async function callBackendJson<T = unknown>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: BodyInit | null;
    jsonBody?: unknown;
    requireAuth?: boolean;
    timeoutMs?: number;
  } = {}
): Promise<UpstreamCallResult<T>> {
  const url = `${resolveBackendBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
  const session = await getServerSession();

  if (options.requireAuth && !session) {
    return { ok: false, status: 401, data: null, error: 'Authentication required. Please sign in.' };
  }

  const execute = (accessToken?: string) => {
    const headers = new Headers();
    if (options.jsonBody !== undefined) headers.set('Content-Type', 'application/json');
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
    return fetchWithTimeout(
      url,
      {
        method: options.method ?? 'GET',
        headers,
        body: options.jsonBody !== undefined ? JSON.stringify(options.jsonBody) : options.body ?? undefined,
      },
      options.timeoutMs ?? 45000
    );
  };

  try {
    let response = await execute(session?.accessToken);
    let refreshedSessionHeader: string | undefined;

    if (response.status === 401 && session?.refreshToken) {
      const refreshed = await attemptTokenRefresh(session);
      if (refreshed) {
        const secure = await isSecureServerRequest();
        refreshedSessionHeader = buildSessionCookieHeader(encryptSession(refreshed), false, secure);
        response = await execute(refreshed.accessToken);
      } else {
        return {
          ok: false,
          status: 401,
          data: null,
          error: 'Your session has expired. Please sign in again.',
          sessionExpired: true,
        };
      }
    }

    const contentType = response.headers.get('content-type') || '';
    const parsed = contentType.includes('application/json')
      ? await response.json()
      : { detail: await response.text() };

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        data: null,
        error: extractErrorMessage(parsed, `Request failed (${response.status})`),
        refreshedSessionHeader,
      };
    }

    return { ok: true, status: response.status, data: parsed as T, refreshedSessionHeader };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      status: 503,
      data: null,
      error: isAbort
        ? 'The Plant Scientist server is waking up and timed out. Please retry.'
        : 'Unable to reach the Plant Scientist API right now.',
    };
  }
}

export async function callBackendBinary(
  path: string,
  options: {
    method?: 'GET' | 'POST';
    body?: BodyInit | null;
    jsonBody?: unknown;
    requireAuth?: boolean;
    timeoutMs?: number;
  } = {}
): Promise<{
  ok: boolean;
  status: number;
  buffer?: ArrayBuffer;
  contentType?: string;
  error?: string;
  refreshedSessionHeader?: string;
  sessionExpired?: boolean;
}> {
  const url = `${resolveBackendBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
  const session = await getServerSession();
  if (options.requireAuth && !session) {
    return { ok: false, status: 401, error: 'Authentication required.' };
  }

  const execute = (accessToken?: string) => {
    const headers = new Headers();
    if (options.jsonBody !== undefined) headers.set('Content-Type', 'application/json');
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
    return fetchWithTimeout(
      url,
      {
        method: options.method ?? 'GET',
        headers,
        body: options.jsonBody !== undefined ? JSON.stringify(options.jsonBody) : options.body ?? undefined,
      },
      options.timeoutMs ?? 45000
    );
  };

  try {
    let response = await execute(session?.accessToken);
    let refreshedSessionHeader: string | undefined;

    if (response.status === 401 && session?.refreshToken) {
      const refreshed = await attemptTokenRefresh(session);
      if (refreshed) {
        const secure = await isSecureServerRequest();
        refreshedSessionHeader = buildSessionCookieHeader(encryptSession(refreshed), false, secure);
        response = await execute(refreshed.accessToken);
      } else {
        return { ok: false, status: 401, error: 'Session expired.', sessionExpired: true };
      }
    }

    if (!response.ok) {
      let detail = `Request failed (${response.status})`;
      try {
        detail = extractErrorMessage(await response.json(), detail);
      } catch {
        // ignore non-json error
      }
      return { ok: false, status: response.status, error: detail, refreshedSessionHeader };
    }

    return {
      ok: true,
      status: response.status,
      buffer: await response.arrayBuffer(),
      contentType: response.headers.get('content-type') || 'application/octet-stream',
      refreshedSessionHeader,
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      status: 503,
      error: isAbort ? 'Server request timed out. Please retry.' : 'Unable to reach Plant Scientist API.',
    };
  }
}
