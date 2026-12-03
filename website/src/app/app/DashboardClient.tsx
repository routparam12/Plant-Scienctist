'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  MessageSquare,
  RefreshCw,
  ScanLine,
  Sprout,
} from 'lucide-react';
import { apiFetchJson, ApiError } from '@/lib/botanicalData';
import type { DiagnosticResultResponse, ProfileResponse, UserCropResponse } from '@/lib/types';
import {
  buildRecentActivity,
  derivePlantStatus,
  formatDisplayDate,
  getTimeBasedGreeting,
} from './dashboardUtils';

interface DashboardClientProps {
  userName: string | null;
  initialCrops: UserCropResponse[];
  initialDiagnoses: DiagnosticResultResponse[];
  initialError: string | null;
}

function statusTagClasses(tone: 'accent' | 'attention' | 'neutral'): string {
  if (tone === 'accent') {
    return 'bg-[#E9F0E9] text-[#285B43] border border-[#285B43]/15';
  }
  if (tone === 'attention') {
    return 'bg-[#FBF3E7] text-[#8A4B08] border border-[#8A4B08]/20';
  }
  return 'bg-[#F1F4EF] text-[#202B25] border border-[#E5E8E3]';
}

const QUICK_ACTIONS = [
  {
    href: '/app/identify',
    title: 'Identify',
    description: 'Upload a leaf photo for pathology diagnosis',
    icon: ScanLine,
  },
  {
    href: '/app/assistant',
    title: 'AI Assistant',
    description: 'Ask plant care, symptom, or crop questions',
    icon: MessageSquare,
  },
  {
    href: '/app/my-plants',
    title: 'My Plants',
    description: 'View and manage your saved plant collection',
    icon: Sprout,
  },
] as const;

export function DashboardClient({
  userName,
  initialCrops,
  initialDiagnoses,
  initialError,
}: DashboardClientProps) {
  const [greeting, setGreeting] = useState<'Good morning' | 'Good afternoon' | 'Good evening'>('Good morning');
  const [crops, setCrops] = useState<UserCropResponse[]>(initialCrops);
  const [diagnoses, setDiagnoses] = useState<DiagnosticResultResponse[]>(initialDiagnoses);
  const [error, setError] = useState<string | null>(initialError);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    setGreeting(getTimeBasedGreeting(new Date()));
  }, []);

  const handleRetry = async () => {
    setRetrying(true);
    setError(null);
    try {
      const [nextCrops, nextDiagnoses] = await Promise.all([
        apiFetchJson<UserCropResponse[]>('/api/proxy/crops'),
        apiFetchJson<DiagnosticResultResponse[]>('/api/proxy/diagnoses'),
        apiFetchJson<ProfileResponse>('/api/proxy/me').catch(() => null),
      ]);
      setCrops(Array.isArray(nextCrops) ? nextCrops : []);
      setDiagnoses(Array.isArray(nextDiagnoses) ? nextDiagnoses : []);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to reach the Plant Scientist server. Please try again.'
      );
    } finally {
      setRetrying(false);
    }
  };

  const firstName = userName?.trim().split(/\s+/)[0] || null;
  const headingText = firstName ? `${greeting}, ${firstName}` : greeting;

  const recentActivity = buildRecentActivity(diagnoses, crops, 6);
  const previewPlants = crops.slice(0, 4);
  const isCompletelyEmpty = crops.length === 0 && diagnoses.length === 0;

  return (
    <div className="space-y-7">
      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-[#E5E8E3] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em] text-[#202B25] sm:text-[26px]">
            {headingText}
          </h1>
          <p className="mt-1 text-[14px] leading-6 text-[#747D76]">
            Track your plants, run diagnostics, and consult the assistant.
          </p>
        </div>

        <Link
          href="/app/identify"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-[#285B43] px-4 text-[14px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#1f4935] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43]"
        >
          <ScanLine className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Identify / Scan Plant</span>
        </Link>
      </header>

      {/* Cold-start / Backend Error Banner */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <p className="text-[14px] font-medium text-[#202B25]">
              Could not load all workspace records
            </p>
            <p className="mt-0.5 text-[13px] text-[#747D76]">{error}</p>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            disabled={retrying}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3.5 text-[13px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43] disabled:opacity-60"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
            <span>{retrying ? 'Retrying...' : 'Retry'}</span>
          </button>
        </div>
      )}

      {/* Quick Actions Strip */}
      <section aria-label="Quick actions">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="group flex items-center justify-between gap-3 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-4 py-3.5 transition-colors duration-150 hover:bg-[#F1F4EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43]"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <Icon
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#285B43]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold leading-5 text-[#202B25]">
                      {action.title}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-[#747D76]">
                      {action.description}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-[#747D76] transition-colors duration-150 group-hover:text-[#285B43]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Main Operational Body: Empty State vs Real User Records */}
      {isCompletelyEmpty && !error ? (
        <section
          aria-labelledby="empty-workspace-heading"
          className="rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] px-6 py-10 text-center sm:px-10"
        >
          <Sprout className="mx-auto h-5 w-5 text-[#285B43]" strokeWidth={1.75} aria-hidden="true" />
          <h2
            id="empty-workspace-heading"
            className="mt-3 text-[18px] font-semibold tracking-[-0.01em] text-[#202B25]"
          >
            Your plant workspace is ready
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-[14px] leading-6 text-[#747D76]">
            Upload a leaf photo for pathology analysis or consult the assistant to start building your plant log.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/app/identify"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#285B43] px-4 text-[14px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#1f4935] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43]"
            >
              <ScanLine className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Scan your first plant</span>
            </Link>
            <Link
              href="/app/assistant"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-4 text-[14px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43]"
            >
              <MessageSquare className="h-4 w-4 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
              <span>Ask the AI Assistant</span>
            </Link>
          </div>
        </section>
      ) : (
        <div className="space-y-7">
          {/* Recent Activity (Real diagnosis + crop records only) */}
          <section aria-labelledby="recent-activity-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h2
                id="recent-activity-heading"
                className="text-[16px] font-semibold tracking-[-0.01em] text-[#202B25]"
              >
                Recent Activity
              </h2>
              <span className="text-[12px] font-medium tabular-nums text-[#747D76]">
                {recentActivity.length} {recentActivity.length === 1 ? 'record' : 'records'}
              </span>
            </div>

            {recentActivity.length === 0 ? (
              <div className="rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] px-5 py-6 text-[14px] text-[#747D76]">
                No recent plant or diagnosis activity yet.
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-[#E5E8E3] bg-[#FFFFFF]">
                <ul className="divide-y divide-[#E5E8E3]">
                  {recentActivity.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        className="flex items-center justify-between gap-4 px-4 py-3 transition-colors duration-150 hover:bg-[#F1F4EF] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#285B43]"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          {item.thumbnailUrl ? (
                            <img
                              src={item.thumbnailUrl}
                              alt={`${item.plantName} specimen`}
                              referrerPolicy="no-referrer"
                              className="h-9 w-12 shrink-0 rounded border border-[#E5E8E3] bg-[#F7F7F3] object-cover"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="flex h-9 w-12 shrink-0 items-center justify-center rounded border border-[#E5E8E3] bg-[#F7F7F3] text-[#747D76]"
                            >
                              {item.kind === 'diagnosis' ? (
                                <ScanLine className="h-4 w-4" strokeWidth={1.75} />
                              ) : (
                                <Sprout className="h-4 w-4" strokeWidth={1.75} />
                              )}
                            </div>
                          )}

                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-medium text-[#202B25]">
                              {item.title}
                            </p>
                            <p className="truncate text-[12px] text-[#747D76]">
                              {item.plantName}
                              {' · '}
                              {item.kind === 'diagnosis' ? 'Diagnosis' : 'Plant record'}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <span
                            className={`inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium ${statusTagClasses(item.statusTone)}`}
                          >
                            {item.statusLabel}
                          </span>
                          <span className="hidden w-24 text-right text-[12px] font-medium tabular-nums text-[#747D76] sm:inline-block">
                            {item.dateLabel}
                          </span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* My Plants Preview (up to 4 saved items from GET /v1/crops) */}
          <section aria-labelledby="my-plants-preview-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h2
                id="my-plants-preview-heading"
                className="text-[16px] font-semibold tracking-[-0.01em] text-[#202B25]"
              >
                My Plants
              </h2>
              <Link
                href="/app/my-plants"
                className="inline-flex items-center gap-1 text-[13px] font-medium text-[#285B43] transition-colors duration-150 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43]"
              >
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>

            {previewPlants.length === 0 ? (
              <div className="flex flex-col items-start justify-between gap-3 rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] px-5 py-5 sm:flex-row sm:items-center">
                <p className="text-[14px] text-[#747D76]">
                  No plants saved to your collection yet.
                </p>
                <Link
                  href="/app/my-plants"
                  className="inline-flex h-9 items-center rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3.5 text-[13px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF]"
                >
                  Open My Plants
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {previewPlants.map((crop) => {
                  const status = derivePlantStatus(crop);
                  const dateAdded = formatDisplayDate(crop.created_at || crop.planted_date);
                  return (
                    <Link
                      key={crop.id}
                      href={`/app/my-plants/${encodeURIComponent(crop.id)}`}
                      className="flex flex-col overflow-hidden rounded-md border border-[#E5E8E3] bg-[#FFFFFF] transition-colors duration-150 hover:bg-[#F1F4EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43]"
                    >
                      <div className="flex aspect-[4/3] w-full flex-col justify-between border-b border-[#E5E8E3] bg-[#F7F7F3] p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <Sprout
                            className="h-4 w-4 text-[#285B43]"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          {crop.category && (
                            <span className="truncate text-[11px] font-medium text-[#747D76]">
                              {crop.category}
                            </span>
                          )}
                        </div>
                        {typeof crop.percent_complete === 'number' && (
                          <p className="text-[12px] font-medium tabular-nums text-[#747D76]">
                            {Math.max(0, Math.min(100, Math.round(crop.percent_complete)))}% of cycle
                          </p>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-3.5">
                        <div>
                          <p className="truncate text-[14px] font-semibold text-[#202B25]">
                            {crop.name}
                          </p>
                          {crop.variety && (
                            <p className="mt-0.5 truncate text-[12px] text-[#747D76]">
                              {crop.variety}
                            </p>
                          )}
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium ${statusTagClasses(status.tone)}`}
                          >
                            {status.label}
                          </span>
                          <span className="text-[11px] font-medium tabular-nums text-[#747D76]">
                            {dateAdded}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
