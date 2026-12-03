'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight, Sprout } from 'lucide-react';
import { HERO_LEAF_HOTSPOTS, type LeafAnatomyHotspot } from '@/lib/botanicalData';

interface HeroLeafStageProps {
  isAuthenticated?: boolean;
}

export function HeroLeafStage({ isAuthenticated = false }: HeroLeafStageProps) {
  const [activeId, setActiveId] = useState<LeafAnatomyHotspot['id']>('veins');
  const activeHotspot =
    HERO_LEAF_HOTSPOTS.find((item) => item.id === activeId) ?? HERO_LEAF_HOTSPOTS[1];

  return (
    <section className="botanical-canvas relative overflow-hidden border-b border-[#182b2a]/[0.07]">
      <div className="mx-auto max-w-[1280px] px-5 pt-10 pb-12 sm:px-8 lg:pt-16 lg:pb-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-6">
          {/* Left editorial column (Image 1 typography & rhythm) */}
          <div className="lg:col-span-5">
            <h1
              className="text-[clamp(2.35rem,4.3vw,3.85rem)] font-bold leading-[1.06] tracking-[-0.028em] text-[#182b2a]"
              style={{ textWrap: 'balance' }}
            >
              Plants make a lasting impact on every harvest.
            </h1>

            <p className="mt-6 max-w-[44ch] text-[16px] leading-[1.68] text-[#556662]">
              Inspect leaf specimens, track crop lifecycles, and ask multilingual agronomy
              questions backed by the Plant Scientist diagnostic API.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-6">
              <Link
                href={isAuthenticated ? '/app/diagnose' : '/login?next=/app/diagnose'}
                className="inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full bg-[#2d7a56] px-8 py-3 text-[15px] font-medium text-white shadow-[0_10px_24px_-12px_rgba(45,122,86,0.65)] transition-colors duration-150 hover:bg-[#226143] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2d7a56]"
              >
                Start diagnosis
              </Link>

              <Link
                href="/explore"
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap text-[15px] font-semibold text-[#182b2a] transition-colors duration-150 hover:text-[#2d7a56] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2d7a56]"
              >
                <span>Explore flora</span>
                <Sprout className="h-4 w-4 text-[#4a8c53]" aria-hidden="true" />
              </Link>
            </div>

            <p className="mt-4 text-[13px] text-[#7c8a85]">
              Works seamlessly with your existing Plant Scientist mobile account.
            </p>

            {/* Active anatomy observation readout tied to interactive leaf callouts */}
            <div
              aria-live="polite"
              className="mt-8 border-t border-[#182b2a]/10 pt-5"
            >
              <div className="flex items-center gap-2 text-[12px] font-medium text-[#5d706a]">
                <span>Specimen anatomy</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#2d7a56]">{activeHotspot.label}</span>
                <span aria-hidden="true">·</span>
                <span>{activeHotspot.region}</span>
              </div>
              <p className="mt-1.5 max-w-[46ch] text-[14px] leading-[1.6] text-[#3c4d49]">
                {activeHotspot.diagnosticNote}
              </p>
            </div>
          </div>

          {/* Right signature Image 1 annotated leaf canvas */}
          <div className="lg:col-span-7">
            <div className="relative mx-auto aspect-[4/3] w-full max-w-[700px] overflow-hidden rounded-[24px] border border-[#182b2a]/[0.07] bg-[#f7f5ee]">
              <img
                src="/images/hero_botanical_leaf.jpg"
                alt="High-resolution botanical macro leaf specimen showing apex, parallel veins, lamina, and petiole"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center"
              />

              {/* Dotted leader lines matching Image 1 */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                {HERO_LEAF_HOTSPOTS.map((spot) => {
                  const isActive = spot.id === activeId;
                  return (
                    <line
                      key={spot.id}
                      x1={spot.dotX}
                      y1={spot.dotY}
                      x2={spot.labelX}
                      y2={spot.labelY}
                      stroke={isActive ? '#2d7a56' : '#6c7c76'}
                      strokeWidth={isActive ? '0.45' : '0.32'}
                      strokeDasharray="1.1 1.1"
                    />
                  );
                })}
              </svg>

              {/* Interactive anatomical target dots & callout buttons */}
              {HERO_LEAF_HOTSPOTS.map((spot) => {
                const isActive = spot.id === activeId;
                return (
                  <React.Fragment key={spot.id}>
                    <button
                      type="button"
                      onClick={() => setActiveId(spot.id)}
                      onMouseEnter={() => setActiveId(spot.id)}
                      aria-label={`Inspect leaf ${spot.label}: ${spot.region}`}
                      aria-pressed={isActive}
                      style={{ left: `${spot.dotX}%`, top: `${spot.dotY}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#2d7a56] ${
                        isActive ? 'scale-110 bg-white/85 ring-2 ring-[#2d7a56]' : 'bg-white/45 hover:scale-105'
                      }`}
                    >
                      <span
                        className={`h-2.5 w-2.5 rounded-full transition-colors ${
                          isActive ? 'bg-[#2d7a56]' : 'bg-white shadow-sm'
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveId(spot.id)}
                      onMouseEnter={() => setActiveId(spot.id)}
                      style={{ left: `${spot.labelX}%`, top: `${spot.labelY}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 min-h-[36px] whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#2d7a56] ${
                        isActive
                          ? 'bg-[#182b2a] text-white shadow-md'
                          : 'bg-white/92 text-[#233735] shadow-[0_6px_18px_-8px_rgba(24,43,42,0.28)] hover:bg-white'
                      }`}
                    >
                      {spot.label}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom editorial scroll anchor matching Image 1 */}
        <div className="mt-10 flex items-center justify-between border-t border-[#182b2a]/[0.06] pt-6">
          <div className="flex items-center gap-3 text-[13px] text-[#5e706b]">
            <span>English</span>
            <span aria-hidden="true">·</span>
            <span>हिन्दी</span>
            <span aria-hidden="true">·</span>
            <span>मराठी</span>
          </div>

          <a
            href="#optical-diagnostics"
            aria-label="Scroll down to diagnostic technology"
            className="inline-flex items-center gap-2 text-[13px] font-medium text-[#3b4e49] transition-colors hover:text-[#2d7a56]"
          >
            <span>Scroll down for more</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#182b2a]/15 bg-white/80">
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </a>

          <Link
            href="/explore"
            className="hidden sm:inline-flex items-center gap-1.5 text-[13px] font-medium text-[#2d7a56] hover:text-[#1e573c]"
          >
            <span>Master crop index</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
