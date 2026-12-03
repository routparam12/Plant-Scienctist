import React from 'react';
import { redirect } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import { AuthFlowClient } from '@/components/AuthFlowClient';
import { callBackendJson, getServerSession } from '@/lib/serverApi';
import { sanitizeRedirectPath } from '@/lib/validation';
import type { AuthUser } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; expired?: string }>;
}) {
  const [session, params] = await Promise.all([getServerSession(), searchParams]);
  const safeNext = sanitizeRedirectPath(params.next, '/app');
  let sessionExpired = params.expired === '1';

  if (session && !sessionExpired) {
    const authCheck = await callBackendJson<{ user: AuthUser }>('/v1/auth/me', {
      requireAuth: true,
      timeoutMs: 25000,
    });
    if (authCheck.ok && authCheck.data?.user) {
      redirect(safeNext);
    }
    if (authCheck.status === 401 || authCheck.sessionExpired) {
      sessionExpired = true;
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f4ee] text-[#182b2a]">
      <SiteHeader isAuthenticated={false} />
      <main>
        <AuthFlowClient nextPath={safeNext} sessionExpired={sessionExpired} />
      </main>
    </div>
  );
}
