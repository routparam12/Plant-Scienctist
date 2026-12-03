import React from 'react';
import { SiteHeader } from '@/components/SiteHeader';
import { ExploreClient } from '@/components/ExploreClient';
import { callBackendJson, getServerSession } from '@/lib/serverApi';
import type { CropCatalogItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ specimen?: string }>;
}) {
  const [session, catalogResult, params] = await Promise.all([
    getServerSession(),
    callBackendJson<CropCatalogItem[]>('/v1/crops/catalog', {
      requireAuth: false,
      timeoutMs: 20000,
    }),
    searchParams,
  ]);

  return (
    <div className="min-h-screen bg-[#f5f4ee] text-[#182b2a]">
      <SiteHeader isAuthenticated={Boolean(session)} />
      <main>
        <ExploreClient
          initialCatalog={catalogResult.ok && Array.isArray(catalogResult.data) ? catalogResult.data : []}
          catalogError={catalogResult.ok ? null : catalogResult.error || 'Unable to load catalog.'}
          initialSpecimenId={params.specimen}
        />
      </main>
    </div>
  );
}
