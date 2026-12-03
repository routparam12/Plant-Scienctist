import crypto from 'node:crypto';
import type { AuthUser } from './types';

export {
  ALLOWED_AUDIO_MIMES,
  ALLOWED_IMAGE_MIMES,
  MAX_UPLOAD_BYTES,
  extractBackendNextSteps,
  filterEditorialPlants,
  filterMasterCropCatalog,
  formatConfidencePercent,
  isValidEmail,
  isValidOtp,
  sanitizeMediaPath,
  sanitizeProxySegments,
  sanitizeRedirectPath,
  validateUploadFile,
} from './validation';

export const SESSION_COOKIE_NAME = 'ps_session';

export interface EncryptedSessionPayload {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
  issuedAt: number;
}

function getEncryptionKey(secretOverride?: string): Buffer {
  const envSecret = secretOverride ?? process.env.SESSION_SECRET;
  if (envSecret && envSecret.trim().length > 0) {
    return crypto.createHash('sha256').update(envSecret).digest();
  }
  if (!process.env.__PS_EPHEMERAL_SESSION_KEY) {
    process.env.__PS_EPHEMERAL_SESSION_KEY = crypto.randomBytes(32).toString('hex');
  }
  return crypto.createHash('sha256').update(process.env.__PS_EPHEMERAL_SESSION_KEY).digest();
}

export function encryptSession(payload: EncryptedSessionPayload, secretOverride?: string): string {
  const key = getEncryptionKey(secretOverride);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptSession(
  token: string | undefined | null,
  secretOverride?: string
): EncryptedSessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const key = getEncryptionKey(secretOverride);
    const iv = Buffer.from(parts[0], 'base64url');
    const tag = Buffer.from(parts[1], 'base64url');
    const ciphertext = Buffer.from(parts[2], 'base64url');
    if (iv.length !== 12 || tag.length !== 16) return null;

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(decrypted) as Partial<EncryptedSessionPayload>;

    if (!parsed.accessToken || !parsed.refreshToken || !parsed.user?.id) {
      return null;
    }

    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
      user: parsed.user,
      issuedAt: typeof parsed.issuedAt === 'number' ? parsed.issuedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

function isLocalHostHeader(rawHost: string | null): boolean {
  if (!rawHost) return true;
  const first = rawHost.split(',')[0].trim().toLowerCase();
  if (!first) return true;
  const hostname = first.startsWith('[')
    ? first.slice(1, first.indexOf(']') > 0 ? first.indexOf(']') : first.length)
    : first.split(':')[0];
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname === '0.0.0.0'
  );
}

export function isSecureHeaders(headers: Headers, requestUrl?: string): boolean {
  const origin = headers.get('origin');
  if (origin && origin.toLowerCase().startsWith('https://')) {
    return true;
  }
  const referer = headers.get('referer');
  if (referer && referer.toLowerCase().startsWith('https://')) {
    return true;
  }
  const forwardedProto = headers.get('x-forwarded-proto');
  if (
    forwardedProto &&
    forwardedProto.split(',').some((part) => part.trim().toLowerCase() === 'https')
  ) {
    return true;
  }
  const forwardedHost = headers.get('x-forwarded-host');
  if (forwardedHost && !isLocalHostHeader(forwardedHost)) {
    return true;
  }
  const host = headers.get('host');
  if (host && !isLocalHostHeader(host)) {
    return true;
  }
  if (requestUrl && requestUrl.toLowerCase().startsWith('https://')) {
    return true;
  }
  return false;
}

export function isSecureRequest(request: Request): boolean {
  return isSecureHeaders(request.headers, request.url);
}

export function buildSessionCookieHeader(value: string, clear = false, isSecure = true): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${clear ? '' : value}`,
    'Path=/',
    'HttpOnly',
    ...(isSecure ? ['Secure', 'SameSite=None', 'Partitioned'] : ['SameSite=Lax']),
    clear ? 'Max-Age=0' : `Max-Age=${60 * 60 * 24 * 14}`,
  ];
  return parts.join('; ');
}

export function verifyCsrfRequest(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  if (request.headers.get('x-requested-with') === 'XMLHttpRequest') return true;

  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (!origin || !host) return false;

  try {
    return new URL(origin).host.toLowerCase() === host.split(',')[0].trim().toLowerCase();
  } catch {
    return false;
  }
}
