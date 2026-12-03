import React from 'react';
import { callBackendJson } from '@/lib/serverApi';
import type { CropCatalogItem, UserCropResponse } from '@/lib/types';
import { MyPlantsClient } from './MyPlantsClient';

export const dynamic = 'force-dynamic';

export default async function MyPlantsPage() {
  const [cropsRes, catalogRes] = await Promise.all([
    callBackendJson<UserCropResponse[]>('/v1/crops', { requireAuth: true, timeoutMs: 60000 }),
    callBackendJson<CropCatalogItem[]>('/v1/crops/catalog', { requireAuth: false, timeoutMs: 60000 }),
  ]);

  const crops = cropsRes.ok && Array.isArray(cropsRes.data) ? cropsRes.data : [];
  const catalog = catalogRes.ok && Array.isArray(catalogRes.data) ? catalogRes.data : [];
  const initialError = !cropsRes.ok ? cropsRes.error || 'Unable to load your saved plants.' : null;

  return (
    <MyPlantsClient
      initialCrops={crops}
      catalog={catalog}
      initialError={initialError}
    />
  );
}
