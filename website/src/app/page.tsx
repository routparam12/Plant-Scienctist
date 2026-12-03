import React from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Camera, Layers, Mic, MessageSquareText } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { HeroLeafStage } from '@/components/HeroLeafStage';
import { getServerSession } from '@/lib/serverApi';
import { EDITORIAL_BOTANICAL_PLANTS } from '@/lib/botanicalData';

export default async function HomePage() {
  const session = await getServerSession();
  const isAuthenticated = Boolean(session);

  return (
    <div className="min-h-screen bg-[#f5f4ee] text-[#182b2a]">
      <SiteHeader isAuthenticated={isAuthenticated} />

      <main>
        {/* 1. Primary Image 1 Editorial Botanical Hero */}
        <HeroLeafStage isAuthenticated={isAuthenticated} />

        {/* 2. Image 2 Optical Specimen Analysis Band */}
        <section
          id="optical-diagnostics"
          className="border-b border-[#182b2a]/[0.07] bg-[#fbfbf8]"
        >
          <div className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 lg:py-24">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              {/* Left: Image 2 inspired specimen optical frame with restrained botanical precision */}
              <div className="lg:col-span-6">
                <div className="relative overflow-hidden rounded-[24px] border border-[#182b2a]/[0.08] bg-[#f2f4ef] p-6 sm:p-8">
                  <div className="relative mx-auto aspect-square max-w-[420px] overflow-hidden rounded-[18px] bg-[#f4f6f3]">
                    <img
                      src="/images/scanner_specimen_plant.jpg"
                      alt="Potted agricultural broadleaf specimen inside diagnostic framing view"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />

                    {/* Crisp corner optical brackets from Image 2 */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-5 left-5 h-7 w-7 border-t-2 border-l-2 border-[#4d9346]/70"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-5 right-5 h-7 w-7 border-t-2 border-r-2 border-[#4d9346]/70"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-5 left-5 h-7 w-7 border-b-2 border-l-2 border-[#4d9346]/70"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-5 right-5 h-7 w-7 border-b-2 border-r-2 border-[#4d9346]/70"
                    />

                    {/* Restrained optical scan beam */}
                    <div
                      aria-hidden="true"
                      className="optical-scan-beam pointer-events-none absolute inset-x-6 top-0 h-16 bg-gradient-to-b from-[#6ab547]/35 via-[#6ab547]/12 to-transparent border-t border-[#5ea93f]"
                    />
                  </div>

                  {/* Clean unboxed optical framing metadata below specimen */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#182b2a]/8 pt-4 text-[13px] text-[#556762]">
                    <div>
                      <span className="font-semibold text-[#182b2a]">Specimen intake</span>
                      <span aria-hidden="true" className="mx-2">·</span>
                      <span>JPEG, PNG, or WebP up to 10 MB</span>
                    </div>
                    <span className="font-mono text-[12px] text-[#2d7a56]">
                      POST /v1/diagnoses
                    </span>
                  </div>
                </div>
              </div>

              {/* Right: Concrete pathology workflow & Image 3 paired overview */}
              <div className="lg:col-span-6">
                <p className="text-[13px] font-medium text-[#2d7a56]">
                  01. Specimen Pathology Pipeline
                </p>
                <h2
                  className="mt-3 text-[clamp(1.85rem,3vw,2.75rem)] font-bold leading-[1.12] tracking-[-0.022em] text-[#182b2a]"
                  style={{ textWrap: 'balance' }}
                >
                  Optical leaf diagnosis grounded in real backend records.
                </h2>
                <p className="mt-4 max-w-[54ch] text-[15px] leading-[1.7] text-[#526460]">
                  Upload a field photograph linked directly to a crop or farm plot, add optional
                  field notes, choose English, Hindi, or Marathi, and review structured findings
                  returned by the Plant Scientist diagnostic service.
                </p>

                <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[#182b2a]/[0.08] bg-white p-5">
                    <Camera className="h-5 w-5 text-[#2d7a56]" aria-hidden="true" />
                    <h3 className="mt-3 text-[16px] font-semibold text-[#182b2a]">
                      Photo & field notes
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-[1.6] text-[#586a65]">
                      Preview specimens before submission and display only verified severity,
                      explanations, and treatments returned by the API.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#182b2a]/[0.08] bg-white p-5">
                    <Layers className="h-5 w-5 text-[#2d7a56]" aria-hidden="true" />
                    <h3 className="mt-3 text-[16px] font-semibold text-[#182b2a]">
                      Crop lifecycle sync
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-[1.6] text-[#586a65]">
                      Track planting dates, growth stage progression, and mark resolved issues across
                      both web and mobile accounts.
                    </p>
                  </div>
                </div>

                <div className="mt-8">
                  <Link
                    href={isAuthenticated ? '/app/diagnose' : '/login?next=/app/diagnose'}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#182b2a] px-6 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#26413f]"
                  >
                    <span>Open diagnosis workspace</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Asymmetric Capabilities Grid (AI Assistant + Voice + Farms) */}
        <section className="border-b border-[#182b2a]/[0.07] bg-[#f5f4ee]">
          <div className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 lg:py-24">
            <div className="max-w-2xl">
              <p className="text-[13px] font-medium text-[#2d7a56]">
                02. Connected Agronomy Tools
              </p>
              <h2
                className="mt-3 text-[clamp(1.75rem,2.8vw,2.5rem)] font-bold leading-[1.15] tracking-[-0.02em] text-[#182b2a]"
                style={{ textWrap: 'balance' }}
              >
                One account across mobile field capture and desktop review.
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Wide marquee card: Multimodal AI Assistant */}
              <div className="flex flex-col justify-between rounded-[22px] border border-[#182b2a]/[0.08] bg-white p-7 lg:col-span-7">
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf4ee] text-[#2d7a56]">
                    <MessageSquareText className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 text-[22px] font-semibold tracking-tight text-[#182b2a]">
                    Multimodal Agronomy Assistant
                  </h3>
                  <p className="mt-2.5 max-w-[56ch] text-[15px] leading-[1.68] text-[#546661]">
                    Ask crop-specific questions with typed prompts, uploaded specimen photos, or
                    recorded audio clips. Maintain active conversation continuity while querying
                    growth stages, spotting patterns, and next field checks.
                  </p>
                </div>

                <div className="mt-7 border-t border-[#182b2a]/8 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <span className="text-[13px] text-[#647570]">
                      Supports text · photo attachments · voice clips · crop context
                    </span>
                    <Link
                      href={isAuthenticated ? '/app/assistant' : '/login?next=/app/assistant'}
                      className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#2d7a56] hover:text-[#1e573c]"
                    >
                      <span>Ask assistant</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>

              {/* Complementary card: Accessible Voice Assistant */}
              <div className="flex flex-col justify-between rounded-[22px] border border-[#182b2a]/[0.08] bg-[#e9efe8] p-7 lg:col-span-5">
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/85 text-[#2d7a56]">
                    <Mic className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 text-[22px] font-semibold tracking-tight text-[#182b2a]">
                    Multilingual Voice Field Guidance
                  </h3>
                  <p className="mt-2.5 text-[15px] leading-[1.68] text-[#465954]">
                    Record spoken queries in English or Hindi with a live acoustic waveform, inspect
                    transcribed speech directly from the voice API, and play synthesized audio
                    replies back in the browser.
                  </p>
                </div>

                <div className="mt-7 border-t border-[#182b2a]/10 pt-5">
                  <Link
                    href={isAuthenticated ? '/app/voice' : '/login?next=/app/voice'}
                    className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#182b2a] hover:text-[#2d7a56]"
                  >
                    <span>Open voice console</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Editorial Plant Discovery Preview */}
        <section className="border-b border-[#182b2a]/[0.07] bg-[#fbfbf8]">
          <div className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 lg:py-24">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-[13px] font-medium text-[#2d7a56]">
                  03. Botanical Atlas & Master Crops
                </p>
                <h2
                  className="mt-2 text-[clamp(1.75rem,2.8vw,2.5rem)] font-bold leading-[1.15] tracking-[-0.02em] text-[#182b2a]"
                  style={{ textWrap: 'balance' }}
                >
                  Explore reference specimens and crop lifecycles.
                </h2>
              </div>
              <Link
                href="/explore"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#182b2a]/15 bg-white px-5 py-2 text-[14px] font-medium text-[#182b2a] transition-colors hover:border-[#2d7a56] hover:text-[#2d7a56]"
              >
                <span>View full Explore atlas</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {EDITORIAL_BOTANICAL_PLANTS.map((plant) => (
                <Link
                  key={plant.id}
                  href={`/explore?specimen=${plant.id}`}
                  className="group flex flex-col overflow-hidden rounded-[20px] border border-[#182b2a]/[0.08] bg-white transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#2d7a56]"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#f2f1eb]">
                    <img
                      src={plant.imageSrc}
                      alt={plant.imageAlt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center gap-2 text-[12px] text-[#667772]">
                      <span>{plant.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{plant.typicalCycleDays}d cycle</span>
                    </div>
                    <h3 className="mt-2 text-[18px] font-semibold text-[#182b2a] group-hover:text-[#2d7a56]">
                      {plant.commonName}
                    </h3>
                    <p className="text-[13px] italic text-[#5c6e69]">{plant.scientificName}</p>
                    <p className="mt-3 text-[13.5px] leading-[1.6] text-[#556762]">
                      {plant.summary}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="bg-[#f5f4ee]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 px-5 py-10 sm:flex-row sm:items-center sm:px-8">
          <div>
            <p className="text-[15px] font-semibold text-[#182b2a]">Plant Scientist</p>
            <p className="mt-1 text-[13px] text-[#667772]">
              Botanical pathology diagnostics, crop tracking, and agronomy assistant.
            </p>
          </div>
          <nav aria-label="Footer links" className="flex flex-wrap items-center gap-6 text-[13px] text-[#536560]">
            <Link href="/explore" className="hover:text-[#182b2a]">Explore</Link>
            <Link href="/login" className="hover:text-[#182b2a]">Sign in</Link>
            <Link href="/app/diagnose" className="hover:text-[#182b2a]">Diagnostics</Link>
            <Link href="/app/assistant" className="hover:text-[#182b2a]">Assistant</Link>
            <Link href="/app/voice" className="hover:text-[#182b2a]">Voice</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
