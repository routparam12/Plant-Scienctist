'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  ChevronRight,
  Plus,
  RefreshCw,
  ScanLine,
  Search,
  Sprout,
  X,
} from 'lucide-react';
import { apiFetchJson, ApiError } from '@/lib/apiClient';
import { cleanCropDisplayName } from '@/lib/validation';
import type { CropCatalogItem, UserCropResponse } from '@/lib/types';
import { derivePlantStatus, formatDisplayDate } from '../dashboardUtils';
import {
  extractPlantFilterOptions,
  filterAndSortPlants,
  type PlantSortKey,
} from './myPlantsUtils';

interface MyPlantsClientProps {
  initialCrops: UserCropResponse[];
  catalog: CropCatalogItem[];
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

export function MyPlantsClient({ initialCrops, catalog, initialError }: MyPlantsClientProps) {
  const [crops, setCrops] = useState<UserCropResponse[]>(initialCrops);
  const [error, setError] = useState<string | null>(initialError);
  const [retrying, setRetrying] = useState(false);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [sort, setSort] = useState<PlantSortKey>('newest');

  // Add Plant Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [showLandDetails, setShowLandDetails] = useState(false);
  const [cropTypeId, setCropTypeId] = useState('');
  const [customName, setCustomName] = useState('');
  const [variety, setVariety] = useState('');
  const [notes, setNotes] = useState('');
  const [acreage, setAcreage] = useState('');
  const [plantedDate, setPlantedDate] = useState('');
  const [reportedStage, setReportedStage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filterOptions = useMemo(() => extractPlantFilterOptions(crops), [crops]);
  const visibleCrops = useMemo(
    () => filterAndSortPlants(crops, { query, filter, sort }),
    [crops, query, filter, sort]
  );

  const resetForm = () => {
    setCropTypeId('');
    setCustomName('');
    setVariety('');
    setNotes('');
    setAcreage('');
    setPlantedDate('');
    setReportedStage('');
    setShowLandDetails(false);
    setFormError(null);
  };

  const handleRetry = async () => {
    setRetrying(true);
    setError(null);
    try {
      const list = await apiFetchJson<UserCropResponse[]>('/api/proxy/crops');
      setCrops(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load your saved plants.');
    } finally {
      setRetrying(false);
    }
  };

  const handleAddPlant = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!cropTypeId && !customName.trim()) {
      setFormError('Select a plant from the catalog or enter a plant name.');
      return;
    }

    const parsedAcreage = acreage.trim() ? Number(acreage) : undefined;
    if (parsedAcreage !== undefined && (Number.isNaN(parsedAcreage) || parsedAcreage < 0)) {
      setFormError('Area / acreage must be a valid non-negative number.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiFetchJson<UserCropResponse>('/api/proxy/crops', {
        method: 'POST',
        body: {
          crop_type_id: cropTypeId || undefined,
          custom_name: customName.trim() || undefined,
          variety: variety.trim() || undefined,
          acreage: parsedAcreage,
          planted_date: plantedDate || undefined,
          reported_stage: reportedStage.trim() || undefined,
          notes: notes.trim() || undefined,
          source: 'manual',
        },
      });
      setCrops((prev) => [created, ...prev]);
      resetForm();
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Unable to save plant.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-[#E5E8E3] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-baseline gap-2.5">
            <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em] text-[#202B25] sm:text-[26px]">
              My Plants
            </h1>
            <span className="text-[12px] font-medium tabular-nums text-[#747D76]">
              {crops.length} {crops.length === 1 ? 'plant' : 'plants'}
            </span>
          </div>
          <p className="mt-1 text-[14px] leading-6 text-[#747D76]">
            Your saved plant collection, growth stages, and linked pathology records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/app/identify"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3.5 text-[14px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43]"
          >
            <ScanLine className="h-4 w-4 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
            <span>Scan Plant</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              resetForm();
              setModalOpen(true);
            }}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-[#285B43] px-4 text-[14px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#1f4935] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43]"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Add Plant</span>
          </button>
        </div>
      </header>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-[14px] text-[#202B25]">{error}</p>
          <button
            type="button"
            onClick={handleRetry}
            disabled={retrying}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#202B25] hover:bg-[#F1F4EF] disabled:opacity-60"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
            <span>{retrying ? 'Retrying...' : 'Retry'}</span>
          </button>
        </div>
      )}

      {/* Controls Bar (shown when user has plants) */}
      {crops.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#747D76]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <label htmlFor="plants-search" className="sr-only">
              Search plants
            </label>
            <input
              id="plants-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by plant name, variety, or notes..."
              className="h-9 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] py-1.5 pr-3 pl-9 text-[14px] text-[#202B25] placeholder:text-[#747D76] focus:border-[#285B43] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {filterOptions.length > 0 && (
              <div>
                <label htmlFor="plants-filter" className="sr-only">
                  Filter by category or status
                </label>
                <select
                  id="plants-filter"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="h-9 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[13px] text-[#202B25] focus:border-[#285B43] focus:outline-none"
                >
                  <option value="All">All categories</option>
                  {filterOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="plants-sort" className="sr-only">
                Sort plants
              </label>
              <select
                id="plants-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value === 'name' ? 'name' : 'newest')}
                className="h-9 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[13px] text-[#202B25] focus:border-[#285B43] focus:outline-none"
              >
                <option value="newest">Sort: Newest</option>
                <option value="name">Sort: Name (A–Z)</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Collection Grid or Clean Empty State */}
      {crops.length === 0 && !error ? (
        <section
          aria-labelledby="empty-plants-heading"
          className="rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] px-6 py-10 text-center sm:px-10"
        >
          <Sprout className="mx-auto h-5 w-5 text-[#285B43]" strokeWidth={1.75} aria-hidden="true" />
          <h2
            id="empty-plants-heading"
            className="mt-3 text-[18px] font-semibold tracking-[-0.01em] text-[#202B25]"
          >
            No plants saved yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-[14px] leading-6 text-[#747D76]">
            Add a plant manually to track its lifecycle and notes, or scan a leaf photo to diagnose and save it.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setModalOpen(true);
              }}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-[#285B43] px-4 text-[14px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#1f4935]"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Add Plant</span>
            </button>
            <Link
              href="/app/identify"
              className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-4 text-[14px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF]"
            >
              <ScanLine className="h-4 w-4 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
              <span>Scan Plant</span>
            </Link>
          </div>
        </section>
      ) : visibleCrops.length === 0 ? (
        <div className="rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] px-6 py-8 text-center">
          <p className="text-[14px] text-[#747D76]">
            No plants match your current search or filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilter('All');
            }}
            className="mt-3 inline-flex h-9 items-center rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#202B25] hover:bg-[#F1F4EF]"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCrops.map((crop) => {
            const status = derivePlantStatus(crop);
            const dateAdded = formatDisplayDate(crop.created_at || crop.planted_date);
            return (
              <Link
                key={crop.id}
                href={`/app/my-plants/${encodeURIComponent(crop.id)}`}
                className="flex flex-col overflow-hidden rounded-md border border-[#E5E8E3] bg-[#FFFFFF] transition-colors duration-150 hover:bg-[#F1F4EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43]"
              >
                {/* Clean 4:3 neutral botanical frame */}
                <div className="flex aspect-[4/3] w-full flex-col justify-between border-b border-[#E5E8E3] bg-[#F7F7F3] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Sprout className="h-4 w-4 text-[#285B43]" strokeWidth={1.75} aria-hidden="true" />
                    {crop.category && (
                      <span className="truncate text-[12px] font-medium text-[#747D76]">
                        {crop.category}
                      </span>
                    )}
                  </div>

                  <div className="flex items-end justify-between gap-2">
                    {typeof crop.percent_complete === 'number' ? (
                      <span className="text-[12px] font-medium tabular-nums text-[#747D76]">
                        {Math.max(0, Math.min(100, Math.round(crop.percent_complete)))}% cycle complete
                      </span>
                    ) : (
                      <span className="text-[12px] text-[#747D76]">Botanical record</span>
                    )}
                    {typeof crop.days_to_harvest === 'number' && (
                      <span className="text-[12px] font-medium tabular-nums text-[#747D76]">
                        {crop.days_to_harvest}d left
                      </span>
                    )}
                  </div>
                </div>

                {/* Card metadata */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h2 className="truncate text-[15px] font-semibold text-[#202B25]">
                      {crop.name}
                    </h2>
                    {crop.variety && (
                      <p className="mt-0.5 truncate text-[12px] text-[#747D76]">
                        {crop.variety}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium ${statusTagClasses(status.tone)}`}
                    >
                      {status.label}
                    </span>
                    <span className="text-[12px] font-medium tabular-nums text-[#747D76]">
                      {dateAdded}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Add Plant Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-plant-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#202B25]/35 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] p-6 shadow-xs">
            <div className="flex items-center justify-between gap-4 border-b border-[#E5E8E3] pb-4">
              <h2
                id="add-plant-dialog-title"
                className="text-[18px] font-semibold tracking-[-0.01em] text-[#202B25]"
              >
                Add Plant
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close Add Plant dialog"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#747D76] transition-colors duration-150 hover:bg-[#F1F4EF] hover:text-[#202B25]"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleAddPlant} noValidate className="mt-4 space-y-4">
              {catalog.length > 0 && (
                <div>
                  <label htmlFor="add-catalog" className="block text-[12px] font-medium text-[#202B25]">
                    Select from reference catalog (optional)
                  </label>
                  <select
                    id="add-catalog"
                    value={cropTypeId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setCropTypeId(id);
                      const picked = catalog.find((item) => item.id === id);
                      if (picked && !customName.trim()) {
                        setCustomName(cleanCropDisplayName(picked.name));
                      }
                    }}
                    className="mt-1.5 h-10 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[14px] text-[#202B25] focus:border-[#285B43] focus:outline-none"
                  >
                    <option value="">Custom plant name</option>
                    {catalog.map((item) => (
                      <option key={item.id} value={item.id}>
                        {cleanCropDisplayName(item.name)}
                        {item.category ? ` — ${item.category}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="add-name" className="block text-[12px] font-medium text-[#202B25]">
                  Plant name
                </label>
                <input
                  id="add-name"
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g., Tomato, Chilli, Balcony Basil"
                  className="mt-1.5 h-10 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[14px] text-[#202B25] placeholder:text-[#747D76] focus:border-[#285B43] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="add-variety" className="block text-[12px] font-medium text-[#202B25]">
                  Variety (optional)
                </label>
                <input
                  id="add-variety"
                  type="text"
                  value={variety}
                  onChange={(e) => setVariety(e.target.value)}
                  placeholder="e.g., Roma, Abhinav F1"
                  className="mt-1.5 h-10 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[14px] text-[#202B25] placeholder:text-[#747D76] focus:border-[#285B43] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="add-notes" className="block text-[12px] font-medium text-[#202B25]">
                  Notes (optional)
                </label>
                <textarea
                  id="add-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Watering notes, pot/bed placement, or recent observations..."
                  className="mt-1.5 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 py-2 text-[14px] leading-6 text-[#202B25] placeholder:text-[#747D76] focus:border-[#285B43] focus:outline-none"
                />
              </div>

              {/* Collapsed Optional Land Details */}
              <div className="rounded-md border border-[#E5E8E3] bg-[#F7F7F3]/60">
                <button
                  type="button"
                  onClick={() => setShowLandDetails((prev) => !prev)}
                  aria-expanded={showLandDetails}
                  className="flex h-10 w-full items-center justify-between px-3 text-[13px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF]"
                >
                  <span>Optional land details</span>
                  {showLandDetails ? (
                    <ChevronDown className="h-4 w-4 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
                  )}
                </button>

                {showLandDetails && (
                  <div className="space-y-3 border-t border-[#E5E8E3] bg-[#FFFFFF] p-3.5">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="add-planted-date" className="block text-[12px] font-medium text-[#202B25]">
                          Planted date
                        </label>
                        <input
                          id="add-planted-date"
                          type="date"
                          value={plantedDate}
                          onChange={(e) => setPlantedDate(e.target.value)}
                          className="mt-1 h-9 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-2.5 text-[13px] tabular-nums text-[#202B25] focus:border-[#285B43] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label htmlFor="add-acreage" className="block text-[12px] font-medium text-[#202B25]">
                          Area / acreage
                        </label>
                        <input
                          id="add-acreage"
                          type="number"
                          step="0.1"
                          min="0"
                          value={acreage}
                          onChange={(e) => setAcreage(e.target.value)}
                          placeholder="e.g., 1.5"
                          className="mt-1 h-9 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-2.5 text-[13px] tabular-nums text-[#202B25] focus:border-[#285B43] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="add-stage" className="block text-[12px] font-medium text-[#202B25]">
                        Current growth stage
                      </label>
                      <input
                        id="add-stage"
                        type="text"
                        value={reportedStage}
                        onChange={(e) => setReportedStage(e.target.value)}
                        placeholder="e.g., seedling, vegetative, flowering"
                        className="mt-1 h-9 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-2.5 text-[13px] text-[#202B25] focus:border-[#285B43] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-800"
                >
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-[#E5E8E3] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={submitting}
                  className="inline-flex h-9 items-center rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3.5 text-[13px] font-medium text-[#202B25] hover:bg-[#F1F4EF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-9 items-center rounded-md bg-[#285B43] px-4 text-[13px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#1f4935] disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : 'Save Plant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
