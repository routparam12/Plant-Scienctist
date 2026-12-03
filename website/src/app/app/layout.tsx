import React from 'react';
import { IBM_Plex_Sans } from 'next/font/google';
import { redirect } from 'next/navigation';
import { AppShell } from '@/components/app/AppShell';
import { callBackendJson, getServerSession } from '@/lib/serverApi';
import type { AuthUser, ProfileResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-sans',
  display: 'swap',
});

export default async function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect('/login?next=/app');
  }

  // Verify token validity against FastAPI /v1/auth/me on server
  const authCheck = await callBackendJson<{ user: AuthUser }>('/v1/auth/me', {
    requireAuth: true,
    timeoutMs: 60000,
  });

  if (!authCheck.ok || !authCheck.data?.user) {
    if (authCheck.status === 401 || authCheck.sessionExpired) {
      redirect('/login?next=/app&expired=1');
    }
  }

  const profileRes = await callBackendJson<ProfileResponse>('/v1/me', {
    requireAuth: true,
    timeoutMs: 60000,
  });

  const user: AuthUser = authCheck.data?.user ?? session.user;
  const profile: ProfileResponse | null = profileRes.ok ? profileRes.data : null;

  return (
    <div className={`${ibmPlexSans.variable} app-workspace min-h-screen`}>
      <AppShell user={user} profile={profile}>
        {children}
      </AppShell>
    </div>
  );
}
