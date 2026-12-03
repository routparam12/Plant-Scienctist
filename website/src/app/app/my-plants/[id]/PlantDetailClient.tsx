'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  MessageSquare,
  Pencil,
  ScanLine,
  Trash2,
} from 'lucide-react';
import { apiFetchJson, ApiError } from '@/lib/botanicalData';
import type { DiagnosticResultResponse, UserCropDetailResponse, UserCropResponse } from '@/lib/types';
import {
  derivePlantStatus,
  formatDisplayDate,
  resolveMediaProxyUrl,
} from '../../dashboardUtils';

interface PlantDetailClientProps {
  initialPlant: UserCropDetailResponse;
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

export function PlantDetailClient({ initialPlant }: PlantDetailClientProps) {
  const [plant, setPlant] = useState<UserCropDetailResponse>(initialPlant);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [customName, setCustomName] = useState(initialPlant.name || '');
  const [variety, setVariety] = useState(initialPlant.variety || '');
  const [acreage, setAcreage] = useState(
    typeof initialPlant.acreage === 'number' ? String(initialPlant.acreage) : ''
  );
  const [plantedDate, setPlantedDate] = useState(
    initialPlant.planted_date ? initialPlant.planted_date.slice(0, 10) : ''
  );
  const [reportedStage, setReportedStage] = useState(
    initialPlant.reported_stage || initialPlant.stage_key || ''
  );
  const [notes, setNotes] = useState(initialPlant.notes || '');

  const status = derivePlantStatus(plant);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!customName.trim()) {
      setError('Plant name cannot be empty.');
      return;
    }

    const parsedAcreage = acreage.trim() ? Number(acreage) : undefined;
    if (parsedAcreage !== undefined && (Number.isNaN(parsedAcreage) || parsedAcreage < 0)) {
      setError('Area / acreage must be a non-negative number.');
      return;
    }

    setSaving(true);
    try {
      const updated = await apiFetchJson<UserCropResponse>(
        `/api/proxy/crops/${encodeURIComponent(plant.id)}`,
        {
          method: 'PATCH',
          body: {
            custom_name: customName.trim(),
            variety: variety.trim() || undefined,
            acreage: parsedAcreage,
            planted_date: plantedDate || undefined,
            reported_stage: reportedStage.trim() || undefined,
            notes: notes.trim() || undefined,
          },
        }
      );
      setPlant((prev) => ({ ...prev, ...updated }));
      setEditing(false);
      setNotice('Plant details updated.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update plant.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      await apiFetchJson(`/api/proxy/crops/${encodeURIComponent(plant.id)}`, {
        method: 'DELETE',
      });
      window.location.assign('/app/my-plants');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to delete plant.');
      setDeleting(false);
    }
  };

  const handleToggleDiagnosis = async (diag: DiagnosticResultResponse) => {
    if (!diag.id) return;
    setResolvingId(diag.id);
    setError(null);
    try {
      const updated = await apiFetchJson<DiagnosticResultResponse>(
        `/api/proxy/diagnoses/${encodeURIComponent(diag.id)}`,
        {
          method: 'PATCH',
          body: { resolved: !diag.resolved },
        }
      );
      setPlant((prev) => ({
        ...prev,
        diagnoses: prev.diagnoses.map((d) => (d.id === updated.id ? updated : d)),
      }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update diagnosis status.');
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Back navigation */}
      <div>
        <Link
          href="/app/my-plants"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#747D76] transition-colors duration-150 hover:text-[#202B25]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>My Plants</span>
        </Link>
      </div>

      {/* Header & Action Bar */}
      <header className="flex flex-col gap-4 border-b border-[#E5E8E3] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em] text-[#202B25] sm:text-[26px]">
              {plant.name}
            </h1>
            <span
              className={`inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium ${statusTagClasses(status.tone)}`}
            >
              {status.label}
            </span>
          </div>
          <p className="mt-1 text-[14px] text-[#747D76]">
            {[plant.variety, plant.category, plant.created_at ? `Added ${formatDisplayDate(plant.created_at)}` : null]
              .filter(Boolean)
              .join(' · ') || 'Saved plant record'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/app/assistant?crop_id=${encodeURIComponent(plant.id)}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#285B43] px-3.5 text-[13px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#1f4935]"
          >
            <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Ask AI about this plant</span>
          </Link>

          <Link
            href={`/app/identify?crop_id=${encodeURIComponent(plant.id)}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF]"
          >
            <ScanLine className="h-3.5 w-3.5 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
            <span>Scan leaf</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setEditing((prev) => !prev);
              setConfirmDelete(false);
              setError(null);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF]"
          >
            <Pencil className="h-3.5 w-3.5 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
            <span>{editing ? 'Cancel edit' : 'Edit'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setConfirmDelete((prev) => !prev);
              setEditing(false);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[13px] font-medium text-red-700 transition-colors duration-150 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </header>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-md border border-[#E5E8E3] bg-[#E9F0E9] px-3.5 py-2.5 text-[13px] font-medium text-[#285B43]"
        >
          <Check className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-800"
        >
          {error}
        </div>
      )}

      {/* Delete Confirmation Panel */}
      {confirmDelete && (
        <div className="flex flex-col gap-3 rounded-md border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[14px] font-semibold text-red-900">
              Remove &ldquo;{plant.name}&rdquo; from My Plants?
            </p>
            <p className="mt-0.5 text-[13px] text-red-800">
              This removes the plant record from your account permanently.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              disabled={deleting}
              className="inline-flex h-9 items-center rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#202B25]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex h-9 items-center rounded-md bg-red-700 px-3.5 text-[13px] font-medium text-[#FFFFFF] hover:bg-red-800 disabled:opacity-60"
            >
              {deleting ? 'Deleting...' : 'Confirm delete'}
            </button>
          </div>
        </div>
      )}

      {/* Inline Edit Form */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="max-w-2xl space-y-4 rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] p-5"
        >
          <h2 className="text-[16px] font-semibold text-[#202B25]">Edit plant details</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-name" className="block text-[12px] font-medium text-[#202B25]">
                Plant name
              </label>
              <input
                id="edit-name"
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[14px] text-[#202B25] focus:border-[#285B43] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="edit-variety" className="block text-[12px] font-medium text-[#202B25]">
                Variety
              </label>
              <input
                id="edit-variety"
                type="text"
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[14px] text-[#202B25] focus:border-[#285B43] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="edit-date" className="block text-[12px] font-medium text-[#202B25]">
                Planted date
              </label>
              <input
                id="edit-date"
                type="date"
                value={plantedDate}
                onChange={(e) => setPlantedDate(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[14px] tabular-nums text-[#202B25] focus:border-[#285B43] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="edit-acreage" className="block text-[12px] font-medium text-[#202B25]">
                Area / acreage
              </label>
              <input
                id="edit-acreage"
                type="number"
                step="0.1"
                min="0"
                value={acreage}
                onChange={(e) => setAcreage(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[14px] tabular-nums text-[#202B25] focus:border-[#285B43] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="edit-stage" className="block text-[12px] font-medium text-[#202B25]">
              Growth stage
            </label>
            <input
              id="edit-stage"
              type="text"
              value={reportedStage}
              onChange={(e) => setReportedStage(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[14px] text-[#202B25] focus:border-[#285B43] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="edit-notes" className="block text-[12px] font-medium text-[#202B25]">
              Notes
            </label>
            <textarea
              id="edit-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 py-2 text-[14px] leading-6 text-[#202B25] focus:border-[#285B43] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E5E8E3] pt-4">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="inline-flex h-9 items-center rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3.5 text-[13px] font-medium text-[#202B25] hover:bg-[#F1F4EF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-9 items-center rounded-md bg-[#285B43] px-4 text-[13px] font-medium text-[#FFFFFF] hover:bg-[#1f4935] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      )}

      {/* Structured Overview Panel (only factual fields returned by backend) */}
      <section className="rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] p-5">
        <h2 className="text-[16px] font-semibold text-[#202B25]">Plant overview</h2>
        <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <dt className="text-[12px] font-medium text-[#747D76]">Planted date</dt>
            <dd className="mt-1 text-[14px] font-medium tabular-nums text-[#202B25]">
              {formatDisplayDate(plant.planted_date)}
            </dd>
          </div>

          <div>
            <dt className="text-[12px] font-medium text-[#747D76]">Cycle progress</dt>
            <dd className="mt-1 text-[14px] font-medium tabular-nums text-[#202B25]">
              {typeof plant.percent_complete === 'number'
                ? `${Math.max(0, Math.min(100, Math.round(plant.percent_complete)))}%`
                : '—'}
            </dd>
          </div>

          <div>
            <dt className="text-[12px] font-medium text-[#747D76]">Days to harvest</dt>
            <dd className="mt-1 text-[14px] font-medium tabular-nums text-[#202B25]">
              {typeof plant.days_to_harvest === 'number' ? `${plant.days_to_harvest} days` : '—'}
            </dd>
          </div>

          <div>
            <dt className="text-[12px] font-medium text-[#747D76]">Area / acreage</dt>
            <dd className="mt-1 text-[14px] font-medium tabular-nums text-[#202B25]">
              {typeof plant.acreage === 'number' ? `${plant.acreage} ac` : '—'}
            </dd>
          </div>
        </dl>

        {plant.notes && (
          <div className="mt-4 border-t border-[#E5E8E3] pt-4">
            <h3 className="text-[12px] font-medium text-[#747D76]">Notes</h3>
            <p className="mt-1 whitespace-pre-wrap text-[14px] leading-6 text-[#202B25]">
              {plant.notes}
            </p>
          </div>
        )}
      </section>

      {/* Diagnosis History for this Plant */}
      <section aria-labelledby="plant-diagnoses-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="plant-diagnoses-heading"
            className="text-[16px] font-semibold tracking-[-0.01em] text-[#202B25]"
          >
            Diagnosis history
          </h2>
          <span className="text-[12px] font-medium tabular-nums text-[#747D76]">
            {plant.diagnoses?.length || 0}{' '}
            {(plant.diagnoses?.length || 0) === 1 ? 'record' : 'records'}
          </span>
        </div>

        {!plant.diagnoses || plant.diagnoses.length === 0 ? (
          <div className="flex flex-col items-start justify-between gap-3 rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] p-5 sm:flex-row sm:items-center">
            <p className="text-[14px] text-[#747D76]">
              No pathology diagnoses linked to this plant yet.
            </p>
            <Link
              href={`/app/identify?crop_id=${encodeURIComponent(plant.id)}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#202B25] hover:bg-[#F1F4EF]"
            >
              <ScanLine className="h-3.5 w-3.5 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
              <span>Run first scan</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-[#E5E8E3] bg-[#FFFFFF]">
            <ul className="divide-y divide-[#E5E8E3]">
              {plant.diagnoses.map((diag, idx) => {
                const thumb = resolveMediaProxyUrl(diag.image_path, diag.image_url);
                return (
                  <li
                    key={diag.id || `${diag.disease_name}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={`${plant.name} diagnosis`}
                          referrerPolicy="no-referrer"
                          className="h-9 w-12 shrink-0 rounded border border-[#E5E8E3] bg-[#F7F7F3] object-cover"
                        />
                      ) : (
                        <div
                          aria-hidden="true"
                          className="flex h-9 w-12 shrink-0 items-center justify-center rounded border border-[#E5E8E3] bg-[#F7F7F3] text-[#747D76]"
                        >
                          <ScanLine className="h-4 w-4" strokeWidth={1.75} />
                        </div>
                      )}

                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-[#202B25]">
                          {diag.disease_name}
                        </p>
                        <p className="truncate text-[12px] text-[#747D76]">
                          {[diag.severity ? `Severity: ${diag.severity}` : null, diag.advisory_note]
                            .filter(Boolean)
                            .join(' · ') || 'Recorded pathology diagnosis'}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <span
                        className={`inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium ${
                          diag.resolved
                            ? 'border border-[#285B43]/15 bg-[#E9F0E9] text-[#285B43]'
                            : 'border border-[#8A4B08]/20 bg-[#FBF3E7] text-[#8A4B08]'
                        }`}
                      >
                        {diag.resolved ? 'Resolved' : 'Active'}
                      </span>

                      <span className="text-[12px] font-medium tabular-nums text-[#747D76]">
                        {formatDisplayDate(diag.created_at)}
                      </span>

                      {diag.id && (
                        <button
                          type="button"
                          onClick={() => handleToggleDiagnosis(diag)}
                          disabled={resolvingId === diag.id}
                          className="inline-flex h-8 items-center rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-2.5 text-[12px] font-medium text-[#202B25] hover:bg-[#F1F4EF] disabled:opacity-50"
                        >
                          {resolvingId === diag.id
                            ? '...'
                            : diag.resolved
                              ? 'Reopen'
                              : 'Resolve'}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
