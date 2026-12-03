import React from 'react';
import { SiteHeader } from '@/components/SiteHeader';
import { ExploreClient } from '@/components/ExploreClient';
import { callBackendJson, getServerSession } from '@/lib/serverApi';
import type { CropCatalogItem, ProfileResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ specimen?: string }>;
}) {
  const session = await getServerSession();
  const [catalogResult, profileResult, params] = await Promise.all([
    callBackendJson<CropCatalogItem[]>('/v1/crops/catalog', {
      requireAuth: false,
      timeoutMs: 20000,
    }),
    session
      ? callBackendJson<ProfileResponse>('/v1/me', {
          requireAuth: true,
          timeoutMs: 20000,
        })
      : Promise.resolve(null),
    searchParams,
  ]);

  const preferredLanguage = profileResult?.ok && profileResult.data?.preferred_language
    ? profileResult.data.preferred_language
    : 'en';

  return (
    <div className="min-h-screen bg-[#f5f4ee] text-[#182b2a]">
      <SiteHeader isAuthenticated={Boolean(session)} />
      <main>
        <ExploreClient
          initialCatalog={catalogResult.ok && Array.isArray(catalogResult.data) ? catalogResult.data : []}
          catalogError={catalogResult.ok ? null : catalogResult.error || 'Unable to load catalog.'}
          initialSpecimenId={params.specimen}
          preferredLanguage={preferredLanguage}
        />
      </main>
    </div>
  );
}
