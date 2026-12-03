import type { DiagnosticResultResponse, UserCropResponse } from '@/lib/types';

export interface DashboardActivityItem {
  id: string;
  kind: 'diagnosis' | 'plant';
  title: string;
  plantName: string;
  statusLabel: string;
  statusTone: 'accent' | 'attention' | 'neutral';
  dateLabel: string;
  timestampMs: number;
  thumbnailUrl: string | null;
  href: string;
}

export function getTimeBasedGreeting(date: Date = new Date()): 'Good morning' | 'Good afternoon' | 'Good evening' {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatDisplayDate(input: string | null | undefined): string {
  if (!input) return '—';
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function resolveMediaProxyUrl(
  imagePath: string | null | undefined,
  imageUrl: string | null | undefined
): string | null {
  if (imagePath && typeof imagePath === 'string') {
    const cleaned = imagePath.trim().replace(/^\/+/, '');
    if (cleaned && !cleaned.includes('..') && !cleaned.includes('\\')) {
      const encoded = cleaned
        .split('/')
        .filter(Boolean)
        .map((seg) => encodeURIComponent(seg))
        .join('/');
      if (encoded) return `/api/proxy/media/${encoded}`;
    }
  }

  if (imageUrl && typeof imageUrl === 'string') {
    const trimmed = imageUrl.trim();
    if (trimmed.startsWith('/v1/media/')) {
      const rel = trimmed.slice('/v1/media/'.length).replace(/^\/+/, '');
      if (rel && !rel.includes('..')) {
        return `/api/proxy/media/${rel
          .split('/')
          .filter(Boolean)
          .map((seg) => encodeURIComponent(seg))
          .join('/')}`;
      }
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:') {
        return parsed.toString();
      }
    } catch {
      return null;
    }
  }

  return null;
}

function humanizeStatus(raw: string | null | undefined): string {
  if (!raw) return 'Active';
  const cleaned = raw.replace(/[_-]+/g, ' ').trim();
  if (!cleaned) return 'Active';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}

export function derivePlantStatus(crop: UserCropResponse): {
  label: string;
  tone: 'accent' | 'attention' | 'neutral';
} {
  if (crop.latest_issue && crop.latest_issue.resolved === false) {
    return { label: 'Needs attention', tone: 'attention' };
  }
  const stage = crop.stage_key || crop.reported_stage;
  if (stage) {
    return { label: humanizeStatus(stage), tone: 'accent' };
  }
  return { label: humanizeStatus(crop.status), tone: 'neutral' };
}

export function buildRecentActivity(
  diagnoses: DiagnosticResultResponse[],
  crops: UserCropResponse[],
  limit = 6
): DashboardActivityItem[] {
  const items: DashboardActivityItem[] = [];

  for (let i = 0; i < diagnoses.length; i += 1) {
    const diag = diagnoses[i];
    const ts = diag.created_at ? Date.parse(diag.created_at) : 0;
    const isResolved = Boolean(diag.resolved);
    items.push({
      id: `diag-${diag.id || i}`,
      kind: 'diagnosis',
      title: diag.disease_name || 'Pathology diagnosis',
      plantName: diag.crop || 'Plant specimen',
      statusLabel: isResolved ? 'Resolved' : diag.severity ? humanizeStatus(diag.severity) : 'Active issue',
      statusTone: isResolved ? 'accent' : 'attention',
      dateLabel: formatDisplayDate(diag.created_at),
      timestampMs: Number.isNaN(ts) ? 0 : ts,
      thumbnailUrl: resolveMediaProxyUrl(diag.image_path, diag.image_url),
      href: '/app/identify',
    });
  }

  for (let i = 0; i < crops.length; i += 1) {
    const crop = crops[i];
    const dateSource = crop.created_at || crop.planted_date;
    const ts = dateSource ? Date.parse(dateSource) : 0;
    const status = derivePlantStatus(crop);
    items.push({
      id: `plant-${crop.id}`,
      kind: 'plant',
      title: crop.variety ? `${crop.name} (${crop.variety})` : crop.name,
      plantName: crop.category || 'Saved plant',
      statusLabel: status.label,
      statusTone: status.tone,
      dateLabel: formatDisplayDate(dateSource),
      timestampMs: Number.isNaN(ts) ? 0 : ts,
      thumbnailUrl: null,
      href: `/app/my-plants/${encodeURIComponent(crop.id)}`,
    });
  }

  return items
    .sort((a, b) => b.timestampMs - a.timestampMs)
    .slice(0, Math.max(0, limit));
}
