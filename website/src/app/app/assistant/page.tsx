import React from 'react';
import { callBackendJson } from '@/lib/serverApi';
import type { ProfileResponse, UserCropResponse } from '@/lib/types';
import { AssistantClient } from './AssistantClient';

export const dynamic = 'force-dynamic';

export default async function AssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ crop_id?: string; prompt?: string }>;
}) {
  const [params, cropsRes, profileRes] = await Promise.all([
    searchParams,
    callBackendJson<UserCropResponse[]>('/v1/crops', { requireAuth: true, timeoutMs: 60000 }),
    callBackendJson<ProfileResponse>('/v1/me', { requireAuth: true, timeoutMs: 60000 }),
  ]);

  const crops = cropsRes.ok && Array.isArray(cropsRes.data) ? cropsRes.data : [];
  const defaultLanguage = profileRes.ok && profileRes.data?.preferred_language === 'hi' ? 'hi' : 'en';

  return (
    <AssistantClient
      crops={crops}
      initialCropId={typeof params.crop_id === 'string' ? params.crop_id : ''}
      initialPrompt={typeof params.prompt === 'string' ? params.prompt : ''}
      defaultLanguage={defaultLanguage}
    />
  );
}
