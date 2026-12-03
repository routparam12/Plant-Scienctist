import React from 'react';
import { callBackendJson } from '@/lib/serverApi';
import type { DiagnosticResultResponse, ProfileResponse, UserCropResponse } from '@/lib/types';
import { IdentifyClient } from './IdentifyClient';

export const dynamic = 'force-dynamic';

export default async function IdentifyPage({
  searchParams,
}: {
  searchParams: Promise<{ crop_id?: string }>;
}) {
  const [params, cropsRes, diagnosesRes, profileRes] = await Promise.all([
    searchParams,
    callBackendJson<UserCropResponse[]>('/v1/crops', { requireAuth: true, timeoutMs: 60000 }),
    callBackendJson<DiagnosticResultResponse[]>('/v1/diagnoses', { requireAuth: true, timeoutMs: 60000 }),
    callBackendJson<ProfileResponse>('/v1/me', { requireAuth: true, timeoutMs: 60000 }),
  ]);

  const crops = cropsRes.ok && Array.isArray(cropsRes.data) ? cropsRes.data : [];
  const diagnoses = diagnosesRes.ok && Array.isArray(diagnosesRes.data) ? diagnosesRes.data : [];
  const defaultLanguage = profileRes.ok && profileRes.data?.preferred_language === 'hi' ? 'hi' : 'en';

  return (
    <IdentifyClient
      initialCrops={crops}
      initialDiagnoses={diagnoses}
      initialCropId={typeof params.crop_id === 'string' ? params.crop_id : ''}
      defaultLanguage={defaultLanguage}
    />
  );
}
