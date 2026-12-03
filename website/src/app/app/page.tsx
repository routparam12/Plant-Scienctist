import React from 'react';
import { callBackendJson, getServerSession } from '@/lib/serverApi';
import type { DiagnosticResultResponse, ProfileResponse, UserCropResponse } from '@/lib/types';
import { DashboardClient } from './DashboardClient';

export const dynamic = 'force-dynamic';

export default async function AppDashboardPage() {
  const session = await getServerSession();

  const [profileRes, cropsRes, diagnosesRes] = await Promise.all([
    callBackendJson<ProfileResponse>('/v1/me', { requireAuth: true, timeoutMs: 60000 }),
    callBackendJson<UserCropResponse[]>('/v1/crops', { requireAuth: true, timeoutMs: 60000 }),
    callBackendJson<DiagnosticResultResponse[]>('/v1/diagnoses', { requireAuth: true, timeoutMs: 60000 }),
  ]);

  const crops = cropsRes.ok && Array.isArray(cropsRes.data) ? cropsRes.data : [];
  const diagnoses = diagnosesRes.ok && Array.isArray(diagnosesRes.data) ? diagnosesRes.data : [];

  const userName =
    profileRes.ok && profileRes.data?.full_name?.trim()
      ? profileRes.data.full_name.trim()
      : session?.user.email?.split('@')[0] ?? null;

  const initialError = !cropsRes.ok
    ? cropsRes.error || 'Unable to load saved plants right now.'
    : !diagnosesRes.ok
      ? diagnosesRes.error || 'Unable to load recent diagnoses right now.'
      : null;

  return (
    <DashboardClient
      userName={userName}
      initialCrops={crops}
      initialDiagnoses={diagnoses}
      initialError={initialError}
    />
  );
}
