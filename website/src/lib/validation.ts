import type { CropCatalogItem, DiagnosticResultResponse, EditorialPlantEntry } from './types';

export const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/ogg',
]);

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function isValidOtp(token: string): boolean {
  return /^\d{6}$/.test(token.trim());
}

/**
 * Prevents open-redirect vulnerabilities on ?next= parameters.
 * Permits only safe internal relative paths under /app, /onboarding, or /explore.
 */
export function sanitizeRedirectPath(input: string | null | undefined, fallback = '/app'): string {
  if (!input || typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  if (/[\r\n\t]/.test(trimmed)) return fallback;
  const allowedPrefixes = ['/app', '/onboarding', '/explore'];
  const matches = allowedPrefixes.some(
    (prefix) => trimmed === prefix || trimmed.startsWith(`${prefix}/`) || trimmed.startsWith(`${prefix}?`)
  );
  return matches ? trimmed : fallback;
}

/**
 * Validates and preserves path segments before URL-encoding in /api/proxy.
 */
export function sanitizeProxySegments(segments: string[]): string[] | null {
  if (!Array.isArray(segments) || segments.length === 0) return null;
  const cleaned: string[] = [];
  for (const raw of segments) {
    const seg = raw.trim();
    if (!seg || seg === '.' || seg === '..' || seg.includes('..') || seg.includes('\\') || /[\0\r\n]/.test(seg)) {
      return null;
    }
    cleaned.push(seg);
  }
  return cleaned;
}

/**
 * Prevents path traversal when proxying /v1/media/{media_path}.
 */
export function sanitizeMediaPath(segments: string[]): string | null {
  const cleaned = sanitizeProxySegments(segments);
  return cleaned ? cleaned.map((seg) => encodeURIComponent(seg)).join('/') : null;
}

export function validateUploadFile(
  mimeType: string,
  sizeBytes: number,
  kind: 'image' | 'audio'
): { valid: boolean; error?: string } {
  const normalizedMime = mimeType.toLowerCase().split(';')[0].trim();
  if (sizeBytes <= 0) {
    return { valid: false, error: 'Selected file is empty.' };
  }
  if (sizeBytes > MAX_UPLOAD_BYTES) {
    return { valid: false, error: 'File exceeds the 10 MB size limit.' };
  }
  const allowlist = kind === 'image' ? ALLOWED_IMAGE_MIMES : ALLOWED_AUDIO_MIMES;
  if (!allowlist.has(normalizedMime)) {
    return {
      valid: false,
      error:
        kind === 'image'
          ? 'Unsupported image format. Please upload a JPEG, PNG, or WebP photograph.'
          : 'Unsupported audio format. Please record or upload WebM, MP3, WAV, M4A, or OGG audio.',
    };
  }
  return { valid: true };
}

/**
 * Extracts only backend-returned next steps without fabricating scientific advice.
 */
export function extractBackendNextSteps(diagnosis: DiagnosticResultResponse): {
  organic: string[];
  chemical: string[];
  preventive: string[];
  hasAny: boolean;
} {
  const cleanList = (arr?: string[]) =>
    Array.isArray(arr) ? arr.map((s) => String(s).trim()).filter(Boolean) : [];

  const organic = cleanList(diagnosis.organic_remedies);
  const chemical = cleanList(diagnosis.chemical_treatments);
  const preventive = cleanList(diagnosis.preventive_measures);

  return {
    organic,
    chemical,
    preventive,
    hasAny: organic.length > 0 || chemical.length > 0 || preventive.length > 0,
  };
}

/**
 * Formats backend confidence cleanly whether returned as 0..1 or 0..100.
 */
export function formatConfidencePercent(score: number | null | undefined): string | null {
  if (typeof score !== 'number' || Number.isNaN(score)) return null;
  const pct = score <= 1 ? Math.round(score * 100) : Math.round(score);
  const clamped = Math.max(0, Math.min(100, pct));
  return `${clamped}%`;
}

export function filterEditorialPlants(
  entries: EditorialPlantEntry[],
  query: string,
  category: string
): EditorialPlantEntry[] {
  const q = query.trim().toLowerCase();
  return entries.filter((item) => {
    const matchesCategory = category === 'All' || item.category === category;
    if (!matchesCategory) return false;
    if (!q) return true;
    return (
      item.commonName.toLowerCase().includes(q) ||
      item.scientificName.toLowerCase().includes(q) ||
      item.family.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q)
    );
  });
}

export function filterMasterCropCatalog(
  items: CropCatalogItem[],
  query: string,
  category: string
): CropCatalogItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    const matchesCategory = category === 'All' || item.category.toLowerCase() === category.toLowerCase();
    if (!matchesCategory) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.hindi_name.toLowerCase().includes(q) ||
      item.marathi_name.toLowerCase().includes(q) ||
      item.variety.toLowerCase().includes(q) ||
      item.aliases.some((alias) => alias.toLowerCase().includes(q))
    );
  });
}
