import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { callBackendJson } from '@/lib/serverApi';
import type { UserCropDetailResponse } from '@/lib/types';
import { PlantDetailClient } from './PlantDetailClient';

export const dynamic = 'force-dynamic';

export default async function PlantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cleanId = decodeURIComponent(id);

  const res = await callBackendJson<UserCropDetailResponse>(
    `/v1/crops/${encodeURIComponent(cleanId)}`,
    { requireAuth: true, timeoutMs: 60000 }
  );

  if (!res.ok || !res.data) {
    return (
      <div className="space-y-5">
        <Link
          href="/app/my-plants"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#747D76] transition-colors duration-150 hover:text-[#202B25]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Back to My Plants</span>
        </Link>

        <div className="rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] p-6">
          <h1 className="text-[20px] font-semibold text-[#202B25]">Plant record not found</h1>
          <p className="mt-1 text-[14px] text-[#747D76]">
            {res.error || 'This plant may have been removed or could not be loaded right now.'}
          </p>
        </div>
      </div>
    );
  }

  return <PlantDetailClient initialPlant={res.data} />;
}
