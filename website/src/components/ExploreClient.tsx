'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Search, Sprout, X } from 'lucide-react';
import {
  BOTANICAL_CATEGORIES,
  EDITORIAL_BOTANICAL_PLANTS,
  FUTURE_PLANT_ID_ADAPTER,
} from '@/lib/botanicalData';
import {
  filterEditorialPlants,
  filterMasterCropCatalog,
  getLocalizedCatalogCropLabel,
} from '@/lib/validation';
import type { CropCatalogItem, EditorialPlantEntry } from '@/lib/types';

interface ExploreClientProps {
  initialCatalog: CropCatalogItem[];
  catalogError: string | null;
  initialSpecimenId?: string;
  preferredLanguage?: string;
}

export function ExploreClient({
  initialCatalog,
  catalogError,
  initialSpecimenId,
  preferredLanguage = 'en',
}: ExploreClientProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [catalogCategory, setCatalogCategory] = useState<string>('All');
  const [activeSpecimen, setActiveSpecimen] = useState<EditorialPlantEntry | null>(
    () => EDITORIAL_BOTANICAL_PLANTS.find((p) => p.id === initialSpecimenId) ?? null
  );

  const filteredEditorial = useMemo(
    () => filterEditorialPlants(EDITORIAL_BOTANICAL_PLANTS, query, selectedCategory),
    [query, selectedCategory]
  );

  const catalogCategories = useMemo(() => {
    const unique = Array.from(new Set(initialCatalog.map((item) => item.category).filter(Boolean)));
    return ['All', ...unique];
  }, [initialCatalog]);

  const filteredCatalog = useMemo(
    () => filterMasterCropCatalog(initialCatalog, query, catalogCategory),
    [initialCatalog, query, catalogCategory]
  );

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8 lg:py-16">
      {/* Page header & global search */}
      <div className="flex flex-col gap-6 border-b border-[#182b2a]/[0.08] pb-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-[13px] font-medium text-[#2d7a56]">
            Botanical Discovery & Crop Reference
          </p>
          <h1
            className="mt-2 text-[clamp(2rem,3.6vw,3.1rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#182b2a]"
            style={{ textWrap: 'balance' }}
          >
            Explore agricultural flora and verified growth stages.
          </h1>
          <p className="mt-3 text-[15px] leading-[1.68] text-[#546661]">
            Browse curated editorial botanical specimens alongside the live master crops catalog
            served by the Plant Scientist backend.
          </p>
        </div>

        <div className="w-full max-w-md">
          <label htmlFor="explore-search" className="sr-only">
            Search plants, scientific names, or crop varieties
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#6b7d78]"
              aria-hidden="true"
            />
            <input
              id="explore-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Tomato, Triticum, Wheat, or Hindi alias..."
              className="min-h-[46px] w-full rounded-full border border-[#182b2a]/14 bg-white py-2.5 pr-4 pl-11 text-[14px] text-[#182b2a] placeholder:text-[#7c8c87] focus:border-[#2d7a56] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Section 1: Editorial Botanical Specimens */}
      <section aria-labelledby="editorial-flora-heading" className="pt-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2
              id="editorial-flora-heading"
              className="text-[22px] font-semibold tracking-tight text-[#182b2a]"
            >
              Featured Botanical Specimens
            </h2>
            <p className="mt-1 text-[13px] text-[#63746f]">
              Editorial Botanical Reference · Curated study profiles with morphological observation points
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter editorial plants by botanical category"
            className="flex flex-wrap items-center gap-1 rounded-xl bg-[#ebeae2] p-1"
          >
            {BOTANICAL_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-[36px] whitespace-nowrap rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#182b2a] shadow-xs'
                      : 'text-[#556762] hover:text-[#182b2a]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {filteredEditorial.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#182b2a]/8 bg-white p-8 text-center">
            <p className="text-[15px] font-medium text-[#182b2a]">
              No editorial specimens match &ldquo;{query}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('All');
              }}
              className="mt-3 text-[13px] font-semibold text-[#2d7a56] hover:underline"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filteredEditorial.map((plant) => (
              <article
                key={plant.id}
                className="flex flex-col overflow-hidden rounded-[20px] border border-[#182b2a]/[0.08] bg-white"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#f2f1eb]">
                  <img
                    src={plant.imageSrc}
                    alt={plant.imageAlt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-1.5 whitespace-nowrap text-[12px] text-[#667772]">
                    <span className="truncate">{plant.family}</span>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0">Editorial reference</span>
                  </div>
                  <h3 className="mt-2 text-[19px] font-semibold text-[#182b2a]">
                    {plant.commonName}
                  </h3>
                  <p className="text-[13px] italic text-[#5b6d68]">{plant.scientificName}</p>
                  <p className="mt-3 flex-1 text-[13.5px] leading-[1.6] text-[#51635e]">
                    {plant.summary}
                  </p>
                  <div className="mt-5 flex items-center justify-between border-t border-[#182b2a]/8 pt-4">
                    <span className="font-mono text-[12px] tabular-nums text-[#5f716c]">
                      ~{plant.typicalCycleDays} days
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveSpecimen(plant)}
                      className="inline-flex min-h-[36px] items-center gap-1 text-[13px] font-semibold text-[#2d7a56] hover:text-[#1f5c3f]"
                    >
                      <span>Inspect notes</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Live Backend Master Crops Catalog */}
      <section aria-labelledby="master-catalog-heading" className="mt-16 border-t border-[#182b2a]/[0.08] pt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="master-catalog-heading"
              className="text-[22px] font-semibold tracking-tight text-[#182b2a]"
            >
              Master Crops Catalog
            </h2>
            <p className="mt-1 text-[13px] text-[#63746f]">
              Live agricultural reference from GET /v1/crops/catalog · Supports crop tracking and pathology linking
            </p>
          </div>

          {catalogCategories.length > 1 && (
            <div
              role="group"
              aria-label="Filter master crops catalog by category"
              className="flex flex-wrap items-center gap-1 rounded-xl bg-[#ebeae2] p-1"
            >
              {catalogCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatalogCategory(cat)}
                  className={`min-h-[36px] whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                    catalogCategory === cat
                      ? 'bg-white text-[#182b2a] shadow-xs'
                      : 'text-[#556762] hover:text-[#182b2a]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {catalogError ? (
          <div className="mt-6 rounded-2xl border border-amber-900/15 bg-amber-50/70 p-6 text-[14px] text-amber-950">
            <p className="font-semibold">Live crop catalog temporarily unavailable</p>
            <p className="mt-1 text-amber-900/80">{catalogError}</p>
          </div>
        ) : filteredCatalog.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#182b2a]/8 bg-white p-8 text-center text-[14px] text-[#5c6e69]">
            No crops in the master catalog matched your current filter.
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredCatalog.map((crop) => {
              const { primaryName, secondaryName } = getLocalizedCatalogCropLabel(
                crop,
                preferredLanguage
              );
              return (
              <div
                key={crop.id}
                className="flex flex-col justify-between rounded-[18px] border border-[#182b2a]/[0.08] bg-white p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[12px] text-[#637570]">
                    <span>{crop.category}</span>
                    {crop.season && <span>{crop.season}</span>}
                  </div>
                  <h3 className="mt-2 text-[17px] font-semibold text-[#182b2a]">{primaryName}</h3>
                  {secondaryName && (
                    <p className="mt-0.5 text-[13px] text-[#586a65]">{secondaryName}</p>
                  )}
                  <p className="mt-2 text-[13px] text-[#657671]">
                    Variety: <span className="font-medium text-[#2c3f3b]">{crop.variety}</span>
                  </p>
                </div>

                <div className="mt-4 border-t border-[#182b2a]/8 pt-3.5">
                  <div className="flex items-center justify-between text-[12px] text-[#586a65]">
                    <span className="font-mono tabular-nums">
                      {crop.growth_duration_days ? `${crop.growth_duration_days} day cycle` : 'Cycle variable'}
                    </span>
                    <span className="font-mono tabular-nums">
                      {Array.isArray(crop.stages) ? `${crop.stages.length} growth stages` : 'Standard stages'}
                    </span>
                  </div>
                  {Array.isArray(crop.stages) && crop.stages.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[#6b7c77]">
                      {crop.stages.map((st, idx) => (
                        <span key={`${crop.id}-${st.key}-${idx}`} className="capitalize">
                          {st.key.replace(/_/g, ' ')}
                          {typeof st.days === 'number' ? ` (${st.days}d)` : ''}
                          {idx < crop.stages!.length - 1 ? ' ·' : ''}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Transparent scope boundary note for future plant identification modules */}
      <aside className="mt-14 rounded-2xl border border-[#182b2a]/[0.08] bg-[#edf1ea] p-6 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-[#182b2a]">
              <BookOpen className="h-4 w-4 text-[#2d7a56]" aria-hidden="true" />
              <span>Catalog Scope & Modular Identification Architecture</span>
            </div>
            <p className="mt-2 text-[14px] leading-[1.65] text-[#4c5e59]">
              The Plant Scientist API currently documents a focused Master Crops Catalog for
              agricultural lifecycle tracking and pathology diagnosis — not a complete general-purpose
              wild flora encyclopedia. The website isolates a modular{' '}
              <span className="font-mono text-[12.5px] text-[#2b423c]">
                {FUTURE_PLANT_ID_ADAPTER.id}
              </span>{' '}
              contract so external botanical species-identification services can be connected cleanly
              in future releases.
            </p>
          </div>
          <Link
            href="/app/diagnose"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full bg-[#2d7a56] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#236244]"
          >
            <Sprout className="h-4 w-4" aria-hidden="true" />
            <span>Diagnose a crop</span>
          </Link>
        </div>
      </aside>

      {/* Accessible Specimen Detail Dialog */}
      {activeSpecimen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="specimen-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#182b2a]/45 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[24px] border border-[#182b2a]/12 bg-[#fbfbf8] p-6 shadow-xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[12px] font-medium text-[#2d7a56]">
                  {activeSpecimen.sourceLabel} · {activeSpecimen.family}
                </p>
                <h2
                  id="specimen-modal-title"
                  className="mt-1 text-[24px] font-bold text-[#182b2a]"
                >
                  {activeSpecimen.commonName}
                </h2>
                <p className="text-[14px] italic text-[#5c6e69]">{activeSpecimen.scientificName}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSpecimen(null)}
                aria-label="Close specimen sheet"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#182b2a]/12 bg-white text-[#182b2a] hover:bg-[#f0efe8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 aspect-[16/9] overflow-hidden rounded-2xl bg-[#f0efe8]">
              <img
                src={activeSpecimen.imageSrc}
                alt={activeSpecimen.imageAlt}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>

            <p className="mt-5 text-[15px] leading-[1.68] text-[#3d4f4b]">
              {activeSpecimen.summary}
            </p>

            <div className="mt-5 border-t border-[#182b2a]/10 pt-5">
              <h3 className="text-[14px] font-semibold text-[#182b2a]">
                Field observation checklist
              </h3>
              <ul className="mt-3 space-y-2 text-[14px] leading-[1.6] text-[#4c5e59]">
                {activeSpecimen.keyObservations.map((note) => (
                  <li key={note} className="flex items-start gap-2.5">
                    <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2d7a56]" />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#182b2a]/10 pt-5">
              <span className="text-[13px] text-[#60726d]">
                {activeSpecimen.seasonNote} · Typical cycle {activeSpecimen.typicalCycleDays} days
              </span>
              <Link
                href={`/app/diagnose?crop=${encodeURIComponent(activeSpecimen.commonName)}`}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#2d7a56] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#236244]"
              >
                <span>Run diagnosis on {activeSpecimen.commonName}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
